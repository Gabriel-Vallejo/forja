package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.filtro.Agarre;

/** Orden de los ejercicios dentro del día y tiempo de las series unilaterales. */
class OrdenYTiempoTest {

	private static EjercicioRutina ejercicio(String id, Patron patron, boolean axial, boolean compuesto,
			boolean unilateral) {
		return new EjercicioRutina(new EjercicioCandidato(id, id, patron, Set.of(), axial, false, Agarre.NINGUNO, false,
				null, RangoMovimiento.COMPLETO, "maquina", true, Set.of("cuadriceps")), true, compuesto, false, "Máquina",
				Map.of("cuadriceps", 2), unilateral);
	}

	@Test
	void basicosPesadosLuegoCompuestosSinIntercalarZonasYAlFinalAislamientos() {
		List<EjercicioRutina> dia = List.of(
				ejercicio("a_curl", Patron.AISLAMIENTO_BRAZO, false, false, false),
				ejercicio("b_press", Patron.EMPUJE_HORIZONTAL, false, true, false),
				ejercicio("c_hip_thrust", Patron.BISAGRA, false, true, false),
				ejercicio("d_press_inclinado", Patron.EMPUJE_HORIZONTAL, false, true, false),
				ejercicio("e_sentadilla", Patron.SENTADILLA, true, true, false));

		assertThat(dia.stream().sorted(Traza.ORDEN_DEL_DIA).map(EjercicioRutina::idExterno))
				.containsExactly("e_sentadilla", "c_hip_thrust", "b_press", "d_press_inclinado", "a_curl");
	}

	@Test
	void unaSerieUnilateralSeHaceConCadaLadoYElDescansoNoSeDuplica() {
		ConfiguracionRutina config = ConfiguracionDePrueba.estandar();
		ConfiguracionRutina.Tiempos t = config.tiempos();
		CatalogoRutina catalogo = new CatalogoRutina(
				List.of(ejercicio("zancada", Patron.ZANCADA, false, true, true)), Map.of());

		PlanRutina plan = new GeneradorRutina(config).generar(catalogo,
				new EntradaRutina(2, 30, Set.of("maquina"), Set.of(), List.of(), 1, List.of()));

		assertThat(plan.dias()).anySatisfy(d -> assertThat(d.ejercicios()).isNotEmpty())
				.allSatisfy(d -> assertThat(d.segundos()).isEqualTo(d.ejercicios().stream()
						.mapToInt(e -> e.series() * (2 * t.segundosPorSerie() + t.segundosDeDescanso())
								+ t.segundosDeTransicion())
						.sum()).isLessThanOrEqualTo(30 * 60));
	}
}
