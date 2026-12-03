package es.forja.restricciones.bloqueo;

/** Cuestionario (o texto libre) que puso el bloqueo; cada uno gestiona solo el suyo. */
public enum OrigenBloqueo {
	CRIBADO, BANDERAS, TEXTO;

	String columna() {
		return name().toLowerCase(java.util.Locale.ROOT);
	}
}
