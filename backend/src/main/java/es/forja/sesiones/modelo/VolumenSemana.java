package es.forja.sesiones.modelo;

import java.time.LocalDate;
import java.util.List;

/**
 * Series de trabajo de una semana por músculo. Directas: el músculo es principal en el ejercicio; indirectas: es
 * secundario. No se suman como iguales: en {@code ponderadas} una indirecta cuenta la mitad, igual que en el plan.
 */
public record VolumenSemana(LocalDate lunes, List<Musculo> musculos) {

	public record Musculo(String musculo, String nombre, int directas, int indirectas, double ponderadas) {
	}
}
