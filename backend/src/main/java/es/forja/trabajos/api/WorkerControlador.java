package es.forja.trabajos.api;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.api.ErrorNegocio;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.servicio.ServicioTrabajos;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

/**
 * Rutas del worker GPU (ADR 0010 §5.3), con su propio token ({@code FiltroWorker}); un JWT de usuario no sirve aquí y
 * el token del worker no abre nada más. Fuera del OpenAPI de la app: no es parte de su contrato.
 */
@Hidden
@RestController
@RequestMapping("/api/v1/worker/trabajos")
public class WorkerControlador {

	static final String CODIGO = "[a-z][a-z0-9_]{0,39}";
	static final String TOKEN = "[0-9a-fA-F-]{36}";

	public record SolicitudReclamar(
			@NotBlank @Size(max = 64) @Pattern(regexp = "[A-Za-z0-9._-]{1,64}") String workerId,
			@NotNull @NotEmpty @Size(max = 2) List<@NotBlank @Size(max = 40) String> tipos) {
	}

	public record TrabajoReclamado(UUID id, String tipo, JsonNode carga, String leaseToken, int leaseSegundos) {
	}

	public record SolicitudLatido(@NotBlank @Pattern(regexp = TOKEN) String leaseToken) {
	}

	public record SolicitudResultado(@NotBlank @Pattern(regexp = TOKEN) String leaseToken,
			@NotBlank @Size(max = 100) String modeloUsado, @NotNull JsonNode resultado) {
	}

	public record SolicitudFallo(@NotBlank @Pattern(regexp = TOKEN) String leaseToken,
			@NotBlank @Pattern(regexp = CODIGO) String codigo) {
	}

	private final ServicioTrabajos trabajos;

	public WorkerControlador(ServicioTrabajos trabajos) {
		this.trabajos = trabajos;
	}

	/** 200 con el trabajo reclamado, o 204 si no hay ninguno de esos tipos. */
	@PostMapping("/reclamar")
	public ResponseEntity<TrabajoReclamado> reclamar(@Valid @RequestBody SolicitudReclamar solicitud) {
		List<TipoTrabajo> tipos = solicitud.tipos().stream().map(t -> TipoTrabajo.desdeCodigo(t)
				.orElseThrow(() -> ErrorNegocio.datosNoValidos("Hay un tipo de trabajo que no existe."))).toList();
		return trabajos.reclamar(solicitud.workerId(), tipos)
				.map(r -> ResponseEntity.ok(new TrabajoReclamado(r.id(), r.tipo().codigo(), r.carga(),
						r.leaseToken().toString(), ServicioTrabajos.LEASE_SEGUNDOS)))
				.orElseGet(() -> ResponseEntity.noContent().build());
	}

	@PostMapping("/{id}/latido")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void latido(@PathVariable UUID id, @Valid @RequestBody SolicitudLatido solicitud) {
		trabajos.latido(id, solicitud.leaseToken());
	}

	@PostMapping("/{id}/resultado")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void resultado(@PathVariable UUID id, @Valid @RequestBody SolicitudResultado solicitud) {
		trabajos.entregar(id, solicitud.leaseToken(), solicitud.modeloUsado(), solicitud.resultado());
	}

	@PostMapping("/{id}/fallo")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void fallo(@PathVariable UUID id, @Valid @RequestBody SolicitudFallo solicitud) {
		trabajos.fallar(id, solicitud.leaseToken(), solicitud.codigo());
	}
}
