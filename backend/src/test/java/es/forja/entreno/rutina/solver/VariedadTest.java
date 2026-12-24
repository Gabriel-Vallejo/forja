package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.PruebaConMysql;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;

/** «Más variedad» cambia los accesorios y deja los básicos, que son con los que se mide el progreso (RUT-05). */
@PruebaConMysql
class VariedadTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Autowired
	private ServicioRutina servicio;

	@Test
	void conMasVariedadCambianLosAccesoriosYSeQuedanLosBasicos() {
		SoftAssertions comprobar = new SoftAssertions();
		for (int dias = 3; dias <= 4; dias++) {
			Set<String> antes = ejercicios(generar(dias, Set.of()));
			Set<String> despues = ejercicios(generar(dias, antes));
			Set<String> basicos = antes.stream().filter(this::esBasico).collect(Collectors.toCollection(TreeSet::new));
			Set<String> accesorios = antes.stream().filter(id -> !esBasico(id))
					.collect(Collectors.toCollection(TreeSet::new));
			long seQuedan = basicos.stream().filter(despues::contains).count();
			long cambian = accesorios.stream().filter(id -> !despues.contains(id)).count();
			System.out.println(dias + " días: básicos " + seQuedan + "/" + basicos.size() + ", accesorios cambiados "
					+ cambian + "/" + accesorios.size());
			comprobar.assertThat(seQuedan).as(dias + " días, básicos que siguen").isGreaterThanOrEqualTo(
					(basicos.size() * 3 + 3) / 4);
			comprobar.assertThat(cambian).as(dias + " días, accesorios que cambian")
					.isGreaterThanOrEqualTo(accesorios.size() / 3);
		}
		comprobar.assertAll();
	}

	private boolean esBasico(String id) {
		EjercicioRutina e = servicio.catalogo().ejercicios().stream().filter(x -> x.idExterno().equals(id)).findFirst()
				.orElseThrow();
		return Terminos.basicoPrincipal(ConfiguracionDePrueba.estandar(), e);
	}

	private static Set<String> ejercicios(PlanRutina plan) {
		return plan.dias().stream().flatMap(d -> d.ejercicios().stream()).map(PlanRutina.EjercicioPlan::idExterno)
				.collect(Collectors.toCollection(TreeSet::new));
	}

	private PlanRutina generar(int dias, Set<String> evitar) {
		return GENERADOR.generar(servicio.catalogo(),
				new EntradaRutina(dias, 60, GeneradorCatalogoRealTest.MATERIAL_COMPLETO, Set.of(), List.of(),
						EntradaRutina.FRECUENCIA_POR_DEFECTO, List.of(), java.util.Map.of(), java.util.Map.of(), evitar,
						EntradaRutina.Partida.NINGUNA));
	}
}
