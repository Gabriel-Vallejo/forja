package es.forja.entreno.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.sesiones.api.SoporteSesiones;
import tools.jackson.databind.JsonNode;

/** Plan armado a mano: se guarda como una versión más, avisa de problemas y respeta tus limitaciones. */
class PlanManualApiTest extends SoporteSesiones {

	private static final String RUTA = "/api/v1/planes/manual";

	private static Map<String, Object> ejercicio(String id, int series, int min, int max) {
		return Map.of("idExterno", id, "series", series, "repeticionesMin", min, "repeticionesMax", max, "rirObjetivo", 2);
	}

	private static Map<String, Object> plan(Object... dias) {
		return Map.of("dias", List.of(dias));
	}

	private static Map<String, Object> dia(int dia, Object... ejercicios) {
		return Map.of("dia", dia, "ejercicios", List.of(ejercicios));
	}

	private ResultActions guardar(Cliente cliente, Object cuerpo) throws Exception {
		return enviarAutenticado(RUTA, cliente, cuerpo);
	}

	@Test
	void guardaElPlanTalCualYPasaASerElActual() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		guardar(cliente, plan(dia(1, ejercicio("Barbell_Squat", 4, 5, 8)), dia(2, ejercicio("Barbell_Squat", 2, 8, 12))))
				.andExpect(status().isCreated());

		JsonNode actual = planActual(cliente);
		assertThat(actual.get("estado").asString()).isEqualTo("manual");
		assertThat(actual.get("dias").size()).isEqualTo(2);
		JsonNode primero = actual.get("dias").get(0);
		assertThat(primero.get("segundos").asInt()).isPositive();
		assertThat(primero.get("ejercicios").get(0).get("series").asInt()).isEqualTo(4);
		assertThat(primero.get("ejercicios").get(0).get("repeticionesMin").asInt()).isEqualTo(5);
		assertThat(primero.get("ejercicios").get(0).get("repeticionesMax").asInt()).isEqualTo(8);
	}

	@Test
	void avisaDelExcesoDeVolumenSinBloquear() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode respuesta = json.readTree(guardar(cliente,
				plan(dia(1, ejercicio("Barbell_Squat", 10, 5, 8)), dia(2, ejercicio("Barbell_Squat", 10, 5, 8)),
						dia(3, ejercicio("Barbell_Squat", 10, 5, 8))))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());

		assertThat(respuesta.get("uuid").asString()).isNotBlank();
		assertThat(respuesta.get("avisos").toString()).contains("Cuádriceps");
	}

	@Test
	void unPlanGeneradoTambienTraeLaDuracionDeCadaDia() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		generarPlan(cliente);

		planActual(cliente).get("dias").forEach(d -> assertThat(d.get("segundos").asInt()).isPositive());
	}

	@Test
	void losAjustesAutomaticosNoPisanUnPlanManual() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		guardar(cliente, plan(dia(1, ejercicio("Barbell_Squat", 3, 5, 8)))).andExpect(status().isCreated());

		enviarAutenticado("/api/v1/planes/actual/ajustes/vista-previa", cliente, Map.of("tipo", "variedad"))
				.andExpect(status().isConflict());
	}

	@Test
	void rechazaLoQueTusLimitacionesNoPermiten() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));

		guardar(cliente, plan(dia(1, ejercicio("Barbell_Squat", 3, 5, 8))))
				.andExpect(status().isUnprocessableContent());
	}

	@Test
	void rechazaDatosQueNoTienenSentido() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		guardar(cliente, plan()).andExpect(status().isBadRequest());
		guardar(cliente, plan(dia(1))).andExpect(status().isBadRequest());
		guardar(cliente, plan(dia(8, ejercicio("Barbell_Squat", 3, 5, 8)))).andExpect(status().isBadRequest());
		guardar(cliente, plan(dia(1, ejercicio("Barbell_Squat", 3, 9, 8)))).andExpect(status().isBadRequest());
		guardar(cliente, plan(dia(1, ejercicio("Barbell_Squat", 3, 5, 8)), dia(1, ejercicio("Barbell_Squat", 3, 5, 8))))
				.andExpect(status().isBadRequest());
		guardar(cliente, plan(dia(1, ejercicio("No_Existe_" + UUID.randomUUID(), 3, 5, 8))))
				.andExpect(status().isUnprocessableContent());
	}
}
