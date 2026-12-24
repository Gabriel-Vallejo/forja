package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import es.forja.comun.api.ErrorNegocio;
import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;

/** El tipo de rutina que elige la persona se cumple en todos los días. */
class GeneradorTipoTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	// Por día, las letras de los ejercicios que admite: el id empieza por su zona.
	@ParameterizedTest
	@CsvSource({ "TORSO_PIERNA,4,torso|pierna", "TORSO_PIERNA,3,torso|pierna", "ANTERIOR_POSTERIOR,4,ant|post",
			"EMPUJE_TIRON_PIERNA,3,emp|tir|pierna", "EMPUJE_TIRON_PIERNA,5,emp|tir|pierna" })
	void cadaDiaRespetaElTipoElegido(TipoRutina tipo, int dias, String ciclo) {
		PlanRutina plan = generar(tipo, dias, catalogo());

		String[] bloques = ciclo.split("\\|");
		assertThat(plan.tipo()).isEqualTo(tipo);
		assertThat(plan.dias()).hasSize(dias).allSatisfy(dia -> assertThat(dia.ejercicios()).isNotEmpty()
				.allSatisfy(e -> assertThat(e.idExterno().split("_")).as("día %d, %s", dia.dia(), e.idExterno())
						.contains(bloques[(dia.dia() - 1) % bloques.length])));
	}

	@Test
	void fullBodyTocaArribaYAbajoCadaDia() {
		PlanRutina plan = generar(TipoRutina.FULL_BODY, 4, catalogo());

		assertThat(plan.dias()).allSatisfy(dia -> {
			assertThat(dia.ejercicios()).anyMatch(e -> e.idExterno().contains("_pierna"));
			assertThat(dia.ejercicios()).anyMatch(e -> e.idExterno().contains("_torso"));
		});
	}

	@Test
	void sinDiasSuficientesLoDiceYOfreceLosQueCaben() {
		assertThatThrownBy(() -> generar(TipoRutina.EMPUJE_TIRON_PIERNA, 2, catalogo()))
				.isInstanceOf(ErrorNegocio.class).hasMessageContaining("al menos 3 días")
				.hasMessageContaining("Torso y pierna");
	}

	@Test
	void sinEjerciciosParaUnBloqueLoDice() {
		var sinTiron = catalogo().stream().filter(e -> !Patron.TRACCIONES.contains(e.patron())).toList();

		assertThatThrownBy(() -> generar(TipoRutina.EMPUJE_TIRON_PIERNA, 3, sinTiron))
				.isInstanceOf(ErrorNegocio.class).hasMessageContaining("tirón");
	}

	@Test
	void elTipoHeredadoSeConservaMientrasQuepaYSiNoDecideForjaYLoDice() {
		var entrada = new EntradaRutina(4, 45, Set.of("maquina"), Set.of(), List.of(), 1, List.of());
		var catalogoDePrueba = new CatalogoRutina(catalogo(), Map.of());

		assertThat(GENERADOR.generar(catalogoDePrueba, entrada, TipoRutina.TORSO_PIERNA).tipo())
				.isEqualTo(TipoRutina.TORSO_PIERNA);
		var dosDias = new EntradaRutina(2, 45, Set.of("maquina"), Set.of(), List.of(), 1, List.of());
		PlanRutina plan = GENERADOR.generar(catalogoDePrueba, dosDias, TipoRutina.EMPUJE_TIRON_PIERNA);
		assertThat(plan.tipo()).isEqualTo(TipoRutina.AUTO);
		assertThat(plan.notas()).anyMatch(n -> n.contains("Empuje, tirón y pierna") && n.contains("al menos 3 días"));
	}

	@Test
	void losAvisosNombranElTipoElegido() {
		assertThat(Textos.holguraVolumen(TipoRutina.TORSO_PIERNA, 4, 60, 10, "Pecho", 8))
				.startsWith("Con «Torso y pierna», 4 días y 60 min no llegas");
		assertThat(Textos.holguraVolumen(TipoRutina.AUTO, 4, 60, 10, "Pecho", 8)).startsWith("Con 4 días y 60 min");
		assertThat(Textos.minimoRebajado(TipoRutina.FULL_BODY, 4, 70)).startsWith("Con «Full body», tu material");
		assertThat(Textos.enfoque(TipoRutina.TORSO_PIERNA, "Bíceps", 14, 14)).contains("Con «Torso y pierna», tus días");
		assertThat(Textos.basicoNoCabe(TipoRutina.TORSO_PIERNA, "bisagra", 4, 60))
				.contains("con «Torso y pierna», 4 días");
	}

	private static PlanRutina generar(TipoRutina tipo, int dias, List<EjercicioRutina> ejercicios) {
		return GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()),
				new EntradaRutina(dias, 45, Set.of("maquina"), Set.of(), List.of(), 1, List.of()).conTipo(tipo));
	}

	private static List<EjercicioRutina> catalogo() {
		return List.of(ejercicio("sentadilla_pierna_ant", Patron.SENTADILLA, "cuadriceps"),
				ejercicio("prensa_pierna_ant", Patron.SENTADILLA, "cuadriceps"),
				ejercicio("extension_pierna_ant", Patron.AISLAMIENTO_PIERNA, "cuadriceps"),
				ejercicio("curl_pierna_post", Patron.AISLAMIENTO_PIERNA, "isquiotibiales"),
				ejercicio("rumano_pierna_post", Patron.BISAGRA, "isquiotibiales"),
				ejercicio("puente_pierna_post", Patron.BISAGRA, "gluteos"),
				ejercicio("banca_torso_emp_ant", Patron.EMPUJE_HORIZONTAL, "pecho"),
				ejercicio("militar_torso_emp_ant", Patron.EMPUJE_VERTICAL, "deltoides_anterior"),
				ejercicio("triceps_torso_emp_ant", Patron.AISLAMIENTO_BRAZO, "triceps"),
				ejercicio("remo_torso_tir_post", Patron.TRACCION_HORIZONTAL, "espalda_media"),
				ejercicio("jalon_torso_tir_post", Patron.TRACCION_VERTICAL, "dorsales"),
				ejercicio("biceps_torso_tir_post", Patron.AISLAMIENTO_BRAZO, "biceps"));
	}

	private static EjercicioRutina ejercicio(String id, Patron patron, String musculo) {
		return new EjercicioRutina(
				new EjercicioCandidato(id, id, patron, Set.of(), false, false, Agarre.NINGUNO, false, id,
						RangoMovimiento.COMPLETO, "maquina", true, Set.of(musculo)),
				true, patron != Patron.AISLAMIENTO_BRAZO && patron != Patron.AISLAMIENTO_PIERNA, false, "Máquina",
				Map.of(musculo, EjercicioRutina.PESO_PRIMARIO));
	}
}
