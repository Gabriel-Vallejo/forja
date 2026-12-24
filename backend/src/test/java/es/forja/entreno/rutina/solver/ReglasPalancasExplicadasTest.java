package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

import es.forja.entreno.plan.modelo.TrazaGuardada;
import es.forja.entreno.proporciones.modelo.Proporcion;
import es.forja.entreno.proporciones.modelo.TramoProporcion;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.ContribucionEjercicio;
import es.forja.entreno.rutina.solver.ReglasExplicadas.Contexto;
import es.forja.entreno.rutina.solver.ReglasExplicadas.Razon;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;

/** El «por qué» explica la palanca con el texto y el nivel del ADR 0010 §2, y la traza guardada no la guarda. */
class ReglasPalancasExplicadasTest {

	private static final EjercicioRutina PRENSA = new EjercicioRutina(new EjercicioCandidato("Sumo_Deadlift", "Peso muerto sumo",
			Patron.BISAGRA, Set.of(), false, false, Agarre.NINGUNO, false, "sentadilla", RangoMovimiento.REDUCIDO,
			"maquina", true, Set.of("cuadriceps")), true, true, false, "Máquina", Map.of("cuadriceps", 2));

	private static Contexto contexto(Map<Proporcion, TramoProporcion> proporciones) {
		return new Contexto(PRENSA, Map.of(), List.of(), 3, 1, 3, List.of(), Map.of(), proporciones);
	}

	@Test
	void conEnvergaduraCortaLaRazonDiceQueSueleIrBienYEsNivelH() {
		List<Razon> razones = ReglasExplicadas.porQue(ConfiguracionDePrueba.estandar(),
				contexto(Map.of(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.CORTO)));

		assertThat(razones).anySatisfy(r -> {
			assertThat(r.codigo()).isEqualTo(ReglasExplicadas.PALANCAS);
			assertThat(r.texto()).isEqualTo("Con tramo corto en envergadura/altura: suele ir bien a gente con tus "
					+ "proporciones; pruébalo.");
			assertThat(r.nivel()).isEqualTo("H");
		});
	}

	@Test
	void sinProporcionesNoHayRazonDePalancas() {
		assertThat(ReglasExplicadas.porQue(ConfiguracionDePrueba.estandar(), contexto(Map.of())))
				.noneMatch(r -> r.codigo().equals(ReglasExplicadas.PALANCAS));
	}

	@Test
	void laTrazaGuardadaQuitaLosTerminosDeMovilidadYDePalancas() {
		PlanRutina plan = new PlanRutina(PlanRutina.OPTIMO, "r", 1, List.of(), List.of(), List.of(),
				List.of(new ContribucionEjercicio("Leg_Press", "Prensa", Map.of("palancas", 6L, "movilidad", 12L,
						"compuesto", 12L))), List.of(), List.of(), List.of());

		assertThat(TrazaGuardada.de(plan).contribuciones().get(0).terminos()).containsOnlyKeys("compuesto");
	}
}
