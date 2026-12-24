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

	public static OpcionTipo de(TipoRutina tipo, int dias, List<EjercicioRutina> candidatos) {
		String motivo = tipo.porQueNoCabe(dias, candidatos).orElse(null);
		return new OpcionTipo(tipo, tipo.nombre(), tipo.descripcion(), motivo == null, motivo,
				tipo.reparto(dias).stream().map(TipoRutina.Bloque::nombre).toList());
	}
}
