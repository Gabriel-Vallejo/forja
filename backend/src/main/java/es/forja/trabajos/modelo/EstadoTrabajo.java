package es.forja.trabajos.modelo;

import java.util.Locale;

/** Estados de la cola (ADR 0003, enmendado por el 0010 §5.3). Vivos: pendiente y en curso. */
public enum EstadoTrabajo {
	PENDIENTE, EN_CURSO, HECHO, FALLIDO, EXPIRADO;

	public String codigo() {
		return name().toLowerCase(Locale.ROOT);
	}

	public static EstadoTrabajo desdeCodigo(String codigo) {
		return valueOf(codigo.toUpperCase(Locale.ROOT));
	}
}
