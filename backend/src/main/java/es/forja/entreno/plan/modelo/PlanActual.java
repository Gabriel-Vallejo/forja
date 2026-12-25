package es.forja.entreno.plan.modelo;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.jspecify.annotations.Nullable;

import es.forja.entreno.rutina.modelo.TipoRutina;

import com.fasterxml.jackson.annotation.JsonInclude;
import es.forja.entreno.plan.modelo.GrupoMuscular.MusculoEjercicio;

/**
 * El plan con todo lo necesario para entrenar sin red (ADR 0008 §5): por día, el objetivo de cada ejercicio y la
 * regla de la siguiente.
 *
 * @param diaDeHoy el día siguiente al de la última sesión registrada con este plan, en ciclo; el primero si no hay.
 *            Si ese día se quedó sin ejercicios, el siguiente que tiene
 * @param retirados nombres de los ejercicios de la versión guardada que las limitaciones actuales excluyen o
 *            sustituyen y no salen en {@code dias} (ADR 0010 §3.1); vacío si no hay ninguno
 * @param notas lo que se contó al generarlo; nulo si no hubo nada, en planes a mano o antiguos, o si desde entonces se
 *            editó o borró una limitación
 * @param tipo la forma de la semana que se eligió al generarlo
 * @param version cuántos planes lleva guardados la cuenta: este es el último
 */
public record PlanActual(UUID uuid, Instant creadoEn, String estado, int diaDeHoy, List<DiaEntreno> dias,
		List<String> retirados, @Nullable NotasPlan notas, TipoRutina tipo, int version) {

	public PlanActual {
		dias = List.copyOf(dias);
		retirados = List.copyOf(retirados);
	}

	/** @param nombre «PIERNA», «TORSO», «PECHO», «ESPALDA» o «FULL BODY», deducido de los grupos primarios (ver {@link ReglasDia}) */
	/** {@code segundos}: duración estimada; nula en planes antiguos o si se ha retirado algún ejercicio del día. */
	public record DiaEntreno(int dia, String nombre, List<ObjetivoEjercicio> ejercicios, @Nullable @JsonInclude(JsonInclude.Include.NON_NULL) Integer segundos) {
		public DiaEntreno {
			ejercicios = List.copyOf(ejercicios);
		}
	}

	/**
	 * @param estado en qué punto de la progresión está el ejercicio (RF-26)
	 * @param series las del plan, o las del deload si toca
	 * @param repeticionesMin y {@code repeticionesMax}: el rango objetivo; con peso corporal sube al cumplir la regla
	 * @param cargaKg objetivo de carga de la próxima sesión; nula hasta que el usuario entrene el ejercicio o si tiene
	 *            una limitación de carga que lo nombra
	 * @param motivo qué toca y por qué, en español
	 * @param incrementoKg lo que sube la carga si se cumple el rango alto al RIR objetivo; 0 con peso corporal
	 * @param musculos grupos del cuerpo que trabaja, sin repetir y primarios primero
	 * @param primeraSesion no hay ninguna sesión de trabajo de este ejercicio
	 */
	public record ObjetivoEjercicio(String idExterno, String nombre, int orden, int series, int repeticionesMin,
			int repeticionesMax, int rirObjetivo, @Nullable BigDecimal cargaKg, BigDecimal incrementoKg, Estado estado,
			String motivo, List<MusculoEjercicio> musculos, boolean primeraSesion) {

		public ObjetivoEjercicio {
			musculos = List.copyOf(musculos);
		}
	}
}
