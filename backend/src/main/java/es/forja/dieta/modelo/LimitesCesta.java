package es.forja.dieta.modelo;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * Lo que tiene que cumplir la cesta, todo por día. La cesta es semanal: se cumple la suma de los siete días.
 * {@code null} en un límite significa que no hay ese límite.
 */
public record LimitesCesta(@Min(1) @Max(600) int proteinaGramos, @DecimalMin("0") Double carbohidratosMaximos,
		@Min(0) @Max(10_000) Integer kcalMinimas, @Min(1) @Max(10_000) Integer kcalMaximas) {
}
