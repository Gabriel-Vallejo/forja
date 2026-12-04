package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import es.forja.comun.api.ErrorNegocio;

/** Si ni la última relajación encuentra plan en el límite, el usuario recibe un error que entiende, no un 500. */
class SinPlanEnElLimiteTest {

	@Test
	void sinTiempoParaNingunPlanEsUnErrorDeServicioNoDisponible() {
		var caso = CasosEstres.caso(1190);

		assertThatThrownBy(() -> new GeneradorRutina(ConfiguracionDePrueba.conTiempo(0.000001, 0.000001))
				.generar(caso.catalogo(), caso.entrada())).isInstanceOf(ErrorNegocio.class)
				.hasMessageContaining("No hemos podido armar tu plan");
	}
}
