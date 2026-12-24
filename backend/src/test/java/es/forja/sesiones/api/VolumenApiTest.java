package es.forja.sesiones.api;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

/** Series hechas por músculo y semana, separando el trabajo directo del indirecto. */
class VolumenApiTest extends SoporteSesiones {

	private static final String RUTA = "/api/v1/progreso/volumen";

	@Test
	void separaSeriesDirectasEIndirectasSinContarCalentamientos() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		guardarSesion(cliente, UUID.randomUUID(), sesion(null, Instant.now(), List.of(
				serie(UUID.randomUUID(), "Barbell_Squat", 0, "60", 8, 2),
				serie(UUID.randomUUID(), "Barbell_Squat", 1, "60", 8, 2),
				con(serie(UUID.randomUUID(), "Barbell_Squat", 2, "20", 8, 2), "calentamiento", true))))
				.andExpect(status().isOk());

		consultar(RUTA, cliente).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(8))
				.andExpect(jsonPath("$[7].musculos[?(@.musculo == 'cuadriceps')].directas").value(2))
				.andExpect(jsonPath("$[7].musculos[?(@.directas == 0)].indirectas").value(
						org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is(2))))
				.andExpect(jsonPath("$[0].musculos").isEmpty());
	}

	@Test
	void sinSesionesDaLasSemanasVacias() throws Exception {
		consultar(RUTA, cuentaConSesion("Pixel")).andExpect(status().isOk())
				.andExpect(jsonPath("$[7].musculos").isEmpty());
	}
}
