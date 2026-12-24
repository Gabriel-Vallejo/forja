package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextosEnfoqueTest {

	@Test
	void siGanaSeriesDiceCuantas() {
		assertThat(Textos.enfoque("Bíceps", 16, 14))
				.isEqualTo("Enfoque en bíceps: 16 series por semana (sin enfocar, 14).");
	}

	@Test
	void siNoGanaNingunaDiceQueNoCabeMas() {
		assertThat(Textos.enfoque("Bíceps", 14, 14)).isEqualTo("Enfoque en bíceps: 14 series por semana. "
				+ "Con tus días, tu tiempo y tu material no hemos encontrado cómo añadir más.");
	}
}
