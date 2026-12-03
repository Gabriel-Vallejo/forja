package es.forja.entreno.proporciones.api;

import java.io.InputStream;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.comun.vision.ContratoVision.AnalisisPose;
import es.forja.entreno.proporciones.modelo.ProporcionesGuardadas;
import es.forja.entreno.proporciones.modelo.SolicitudProporciones;
import es.forja.entreno.proporciones.servicio.ServicioProporciones;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;

/**
 * Proporciones corporales del usuario autenticado (ADR 0010 §5.4): con el consentimiento de {@code fotos_cuerpo} y
 * mayor de edad; si no, 403. Solo desempatan la rutina: no filtran ni excluyen nada.
 */
@RestController
@RequestMapping("/api/v1/perfil/proporciones")
public class ProporcionesControlador {

	private final ServicioProporciones proporciones;

	public ProporcionesControlador(ServicioProporciones proporciones) {
		this.proporciones = proporciones;
	}

	@GetMapping
	public ProporcionesGuardadas obtener(@AuthenticationPrincipal UsuarioAutenticado actual) {
		return proporciones.obtener(actual.usuario());
	}

	/** Entrada manual: reemplaza todos los tramos guardados. */
	@PutMapping
	public ProporcionesGuardadas guardar(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody SolicitudProporciones cuerpo) {
		return proporciones.guardarManual(actual.usuario(), cuerpo);
	}

	@DeleteMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void borrar(@AuthenticationPrincipal UsuarioAutenticado actual) {
		proporciones.borrar(actual.usuario());
	}

	/**
	 * La foto en {@code application/octet-stream} (nunca multipart), hasta 8 MiB. No se guarda: solo los tramos
	 * determinados. 422 con el código del rechazo, 400 {@code imagen_no_valida}, 413 {@code imagen_demasiado_grande} y
	 * 503 {@code vision_no_disponible}.
	 */
	@PostMapping(path = "/foto", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
	@Operation(requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
			content = @Content(mediaType = MediaType.APPLICATION_OCTET_STREAM_VALUE,
					schema = @Schema(type = "string", format = "binary"))))
	public AnalisisPose foto(@AuthenticationPrincipal UsuarioAutenticado actual, InputStream imagen) {
		return proporciones.analizarFoto(actual.usuario(), imagen);
	}
}
