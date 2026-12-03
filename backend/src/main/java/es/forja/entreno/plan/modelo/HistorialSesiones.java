package es.forja.entreno.plan.modelo;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Lo que el plan necesita saber de las sesiones registradas; lo implementa el dominio de sesiones. */
public interface HistorialSesiones {

	/**
	 * Las sesiones del usuario que incluyen el ejercicio, con sus series de trabajo vigentes (sin calentamiento, sin
	 * las corregidas ni las anuladas). Vacía si nunca lo ha hecho. El orden de la lista no importa.
	 */
	List<SesionEjercicio> sesionesDeTrabajo(long usuarioId, long ejercicioId);

	/**
	 * Lo mismo para varios ejercicios con una sola consulta, por id de ejercicio; los que no se han hecho no salen en el
	 * mapa.
	 */
	Map<Long, List<SesionEjercicio>> sesionesDeTrabajo(long usuarioId, Collection<Long> ejercicioIds);

	/** El día del plan de la última sesión registrada con esa versión; vacío si no hay ninguna con día. */
	Optional<Integer> ultimoDiaDePlan(long usuarioId, long planVersionId);
}
