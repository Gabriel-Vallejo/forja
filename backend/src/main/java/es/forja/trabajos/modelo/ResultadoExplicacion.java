package es.forja.trabajos.modelo;

import java.util.List;

/**
 * Resultado de {@code explicar_ejercicio} (ADR 0010 §5.2), ya validado: hasta 900 caracteres, sin términos prohibidos,
 * sin DOI ni URL, sin cifras que no estuvieran en los hechos, y solo citando los ids de referencia que se le dieron.
 */
public record ResultadoExplicacion(String texto, List<String> referencias) {

	public ResultadoExplicacion {
		referencias = List.copyOf(referencias);
	}
}
