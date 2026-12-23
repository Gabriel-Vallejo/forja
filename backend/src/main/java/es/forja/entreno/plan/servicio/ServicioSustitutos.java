package es.forja.entreno.plan.servicio;

import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.entreno.perfil.servicio.ServicioPerfilEntreno;
import es.forja.entreno.plan.modelo.Sustituto;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.servicio.ServicioRestricciones;

/**
 * Sustitutos de un ejercicio con las mismas exigencias que el generador: ejercicio curado, material que tienes,
 * compatible con tus limitaciones y con algún músculo primario en común.
 */
@Service
public class ServicioSustitutos {

	private final ServicioRutina rutinas;
	private final ServicioPerfilEntreno perfil;
	private final ServicioRestricciones restricciones;
	private final ServicioBloqueo bloqueo;

	public ServicioSustitutos(ServicioRutina rutinas, ServicioPerfilEntreno perfil,
			ServicioRestricciones restricciones, ServicioBloqueo bloqueo) {
		this.rutinas = rutinas;
		this.perfil = perfil;
		this.restricciones = restricciones;
		this.bloqueo = bloqueo;
	}

	public List<Sustituto> de(UUID usuario, String idExterno) {
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		List<EjercicioRutina> catalogo = rutinas.catalogo().ejercicios();
		EjercicioRutina original = catalogo.stream().filter(e -> e.idExterno().equals(idExterno)).findFirst()
				.orElseThrow(() -> ErrorNegocio.noEncontrado("No hay sustitutos revisados para ese ejercicio."));
		Set<String> primarios = primarios(original);
		Set<String> material = Set.copyOf(perfil.obtener(usuario).material());
		List<Restriccion> suyas = restricciones.paraLaRutina(usuario);
		return catalogo.stream().filter(e -> e.candidato().curado() && e.aptoFuerza())
				.filter(e -> !e.idExterno().equals(idExterno))
				.filter(e -> material.contains(e.candidato().implemento()))
				.filter(e -> primarios(e).stream().anyMatch(primarios::contains))
				.filter(e -> FiltroRestricciones.cumple(e.candidato(), suyas))
				.map(e -> new Sustituto(e.idExterno(), e.nombre(), e.patron().name().toLowerCase(java.util.Locale.ROOT),
						e.candidato().implemento(), e.patron() == original.patron()))
				.sorted(Comparator.comparing((Sustituto s) -> !s.mismoPatron()).thenComparing(Sustituto::nombre)
						.thenComparing(Sustituto::idExterno))
				.toList();
	}

	private static Set<String> primarios(EjercicioRutina ejercicio) {
		return ejercicio.musculos().entrySet().stream()
				.filter(m -> m.getValue() == EjercicioRutina.PESO_PRIMARIO).map(java.util.Map.Entry::getKey)
				.collect(Collectors.toSet());
	}
}
