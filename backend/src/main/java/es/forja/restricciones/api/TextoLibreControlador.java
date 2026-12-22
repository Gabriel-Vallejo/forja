package es.forja.restricciones.api;

import java.util.List;
import java.util.UUID;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.comun.vision.ContratoVision.BanderaTexto;
import es.forja.restricciones.api.EvaluacionControlador.SolicitudBanderas;
import es.forja.restricciones.servicio.ServicioTextoLibre;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Limitaciones en texto libre del usuario autenticado (ADR 0010 §4 y §5.4). Dato de salud: nada al log. */
@RestController
@RequestMapping("/api/v1/limitaciones")
public class TextoLibreControlador {

	public static final int LARGO_MAXIMO = 2000;
	static final String CABECERA_IDEMPOTENCIA = "Idempotency-Key";
	private static final java.util.regex.Pattern CLAVE = java.util.regex.Pattern.compile("[A-Za-z0-9_-]{8,64}");

	public record SolicitudTextoLibre(
			@NotNull(message = "Falta el texto.") @NotBlank(message = "Falta el texto.")
			@Size(max = LARGO_MAXIMO, message = "El texto pasa de 2000 caracteres.") String texto,
			@NotNull(message = "Faltan las respuestas a las señales de alarma.") SolicitudBanderas senales) {
	}

	/**
	 * @param banderas con alguna, el plan queda bloqueado y no hay trabajo
	 * @param trabajo la transcripción encolada, para {@code GET /api/v1/trabajos/{uuid}}; nulo si hubo banderas
	 */
	public record RespuestaTextoLibre(List<BanderaTexto> banderas, @Nullable UUID trabajo) {
	}

	private final ServicioTextoLibre texto;

	public TextoLibreControlador(ServicioTextoLibre texto) {
		this.texto = texto;
	}

	/**
	 * El texto viaja siempre con las diez señales de alarma (INV-26): sin alguna, 400 y no se mira nada.
	 * 200 con las banderas (y {@code trabajo} nulo) o 202 con el trabajo de transcripción. 403 sin el consentimiento de
	 * {@code limitaciones}; 503 {@code vision_no_disponible}; 429 con demasiados trabajos o peticiones. La cabecera
	 * {@code Idempotency-Key} (8-64 caracteres {@code [A-Za-z0-9_-]}) es opcional: reenviar con la misma clave devuelve
	 * el mismo trabajo.
	 */
	@PostMapping("/texto")
	public ResponseEntity<RespuestaTextoLibre> evaluar(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody SolicitudTextoLibre cuerpo,
			@Schema(pattern = "[A-Za-z0-9_-]{8,64}") @RequestHeader(name = CABECERA_IDEMPOTENCIA, required = false)
			String clave) {
		if (clave != null && !CLAVE.matcher(clave).matches()) {
			throw ErrorNegocio.datosNoValidos("La clave de idempotencia no es válida.");
		}
		ServicioTextoLibre.Resultado r = texto.evaluar(actual.usuario(), cuerpo.texto(), cuerpo.senales().aDominio(),
				clave);
		HttpStatus estado = r.trabajo() == null ? HttpStatus.OK : HttpStatus.ACCEPTED;
		return ResponseEntity.status(estado).body(new RespuestaTextoLibre(r.banderas(), r.trabajo()));
	}
}
