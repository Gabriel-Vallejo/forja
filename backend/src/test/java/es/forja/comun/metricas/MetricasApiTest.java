package es.forja.comun.metricas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import es.forja.PruebaConMysql;

@PruebaConMysql
@AutoConfigureMockMvc
@TestPropertySource(properties = { "management.endpoints.web.exposure.include=health,prometheus",
		"management.prometheus.metrics.export.enabled=true" })
class MetricasApiTest {

	@Autowired
	private MockMvc mvc;

	@Test
	void siSeActivanPrometheusLeeLaLatenciaYLaLongitudDeLaCola() throws Exception {
		mvc.perform(get("/actuator/health")).andExpect(status().isOk());

		String texto = mvc.perform(get("/actuator/prometheus")).andExpect(status().isOk()).andReturn()
				.getResponse().getContentAsString();

		assertThat(texto).contains("forja_trabajos{", "estado=\"pendiente\"", "estado=\"en_curso\"");
	}
}
