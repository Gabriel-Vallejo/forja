package es.forja.entreno.rutina.solver;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

import es.forja.entreno.proporciones.modelo.Proporcion;
import es.forja.entreno.proporciones.modelo.TramoProporcion;

/**
 * Qué variantes puntúan con cada tramo de proporción (ADR 0010 §2). No filtran ni excluyen: solo cuentan en la fase 2
 * del desempate, donde {@code p[e] ∈ {0, 1}}. Heurística de entrenadores (nivel H), no ciencia; solo cita ejercicios del
 * catálogo curado ({@code ReglasPalancasTest} lo comprueba).
 */
public final class ReglasPalancas {

	/** El texto de la regla, tal cual lo pide el ADR. */
	public static final String POR_QUE = "suele ir bien a gente con tus proporciones; pruébalo";
	private static final String FUENTE = " Heurística de entrenadores, no ciencia.";

	private record Regla(Proporcion proporcion, TramoProporcion tramo, Set<String> puntuan) {
	}

	private static final List<Regla> REGLAS = List.of(
			new Regla(Proporcion.FEMUR_TORSO, TramoProporcion.LARGO, Set.of("Leg_Press", "Hack_Squat", "Goblet_Squat")),
			new Regla(Proporcion.FEMUR_TORSO, TramoProporcion.CORTO, Set.of("Barbell_Squat")),
			new Regla(Proporcion.HUMERO_ANTEBRAZO, TramoProporcion.LARGO, Set.of("Dumbbell_Bench_Press")),
			new Regla(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.LARGO, Set.of("Barbell_Deadlift")),
			new Regla(Proporcion.ENVERGADURA_ALTURA, TramoProporcion.CORTO, Set.of("Sumo_Deadlift")));

	/** Una proporción cuyo tramo favorece el ejercicio. */
	public record Favorece(Proporcion proporcion, TramoProporcion tramo) {
	}

	private ReglasPalancas() {
	}

	/** {@code p[e]} de cada ejercicio que puntúa con estos tramos (siempre 1); sin entrada si no puntúa. */
	static Map<String, Integer> puntos(Map<Proporcion, TramoProporcion> tramos) {
		Map<String, Integer> puntos = new TreeMap<>();
		for (Regla r : REGLAS) {
			if (tramos.get(r.proporcion()) == r.tramo()) {
				r.puntuan().forEach(id -> puntos.put(id, 1));
			}
		}
		return puntos;
	}

	/** Las proporciones cuyo tramo favorece este ejercicio; vacío si ninguna. */
	public static List<Favorece> favorecen(String idExterno, Map<Proporcion, TramoProporcion> tramos) {
		List<Favorece> favorecen = new ArrayList<>();
		for (Regla r : REGLAS) {
			if (tramos.get(r.proporcion()) == r.tramo() && r.puntuan().contains(idExterno)) {
				favorecen.add(new Favorece(r.proporcion(), r.tramo()));
			}
		}
		return favorecen;
	}

	/** Por qué el tramo favorece este ejercicio, para las anotaciones del plan; vacío si no lo favorece. */
	static List<String> motivos(String idExterno, Map<Proporcion, TramoProporcion> tramos) {
		return favorecen(idExterno, tramos).stream().map(f -> "Con tramo %s en %s: %s.%s".formatted(
				f.tramo().codigo(), f.proporcion().codigo(), POR_QUE, FUENTE)).toList();
	}

	static Set<String> idsCitados() {
		Set<String> ids = new TreeSet<>();
		REGLAS.forEach(r -> ids.addAll(r.puntuan()));
		return ids;
	}
}
