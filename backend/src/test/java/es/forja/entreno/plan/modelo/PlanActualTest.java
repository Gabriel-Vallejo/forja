package es.forja.entreno.plan.modelo;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.json.JsonMapper;

class PlanActualTest {

	/** La app publicada admite que «segundos» falte, pero no que llegue nulo: se omite. */
	@Test
	void unDiaSinDuracionNoMandaElCampoSegundos() {
		String json = JsonMapper.builder().build()
				.writeValueAsString(new PlanActual.DiaEntreno(1, "TORSO", List.of(), null));

		assertThat(json).doesNotContain("segundos");
	}
}
