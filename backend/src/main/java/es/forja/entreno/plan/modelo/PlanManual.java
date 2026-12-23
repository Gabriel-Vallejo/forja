package es.forja.entreno.plan.modelo;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Un plan armado a mano: hasta siete días con sus ejercicios, series, repeticiones y RIR. */
public record PlanManual(
		@NotEmpty(message = "El plan no tiene días.") @Size(max = 7, message = "La semana tiene 7 días.")
		List<@NotNull @Valid Dia> dias) {

	public record Dia(
			@NotNull @Min(value = 1, message = "El día va de 1 a 7.") @Max(value = 7, message = "El día va de 1 a 7.")
			Integer dia,
			@NotEmpty(message = "Hay un día sin ejercicios.")
			@Size(max = 15, message = "Como mucho 15 ejercicios al día.")
			List<@NotNull @Valid Ejercicio> ejercicios) {
	}

	public record Ejercicio(@NotBlank @Size(max = 120) String idExterno,
			@NotNull @Min(value = 1, message = "Las series van de 1 a 10.")
			@Max(value = 10, message = "Las series van de 1 a 10.") Integer series,
			@NotNull @Min(value = 1, message = "Las repeticiones van de 1 a 100.")
			@Max(value = 100, message = "Las repeticiones van de 1 a 100.") Integer repeticionesMin,
			@NotNull @Min(value = 1, message = "Las repeticiones van de 1 a 100.")
			@Max(value = 100, message = "Las repeticiones van de 1 a 100.") Integer repeticionesMax,
			@NotNull @Min(value = 0, message = "El RIR va de 0 a 5.") @Max(value = 5, message = "El RIR va de 0 a 5.")
			Integer rirObjetivo) {

		@AssertTrue(message = "El mínimo de repeticiones no puede pasar del máximo.")
		public boolean isRangoOrdenado() {
			return repeticionesMin == null || repeticionesMax == null || repeticionesMin <= repeticionesMax;
		}
	}
}
