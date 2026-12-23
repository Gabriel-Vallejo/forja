package es.forja.entreno.catalogo.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

/** Un ejercicio como lo enseña la biblioteca: códigos del catálogo, músculos por rol y procedencia. */
public record EjercicioBiblioteca(String idExterno, String nombre, String patron, @Nullable String mecanica,
		String nivel, String categoria, String lateralidad, List<String> material, List<String> musculosPrimarios,
		List<String> musculosSecundarios, List<String> regiones, @Nullable String familia, boolean revisado,
		String fuente, String licencia, @Nullable String autor) {
}
