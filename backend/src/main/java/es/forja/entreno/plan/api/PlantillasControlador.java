package es.forja.entreno.plan.api;

import java.util.List;

import org.jspecify.annotations.Nullable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.plan.modelo.Plantilla;
import es.forja.entreno.plan.servicio.ServicioPlantillas;
import io.swagger.v3.oas.annotations.Operation;

/** Plantillas listas para guardar como plan manual. */
@RestController
@RequestMapping("/api/v1/planes/plantillas")
public class PlantillasControlador {

	private final ServicioPlantillas plantillas;

	public PlantillasControlador(ServicioPlantillas plantillas) {
		this.plantillas = plantillas;
	}

	@GetMapping
	@Operation(summary = "Plantillas que se pueden ejecutar enteras con tu material y tus limitaciones")
	public List<Plantilla> obtener(@AuthenticationPrincipal UsuarioAutenticado actual,
			@RequestParam(required = false) @Nullable Integer dias,
			@RequestParam(required = false) @Nullable Integer minutos,
			@RequestParam(required = false) @Nullable List<String> material) {
		return plantillas.para(actual.usuario(), dias, minutos, material);
	}
}
