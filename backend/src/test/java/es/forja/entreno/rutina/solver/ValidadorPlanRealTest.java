package es.forja.entreno.rutina.solver;


import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.PruebaConMysql;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.DiaPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.EjercicioPlan;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.modelo.Region;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.TipoRestriccion;

/**
 * Validador independiente del solver: sobre el catálogo real, con entradas aleatorias de semilla fija (días,
 * duración, material, limitaciones, enfoque, exclusiones y «más variedad»), vuelve a comprobar las reglas duras
 * mirando solo el plan que sale, sin usar el modelo.
 */
@PruebaConMysql
class ValidadorPlanRealTest {

	private static final int CASOS = 40;
	private static final ConfiguracionRutina CONFIG = ConfiguracionDePrueba.estandar();
	private static final List<Set<String>> MATERIALES = List.of(GeneradorCatalogoRealTest.MATERIAL_COMPLETO,
			Set.of("mancuerna", "peso_corporal"), Set.of("barra", "maquina", "polea", "barra_ez"),
			Set.of("peso_corporal"), Set.of("mancuerna", "banda", "peso_corporal"));
	private static final int[] MINUTOS = { 30, 45, 60, 75, 90 };
	private static final List<String> MUSCULOS = ConfiguracionDePrueba.MUSCULOS_GRANDES.stream().sorted().toList();

	@Autowired
	private ServicioRutina servicio;

	@Test
	void ningunPlanRompeUnaReglaDura() {
		Map<String, EjercicioRutina> porId = servicio.catalogo().ejercicios().stream()
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		List<String> ids = porId.keySet().stream().sorted().toList();
		GeneradorRutina generador = new GeneradorRutina(ConfiguracionDePrueba.conTiempo(0.2, 0.01));
		SoftAssertions comprobar = new SoftAssertions();
		for (int semilla = 0; semilla < CASOS; semilla++) {
			Random r = new Random(semilla);
			List<Restriccion> limitaciones = limitaciones(r);
			Set<String> material = MATERIALES.get(r.nextInt(MATERIALES.size()));
			Set<String> excluidos = r.ints(r.nextInt(8), 0, ids.size()).mapToObj(ids::get).collect(Collectors.toSet());
			Set<String> anteriores = r.nextBoolean() ? Set.of()
					: r.ints(20, 0, ids.size()).mapToObj(ids::get).collect(Collectors.toSet());
			List<String> prioritarios = r.nextBoolean() ? List.of()
					: List.of(MUSCULOS.get(r.nextInt(MUSCULOS.size())));
			EntradaRutina entrada = new EntradaRutina(2 + r.nextInt(5), MINUTOS[r.nextInt(MINUTOS.length)], material,
					excluidos, prioritarios, EntradaRutina.FRECUENCIA_POR_DEFECTO, limitaciones, Map.of(), Map.of(),
					anteriores, EntradaRutina.Partida.NINGUNA);

			PlanRutina plan = generador.generar(servicio.catalogo(), entrada);

			validar(comprobar, "semilla " + semilla + " " + entrada.dias() + "x" + entrada.minutos(), entrada, plan,
					porId);
		}
		comprobar.assertAll();
	}

	private static List<Restriccion> limitaciones(Random r) {
		List<Restriccion> lista = new ArrayList<>();
		for (int i = r.nextInt(3); i > 0; i--) {
			TipoRestriccion tipo = TipoRestriccion.values()[r.nextInt(TipoRestriccion.values().length)];
			boolean porRegion = r.nextInt(4) > 0;
			lista.add(new Restriccion(porRegion ? Region.values()[r.nextInt(Region.values().length)] : null,
					Lado.values()[0], porRegion ? null : Patron.values()[r.nextInt(Patron.values().length)], tipo, null,
					Estado.ACTUAL, Origen.USUARIO, null));
		}
		return lista;
	}

