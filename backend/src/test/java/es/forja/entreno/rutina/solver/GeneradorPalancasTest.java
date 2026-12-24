package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

import org.junit.jupiter.api.Test;

import es.forja.entreno.proporciones.modelo.Proporcion;
import es.forja.entreno.proporciones.modelo.TramoProporcion;
import java.util.Set;

import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.DiaPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.VolumenMusculo;
import es.forja.entreno.rutina.solver.CasosEstres.Caso;

/**
 * Desempate por proporciones en dos fases (ADR 0010 §2): con o sin proporciones, el volumen de cada músculo y las
 * series de cada día son idénticos y el objetivo pierde como mucho la tolerancia; solo cambia qué ejercicios las
 * llevan, y nunca a peor en las palancas.
 */
class GeneradorPalancasTest {

	private static final int CASOS = 40;
	private static final ConfiguracionRutina CONFIG = ConfiguracionDePrueba.conTiempo(0.2, 0.01);
	private static final GeneradorRutina GENERADOR = new GeneradorRutina(CONFIG);

	@Test
	void conYSinProporcionesElVolumenYLasSeriesPorDiaSonIdenticos() {
		for (long semilla : LongStream.range(5000, 5000 + CASOS).toArray()) {
			Caso caso = CasosEstres.caso(semilla);
			EntradaRutina con = caso.entrada();
			PlanRutina base = GENERADOR.generar(caso.catalogo(), con.conProporciones(Map.of()));
			PlanRutina desempatado = GENERADOR.generar(caso.catalogo(), con);

			assertThat(volumen(desempatado)).as("semilla %d", semilla).isEqualTo(volumen(base));
			assertThat(seriesPorDia(desempatado)).as("semilla %d", semilla).isEqualTo(seriesPorDia(base));
			assertThat(desempatado.objetivo()).as("semilla %d", semilla)
					.isGreaterThanOrEqualTo(base.objetivo() - CONFIG.pesos().palancasTolerancia());
			long puntosBase = puntos(base, con);
			long puntosCon = puntos(desempatado, con);
			assertThat(puntosCon).as("semilla %d", semilla).isGreaterThanOrEqualTo(puntosBase);
		}
	}

	/**
	 * Dos sentadillas gemelas (mismos músculos y atributos): el tramo de envergadura decide cuál lleva las series, sin
	 * cambiar nada más. Si la fase 2 no hiciera nada, uno de los dos tramos no movería ninguna serie.
	 */
	@Test
	void entreDosGemelasLasSeriesVanALaQueFavoreceElTramo() {
		CatalogoRutina catalogo = new CatalogoRutina(List.of(gemela("Sumo_Deadlift"), gemela("Barbell_Deadlift"),
				otro("p_press", Patron.EMPUJE_HORIZONTAL, "pecho"), otro("p_remo", Patron.TRACCION_HORIZONTAL,
						"espalda_media"), otro("p_jalon", Patron.TRACCION_VERTICAL, "dorsales"),
				otro("p_bisagra", Patron.BISAGRA, "isquiotibiales")), Map.of());
		EntradaRutina entrada = new EntradaRutina(2, 60, Set.of("maquina"), Set.of(), List.of(), 1, List.of());
		GeneradorRutina generador = new GeneradorRutina(ConfiguracionDePrueba.estandar());

		PlanRutina base = generador.generar(catalogo, entrada);
		for (TramoProporcion tramo : List.of(TramoProporcion.LARGO, TramoProporcion.CORTO)) {
			EntradaRutina con = entrada.conProporciones(Map.of(Proporcion.ENVERGADURA_ALTURA, tramo));
			PlanRutina plan = generador.generar(catalogo, con);
			String favorecida = tramo == TramoProporcion.LARGO ? "Barbell_Deadlift" : "Sumo_Deadlift";

			assertThat(volumen(plan)).isEqualTo(volumen(base));
			assertThat(seriesPorDia(plan)).isEqualTo(seriesPorDia(base));
			assertThat(seriesDe(plan, favorecida)).as(tramo.codigo())
					.isEqualTo(seriesDe(base, "Barbell_Deadlift") + seriesDe(base, "Sumo_Deadlift"));
			assertThat(plan.dias().stream().flatMap(d -> d.ejercicios().stream())
					.filter(e -> e.idExterno().equals(favorecida)).findFirst().orElseThrow().anotaciones())
					.anyMatch(a -> a.contains(ReglasPalancas.POR_QUE));
			assertThat(plan.contribuciones()).filteredOn(c -> c.idExterno().equals(favorecida)).singleElement()
					.satisfies(c -> assertThat(c.terminos()).doesNotContainKey(Terminos.PALANCAS));
		}
	}

	private static EjercicioRutina gemela(String id) {
		return gemela(id, false);
	}

	private static EjercicioRutina gemela(String id, boolean posicionEstirada) {
		return new EjercicioRutina(new EjercicioCandidato(id, id, Patron.SENTADILLA, Set.of(), false, false,
				Agarre.NINGUNO, false, "sentadilla", RangoMovimiento.COMPLETO, "maquina", true, Set.of("cuadriceps")), true, true, posicionEstirada,
				"Máquina", Map.of("cuadriceps", 2, "gluteos", 1));
	}

	private static EjercicioRutina otro(String id, Patron patron, String musculo) {
		return new EjercicioRutina(new EjercicioCandidato(id, id, patron, Set.of(), false, false, Agarre.NINGUNO,
				false, null, RangoMovimiento.COMPLETO, "maquina", true, Set.of(musculo)), true, true, false, "Máquina",
				Map.of(musculo, 2));
	}

