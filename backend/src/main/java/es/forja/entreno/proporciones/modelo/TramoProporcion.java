package es.forja.entreno.proporciones.modelo;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/** Tramo de una proporción; los cortes son propuesta propia sin validar (ADR 0010 §4.3, nivel P). */
public enum TramoProporcion {
	CORTO, MEDIO, LARGO;

	public String codigo() {
		return name().toLowerCase(Locale.ROOT);
	}

	public static Optional<TramoProporcion> desdeCodigo(String codigo) {
		return Arrays.stream(values()).filter(t -> t.codigo().equals(codigo)).findFirst();
	}
}
