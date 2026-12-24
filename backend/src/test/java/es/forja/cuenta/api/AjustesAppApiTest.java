package es.forja.cuenta.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** Unidades, tema, descanso, días preferidos y avisos: una fila por usuario, sin consentimiento. */
class AjustesAppApiTest extends ApiCuentaSoporte {

	private static final String RUTA = "/api/v1/perfil/ajustes-app";

	private static Map<String, Object> ajustes() {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("unidad", "lb");
		cuerpo.put("tema", "claro");
		cuerpo.put("descansoSegundos", 150);
		cuerpo.put("diasPreferidos", List.of(5, 1, 3));
		cuerpo.put("avisoEntreno", true);
		cuerpo.put("horaAvisoEntreno", "18:30");
		cuerpo.put("avisoDescanso", false);
		cuerpo.put("avisoSincronizacion", false);
		return cuerpo;
	}

	private ResultActions guardar(Cliente cliente, Object cuerpo) throws Exception {
		return mvc.perform(put(RUTA).header("Authorization", cliente.cabecera()).contentType(MediaType.APPLICATION_JSON)
				.content(json.writeValueAsString(cuerpo)));
	}

	@Test
	void sinGuardarNadaDevuelveLosValoresPorDefecto() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		consultar(RUTA, cliente).andExpect(status().isOk()).andExpect(jsonPath("$.unidad").value("kg"))
				.andExpect(jsonPath("$.tema").value("oscuro")).andExpect(jsonPath("$.descansoSegundos").doesNotExist())
				.andExpect(jsonPath("$.diasPreferidos").isEmpty()).andExpect(jsonPath("$.avisoEntreno").value(false))
				.andExpect(jsonPath("$.avisoDescanso").value(true))
				.andExpect(jsonPath("$.avisoSincronizacion").value(true));
	}

	@Test
	void guardaYVuelveALeerConLosDiasOrdenados() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		guardar(cliente, ajustes()).andExpect(status().isOk());

		consultar(RUTA, cliente).andExpect(jsonPath("$.unidad").value("lb")).andExpect(jsonPath("$.tema").value("claro"))
				.andExpect(jsonPath("$.descansoSegundos").value(150)).andExpect(jsonPath("$.diasPreferidos[0]").value(1))
				.andExpect(jsonPath("$.diasPreferidos[2]").value(5))
				.andExpect(jsonPath("$.horaAvisoEntreno").value("18:30"))
				.andExpect(jsonPath("$.avisoDescanso").value(false));

		Map<String, Object> otros = ajustes();
		otros.put("diasPreferidos", List.of());
		otros.put("descansoSegundos", null);
		guardar(cliente, otros).andExpect(status().isOk());
		consultar(RUTA, cliente).andExpect(jsonPath("$.diasPreferidos").isEmpty())
				.andExpect(jsonPath("$.descansoSegundos").doesNotExist());
	}

	@Test
	void rechazaValoresFueraDeRango() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		for (Map.Entry<String, Object> malo : List.of(Map.<String, Object>entry("unidad", "stone"),
				Map.<String, Object>entry("tema", "azul"), Map.<String, Object>entry("descansoSegundos", 5),
				Map.<String, Object>entry("descansoSegundos", 601),
				Map.<String, Object>entry("diasPreferidos", List.of(8)),
				Map.<String, Object>entry("diasPreferidos", List.of(1, 1)),
				Map.<String, Object>entry("horaAvisoEntreno", "24:00"))) {
			Map<String, Object> cuerpo = ajustes();
			cuerpo.put(malo.getKey(), malo.getValue());
			guardar(cliente, cuerpo).andExpect(status().isBadRequest());
		}
	}

	@Test
	void cadaUsuarioVeSoloLoSuyoYSinSesionNoHayAcceso() throws Exception {
		Cliente uno = cuentaConSesion("Pixel");
		Cliente otro = cuentaConSesion("Pixel");

		guardar(uno, ajustes()).andExpect(status().isOk());

		consultar(RUTA, otro).andExpect(jsonPath("$.unidad").value("kg"));
		mvc.perform(get(RUTA)).andExpect(status().isUnauthorized());
	}
}
