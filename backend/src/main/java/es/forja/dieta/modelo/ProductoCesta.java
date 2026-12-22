package es.forja.dieta.modelo;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Un envase que se puede comprar. La nutrición va por 100 g, como en la etiqueta.
 *
 * @param maximoEnvases tope a la semana de este producto
 */
public record ProductoCesta(@NotBlank @Size(max = 64) String id, @NotBlank @Size(max = 120) String nombre,
		@Min(1) @Max(100_000) int precioCentimos, @Min(1) @Max(20_000) int gramosEnvase,
		@Min(0) @DecimalMax("100") double proteinaPor100g, @Min(0) @DecimalMax("100") double carbohidratosPor100g,
		@Min(0) @DecimalMax("900") double kcalPor100g, @Min(1) @Max(50) int maximoEnvases) {
}
