package es.forja.dieta.modelo;

import java.util.List;

/**
 * La cesta semanal más barata, o por qué no la hay.
 *
 * @param motivo {@code null} si es posible
 */
public record Cesta(boolean posible, List<Linea> lineas, int costeCentimos, double proteinaPorDia,
		double carbohidratosPorDia, double kcalPorDia, String motivo) {

	public record Linea(String id, String nombre, int envases, int costeCentimos) {
	}

	public static Cesta imposible(String motivo) {
		return new Cesta(false, List.of(), 0, 0, 0, 0, motivo);
	}
}
