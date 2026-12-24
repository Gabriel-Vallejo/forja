package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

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

/** Con cuatro días o más, torso y pierna se reparten en días distintos (RUT-01). */
class RepartoTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	private static final Set<String> PIERNA = Set.of("sentadilla", "prensa", "curl", "peso_muerto");

	@Test
	void conCuatroDiasAlternaTorsoYPierna() {
		PlanRutina plan = GENERADOR.generar(new CatalogoRutina(catalogo(), Map.of()),
				new EntradaRutina(4, 45, Set.of("maquina"), Set.of(), List.of(), 1, List.of()));

		assertThat(plan.dias()).hasSize(4).allSatisfy(dia -> assertThat(dia.ejercicios()).isNotEmpty()
				.allSatisfy(e -> assertThat(PIERNA.contains(e.idExterno()))
						.as("día %d, %s", dia.dia(), e.idExterno()).isEqualTo(dia.dia() % 2 == 0)));
	}

	private static List<EjercicioRutina> catalogo() {
		return List.of(ejercicio("sentadilla", Patron.SENTADILLA, "cuadriceps"),
				ejercicio("prensa", Patron.SENTADILLA, "cuadriceps"),
				ejercicio("curl", Patron.AISLAMIENTO_PIERNA, "isquiotibiales"),
				ejercicio("peso_muerto", Patron.BISAGRA, "isquiotibiales"),
				ejercicio("banca", Patron.EMPUJE_HORIZONTAL, "pecho"),
				ejercicio("militar", Patron.EMPUJE_VERTICAL, "deltoides_lateral"),
				ejercicio("remo", Patron.TRACCION_HORIZONTAL, "espalda_alta"),
				ejercicio("jalon", Patron.TRACCION_VERTICAL, "dorsal"));
	}

	private static EjercicioRutina ejercicio(String id, Patron patron, String musculo) {
		return new EjercicioRutina(
				new EjercicioCandidato(id, id, patron, Set.of(), false, false, Agarre.NINGUNO, false, id,
						RangoMovimiento.COMPLETO, "maquina", true, Set.of(musculo)),
				true, false, false, "Máquina", Map.of(musculo, EjercicioRutina.PESO_PRIMARIO));
	}
}
