package es.forja.dieta.servicio;

import java.util.Arrays;
import java.util.Map;

import es.forja.dieta.modelo.Actividad.Categoria;
import es.forja.dieta.modelo.DatosObjetivos;
import es.forja.dieta.modelo.ObjetivosDieta;
import es.forja.entreno.perfil.modelo.Sexo;

/**
 * Gasto diario por las ecuaciones de NASEM 2023 (tabla 5-5), reposo por Mifflin-St Jeor (1990) y proteína por kilo (Morton 2018); las citas, en {@code docs/referencias.md}.
 * Las dos solo se ajustaron para hombres y mujeres: sin esa respuesta se usa la media (nivel P).
 */
public final class CalculoObjetivos {

	public static final double PROTEINA_POR_KILO = 1.6;

	private static final double POR_KILO = 10;
	private static final double POR_CENTIMETRO = 6.25;
	private static final double POR_ANIO = 5;
	private static final double CONSTANTE_HOMBRE = 5;
	private static final double CONSTANTE_MUJER = -161;

	/** Error típico (RMSE) de las ecuaciones de NASEM, en kcal. */
	private static final double ERROR_HOMBRE = 339;
	private static final double ERROR_MUJER = 246;

	private record Ecuacion(double constante, double edad, double altura, double peso) {
	}

	private static final Map<Categoria, Ecuacion> NASEM_HOMBRE = Map.of(
			Categoria.INACTIVO, new Ecuacion(753.07, 10.83, 6.50, 14.10),
			Categoria.POCO_ACTIVO, new Ecuacion(581.47, 10.83, 8.30, 14.94),
			Categoria.ACTIVO, new Ecuacion(1004.82, 10.83, 6.52, 15.91),
			Categoria.MUY_ACTIVO, new Ecuacion(-517.88, 10.83, 15.61, 19.11));
	private static final Map<Categoria, Ecuacion> NASEM_MUJER = Map.of(
			Categoria.INACTIVO, new Ecuacion(584.90, 7.01, 5.72, 11.71),
			Categoria.POCO_ACTIVO, new Ecuacion(575.77, 7.01, 6.60, 12.14),
			Categoria.ACTIVO, new Ecuacion(710.25, 7.01, 6.54, 12.34),
			Categoria.MUY_ACTIVO, new Ecuacion(511.83, 7.01, 9.07, 12.56));

	private CalculoObjetivos() {
	}

	public static ObjetivosDieta calcular(DatosObjetivos datos) {
		double reposo = POR_KILO * datos.pesoKg() + POR_CENTIMETRO * datos.alturaCm() - POR_ANIO * datos.edad()
				+ constante(Sexo.desdeCodigo(datos.sexo()));
		double porKilo = datos.proteinaPorKilo() == null ? PROTEINA_POR_KILO : datos.proteinaPorKilo();
		Sexo sexo = Sexo.desdeCodigo(datos.sexo());
		double gasto = gasto(sexo, datos);
		double margen = switch (sexo) {
			case HOMBRE -> ERROR_HOMBRE;
			case MUJER -> ERROR_MUJER;
			case NO_INDICA -> (ERROR_HOMBRE + ERROR_MUJER) / 2;
		};
		return new ObjetivosDieta((int) Math.round(reposo), (int) Math.round(gasto),
				(int) Math.round(gasto - margen), (int) Math.round(gasto + margen),
				(int) Math.round(porKilo * datos.pesoKg()), porKilo);
	}

	private static double gasto(Sexo sexo, DatosObjetivos datos) {
		return switch (sexo) {
			case HOMBRE -> aplicar(NASEM_HOMBRE, datos);
			case MUJER -> aplicar(NASEM_MUJER, datos);
			case NO_INDICA -> (aplicar(NASEM_HOMBRE, datos) + aplicar(NASEM_MUJER, datos)) / 2;
		};
	}

	private static double aplicar(Map<Categoria, Ecuacion> ecuaciones, DatosObjetivos datos) {
		// En tallas muy bajas, una categoría puede dar menos que la anterior: cada una da como mínimo lo de las de abajo.
		return Arrays.stream(Categoria.values())
				.filter(c -> c.compareTo(datos.actividad().categoria()) <= 0)
				.map(ecuaciones::get)
				.mapToDouble(e -> e.constante() - e.edad() * datos.edad() + e.altura() * datos.alturaCm()
						+ e.peso() * datos.pesoKg())
				.max()
				.orElseThrow();
	}

	private static double constante(Sexo sexo) {
		return switch (sexo) {
			case HOMBRE -> CONSTANTE_HOMBRE;
			case MUJER -> CONSTANTE_MUJER;
			case NO_INDICA -> (CONSTANTE_HOMBRE + CONSTANTE_MUJER) / 2;
		};
	}
}
