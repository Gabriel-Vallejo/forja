package es.forja.cuenta.modelo;

import java.util.List;

import org.jspecify.annotations.Nullable;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Cómo quiere el usuario ver y usar la app. Las cargas se guardan siempre en kg: {@code unidad} solo dice en qué
 * mostrarlas. {@code diasPreferidos} va de 1 (lunes) a 7; {@code descansoSegundos} nulo respeta el del plan.
 */
public record AjustesApp(
		@NotNull(message = "Falta la unidad.")
		@Pattern(regexp = "kg|lb", message = "La unidad es kg o lb.") String unidad,
		@NotNull(message = "Falta el tema.")
		@Pattern(regexp = "sistema|oscuro|claro", message = "El tema es sistema, oscuro o claro.") String tema,
		@Nullable @Min(value = 15, message = "El descanso va de 15 a 600 segundos.")
		@Max(value = 600, message = "El descanso va de 15 a 600 segundos.") Integer descansoSegundos,
		@NotNull(message = "Faltan los días preferidos.") @Size(max = 7, message = "La semana tiene 7 días.")
		List<@NotNull @Min(value = 1, message = "Los días van de 1 a 7.")
		@Max(value = 7, message = "Los días van de 1 a 7.") Integer> diasPreferidos,
		boolean avisoEntreno,
		@Nullable @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d", message = "La hora es HH:mm.") String horaAvisoEntreno,
		boolean avisoDescanso, boolean avisoSincronizacion) {

	public static final AjustesApp POR_DEFECTO =
			new AjustesApp("kg", "oscuro", null, List.of(), false, null, true, true);
}
