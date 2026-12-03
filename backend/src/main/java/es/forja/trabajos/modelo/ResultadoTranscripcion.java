package es.forja.trabajos.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * Resultado de {@code transcribir_limitaciones} (ADR 0010 §5.2), ya validado por el backend: códigos de los enums de
 * {@code es.forja.restricciones.modelo} en minúsculas y cada cita literal del texto. Es una propuesta: el usuario la
 * revisa y la confirma con {@code POST /api/v1/restricciones}.
 */
public record ResultadoTranscripcion(List<RestriccionPropuesta> restricciones, List<Ambiguedad> ambiguedades,
		boolean requiereRevision) {

	public ResultadoTranscripcion {
		restricciones = List.copyOf(restricciones);
		ambiguedades = List.copyOf(ambiguedades);
	}

	/** {@code region} o {@code patron} pueden ser nulos, nunca los dos. */
	public record RestriccionPropuesta(@Nullable String region, String lado, @Nullable String patron, String tipo,
			String estado, String origen, String cita) {
	}

	/** @param motivo {@code sin_zona}, {@code zona_no_confirmada}, {@code patron_no_confirmado}, {@code sin_tipo} u {@code origen_no_confirmado} */
	public record Ambiguedad(String cita, String motivo) {
	}
}
