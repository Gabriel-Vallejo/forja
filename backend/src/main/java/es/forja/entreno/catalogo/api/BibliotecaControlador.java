package es.forja.entreno.catalogo.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.forja.entreno.catalogo.modelo.EjercicioBiblioteca;
import es.forja.entreno.catalogo.repositorio.BibliotecaRepositorio;
import io.swagger.v3.oas.annotations.Operation;

/** Biblioteca de ejercicios. La app busca y filtra sobre la lista completa, que así sirve sin conexión. */
@RestController
@RequestMapping("/api/v1/catalogo/ejercicios")
public class BibliotecaControlador {

	private final BibliotecaRepositorio biblioteca;

	public BibliotecaControlador(BibliotecaRepositorio biblioteca) {
		this.biblioteca = biblioteca;
	}

	@GetMapping
	@Operation(summary = "Catálogo completo de ejercicios, ordenado por nombre")
	public List<EjercicioBiblioteca> ejercicios() {
		return biblioteca.todos();
	}
}
