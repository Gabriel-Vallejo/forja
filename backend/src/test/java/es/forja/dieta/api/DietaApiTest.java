package es.forja.dieta.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.cuenta.api.ApiCuentaSoporte;

/** Objetivos y cesta: sin estado, solo para cuentas con sesión. */
class DietaApiTest extends ApiCuentaSoporte {

	private static final String OBJETIVOS = "/api/v1/dieta/objetivos";
	private static final String CESTA = "/api/v1/dieta/cesta/optimizar";

	private static Map<String, Object> pollo() {
		return Map.of("id", "pollo", "nombre", "Pechuga", "precioCentimos", 300, "gramosEnvase", 500,
				"proteinaPor100g", 23, "carbohidratosPor100g", 0, "kcalPor100g", 110, "maximoEnvases", 14);
	}

	private ResultActions enviar(String ruta, Cliente cliente, Object cuerpo) throws Exception {
		return mvc.perform(post(ruta).header("Authorization", cliente.cabecera())
				.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(cuerpo)));
	}

	@Test
	void calculaLosObjetivos() throws Exception {
		enviar(OBJETIVOS, cuentaConSesion("Pixel"), Map.of("sexo", "hombre", "edad", 30, "alturaCm", 180, "pesoKg", 80,
				"actividad", "moderada")).andExpect(status().isOk()).andExpect(jsonPath("$.kcalDiarias").value(2759))
				.andExpect(jsonPath("$.proteinaGramos").value(128));
	}

	@Test
	void daLaCestaMasBarata() throws Exception {
		enviar(CESTA, cuentaConSesion("Pixel"),
				Map.of("productos", List.of(pollo()), "limites", Map.of("proteinaGramos", 100)))
				.andExpect(status().isOk()).andExpect(jsonPath("$.posible").value(true))
				.andExpect(jsonPath("$.lineas[0].envases").value(7)).andExpect(jsonPath("$.costeCentimos").value(2100));
	}

	@Test
	void rechazaMenoresYPeticionesFueraDeLimites() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		enviar(OBJETIVOS, cliente, Map.of("sexo", "mujer", "edad", 17, "alturaCm", 165, "pesoKg", 60, "actividad",
				"ligera")).andExpect(status().isBadRequest());
		enviar(CESTA, cliente, Map.of("productos", List.of(), "limites", Map.of("proteinaGramos", 100)))
				.andExpect(status().isBadRequest());
		enviar(CESTA, cliente, Map.of("productos", Collections.nCopies(101, pollo()), "limites",
				Map.of("proteinaGramos", 100))).andExpect(status().isBadRequest());
	}

	@Test
	void sinSesionNoHayDieta() throws Exception {
		mvc.perform(post(OBJETIVOS).contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isUnauthorized());
	}
}