	private static int seriesDe(PlanRutina plan, String id) {
		return plan.dias().stream().flatMap(d -> d.ejercicios().stream()).filter(e -> e.idExterno().equals(id))
				.mapToInt(e -> e.series()).sum();
	}

	@Test
	void sinProporcionesElPlanNoCambiaNiLlevaPalancas() {
		Caso caso = CasosEstres.caso(7);
		EntradaRutina sin = caso.entrada().conProporciones(Map.of());

		PlanRutina plan = GENERADOR.generar(caso.catalogo(), sin);

		assertThat(GENERADOR.generar(caso.catalogo(), sin)).isEqualTo(plan);
		plan.contribuciones().forEach(c -> assertThat(c.terminos()).doesNotContainKey(Terminos.PALANCAS));
		plan.dias().forEach(d -> d.ejercicios().forEach(e -> assertThat(e.anotaciones())
				.noneMatch(a -> a.contains(ReglasPalancas.POR_QUE))));
	}

	@Test
	void conEnvergaduraLargaElPesoMuertoLlevaElPorQueDeLasProporciones() {
		Map<Proporcion, TramoProporcion> largo = Map.of(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.LARGO);

		assertThat(ReglasPalancas.puntos(largo)).containsOnlyKeys("Barbell_Deadlift");
		assertThat(ReglasPalancas.motivos("Barbell_Deadlift", largo)).singleElement().asString()
				.contains("suele ir bien a gente con tus proporciones; pruébalo").contains("envergadura_altura");
		assertThat(ReglasPalancas.motivos("Sumo_Deadlift", largo)).isEmpty();
		assertThat(ReglasPalancas.puntos(Map.of(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.CORTO)))
				.containsOnlyKeys("Sumo_Deadlift");
	}

	/** INV-13: un tramo de fémur/torso guardado de antes no puntúa ni se cita. */
	@Test
	void elFemurTorsoYaNoCuentaEnNingunTramo() {
		for (TramoProporcion tramo : TramoProporcion.values()) {
			Map<Proporcion, TramoProporcion> femur = Map.of(Proporcion.FEMUR_TORSO, tramo);
			assertThat(ReglasPalancas.puntos(femur)).isEmpty();
			for (String id : java.util.List.of("Barbell_Squat", "Leg_Press", "Hack_Squat", "Goblet_Squat")) {
				assertThat(ReglasPalancas.motivos(id, femur)).isEmpty();
			}
		}
	}

	@Test
	void lasPalancasNoAparecenEnLasContribucionesDelObjetivo() {
		PlanRutina plan = GENERADOR.generar(CasosEstres.caso(7).catalogo(),
				CasosEstres.caso(7).entrada().conProporciones(Map.of(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.LARGO)));

		assertThat(plan.contribuciones()).allSatisfy(c -> assertThat(c.terminos()).doesNotContainKey(Terminos.PALANCAS));
	}

	@Test
	void unaAlternativaNoGanaLosPuntosQueElDesempatePuedeCeder() {
		CatalogoRutina catalogo = new CatalogoRutina(List.of(gemela("Sumo_Deadlift", true),
				gemela("Barbell_Deadlift", false)), Map.of());
		EntradaRutina entrada = new EntradaRutina(2, 30, Set.of("maquina"), Set.of(), List.of(), 1, List.of())
				.conProporciones(Map.of(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.LARGO));

		PlanRutina plan = new GeneradorRutina(configuracionParaElMargenDePalancas()).generar(catalogo, entrada);

		assertThat(plan.alternativas()).filteredOn(a -> a.elegido().equals("Barbell_Deadlift"))
				.singleElement().satisfies(a -> {
					assertThat(a.diferencia()).isZero();
					assertThat(a.mensaje()).doesNotContain("gana");
				});
	}

	private static ConfiguracionRutina configuracionParaElMargenDePalancas() {
		return new ConfiguracionRutina(new ConfiguracionRutina.Pesos(0, 1, 0, 0, 10, 100, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 3, 0, 0, 0, 0, 0), new ConfiguracionRutina.Volumen(0, 2, 2, List.of("cuadriceps", "gluteos"), Map.of(), Map.of(),
						Map.of()),
				new ConfiguracionRutina.Basicos(List.of()), new ConfiguracionRutina.Tiempos(1, 0, 0, 0, 0, 0, 0),
				new ConfiguracionRutina.Sesion(2, 2, 0, 8, 2, 0, 6, 6, 20, 11, 2, 10, 4, Map.of(), List.of(), 7, 7),
				new ConfiguracionRutina.Solver(1, 1, 1, 42));
	}

	private static Map<String, Double> volumen(PlanRutina plan) {
		return plan.volumen().stream().collect(Collectors.toMap(VolumenMusculo::musculo, VolumenMusculo::series));
	}

	private static List<Integer> seriesPorDia(PlanRutina plan) {
		return plan.dias().stream().map(GeneradorPalancasTest::series).toList();
	}

	private static int series(DiaPlan dia) {
		return dia.ejercicios().stream().mapToInt(e -> e.series()).sum();
	}

	private static long puntos(PlanRutina plan, EntradaRutina entrada) {
		Map<String, Integer> p = ReglasPalancas.puntos(entrada.proporciones());
		return plan.dias().stream().flatMap(d -> d.ejercicios().stream())
				.mapToLong(e -> (long) p.getOrDefault(e.idExterno(), 0) * e.series()).sum();
	}
}
