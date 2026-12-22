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

	// NASEM 2023, hombre «poco activo» (moderada): 581,47 − 10,83·30 + 8,30·180 + 14,94·80 = 2945,8.
	@Test
	void elGastoDiarioSaleDeNasemConSuMargenDeError() {
		ObjetivosDieta o = CalculoObjetivos
				.calcular(new DatosObjetivos("hombre", 30, 180, 80, Actividad.MODERADA, null));

		assertThat(o.kcalDiarias()).isEqualTo(2946);
		assertThat(o.kcalMinimas()).isEqualTo(2607);
		assertThat(o.kcalMaximas()).isEqualTo(3285);
	}

	@Test
	void sedentariaYLigeraCaenEnLaMismaCategoriaDeNasem() {
		var sedentaria = CalculoObjetivos.calcular(new DatosObjetivos("mujer", 30, 165, 60, Actividad.SEDENTARIO, null));
		var ligera = CalculoObjetivos.calcular(new DatosObjetivos("mujer", 30, 165, 60, Actividad.LIGERA, null));

		assertThat(sedentaria.kcalDiarias()).isEqualTo(2021).isEqualTo(ligera.kcalDiarias());
	}

	// A 120 cm, la ecuación de «muy activo» da menos que la de «activo»: moverse más no puede bajar el gasto.
	@Test
	void masActividadNuncaDaMenosGasto() {
		var alta = CalculoObjetivos.calcular(new DatosObjetivos("hombre", 18, 120, 36, Actividad.ALTA, null));
		var muyAlta = CalculoObjetivos.calcular(new DatosObjetivos("hombre", 18, 120, 36, Actividad.MUY_ALTA, null));

		assertThat(muyAlta.kcalDiarias()).isEqualTo(alta.kcalDiarias());
	}

	@Test
	void sinSexoDeclaradoUsaLaMediaDeLasDosEcuaciones() {
		int hombre = CalculoObjetivos.calcular(new DatosObjetivos("hombre", 30, 180, 80, Actividad.ALTA, null)).kcalDiarias();
		int mujer = CalculoObjetivos.calcular(new DatosObjetivos("mujer", 30, 180, 80, Actividad.ALTA, null)).kcalDiarias();
		int sinDato = CalculoObjetivos.calcular(new DatosObjetivos("no_indica", 30, 180, 80, Actividad.ALTA, null)).kcalDiarias();

		assertThat(sinDato).isBetween((hombre + mujer) / 2, (hombre + mujer) / 2 + 1);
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
