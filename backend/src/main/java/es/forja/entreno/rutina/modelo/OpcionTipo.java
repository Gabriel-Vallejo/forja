package es.forja.entreno.rutina.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * Un tipo de rutina en el selector.
 *
 * @param motivo por qué no cabe; nulo si cabe
 * @param reparto cómo se llamaría cada día; vacío si elige Forja
 */
public record OpcionTipo(TipoRutina codigo, String nombre, String descripcion, boolean cabe, @Nullable String motivo,
		List<String> reparto) {

	/** @param motivo por qué no cabe, nulo si cabe */
	public static OpcionTipo de(TipoRutina tipo, int dias, @Nullable String motivo) {
		return new OpcionTipo(tipo, tipo.nombre(), tipo.descripcion(), motivo == null, motivo,
				tipo.reparto(dias).stream().map(TipoRutina.Bloque::nombre).toList());
	}
}
