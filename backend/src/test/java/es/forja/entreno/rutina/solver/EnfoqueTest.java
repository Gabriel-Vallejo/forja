package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Set;

import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.PruebaConMysql;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;

/** «Enfocar» un músculo nunca le da menos series que no enfocarlo, y el plan dice cuántas gana (RUT-08). */
@PruebaConMysql
class EnfoqueTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Autowired
	private ServicioRutina servicio;

	@Test
	void enfocarNoQuitaSeriesAlMusculoEnfocadoYSeMide() {
		SoftAssertions comprobar = new SoftAssertions();
		List<Set<String>> materiales = List.of(GeneradorCatalogoRealTest.MATERIAL_COMPLETO,
				Set.of("mancuerna", "peso_corporal"));
		for (Set<String> material : materiales) {
			for (int dias = 3; dias <= 4; dias++) {
				for (List<String> foco : List.of(List.of("gluteos"), List.of("pecho", "biceps"))) {
					PlanRutina sin = generar(dias, material, List.of());
					PlanRutina con = generar(dias, material, foco);
					String caso = material.size() + " materiales, " + dias + " días, " + foco;
					for (String musculo : foco) {
						comprobar.assertThat(series(con, musculo)).as(caso + ", " + musculo)
								.isGreaterThanOrEqualTo(series(sin, musculo));
					}
					comprobar.assertThat(con.notas()).as(caso).anyMatch(n -> n.startsWith(Textos.PREFIJO_ENFOQUE));
					comprobar.assertThat(sin.notas()).as(caso).noneMatch(n -> n.startsWith(Textos.PREFIJO_ENFOQUE));
				}
			}
		}
		comprobar.assertAll();
	}

	private PlanRutina generar(int dias, Set<String> material, List<String> foco) {
		return GENERADOR.generar(servicio.catalogo(), new EntradaRutina(dias, 60, material, Set.of(), foco,
				EntradaRutina.FRECUENCIA_POR_DEFECTO, List.of()));
	}

	private static double series(PlanRutina plan, String musculo) {
		return plan.volumen().stream().filter(v -> v.musculo().equals(musculo)).findFirst().orElseThrow().series();
	}
}
