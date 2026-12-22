package es.forja.dieta.modelo;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Nivel de actividad diaria y la categoría de NASEM 2023 que le corresponde según su tramo de PAL. «Sedentaria» y
 * «ligera» caen las dos en «inactivo»: se siguen aceptando las dos, y la app solo ofrece una.
 */
public enum Actividad {
	@JsonProperty("sedentaria")
	SEDENTARIO(Categoria.INACTIVO),
	@JsonProperty("ligera")
	LIGERA(Categoria.INACTIVO),
	@JsonProperty("moderada")
	MODERADA(Categoria.POCO_ACTIVO),
	@JsonProperty("alta")
	ALTA(Categoria.ACTIVO),
	@JsonProperty("muy_alta")
	MUY_ALTA(Categoria.MUY_ACTIVO);

	/** Las cuatro categorías de las ecuaciones de gasto total de NASEM 2023. */
	public enum Categoria {
		INACTIVO, POCO_ACTIVO, ACTIVO, MUY_ACTIVO
	}

	private final Categoria categoria;

	Actividad(Categoria categoria) {
		this.categoria = categoria;
	}

	public Categoria categoria() {
		return categoria;
	}
}
