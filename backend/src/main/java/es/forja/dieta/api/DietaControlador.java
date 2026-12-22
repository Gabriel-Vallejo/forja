package es.forja.dieta.api;

import java.util.List;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.comun.seguridad.UsuarioAutenticado;
import es.forja.dieta.modelo.Cesta;
import es.forja.dieta.modelo.DatosObjetivos;
import es.forja.dieta.modelo.LimitesCesta;
import es.forja.dieta.modelo.NuevoProducto;
import es.forja.dieta.modelo.ObjetivosDieta;
import es.forja.dieta.modelo.ProductoCesta;
import es.forja.dieta.modelo.ProductoGuardado;
import es.forja.dieta.servicio.CalculoObjetivos;
import es.forja.dieta.servicio.OptimizadorCesta;
import es.forja.dieta.servicio.ServicioProductos;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Objetivos, productos y cesta más barata (ProteEuro). Los objetivos no se guardan ni salen en el log (ADR 0011).
 */
@RestController
@RequestMapping("/api/v1/dieta")
public class DietaControlador {

	private static final int MAXIMO_PRODUCTOS = 100;

	/** Cuerpo de {@code POST /cesta/optimizar}. Sin {@code productos}, se usan los guardados. */
	public record SolicitudCesta(
			@Nullable @Size(min = 1, max = MAXIMO_PRODUCTOS) List<@NotNull @Valid ProductoCesta> productos,
			@NotNull @Valid LimitesCesta limites) {
	}

	private final OptimizadorCesta optimizador;

	private final ServicioProductos productos;

	public DietaControlador(OptimizadorCesta optimizador, ServicioProductos productos) {
		this.optimizador = optimizador;
		this.productos = productos;
	}

	@PostMapping("/objetivos")
	public ObjetivosDieta objetivos(@Valid @RequestBody DatosObjetivos datos) {
		return CalculoObjetivos.calcular(datos);
	}

	@PostMapping("/cesta/optimizar")
	public Cesta optimizar(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody SolicitudCesta solicitud) {
		List<ProductoCesta> disponibles = solicitud.productos() != null ? solicitud.productos()
				: productos.paraLaCesta(actual.usuario());
		return optimizador.optimizar(disponibles, solicitud.limites());
	}

	@GetMapping("/productos")
	public List<ProductoGuardado> listar(@AuthenticationPrincipal UsuarioAutenticado actual) {
		return productos.listar(actual.usuario());
	}

	@PostMapping("/productos")
	@ResponseStatus(HttpStatus.CREATED)
	public ProductoGuardado crear(@AuthenticationPrincipal UsuarioAutenticado actual,
			@Valid @RequestBody NuevoProducto producto) {
		return productos.crear(actual.usuario(), producto);
	}

	@PutMapping("/productos/{id}")
	public ProductoGuardado cambiar(@AuthenticationPrincipal UsuarioAutenticado actual, @PathVariable long id,
			@Valid @RequestBody NuevoProducto producto) {
		return productos.cambiar(actual.usuario(), id, producto);
	}

	@DeleteMapping("/productos/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void borrar(@AuthenticationPrincipal UsuarioAutenticado actual, @PathVariable long id) {
		productos.borrar(actual.usuario(), id);
	}
}
