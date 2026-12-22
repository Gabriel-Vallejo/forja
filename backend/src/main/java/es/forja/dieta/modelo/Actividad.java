package es.forja.dieta.modelo;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Nivel de actividad diaria. Los factores son la convención habitual sobre Mifflin-St Jeor (nivel H). */
public enum Actividad {
	@JsonProperty("sedentaria")
	SEDENTARIO(1.2),
	@JsonProperty("ligera")
	LIGERA(1.375),
	@JsonProperty("moderada")
	MODERADA(1.55),
	@JsonProperty("alta")
	ALTA(1.725),
	@JsonProperty("muy_alta")
	MUY_ALTA(1.9);

	private final double factor;

	Actividad(double factor) {
		this.factor = factor;
	}

	public double factor() {
		return factor;
	}
}
