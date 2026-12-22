package es.forja.dieta.api;

import java.util.List;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.dieta.modelo.Cesta;
import es.forja.dieta.modelo.DatosObjetivos;
import es.forja.dieta.modelo.LimitesCesta;
import es.forja.dieta.modelo.ObjetivosDieta;
import es.forja.dieta.modelo.ProductoCesta;
import es.forja.dieta.servicio.CalculoObjetivos;
import es.forja.dieta.servicio.OptimizadorCesta;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Objetivos y cesta más barata (ProteEuro). Las dos rutas calculan y responden: no guardan nada ni dejan datos en el
 * log (ADR 0011).
 */
@RestController
@RequestMapping("/api/v1/dieta")
public class DietaControlador {

	private static final int MAXIMO_PRODUCTOS = 100;

	/** Cuerpo de {@code POST /cesta/optimizar}. */
	public record SolicitudCesta(
			@NotEmpty @Size(max = MAXIMO_PRODUCTOS) List<@NotNull @Valid ProductoCesta> productos,
			@NotNull @Valid LimitesCesta limites) {
	}

	private final OptimizadorCesta optimizador;

	public DietaControlador(OptimizadorCesta optimizador) {
		this.optimizador = optimizador;
	}

	@PostMapping("/objetivos")
	public ObjetivosDieta objetivos(@Valid @RequestBody DatosObjetivos datos) {
		return CalculoObjetivos.calcular(datos);
	}

	@PostMapping("/cesta/optimizar")
	public Cesta optimizar(@Valid @RequestBody SolicitudCesta solicitud) {
		return optimizador.optimizar(solicitud.productos(), solicitud.limites());
	}
}
