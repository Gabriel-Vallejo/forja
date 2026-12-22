package es.forja.dieta.servicio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import es.forja.dieta.modelo.Actividad;
import es.forja.dieta.modelo.DatosObjetivos;
import es.forja.dieta.modelo.ObjetivosDieta;

class CalculoObjetivosTest {

	// Mifflin-St Jeor: 10·80 + 6,25·180 − 5·30 + 5 = 1780 kcal (hombre); con −161, 1614 (mujer).
	@ParameterizedTest
	@CsvSource({ "hombre,1780", "mujer,1614" })
	void metabolismoEnReposoSegunMifflinStJeor(String sexo, int esperado) {
		ObjetivosDieta o = CalculoObjetivos.calcular(new DatosObjetivos(sexo, 30, 180, 80, Actividad.SEDENTARIO, null));

		assertThat(o.kcalReposo()).isEqualTo(esperado);
	}

	@Test
	void elGastoDiarioMultiplicaPorElFactorDeActividad() {
		ObjetivosDieta o = CalculoObjetivos
				.calcular(new DatosObjetivos("hombre", 30, 180, 80, Actividad.MODERADA, null));

		assertThat(o.kcalDiarias()).isEqualTo(2759); // 1780 × 1,55
	}

	@Test
	void laProteinaPorDefectoEs16PorKilo() {
		ObjetivosDieta o = CalculoObjetivos
				.calcular(new DatosObjetivos("hombre", 30, 180, 80, Actividad.MODERADA, null));

		assertThat(o.proteinaGramos()).isEqualTo(128);
		assertThat(o.proteinaPorKilo()).isEqualTo(1.6);
	}

	@Test
	void laProteinaSePuedeSubirHasta22() {
		ObjetivosDieta o = CalculoObjetivos
				.calcular(new DatosObjetivos("mujer", 30, 165, 60, Actividad.LIGERA, 2.2));

		assertThat(o.proteinaGramos()).isEqualTo(132);
	}
}
