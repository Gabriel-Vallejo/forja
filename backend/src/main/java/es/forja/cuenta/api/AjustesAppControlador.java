package es.forja.cuenta.api;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.cuenta.modelo.AjustesApp;
import es.forja.cuenta.servicio.ServicioAjustesApp;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;

/** Unidades, tema, descanso, días preferidos y avisos. */
@RestController
@RequestMapping("/api/v1/perfil/ajustes-app")
public class AjustesAppControlador {

	private final ServicioAjustesApp ajustes;

	public AjustesAppControlador(ServicioAjustesApp ajustes) {
		this.ajustes = ajustes;
	}

	@GetMapping
	@Operation(summary = "Ajustes de la app; sin nada guardado, los valores por defecto")
	public AjustesApp obtener(@AuthenticationPrincipal UsuarioAutenticado actual) {
		return ajustes.obtener(actual.usuario());
	}

	@PutMapping
	@Operation(summary = "Guarda los ajustes de la app completos")
	public AjustesApp guardar(@AuthenticationPrincipal UsuarioAutenticado actual, @Valid @RequestBody AjustesApp cuerpo) {
		return ajustes.guardar(actual.usuario(), cuerpo);
	}
}
