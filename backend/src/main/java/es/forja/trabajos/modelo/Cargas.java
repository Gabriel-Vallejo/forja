package es.forja.trabajos.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

/** Lo que recibe el worker en {@code carga}, por tipo (ADR 0010 §5.2). Se guarda cifrado. */
public final class Cargas {

	private Cargas() {
	}

	/** @param texto el que escribió el usuario, de 1 a 2000 caracteres */
	public record CargaTranscripcion(String texto) {
	}

	/** @param hechos las razones del «por qué» de ese ejercicio, ya calculadas por las reglas */
	public record CargaExplicacion(String ejercicio, List<String> hechos, List<Referencia> referencias) {

		public CargaExplicacion {
			hechos = List.copyOf(hechos);
			referencias = List.copyOf(referencias);
		}
	}

	public record Referencia(String id, String cita, @Nullable String doi) {
	}
}
