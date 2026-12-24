package es.forja.entreno.plan.modelo;

import java.util.List;

/**
 * Una plantilla ya adaptada a un material y unas limitaciones. Sus días tienen la forma que acepta
 * {@code POST /planes/manual}. El reparto y las series son heurísticas de entrenadores, no ciencia.
 */
public record Plantilla(String codigo, String nombre, String descripcion, List<Dia> dias) {

	/** @param segundos duración estimada */
	public record Dia(int dia, String nombre, int segundos, List<Ejercicio> ejercicios) {
	}

	public record Ejercicio(String idExterno, String nombre, int series, int repeticionesMin, int repeticionesMax,
			int rirObjetivo) {
	}
}
