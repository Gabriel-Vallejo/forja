package es.forja.entreno.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import es.forja.sesiones.api.SoporteSesiones;
import tools.jackson.databind.JsonNode;

/** Plantillas adaptadas al material y a las limitaciones: solo salen las que se pueden ejecutar enteras. */
class PlantillasApiTest extends SoporteSesiones {

	private static final String RUTA = "/api/v1/planes/plantillas";
	private static final String GIMNASIO = "?material=barra&material=mancuerna&material=maquina&material=polea"
			+ "&material=peso_corporal";

	private JsonNode plantillas(Cliente cliente, String consulta) throws Exception {
		return json.readTree(mvc.perform(get(RUTA + consulta).header("Authorization", cliente.cabecera()))
				.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
	}

	private static List<String> codigos(JsonNode plantillas) {
		List<String> codigos = new ArrayList<>();
		plantillas.forEach(p -> codigos.add(p.get("codigo").asString()));
		return codigos;
	}

	private static int ejercicios(JsonNode plantilla) {
		int total = 0;
		for (JsonNode dia : plantilla.get("dias")) {
			total += dia.get("ejercicios").size();
		}
		return total;
	}

	@Test
	void conGimnasioSalenLasCuatroYSePuedenGuardarTalCual() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode lista = plantillas(cliente, GIMNASIO + "&minutos=90");

		assertThat(codigos(lista)).containsExactly("cuerpo_completo", "torso_pierna", "empuje_traccion_pierna",
				"fuerza_hipertrofia");
		for (JsonNode plantilla : lista) {
			enviarAutenticado("/api/v1/planes/manual", cliente, Map.of("dias", plantilla.get("dias")))
					.andExpect(status().isCreated());
		}
	}

	@Test
	void filtraPorDiasYRepiteEmpujeTraccionPiernaEnSeis() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		assertThat(codigos(plantillas(cliente, GIMNASIO + "&dias=4"))).containsExactly("torso_pierna",
				"fuerza_hipertrofia");
		JsonNode seis = plantillas(cliente, GIMNASIO + "&dias=6");
		assertThat(codigos(seis)).containsExactly("empuje_traccion_pierna");
		assertThat(seis.get(0).get("dias").size()).isEqualTo(6);
	}

	@Test
	void conMenosMinutosQuitaAccesorios() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode corta = plantillas(cliente, GIMNASIO + "&dias=4&minutos=30").get(0);
		JsonNode larga = plantillas(cliente, GIMNASIO + "&dias=4&minutos=90").get(0);

		assertThat(ejercicios(corta)).isLessThan(ejercicios(larga));
	}

	@Test
	void sinMaterialParaPiernaNoEnsenaNinguna() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		assertThat(plantillas(cliente, "?material=peso_corporal")).isEmpty();
	}

	@Test
	void conLimitacionesSoloUsaEjerciciosCompatibles() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));

		JsonNode lista = plantillas(cliente, GIMNASIO);

		assertThat(lista).isNotEmpty();
		assertThat(lista.toString()).doesNotContain("\"Barbell_Squat\"");
		enviarAutenticado("/api/v1/planes/manual", cliente, Map.of("dias", lista.get(0).get("dias")))
				.andExpect(status().isCreated());
	}

	@Test
	void unosDiasFueraDeRangoSeRechazan() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		mvc.perform(get(RUTA + "?dias=9").header("Authorization", cliente.cabecera()))
				.andExpect(status().isBadRequest());
	}
}
