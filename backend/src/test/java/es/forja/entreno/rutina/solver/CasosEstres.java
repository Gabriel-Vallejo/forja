package es.forja.entreno.rutina.solver;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import es.forja.entreno.movilidad.modelo.TestMovilidad;
import es.forja.entreno.movilidad.modelo.Tramo;
import es.forja.entreno.proporciones.modelo.Proporcion;
import es.forja.entreno.proporciones.modelo.TramoProporcion;
import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina.Partida;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.modelo.Region;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.TipoRestriccion;

/**
 * Entradas aleatorias con semilla fija para el test de estrés de los topes (ADR 0010 §1): días 2-6, minutos 30-120,
 * material, prioritarios, series fijadas hasta 30, exclusiones, restricciones de todos los tipos, movilidad,
 * proporciones y plan de partida, sobre un catálogo sintético que usa los ids que citan las reglas de movilidad y de
 * palancas (para que esas reglas puntúen de verdad).
 */
final class CasosEstres {

	static final List<String> MUSCULOS = List.of("pecho", "dorsales", "espalda_media", "cuadriceps",
			"isquiotibiales", "gluteos", "biceps", "triceps", "deltoides_lateral", "gemelos");
	static final List<String> MATERIALES = List.of("barra", "barra_ez", "mancuerna", "maquina", "kettlebell",
			"peso_corporal");
	private static final List<Patron> PATRONES = List.of(Patron.SENTADILLA, Patron.BISAGRA, Patron.ZANCADA,
			Patron.EMPUJE_HORIZONTAL, Patron.EMPUJE_VERTICAL, Patron.TRACCION_HORIZONTAL, Patron.TRACCION_VERTICAL,
			Patron.AISLAMIENTO_BRAZO, Patron.AISLAMIENTO_PIERNA, Patron.CORE);
	/** Ids citados por las reglas de movilidad y de palancas, con el patrón que tienen en el catálogo real. */
	private static final Map<String, Patron> CITADOS = Map.ofEntries(Map.entry("Leg_Press", Patron.SENTADILLA),
			Map.entry("Hack_Squat", Patron.SENTADILLA), Map.entry("Goblet_Squat", Patron.SENTADILLA),
			Map.entry("Barbell_Squat", Patron.SENTADILLA), Map.entry("Front_Barbell_Squat", Patron.SENTADILLA),
			Map.entry("Dumbbell_Bench_Press", Patron.EMPUJE_HORIZONTAL),
			Map.entry("Barbell_Deadlift", Patron.BISAGRA), Map.entry("Sumo_Deadlift", Patron.BISAGRA),
			Map.entry("Trap_Bar_Deadlift", Patron.BISAGRA),
			Map.entry("Standing_Military_Press", Patron.EMPUJE_VERTICAL),
			Map.entry("Incline_Dumbbell_Press", Patron.EMPUJE_HORIZONTAL));
	private static final List<TipoRestriccion> TIPOS = List.of(TipoRestriccion.values());
	private static final int EXTRA_MIN = 8;
	private static final int EXTRA_MAX = 24;
	private static final int PASO_MINUTOS = 15;
	private static final int MAXIMO_FIJADAS = 30;

	record Caso(CatalogoRutina catalogo, EntradaRutina entrada) {

		Map<String, EjercicioRutina> porId() {
			Map<String, EjercicioRutina> mapa = new LinkedHashMap<>();
			catalogo.ejercicios().forEach(e -> mapa.put(e.idExterno(), e));
			return mapa;
		}
	}

	private CasosEstres() {
	}

	static Caso caso(long semilla) {
		Random azar = new Random(semilla);
		List<EjercicioRutina> ejercicios = new ArrayList<>();
		// En orden de id: el de Map.ofEntries cambia con cada JVM y la semilla dejaría de reproducir el caso.
		new java.util.TreeMap<>(CITADOS).forEach((id, patron) -> ejercicios.add(ejercicio(azar, id, patron)));
		int extra = EXTRA_MIN + azar.nextInt(EXTRA_MAX - EXTRA_MIN + 1);
		for (int i = 0; i < extra; i++) {
			ejercicios.add(ejercicio(azar, "x%02d".formatted(i), elegir(azar, PATRONES)));
		}
		ejercicios.sort(java.util.Comparator.comparing(EjercicioRutina::idExterno));
		int dias = 2 + azar.nextInt(5);
		EntradaRutina entrada = new EntradaRutina(dias, 30 + PASO_MINUTOS * azar.nextInt(7), material(azar),
				subconjunto(azar, ejercicios, 3), prioritarios(azar), 1 + azar.nextInt(2), restricciones(azar),
				movilidad(azar), fijadas(azar, ejercicios), Set.of(), partida(azar, ejercicios, dias),
				proporciones(azar));
		Map<String, String> nombres = new LinkedHashMap<>();
		MUSCULOS.forEach(m -> nombres.put(m, "Músculo " + m));
		return new Caso(new CatalogoRutina(List.copyOf(ejercicios), nombres), entrada);
	}

	private static <T> T elegir(Random azar, List<T> opciones) {
		return opciones.get(azar.nextInt(opciones.size()));
	}

