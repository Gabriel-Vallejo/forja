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
import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.TipoRestriccion;

/**
 * Peso muerto y bisagra con carga se limitan en conjunto, sin tirones el curl no sustituye a la espalda a diario y
 * con carga disponible no se eligen flexiones.
 */
class BasicosPesadosTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Test
	void elPesoMuertoVaComoMuchoDosDiasNoSeguidosYUnaVezAlDia() {
		List<EjercicioRutina> ejercicios = List.of(pesoMuerto("convencional"), pesoMuerto("sumo"),
				pesoMuerto("hexagonal"),
				ejercicio("press", Patron.EMPUJE_HORIZONTAL, "press_horizontal", "pecho", "maquina", false),
				ejercicio("remo", Patron.TRACCION_HORIZONTAL, "remo", "espalda_alta", "maquina", false));

		PlanRutina plan = generar(ejercicios, 4);

		List<Long> porDia = plan.dias().stream()
				.map(d -> d.ejercicios().stream().filter(e -> e.idExterno().startsWith("muerto_")).count()).toList();
		assertThat(porDia).allMatch(n -> n <= 1);
		assertThat(porDia.stream().filter(n -> n > 0).count()).isLessThanOrEqualTo(2);
		for (int d = 0; d + 1 < porDia.size(); d++) {
			assertThat(porDia.get(d) + porDia.get(d + 1)).isLessThanOrEqualTo(1);
		}
	}

	@Test
	void conPressConCargaNoEligeFlexiones() {
		PlanRutina plan = generar(List.of(
				ejercicio("Pushups", Patron.EMPUJE_HORIZONTAL, "press_horizontal", "pecho", "peso_corporal", false),
				ejercicio("x_banca", Patron.EMPUJE_HORIZONTAL, "press_horizontal", "pecho", "maquina", false),
				ejercicio("y_maquina", Patron.EMPUJE_HORIZONTAL, "press_maquina", "pecho", "maquina", false)), 3);

		assertThat(plan.dias()).flatExtracting(PlanRutina.DiaPlan::ejercicios).extracting(e -> e.idExterno())
				.contains("x_banca").doesNotContain("Pushups");
	}

	@Test
	void laBisagraConCargaSeLimitaEnConjuntoAunqueSeanFamiliasDistintas() {
		PlanRutina plan = generar(List.of(pesoMuerto("sumo"),
				ejercicio("muerto_rumano", Patron.BISAGRA, "peso_muerto_rumano", "isquiotibiales", "maquina", true),
				ejercicio("curl_femoral", Patron.AISLAMIENTO_PIERNA, "curl_femoral", "isquiotibiales", "maquina",
						false),
				ejercicio("press", Patron.EMPUJE_HORIZONTAL, "press_horizontal", "pecho", "maquina", false)), 4);

		List<Long> porDia = plan.dias().stream()
				.map(d -> d.ejercicios().stream().filter(e -> e.idExterno().startsWith("muerto_")).count()).toList();
		assertThat(porDia).allMatch(n -> n <= 1);
		assertThat(porDia.stream().filter(n -> n > 0).count()).isLessThanOrEqualTo(2);
	}

	@Test
	void sinNingunTironElCurlNoVaCasiADiarioYElPlanLoDice() {
		List<EjercicioRutina> ejercicios = List.of(
				ejercicio("curl_a", Patron.AISLAMIENTO_BRAZO, "curl_biceps", "biceps", "maquina", false),
				ejercicio("curl_b", Patron.AISLAMIENTO_BRAZO, "curl_biceps", "biceps", "maquina", false),
				ejercicio("press", Patron.EMPUJE_HORIZONTAL, "press_horizontal", "pecho", "maquina", false),
				ejercicio("extension", Patron.AISLAMIENTO_PIERNA, "extension", "cuadriceps", "maquina", false),
				ejercicio("remo", Patron.TRACCION_HORIZONTAL, "remo", "espalda_media", "maquina", false));
		Restriccion sinRemo = new Restriccion(null, Lado.values()[0], Patron.TRACCION_HORIZONTAL,
				TipoRestriccion.EVITAR, null, Estado.ACTUAL, Origen.USUARIO, null);

		PlanRutina plan = GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()), new EntradaRutina(4, 60,
				Set.of("maquina"), Set.of(), List.of(), 1, List.of(sinRemo)));

		assertThat(plan.dias().stream()
				.filter(d -> d.ejercicios().stream().anyMatch(e -> e.idExterno().startsWith("curl_"))).count())
				.isLessThanOrEqualTo(2);
		assertThat(plan.notas()).contains(Textos.SIN_TIRON);
	}

	private static EjercicioRutina pesoMuerto(String variante) {
		return ejercicio("muerto_" + variante, Patron.BISAGRA, "peso_muerto", "gluteos", "maquina", true);
	}

	private static EjercicioRutina ejercicio(String id, Patron patron, String familia, String musculo,
			String implemento, boolean cargaAxial) {
		return new EjercicioRutina(
				new EjercicioCandidato(id, id, patron, Set.of(), cargaAxial, false, Agarre.NINGUNO, false, familia,
						RangoMovimiento.COMPLETO, implemento, true, Set.of(musculo)),
				true, cargaAxial, false, "Máquina", Map.of(musculo, EjercicioRutina.PESO_PRIMARIO));
	}

	private static PlanRutina generar(List<EjercicioRutina> ejercicios, int dias) {
		return GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()),
				new EntradaRutina(dias, 60, Set.of("maquina", "peso_corporal"), Set.of(), List.of(), 1, List.of()));
	}
}
