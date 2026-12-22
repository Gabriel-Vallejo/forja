package es.forja.dieta.modelo;

import org.jspecify.annotations.Nullable;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Lo que se copia del envase y del lineal. La nutrición va por 100 g. */
public record NuevoProducto(@NotBlank @Size(max = 120) String nombre,
		@Nullable @Pattern(regexp = "\\d{8,14}") String codigoBarras, @Min(1) @Max(20_000) int gramosEnvase,
		@Min(0) @DecimalMax("100") double proteinaPor100g, @Min(0) @DecimalMax("100") double carbohidratosPor100g,
		@Min(0) @DecimalMax("900") double kcalPor100g, @Min(1) @Max(50) int maximoEnvases,
		@Min(1) @Max(100_000) int precioCentimos, @Nullable @Size(max = 60) String cadena) {
}
