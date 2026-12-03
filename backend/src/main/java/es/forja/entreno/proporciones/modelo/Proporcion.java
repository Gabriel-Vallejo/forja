package es.forja.entreno.proporciones.modelo;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/**
 * Proporción corporal de la que se guarda solo el tramo (ADR 0010 §4.3). La envergadura no sale de la foto: solo se
 * declara a mano.
 */
public enum Proporcion {
	FEMUR_TORSO, HUMERO_ANTEBRAZO, ENVERGADURA_ALTURA;

	public String codigo() {
		return name().toLowerCase(Locale.ROOT);
	}

	/** Si la foto puede medirla; la envergadura con los brazos relajados no mide la envergadura. */
	public boolean salePorFoto() {
		return this != ENVERGADURA_ALTURA;
	}

	public static Optional<Proporcion> desdeCodigo(String codigo) {
		return Arrays.stream(values()).filter(p -> p.codigo().equals(codigo)).findFirst();
	}
}
