package es.forja.dieta.servicio;

import es.forja.dieta.modelo.DatosObjetivos;
import es.forja.dieta.modelo.ObjetivosDieta;
import es.forja.entreno.perfil.modelo.Sexo;

/**
 * Energía por Mifflin-St Jeor (1990) y proteína por kilo (Morton 2018); las citas, en {@code docs/referencias.md}.
 * Mifflin solo se ajustó para hombres y mujeres: sin esa respuesta se usa la media de las dos constantes (nivel P).
 */
public final class CalculoObjetivos {

	public static final double PROTEINA_POR_KILO = 1.6;

	private static final double POR_KILO = 10;
	private static final double POR_CENTIMETRO = 6.25;
	private static final double POR_ANIO = 5;
	private static final double CONSTANTE_HOMBRE = 5;
	private static final double CONSTANTE_MUJER = -161;

	private CalculoObjetivos() {
	}

	public static ObjetivosDieta calcular(DatosObjetivos datos) {
		double reposo = POR_KILO * datos.pesoKg() + POR_CENTIMETRO * datos.alturaCm() - POR_ANIO * datos.edad()
				+ constante(Sexo.desdeCodigo(datos.sexo()));
		double porKilo = datos.proteinaPorKilo() == null ? PROTEINA_POR_KILO : datos.proteinaPorKilo();
		return new ObjetivosDieta((int) Math.round(reposo), (int) Math.round(reposo * datos.actividad().factor()),
				(int) Math.round(porKilo * datos.pesoKg()), porKilo);
	}

	private static double constante(Sexo sexo) {
		return switch (sexo) {
			case HOMBRE -> CONSTANTE_HOMBRE;
			case MUJER -> CONSTANTE_MUJER;
			case NO_INDICA -> (CONSTANTE_HOMBRE + CONSTANTE_MUJER) / 2;
		};
	}
}
