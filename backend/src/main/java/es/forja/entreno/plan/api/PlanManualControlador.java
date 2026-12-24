package es.forja.entreno.plan.api;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.plan.modelo.PlanManual;
import es.forja.entreno.plan.modelo.PlanManualGuardado;
import es.forja.entreno.plan.servicio.ServicioPlanManual;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;

/** El plan armado a mano. */
@RestController
@RequestMapping("/api/v1/planes/manual")
public class PlanManualControlador {

	private final ServicioPlanManual planes;

	public PlanManualControlador(ServicioPlanManual planes) {
		this.planes = planes;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Guarda un plan armado a mano y devuelve lo que conviene revisar")
	public PlanManualGuardado guardar(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody PlanManual plan) {
		return planes.guardar(actual.usuario(), plan);
	}
}
