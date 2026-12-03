package es.forja.suplementos.api;

import java.io.InputStream;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.comun.vision.ContratoVision.EscaneoSuplemento;
import es.forja.suplementos.servicio.ServicioEscaneo;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;

/** Escáner de suplementos del usuario autenticado (ADR 0010 §5.4). */
@RestController
@RequestMapping("/api/v1/suplementos")
public class SuplementosControlador {

	private final ServicioEscaneo escaneo;

	public SuplementosControlador(ServicioEscaneo escaneo) {
		this.escaneo = escaneo;
	}

	/**
	 * La foto de la etiqueta en {@code application/octet-stream}, hasta 8 MiB; no se guarda nada. 403 sin el
	 * consentimiento de {@code suplementos}; 400, 413 y 503 como en las proporciones.
	 */
	@PostMapping(path = "/escaneo", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
	@Operation(requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
			content = @Content(mediaType = MediaType.APPLICATION_OCTET_STREAM_VALUE,
					schema = @Schema(type = "string", format = "binary"))))
	public EscaneoSuplemento escanear(@AuthenticationPrincipal UsuarioAutenticado actual, InputStream imagen) {
		return escaneo.escanear(actual.usuario(), imagen);
	}
}