	private static EjercicioRutina ejercicio(Random azar, String id, Patron patron) {
		Set<Region> regiones = EnumSet.noneOf(Region.class);
		for (Region r : List.of(Region.HOMBRO, Region.RODILLA, Region.COLUMNA_LUMBAR, Region.MUNECA)) {
			if (azar.nextInt(3) == 0) {
				regiones.add(r);
			}
		}
		String material = elegir(azar, MATERIALES);
		EjercicioCandidato candidato = new EjercicioCandidato(id, "Ejercicio " + id, patron, regiones,
				azar.nextBoolean(), azar.nextInt(8) == 0, elegir(azar, List.of(Agarre.values())), azar.nextInt(4) == 0,
				"f" + patron.ordinal(), elegir(azar, List.of(RangoMovimiento.values())), material, true, Set.of());
		Map<String, Integer> musculos = new LinkedHashMap<>();
		musculos.put(elegir(azar, MUSCULOS), EjercicioRutina.PESO_PRIMARIO);
		if (azar.nextBoolean()) {
			musculos.putIfAbsent(elegir(azar, MUSCULOS), EjercicioRutina.PESO_PRIMARIO);
		}
		for (int i = azar.nextInt(3); i > 0; i--) {
			musculos.putIfAbsent(elegir(azar, MUSCULOS), EjercicioRutina.PESO_SECUNDARIO);
		}
		boolean compuesto = patron != Patron.AISLAMIENTO_BRAZO && patron != Patron.AISLAMIENTO_PIERNA
				&& azar.nextInt(4) > 0;
		return new EjercicioRutina(Primarios.en(candidato, musculos), azar.nextInt(10) > 0, compuesto,
				azar.nextInt(3) == 0, material, musculos);
	}

	private static Set<String> material(Random azar) {
		Set<String> material = new HashSet<>();
		MATERIALES.forEach(m -> {
			if (azar.nextInt(4) > 0) {
				material.add(m);
			}
		});
		return Set.copyOf(material);
	}

	private static Set<String> subconjunto(Random azar, List<EjercicioRutina> ejercicios, int maximo) {
		Set<String> ids = new HashSet<>();
		for (int i = azar.nextInt(maximo + 1); i > 0; i--) {
			ids.add(elegir(azar, ejercicios).idExterno());
		}
		return Set.copyOf(ids);
	}

	private static List<String> prioritarios(Random azar) {
		List<String> lista = new ArrayList<>();
		for (int i = azar.nextInt(EntradaRutina.MAXIMO_PRIORITARIOS + 1); i > 0; i--) {
			String m = elegir(azar, MUSCULOS);
			if (!lista.contains(m)) {
				lista.add(m);
			}
		}
		return List.copyOf(lista);
	}

	private static List<Restriccion> restricciones(Random azar) {
		List<Restriccion> lista = new ArrayList<>();
		for (int i = azar.nextInt(4); i > 0; i--) {
			boolean porRegion = azar.nextBoolean();
			lista.add(new Restriccion(porRegion ? elegir(azar, List.of(Region.HOMBRO, Region.RODILLA)) : null,
					Lado.AMBOS, porRegion ? null : elegir(azar, PATRONES), elegir(azar, TIPOS), null, Estado.ACTUAL,
					azar.nextInt(4) == 0 ? Origen.PROFESIONAL : Origen.USUARIO, null));
		}
		return List.copyOf(lista);
	}

	private static Map<TestMovilidad, Tramo> movilidad(Random azar) {
		Map<TestMovilidad, Tramo> tramos = new EnumMap<>(TestMovilidad.class);
		for (TestMovilidad t : TestMovilidad.values()) {
			if (azar.nextBoolean()) {
				tramos.put(t, elegir(azar, List.of(Tramo.values())));
			}
		}
		return tramos;
	}

	private static Map<Proporcion, TramoProporcion> proporciones(Random azar) {
		Map<Proporcion, TramoProporcion> tramos = new EnumMap<>(Proporcion.class);
		for (Proporcion p : Proporcion.values()) {
			if (azar.nextInt(3) > 0) {
				tramos.put(p, elegir(azar, List.of(TramoProporcion.values())));
			}
		}
		return tramos;
	}

	private static Map<String, Integer> fijadas(Random azar, List<EjercicioRutina> ejercicios) {
		Map<String, Integer> fijadas = new LinkedHashMap<>();
		if (azar.nextInt(3) == 0) {
			for (int i = 1 + azar.nextInt(3); i > 0; i--) {
				fijadas.put(elegir(azar, ejercicios).idExterno(), 1 + azar.nextInt(MAXIMO_FIJADAS));
			}
		}
		return fijadas;
	}

	private static Partida partida(Random azar, List<EjercicioRutina> ejercicios, int dias) {
		if (azar.nextInt(3) > 0) {
			return Partida.NINGUNA;
		}
		Map<String, List<Integer>> series = new LinkedHashMap<>();
		for (int i = 2 + azar.nextInt(6); i > 0; i--) {
			List<Integer> porDia = new ArrayList<>();
			for (int d = 0; d < dias; d++) {
				porDia.add(azar.nextInt(3) == 0 ? 2 + azar.nextInt(4) : 0);
			}
			series.put(elegir(azar, ejercicios).idExterno(), porDia);
		}
		return new Partida(series, azar.nextBoolean() ? 6 : 0);
	}
}
