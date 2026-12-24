package es.forja.entreno.plan.api;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.entreno.plan.modelo.Sustituto;
import es.forja.entreno.plan.servicio.ServicioSustitutos;
import io.swagger.v3.oas.annotations.Operation;

/** Por qué otros ejercicios puedes cambiar uno. */
@RestController
public class SustitutosControlador {

	private final ServicioSustitutos sustitutos;

	public SustitutosControlador(ServicioSustitutos sustitutos) {
		this.sustitutos = sustitutos;
	}

	@GetMapping("/api/v1/catalogo/ejercicios/{idExterno}/sustitutos")
	@Operation(summary = "Sustitutos con tu material, tus limitaciones y algún músculo principal en común")
	public List<Sustituto> sustitutos(@AuthenticationPrincipal UsuarioAutenticado actual,
			@PathVariable String idExterno) {
		return sustitutos.de(actual.usuario(), idExterno);
	}
}
