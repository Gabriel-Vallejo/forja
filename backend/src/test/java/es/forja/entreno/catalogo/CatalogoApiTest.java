package es.forja.entreno.catalogo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;

import es.forja.cuenta.api.ApiCuentaSoporte;
import tools.jackson.databind.JsonNode;

/** Biblioteca de ejercicios: el catálogo sembrado, tal cual, para buscar y filtrar en la app. */
class CatalogoApiTest extends ApiCuentaSoporte {

	private static final String RUTA = "/api/v1/catalogo/ejercicios";

	@Test
	void devuelveTodoElCatalogoConMusculosYProcedencia() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode lista = json.readTree(consultar(RUTA, cliente).andExpect(status().isOk()).andReturn().getResponse()
				.getContentAsString());

		assertThat(lista.size()).isEqualTo((int) contar("SELECT COUNT(*) FROM ejercicio"));
		for (JsonNode e : lista) {
			assertThat(e.get("idExterno").asString()).isNotBlank();
			assertThat(e.get("nombre").asString()).isNotBlank();
			assertThat(e.get("patron").asString()).isNotBlank();
			assertThat(e.get("material").isEmpty()).isFalse();
			assertThat(e.get("licencia").asString()).isNotBlank();
		}
		int primarios = 0;
		int secundarios = 0;
		for (JsonNode e : lista) {
			primarios += e.get("musculosPrimarios").size();
			secundarios += e.get("musculosSecundarios").size();
		}
		assertThat(primarios).isEqualTo((int) contar("SELECT COUNT(*) FROM ejercicio_musculo WHERE rol = ?",
				"primario"));
		assertThat(secundarios).isEqualTo((int) contar("SELECT COUNT(*) FROM ejercicio_musculo WHERE rol = ?",
				"secundario"));
	}

	@Test
	void sinSesionNoHayAcceso() throws Exception {
		mvc.perform(get(RUTA)).andExpect(status().isUnauthorized());
	}
}
