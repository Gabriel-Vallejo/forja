package es.forja.entreno.rutina.solver;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.PruebaConMysql;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Region;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.TipoRestriccion;

/** Los ejercicios de core no pasan de sus series premiadas: no rellenan el hueco que dejan los demás músculos. */
@PruebaConMysql
class CoreSinRellenoTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Autowired
	private ServicioRutina servicio;

	@Test
	void elCoreNoPasaDeSusSeriesPremiadas() {
		int tope = ConfiguracionDePrueba.estandar().volumen().premiadas("abdominales");
		List<Restriccion> hombro = List.of(new Restriccion(Region.HOMBRO, Lado.values()[0], null,
				TipoRestriccion.EVITAR, null, Estado.ACTUAL, Origen.USUARIO, null));
		Set<String> directos = servicio.catalogo().ejercicios().stream()
				.filter(e -> e.pesoDoble("abdominales") == EjercicioRutina.PESO_PRIMARIO)
				.map(EjercicioRutina::idExterno).collect(Collectors.toSet());
		SoftAssertions comprobar = new SoftAssertions();
		for (Set<String> material : List.of(GeneradorCatalogoRealTest.MATERIAL_COMPLETO,
				Set.of("mancuerna", "peso_corporal"))) {
			for (List<Restriccion> limitaciones : List.of(List.<Restriccion>of(), hombro)) {
				for (int dias = 4; dias <= 5; dias++) {
					for (int minutos : new int[] { 60, 90 }) {
						PlanRutina plan = GENERADOR.generar(servicio.catalogo(),
								new EntradaRutina(dias, minutos, material, Set.of(), List.of(),
										EntradaRutina.FRECUENCIA_POR_DEFECTO, limitaciones, Map.of(), Map.of(),
										Set.of(), EntradaRutina.Partida.NINGUNA));
						int core = plan.dias().stream().flatMap(d -> d.ejercicios().stream())
								.filter(e -> directos.contains(e.idExterno())).mapToInt(PlanRutina.EjercicioPlan::series)
								.sum();
						comprobar.assertThat(core).as(dias + "x" + minutos + " " + material.size() + " materiales, "
								+ limitaciones.size() + " limitaciones").isLessThanOrEqualTo(tope);
					}
				}
			}
		}
		comprobar.assertAll();
	}
}
