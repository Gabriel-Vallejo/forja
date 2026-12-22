package es.forja.dieta.modelo;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Lo que hace falta para calcular los objetivos. Se usa y se descarta: no se guarda ni se registra, porque el
 * consentimiento de medidas de salud no cubre la dieta (ADR 0011).
 *
 * @param proteinaPorKilo {@code null} usa 1,6 g/kg (Morton 2018)
 */
public record DatosObjetivos(@NotNull @Pattern(regexp = "hombre|mujer|no_indica") String sexo, @Min(18) @Max(100) int edad, @Min(120) @Max(230) double alturaCm,
		@Min(35) @Max(250) double pesoKg, @NotNull Actividad actividad,
		@DecimalMin("1.6") @DecimalMax("2.2") Double proteinaPorKilo) {
}
