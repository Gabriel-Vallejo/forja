package es.forja.trabajos.api;

import java.util.UUID;

import org.jspecify.annotations.Nullable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.trabajos.modelo.ResultadoExplicacion;
import es.forja.trabajos.modelo.ResultadoTranscripcion;
import es.forja.trabajos.servicio.ServicioTrabajos;
import es.forja.trabajos.servicio.ServicioTrabajos.Vista;
import io.swagger.v3.oas.annotations.media.Schema;

/** Estado de un trabajo del LLM del usuario autenticado (ADR 0010 §5.4). La app lo consulta hasta que acaba. */
@RestController
@RequestMapping("/api/v1/trabajos")
public class TrabajosControlador {

	/**
	 * @param tipo {@code transcribir_limitaciones} o {@code explicar_ejercicio}
	 * @param estado {@code pendiente}, {@code en_curso}, {@code hecho}, {@code fallido} o {@code expirado}
	 * @param resultado solo con {@code hecho}: {@link ResultadoTranscripcion} o {@link ResultadoExplicacion} según el tipo
	 * @param codigoFallo con {@code fallido}, el último motivo; sin worker GPU los trabajos acaban {@code expirado}
	 */
	public record RespuestaTrabajo(UUID uuid, String tipo, String estado,
			@Nullable @Schema(oneOf = { ResultadoTranscripcion.class, ResultadoExplicacion.class }) Object resultado,
			@Nullable String codigoFallo) {

		static RespuestaTrabajo de(Vista v) {
			return new RespuestaTrabajo(v.uuid(), v.tipo().codigo(), v.estado().codigo(), v.resultado(),
					v.codigoFallo());
		}
	}

	private final ServicioTrabajos trabajos;

	public TrabajosControlador(ServicioTrabajos trabajos) {
		this.trabajos = trabajos;
	}

	/** 404 si no existe o no es del usuario. */
	@GetMapping("/{uuid}")
	public RespuestaTrabajo consultar(@AuthenticationPrincipal UsuarioAutenticado actual, @PathVariable UUID uuid) {
		return RespuestaTrabajo.de(trabajos.consultar(actual.usuario(), uuid));
	}
}
