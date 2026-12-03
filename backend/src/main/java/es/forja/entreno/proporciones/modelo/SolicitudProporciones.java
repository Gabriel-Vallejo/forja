package es.forja.entreno.proporciones.modelo;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Cuerpo de {@code PUT /api/v1/perfil/proporciones}: la entrada manual, que reemplaza todos los tramos guardados. */
public record SolicitudProporciones(
		@NotNull(message = "Faltan las proporciones.")
		@Size(max = MAXIMO, message = "Como mucho una entrada por proporción.")
		List<@Valid @NotNull EntradaProporcion> proporciones) {

	public static final int MAXIMO = 3;
	static final int LARGO_MAXIMO = 30;

	public record EntradaProporcion(
			@NotBlank(message = "Falta el nombre de la proporción.") @Size(max = LARGO_MAXIMO) String nombre,
			@NotBlank(message = "Falta el tramo.") @Size(max = LARGO_MAXIMO) String tramo) {
	}
}
