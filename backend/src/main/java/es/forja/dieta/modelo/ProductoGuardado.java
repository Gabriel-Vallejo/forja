package es.forja.dieta.modelo;

import java.time.Instant;
import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * Un producto del usuario con su historial de precios.
 *
 * @param precios del más reciente al más antiguo; nunca vacío
 */
public record ProductoGuardado(long id, String nombre, @Nullable String codigoBarras, int gramosEnvase,
		double proteinaPor100g, double carbohidratosPor100g, double kcalPor100g, int maximoEnvases,
		List<Precio> precios) {

	/** {@code fuente}: de momento solo {@code usuario}. */
	public record Precio(int centimos, @Nullable String cadena, String fuente, Instant fecha) {
	}

	public ProductoCesta aCesta() {
		return new ProductoCesta(Long.toString(id), nombre, precios.getFirst().centimos(), gramosEnvase,
				proteinaPor100g, carbohidratosPor100g, kcalPor100g, maximoEnvases);
	}
}