	private static void validar(SoftAssertions comprobar, String caso, EntradaRutina entrada, PlanRutina plan,
			Map<String, EjercicioRutina> porId) {
		ConfiguracionRutina.Sesion sesion = CONFIG.sesion();
		comprobar.assertThat(plan.dias()).as(caso).hasSize(entrada.dias());
		Map<String, Integer> dobles = new HashMap<>();
		List<Integer> diasDePesoMuerto = new ArrayList<>();
		Set<String> pesadosDeAyer = Set.of();
		for (DiaPlan dia : plan.dias()) {
			String donde = caso + ", día " + dia.dia();
			comprobar.assertThat(dia.segundos()).as(donde + ", duración").isLessThanOrEqualTo(entrada.minutos() * 60);
			comprobar.assertThat(dia.ejercicios()).as(donde).hasSizeLessThanOrEqualTo(sesion.ejerciciosMaximos());
			comprobar.assertThat(dia.ejercicios().stream().mapToInt(EjercicioPlan::series).sum()).as(donde + ", series")
					.isLessThanOrEqualTo(sesion.seriesMaximasPorSesion());
			Map<Patron, Integer> porPatron = new HashMap<>();
			Set<String> pesados = new java.util.HashSet<>();
			int seriesPesadas = 0;
			boolean pesoMuerto = false;
			for (EjercicioPlan e : dia.ejercicios()) {
				EjercicioRutina ej = porId.get(e.idExterno());
				comprobar.assertThat(entrada.material()).as(donde + ", material de " + e.idExterno())
						.contains(ej.candidato().implemento());
				comprobar.assertThat(entrada.exclusiones()).as(donde).doesNotContain(e.idExterno());
				comprobar.assertThat(FiltroRestricciones.cumple(ej.candidato(), entrada.restricciones()))
						.as(donde + ", " + e.idExterno() + " con sus limitaciones").isTrue();
				comprobar.assertThat(ej.candidato().curado() && ej.aptoFuerza()).as(donde + ", " + e.idExterno()).isTrue();
				comprobar.assertThat(e.series()).as(donde + ", " + e.idExterno())
						.isBetween(1, sesion.seriesMaximasPorEjercicio());
				porPatron.merge(ej.patron(), 1, Integer::sum);
				ej.musculos().forEach((m, peso) -> dobles.merge(m, peso * e.series(), Integer::sum));
				if (ej.basicoPesado()) {
					pesados.add(e.idExterno());
					seriesPesadas += e.series();
				}
				pesoMuerto |= "peso_muerto".equals(ej.candidato().familiaSustitucion());
			}
			porPatron.values().forEach(n -> comprobar.assertThat(n).as(donde + ", por patrón")
					.isLessThanOrEqualTo(sesion.maximoPorPatron()));
			comprobar.assertThat(pesados).as(donde + ", básicos pesados")
					.hasSizeLessThanOrEqualTo(sesion.basicosPesadosMaximos());
			comprobar.assertThat(seriesPesadas).as(donde + ", series pesadas")
					.isLessThanOrEqualTo(sesion.seriesPesadasMaximas());
			comprobar.assertThat(java.util.Collections.disjoint(pesados, pesadosDeAyer)).as(donde + ", pesado dos días seguidos").isTrue();
			pesadosDeAyer = pesados;
			if (pesoMuerto) {
				diasDePesoMuerto.add(dia.dia());
			}
		}
		comprobar.assertThat(diasDePesoMuerto).as(caso + ", días de peso muerto").hasSizeLessThanOrEqualTo(2);
		if (diasDePesoMuerto.size() == 2) {
			comprobar.assertThat(diasDePesoMuerto.get(1) - diasDePesoMuerto.get(0)).as(caso + ", peso muerto seguido")
					.isGreaterThan(1);
		}
		dobles.forEach((m, doble) -> comprobar.assertThat(doble).as(caso + ", series de " + m)
				.isLessThanOrEqualTo(2 * CONFIG.volumen().rango(m).maximo()));
	}

}
