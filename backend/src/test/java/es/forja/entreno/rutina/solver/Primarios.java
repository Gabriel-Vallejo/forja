package es.forja.entreno.rutina.solver;

import java.util.Map;
import java.util.stream.Collectors;

import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.restricciones.filtro.EjercicioCandidato;

/** Copia en el candidato los músculos primarios de la rutina, para los catálogos aleatorios de prueba. */
final class Primarios {

	private Primarios() {
	}

	static EjercicioCandidato en(EjercicioCandidato c, Map<String, Integer> musculos) {
		return new EjercicioCandidato(c.idExterno(), c.nombre(), c.patron(), c.regiones(), c.cargaAxial(), c.impacto(),
				c.agarre(), c.porEncimaCabeza(), c.familiaSustitucion(), c.rango(), c.implemento(), c.curado(),
				musculos.keySet().stream().filter(m -> musculos.get(m) == EjercicioRutina.PESO_PRIMARIO)
						.collect(Collectors.toSet()));
	}
}
