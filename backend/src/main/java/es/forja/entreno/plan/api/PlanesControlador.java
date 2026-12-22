package es.forja.entreno.plan.api;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.plan.modelo.PlanActual;
import es.forja.entreno.plan.modelo.PorQueEjercicio;
import es.forja.entreno.plan.servicio.ServicioExplicacion;
import es.forja.entreno.plan.servicio.ServicioPlan;
import es.forja.entreno.plan.servicio.ServicioPorQue;

/** El plan versionado del usuario autenticado (ADR 0008 §5 y §6). */
@RestController
@RequestMapping("/api/v1/planes")
public class PlanesControlador {

	private final ServicioPlan planes;
	private final ServicioPorQue porQue;
	private final ServicioExplicacion explicacion;

	/** Respuesta 202 de la explicación: el uuid del trabajo, para consultarlo en {@code /api/v1/trabajos/{uuid}}. */
	public record TrabajoEncolado(UUID trabajo) {
	}

	public PlanesControlador(ServicioPlan planes, ServicioPorQue porQue, ServicioExplicacion explicacion) {
		this.planes = planes;
		this.porQue = porQue;
		this.explicacion = explicacion;
	}

	/**
	 * El último plan, con lo necesario para entrenar sin red. 404 si el usuario no ha generado ninguno; 409
	 * {@code bandera_roja_activa} con bloqueo y 409 {@code plan_sin_ejercicios_compatibles} si las limitaciones de ahora
	 * no dejan ninguno. Lo que ya no encaja sale en {@code retirados}.
	 */
	@GetMapping("/actual")
	public PlanActual actual(@AuthenticationPrincipal UsuarioAutenticado actual) {
		return planes.actual(actual.usuario());
	}

	/**
	 * «Por qué este ejercicio» de un ejercicio del último plan en ese día, como mucho 4 razones con su fuente y su nivel.
	 * Va aparte de {@code /actual} para no guardarlo en el móvil con el plan: puede citar limitaciones o movilidad, y
	 * así deja de salir en cuanto se retira el consentimiento. 404 si no hay plan o el ejercicio no está ese día.
	 */
	@GetMapping("/actual/ejercicios/{dia}/{idExterno}/por-que")
	public PorQueEjercicio porQue(@AuthenticationPrincipal UsuarioAutenticado actual, @PathVariable int dia,
			@PathVariable String idExterno) {
		return porQue.calcular(actual.usuario(), dia, idExterno);
	}

	/**
	 * Pide al worker GPU que redacte el «por qué» de ese ejercicio (ADR 0010 §5.4). 202 con el trabajo; 404 si el
	 * ejercicio no está ese día; 503 si está desactivada; 409 con bloqueo; 429 con demasiados trabajos o peticiones.
	 */
	@PostMapping("/actual/ejercicios/{dia}/{idExterno}/explicacion")
	@ResponseStatus(HttpStatus.ACCEPTED)
	public TrabajoEncolado explicacion(@AuthenticationPrincipal UsuarioAutenticado actual, @PathVariable int dia,
			@PathVariable String idExterno) {
		return new TrabajoEncolado(explicacion.pedir(actual.usuario(), dia, idExterno));
	}
}
