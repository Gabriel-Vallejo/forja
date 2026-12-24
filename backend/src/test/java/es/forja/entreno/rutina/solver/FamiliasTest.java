package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;

/** Ejercicios de la misma familia en un mismo día (RUT-02). */
class FamiliasTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Test
	void conUnaAlternativaDeOtraFamiliaNoRepiteFamiliaElMismoDia() {
		PlanRutina plan = generar(List.of(extension("a_extension", "extension"), extension("b_extension", "extension"),
				extension("c_sentadilla_hack", "hack")));

		assertThat(plan.dias()).allSatisfy(dia -> assertThat(dia.ejercicios()).extracting(e -> e.idExterno())
				.doesNotContainSubsequence("a_extension", "b_extension")
				.doesNotContainSubsequence("b_extension", "a_extension"));
	}

	@Test
	void sinAlternativaSigueHabiendoPlan() {
		PlanRutina plan = generar(List.of(extension("a_extension", "extension"), extension("b_extension", "extension"),
				extension("c_extension", "extension")));

		assertThat(plan.dias()).allSatisfy(dia -> assertThat(dia.ejercicios()).isNotEmpty());
		assertThat(plan.holguras()).noneMatch(h -> h.tipo().equals(Textos.VOLUMEN) && h.codigo().equals("cuadriceps"));
	}

	private static EjercicioRutina extension(String id, String familia) {
		return new EjercicioRutina(new EjercicioCandidato(id, id, Patron.AISLAMIENTO_PIERNA, Set.of(), false, false,
				Agarre.NINGUNO, false, familia, RangoMovimiento.COMPLETO, "maquina", true, Set.of("cuadriceps")), true,
				false, false, "Máquina", Map.of("cuadriceps", EjercicioRutina.PESO_PRIMARIO));
	}

	private static PlanRutina generar(List<EjercicioRutina> ejercicios) {
		return GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()),
				new EntradaRutina(3, 45, Set.of("maquina"), Set.of(), List.of(), 1, List.of()));
	}
}
