package es.forja.entreno.rutina.modelo;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Lo que el usuario ha ajustado de su plan (PRD v0.1, «ajustes del plan») y se respeta cada vez que se genera.
 * Preferencias de entreno, no datos de salud.
 *
 * @param exclusiones {@code idExterno} quitados («no recomendar» o «reemplazar»)
 * @param prioritarios músculos a enfocar; mandan si la solicitud no trae los suyos
 * @param series series de la semana fijadas por {@code idExterno} («una serie más o menos»)
 * @param evitar {@code idExterno} del plan anterior, que pierden puntos si pidió más variedad
 * @param tipoAnterior el del plan vigente: el que se conserva si la petición no dice otro
 * @param partida plan actual del que parte un ajuste; ninguna al regenerar
 */
public record Preferencias(Set<String> exclusiones, List<String> prioritarios, Map<String, Integer> series,
		Set<String> evitar, EntradaRutina.Partida partida, TipoRutina tipoAnterior) {

	public static final Preferencias NINGUNA = new Preferencias(Set.of(), List.of(), Map.of(), Set.of(), EntradaRutina.Partida.NINGUNA,
			TipoRutina.AUTO);

	public Preferencias {
		exclusiones = Set.copyOf(exclusiones);
		prioritarios = List.copyOf(prioritarios);
		series = Map.copyOf(series);
		evitar = Set.copyOf(evitar);
	}
}
