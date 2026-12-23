package es.forja.entreno.plan.api;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.plan.servicio.ServicioAjustes;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.SolicitudRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;

/**
 * El plan que saldría, sin guardarlo. El solver es determinista: confirmar con {@code /rutinas/generar} y la misma
 * petición guarda ese mismo plan mientras no cambien tus datos.
 */
@RestController
@RequestMapping("/api/v1/planes/vista-previa")
public class VistaPreviaControlador {

	private final ServicioRutina rutinas;
	private final ServicioAjustes ajustes;

	public VistaPreviaControlador(ServicioRutina rutinas, ServicioAjustes ajustes) {
		this.rutinas = rutinas;
		this.ajustes = ajustes;
	}

	@PostMapping
	@Operation(summary = "Resuelve el plan y lo devuelve sin guardarlo")
	public PlanRutina vistaPrevia(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody SolicitudRutina solicitud) {
		return rutinas.generar(actual.usuario(), solicitud, ajustes.paraGenerar(actual.usuario()));
	}
}
