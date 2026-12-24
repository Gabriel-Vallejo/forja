package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;

/**
 * Músculos sin meta de volumen (RUT-06): el core entra cuando cabe, sin convertirse en relleno, y el trabajo directo de
 * los demás sin meta no se usa para llenar la sesión.
 */
class VolumenSinMetaTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());
	private static final int DIAS = 3;
	/** Series de abdominales a la semana que se premian (configuración estándar). */
	private static final int CORE_PREMIADO = 4;

	@Test
	void conTiempoDeSobraElPlanIncluyeCoreSinPasarseDeLoPremiado() {
		PlanRutina plan = generar(catalogo(), 60);

		assertThat(series(plan, "crunch")).isBetween(2, CORE_PREMIADO);
	}

	@Test
	void elCoreNoQuitaSeriesAUnMusculoConMetaPorDebajoDeSuMinimo() {
		PlanRutina conCore = generar(catalogo(), 30);
		PlanRutina sinCore = generar(catalogo().stream().filter(e -> !e.idExterno().equals("crunch")).toList(), 30);

		assertThat(faltan(conCore)).isLessThanOrEqualTo(faltan(sinCore));
	}

	@Test
	void unMusculoSinMetaNoRellenaLaSesionConTrabajoDirecto() {
		List<EjercicioRutina> ejercicios = new ArrayList<>(catalogo());
		ejercicios.add(ejercicio("antebrazo", Patron.AISLAMIENTO_BRAZO, false, "antebrazos"));

		assertThat(series(generar(ejercicios, 90), "antebrazo")).isZero();
	}

	private static List<EjercicioRutina> catalogo() {
		return List.of(ejercicio("sentadilla", Patron.SENTADILLA, true, "cuadriceps"),
				ejercicio("bisagra", Patron.BISAGRA, true, "isquiotibiales"),
				ejercicio("press", Patron.EMPUJE_HORIZONTAL, true, "pecho"),
				ejercicio("militar", Patron.EMPUJE_VERTICAL, true, "deltoides_anterior"),
				ejercicio("remo", Patron.TRACCION_HORIZONTAL, true, "espalda_media"),
				ejercicio("jalon", Patron.TRACCION_VERTICAL, true, "dorsales"),
				ejercicio("crunch", Patron.CORE, false, "abdominales"));
	}

	private static EjercicioRutina ejercicio(String id, Patron patron, boolean compuesto, String musculo) {
		return new EjercicioRutina(new EjercicioCandidato(id, id, patron, Set.of(), false, false, Agarre.NINGUNO, false,
				null, RangoMovimiento.COMPLETO, "maquina", true, Set.of(musculo)), true, compuesto, false, "Máquina",
				Map.of(musculo, EjercicioRutina.PESO_PRIMARIO));
	}

	private static PlanRutina generar(List<EjercicioRutina> ejercicios, int minutos) {
		return GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()),
				new EntradaRutina(DIAS, minutos, Set.of("maquina"), Set.of(), List.of(), 1, List.of()));
	}

	private static int series(PlanRutina plan, String id) {
		return plan.dias().stream().flatMap(d -> d.ejercicios().stream()).filter(e -> e.idExterno().equals(id))
				.mapToInt(PlanRutina.EjercicioPlan::series).sum();
	}

	private static double faltan(PlanRutina plan) {
		return plan.holguras().stream().filter(h -> h.tipo().equals(Textos.VOLUMEN))
				.mapToDouble(PlanRutina.Holgura::faltan).sum();
	}
}
