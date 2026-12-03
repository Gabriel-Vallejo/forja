package es.forja.trabajos.modelo;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/** Qué hace el worker GPU con un trabajo (ADR 0010 §5.2). El LLM propone; nunca decide. */
public enum TipoTrabajo {
	TRANSCRIBIR_LIMITACIONES, EXPLICAR_EJERCICIO;

	public String codigo() {
		return name().toLowerCase(Locale.ROOT);
	}

	public static Optional<TipoTrabajo> desdeCodigo(String codigo) {
		return Arrays.stream(values()).filter(t -> t.codigo().equals(codigo)).findFirst();
	}
}
