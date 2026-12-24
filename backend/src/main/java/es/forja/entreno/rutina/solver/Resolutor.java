package es.forja.entreno.rutina.solver;

import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

import com.google.ortools.sat.CpSolver;
import com.google.ortools.sat.CpSolverStatus;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;

/**
 * Resuelve un {@link ModeloRutina} de forma reproducible (ADR 0002, enmienda): límite de tiempo determinista y no
 * de reloj, número fijo de workers, semilla fija y sin búsqueda aleatoria. Con más de un worker los subsolvers van
 * intercalados, que es lo que hace que den siempre la misma respuesta; con uno, la búsqueda ya es determinista y
 * sin intercalar va unas cuatro veces más rápido en este modelo.
 *
 * <p>Parámetros medidos en la matriz de 30 configuraciones (ver {@code eval/generador/DATASET.md}): linealización
 * completa, restricciones lineales cargadas de una vez, sin cortes ni sondeo. Con el mismo segundo determinista suman
 * un 32 % más de objetivo que con cortes y sondeo, a cambio de demostrar menos óptimos.
 */
final class Resolutor {

	private static final int LINEALIZACION_COMPLETA = 2;

	/**
	 * Respuesta del solver; vacía si el modelo es inviable o no hubo solución dentro del límite.
	 *
	 * @param objetivo el del plan, sin el coste de cambiar
	 * @param bruto el objetivo principal tal cual (con el coste de cambiar): la referencia de la fase 2
	 */
	record Solucion(String estado, long objetivo, long bruto, int[][] series, Map<String, Long> holguraVolumen,
			Map<String, Long> holguraFrecuencia, Map<String, Long> faltaBasico) {

		/** La misma solución con otro estado: la fase 2 conserva el de la fase 1. */
		Solucion conEstado(String otro) {
			return new Solucion(otro, objetivo, bruto, series, holguraVolumen, holguraFrecuencia, faltaBasico);
		}
	}

	/** Lo que pasó al resolver: la solución, o si el modelo es inviable. */
	record Resultado(Optional<Solucion> solucion, boolean inviable) {
	}

	private Resolutor() {
	}

	/** Si hay algún plan que cumpla las reglas duras: para en el primero, no busca el mejor. */
	static boolean factible(ModeloRutina modelo, ConfiguracionRutina.Solver parametros) {
		CpSolver solver = solver(parametros, parametros.tiempoDeterminista());
		solver.getParameters().setStopAfterFirstSolution(true);
		CpSolverStatus estado = solver.solve(modelo.cp);
		return estado == CpSolverStatus.OPTIMAL || estado == CpSolverStatus.FEASIBLE;
	}

	private static CpSolver solver(ConfiguracionRutina.Solver parametros, double tiempoDeterminista) {
		CpSolver solver = new CpSolver();
		solver.getParameters().setMaxDeterministicTime(tiempoDeterminista)
				.setNumWorkers(parametros.workers()).setRandomSeed(parametros.semilla()).setRandomizeSearch(false)
				.setInterleaveSearch(parametros.workers() > 1).setLinearizationLevel(LINEALIZACION_COMPLETA)
				.setAddLpConstraintsLazily(false).setCutLevel(0).setCpModelProbingLevel(0);
		return solver;
	}

	/** @param tiempoDeterminista el del plan o el de las alternativas, los dos de la configuración */
	static Resultado resolver(ModeloRutina modelo, ConfiguracionRutina.Solver parametros, double tiempoDeterminista) {
		CpSolver solver = solver(parametros, tiempoDeterminista);
		CpSolverStatus estado = solver.solve(modelo.cp);
		if (estado != CpSolverStatus.OPTIMAL && estado != CpSolverStatus.FEASIBLE) {
			return new Resultado(Optional.empty(), estado == CpSolverStatus.INFEASIBLE);
		}
		return new Resultado(Optional.of(leer(solver, modelo, estado)), false);
	}

	private static Solucion leer(CpSolver solver, ModeloRutina modelo, CpSolverStatus estado) {
		int[][] series = new int[modelo.ejercicios.size()][modelo.dias];
		for (int e = 0; e < series.length; e++) {
			for (int d = 0; d < modelo.dias; d++) {
				series[e][d] = (int) solver.value(modelo.series[e][d]);
			}
		}
		Map<String, Long> volumen = new TreeMap<>();
		modelo.holguraVolumen.forEach((m, v) -> volumen.put(m, solver.value(v)));
		Map<String, Long> frecuencia = new TreeMap<>();
		modelo.holguraFrecuencia.forEach((m, v) -> frecuencia.put(m, solver.value(v)));
		Map<String, Long> basicos = new TreeMap<>();
		modelo.faltaBasico.forEach((c, v) -> basicos.put(c, solver.value(v)));
		String nombre = estado == CpSolverStatus.OPTIMAL ? PlanRutina.OPTIMO : PlanRutina.FACTIBLE;
		// Se lee la expresión y no objectiveValue(): en la fase 2 lo que se maximiza son las palancas.
		long bruto = solver.value(modelo.objetivoPrincipal);
		// El objetivo que se enseña (y con el que se comparan las alternativas) es el del plan, sin el coste de cambiar.
		long objetivo = bruto + modelo.pesoCambios() * solver.value(modelo.cambiosDeMas);
		return new Solucion(nombre, objetivo, bruto, series, volumen, frecuencia, basicos);
	}
}
