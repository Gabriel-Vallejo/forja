package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.LongStream;
import java.util.stream.Stream;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina.Sesion;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.DiaPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.EjercicioPlan;
import es.forja.entreno.rutina.solver.CasosEstres.Caso;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Patron;

/**
 * Estrés de los topes duros del ADR 0010 §1: {@value #CASOS} entradas aleatorias con semilla fija (series fijadas,
 * partida, restricciones, movilidad y proporciones incluidas), con un límite determinista bajo para que la suite no
 * tarde. Cada plan, sea de la resolución normal o de una de las relajaciones, cumple todos los topes y ningún ejercicio
 * incumple las restricciones. Si un caso falla, su semilla lo reproduce.
 */
class GeneradorTopesTest {

	private static final int CASOS = 200;
	private static final int SEGUNDOS_POR_MINUTO = 60;
	private static final double DOBLE = 2.0;
	private static final ConfiguracionRutina CONFIG = ConfiguracionDePrueba.conTiempo(0.15, 0.01);
	private static final Sesion S = CONFIG.sesion();

	static Stream<Long> semillas() {
		return LongStream.range(1000, 1000 + CASOS).boxed();
	}

	@ParameterizedTest(name = "semilla {0}")
	@MethodSource("semillas")
	void elPlanCumpleTodosLosTopesYLasRestricciones(long semilla) {
		Caso caso = CasosEstres.caso(semilla);
		Map<String, EjercicioRutina> porId = caso.porId();

		PlanRutina plan = new GeneradorRutina(CONFIG).generar(caso.catalogo(), caso.entrada());

		assertThat(plan.dias()).hasSize(caso.entrada().dias());
		Map<String, Double> semana = new HashMap<>();
		Map<String, Integer> diasDirectos = new HashMap<>();
		for (DiaPlan dia : plan.dias()) {
			comprobarDia(dia, porId, caso.entrada().minutos(), semana, diasDirectos);
		}
		semana.forEach((m, series) -> assertThat(series).as("semana, %s", m)
				.isLessThanOrEqualTo(CONFIG.volumen().rango(m).maximo()));
		diasDirectos.forEach((m, dias) -> assertThat(dias).as("días directos de %s", m)
				.isLessThanOrEqualTo(S.frecuenciaMaxima()));
		basicosNoSeguidos(plan.dias(), porId);
		plan.dias().stream().flatMap(d -> d.ejercicios().stream()).map(e -> porId.get(e.idExterno()))
				.forEach(e -> assertThat(FiltroRestricciones.cumple(e.candidato(), caso.entrada().restricciones()))
						.as(e.idExterno()).isTrue());
	}

	private static void comprobarDia(DiaPlan dia, Map<String, EjercicioRutina> porId, int minutos,
			Map<String, Double> semana, Map<String, Integer> diasDirectos) {
		String d = "día " + dia.dia();
		int seriesDia = 0;
		int pesados = 0;
		int seriesPesadas = 0;
		Map<String, Integer> directas = new HashMap<>();
		Map<String, Integer> dobles = new HashMap<>();
		Map<Patron, Integer> ejerciciosPatron = new HashMap<>();
		Map<Patron, Integer> seriesPatron = new HashMap<>();
		for (EjercicioPlan p : dia.ejercicios()) {
			EjercicioRutina e = porId.get(p.idExterno());
			assertThat(p.series()).as(d).isBetween(S.seriesMinimasPorEjercicio(), S.seriesMaximasPorEjercicio());
			seriesDia += p.series();
			if (e.basicoPesado()) {
				pesados++;
				seriesPesadas += p.series();
			}
			ejerciciosPatron.merge(e.patron(), 1, Integer::sum);
			seriesPatron.merge(e.patron(), p.series(), Integer::sum);
			e.musculos().forEach((m, peso) -> {
				dobles.merge(m, peso * p.series(), Integer::sum);
				semana.merge(m, peso * p.series() / DOBLE, Double::sum);
				if (peso == EjercicioRutina.PESO_PRIMARIO) {
					directas.merge(m, p.series(), Integer::sum);
				}
			});
		}
		assertThat(dia.segundos()).as(d).isLessThanOrEqualTo(minutos * SEGUNDOS_POR_MINUTO);
		assertThat(seriesDia).as(d).isLessThanOrEqualTo(S.seriesMaximasPorSesion());
		assertThat(dia.ejercicios()).as(d).hasSizeLessThanOrEqualTo(S.ejerciciosMaximos());
		assertThat(pesados).as(d).isLessThanOrEqualTo(S.basicosPesadosMaximos());
		assertThat(seriesPesadas).as(d).isLessThanOrEqualTo(S.seriesPesadasMaximas());
		directas.forEach((m, n) -> assertThat(n).as("%s, directas de %s", d, m)
				.isLessThanOrEqualTo(S.seriesMaximasPorMusculoYDia()));
		dobles.forEach((m, n) -> assertThat(n / DOBLE).as("%s, fraccionales de %s", d, m)
				.isLessThanOrEqualTo(S.seriesFraccionalesMaximasPorMusculoYDia()));
		directas.keySet().forEach(m -> diasDirectos.merge(m, 1, Integer::sum));
		ejerciciosPatron.values().forEach(n -> assertThat(n).as(d).isLessThanOrEqualTo(S.maximoPorPatron()));
		seriesPatron.forEach((p, n) -> {
			if (!ModeloRutina.SIN_TOPE_DE_SERIES_POR_DIA.contains(p)) {
				assertThat(n).as("%s, %s", d, p).isLessThanOrEqualTo(S.seriesMaximasPorPatronYDia());
			}
		});
	}

	private static void basicosNoSeguidos(List<DiaPlan> dias, Map<String, EjercicioRutina> porId) {
		for (int d = 0; d + 1 < dias.size(); d++) {
			List<String> manana = dias.get(d + 1).ejercicios().stream().map(EjercicioPlan::idExterno).toList();
			dias.get(d).ejercicios().stream().filter(e -> porId.get(e.idExterno()).basicoPesado())
					.forEach(e -> assertThat(manana).as("básico pesado seguido").doesNotContain(e.idExterno()));
		}
	}
}
