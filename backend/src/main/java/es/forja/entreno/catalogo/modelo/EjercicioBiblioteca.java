package es.forja.entreno.catalogo.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * Un ejercicio como lo enseña la biblioteca: códigos del catálogo, músculos por rol y procedencia.
 * {@code nombre}: en español; {@code nombreOriginal}: el de la fuente, para poder buscar por los dos.
 * {@code planificable}: puede entrar en un plan (generado o manual); los demás solo en un entreno libre.
 * {@code instrucciones}: pasos de «cómo se hace», redactados por Forja y sin revisar por un entrenador; vacía si no hay.
 * La procedencia ({@code fuente}, {@code licencia}) es la de la ficha, no la de este texto.
 */
public record EjercicioBiblioteca(String idExterno, String nombre, String nombreOriginal, String patron, @Nullable String mecanica,
		String nivel, String categoria, String lateralidad, List<String> material, List<String> musculosPrimarios,
		List<String> musculosSecundarios, List<String> regiones, @Nullable String familia, boolean revisado,
		boolean planificable,
		String fuente, String licencia, @Nullable String autor,
		List<String> instrucciones) {
}
