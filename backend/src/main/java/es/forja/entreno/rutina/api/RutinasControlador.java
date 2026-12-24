package es.forja.entreno.rutina.api;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.perfil.modelo.PerfilEntreno;
import es.forja.entreno.perfil.servicio.ServicioPerfilEntreno;
import es.forja.entreno.rutina.modelo.OpcionTipo;
import es.forja.entreno.plan.modelo.PlanGenerado;
import es.forja.entreno.plan.servicio.ServicioAjustes;
import es.forja.entreno.plan.servicio.ServicioPlan;
import es.forja.entreno.rutina.modelo.SolicitudRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import jakarta.validation.Valid;

/**
 * Rutina del usuario autenticado con CP-SAT (ADR 0002). Devuelve el plan y su traza, y guarda el plan como una
 * versión nueva (ADR 0008 §6), con las preferencias guardadas de los ajustes del plan. Las limitaciones son dato de salud: nada de esto se escribe en el log.
 */
@RestController
@RequestMapping("/api/v1/rutinas")
public class RutinasControlador {

	private final ServicioRutina rutinas;
	private final ServicioPlan planes;
	private final ServicioAjustes ajustes;

	private final ServicioPerfilEntreno perfil;

	public RutinasControlador(ServicioRutina rutinas, ServicioPlan planes, ServicioAjustes ajustes,
			ServicioPerfilEntreno perfil) {
		this.perfil = perfil;
		this.rutinas = rutinas;
		this.planes = planes;
		this.ajustes = ajustes;
	}

	/** Lo que no venga sale de tus ajustes. */
	@GetMapping("/tipos")
	public List<OpcionTipo> tipos(@AuthenticationPrincipal UsuarioAutenticado actual,
			@RequestParam(required = false) Integer dias, @RequestParam(required = false) Integer minutos,
			@RequestParam(required = false) List<String> material) {
		PerfilEntreno guardados = perfil.obtener(actual.usuario());
		return rutinas.tipos(actual.usuario(), dias == null ? guardados.diasPorSemana() : dias,
				minutos == null ? guardados.minutosPorSesion() : minutos,
				material == null ? guardados.material() : material, ajustes.paraGenerar(actual.usuario()));
	}

	@PostMapping("/generar")
	public PlanGenerado generar(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody SolicitudRutina solicitud) {
		return planes.guardar(actual.usuario(), rutinas.generar(actual.usuario(), solicitud,
				ajustes.paraGenerar(actual.usuario())));
	}
}
