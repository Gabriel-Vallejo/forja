package es.forja.trabajos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;

import es.forja.sesiones.api.SoporteSesiones;

/** Sin tocar la configuración, «Explícamelo» está apagada: no se guarda ningún trabajo con las razones. */
class ExplicacionDesactivadaApiTest extends SoporteSesiones {

	@Test
	void porDefectoRespondeQueEstaDesactivadaYNoGuardaNada() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		generarPlan(cliente);
		String id = objetivos(planActual(cliente)).get(0).idExterno();
		long antes = contar("SELECT COUNT(*) FROM trabajo");

		enviarAutenticado(RUTA_PLAN_ACTUAL + "/ejercicios/1/" + id + "/explicacion", cliente, Map.of())
				.andExpect(status().isServiceUnavailable())
				.andExpect(jsonPath("$.detail").value("«Explícamelo» está desactivado."));

		assertThat(contar("SELECT COUNT(*) FROM trabajo")).isEqualTo(antes);
	}
}
