package es.forja.entreno.rutina.solver;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina.Pesos;
import es.forja.restricciones.modelo.Patron;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;

/**
 * Términos del objetivo que dependen de las series de un ejercicio. El modelo y la traza usan esta misma cuenta,
 * así que la contribución que enseña la traza es la que maximizó el solver.
 */
final class Terminos {

	static final String COBERTURA_PRIORITARIOS = "cobertura_prioritarios";
	static final String POSICION_ESTIRADA = "posicion_estirada";
	static final String VARIEDAD = "variedad";
	static final String FATIGA = "fatiga";
	static final String COMPUESTO = "compuesto";
	static final String VOLUMEN = "volumen";
	static final String MOVILIDAD = "movilidad";
	static final String PALANCAS = "palancas";
	static final String REPETIR_PLAN = "repetir_plan";
	static final String SIN_META = "sin_meta";
	static final String SIN_CARGA = "sin_carga";
	private static final Set<String> MATERIAL_CON_CARGA = Set.of("barra", "mancuerna", "maquina");

	private Terminos() {
	}

	/**
	 * Puntos por cada serie del ejercicio, término a término, sin la variedad (que va por días). Las palancas no
	 * aparecen: no pesan en el objetivo, solo desempatan en la fase 2 (ADR 0010 §2).
	 */
	static Map<String, Long> porTermino(ConfiguracionRutina c, EjercicioRutina e, EntradaRutina entrada,
			Map<String, Integer> movilidad) {
		Pesos p = c.pesos();
		long cobertura = entrada.prioritarios().stream().mapToLong(e::pesoDoble).sum();
		Map<String, Long> terminos = new LinkedHashMap<>();
		terminos.put(COBERTURA_PRIORITARIOS, (long) p.coberturaPrioritarios() * cobertura);
		terminos.put(POSICION_ESTIRADA, e.posicionEstirada() ? p.posicionEstirada() : 0L);
		terminos.put(FATIGA, e.basicoPesado() ? -(long) p.fatiga() : 0L);
		terminos.put(COMPUESTO, basicoPrincipal(c, e) ? p.serieCompuesto() : 0L);
		terminos.put(MOVILIDAD, (long) p.movilidad() * movilidad.getOrDefault(e.idExterno(), 0));
		// «Más variedad» cambia los accesorios; los básicos se quedan, que son con los que se mide el progreso.
		terminos.put(REPETIR_PLAN, !entrada.evitar().contains(e.idExterno()) ? 0L
				: basicoPrincipal(c, e) ? (long) p.repetirPlan() : -(long) p.repetirPlan());
		terminos.put(SIN_META, !basicoPrincipal(c, e) && !conPrimarioConMeta(c, e) ? -(long) p.serieSinMeta() : 0L);
		terminos.put(SIN_CARGA, c.sesion().sinCargaProgresiva().contains(e.idExterno())
				&& entrada.material().stream().anyMatch(MATERIAL_CON_CARGA::contains) ? -(long) p.serieSinCarga() : 0L);
		return terminos;
	}

	private static boolean conPrimarioConMeta(ConfiguracionRutina c, EjercicioRutina e) {
		return c.volumen().musculosConMinimo().stream()
				.anyMatch(m -> e.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO);
	}

	/** Compuesto de un patrón principal: el que se premia. Un compuesto de core o un acarreo no cuenta. */
	static boolean basicoPrincipal(ConfiguracionRutina c, EjercicioRutina e) {
		return e.compuesto() && c.basicos().patrones().stream().anyMatch(p -> Patron.desdeCodigo(p) == e.patron());
	}

	static long porSerie(ConfiguracionRutina c, EjercicioRutina e, EntradaRutina entrada,
			Map<String, Integer> movilidad) {
		return porTermino(c, e, entrada, movilidad).values().stream().mapToLong(Long::longValue).sum();
	}

	/**
	 * Contribución del ejercicio en el plan: cada término por sus series, la variedad por los días de más y su parte
	 * del volumen objetivo de cada músculo, repartida según las series dobles que aporta.
	 */
	static Map<String, Long> contribucion(ConfiguracionRutina c, EjercicioRutina e, EntradaRutina entrada,
			Map<String, Integer> movilidad, int series, int diasDeMas, long volumen) {
		Pesos p = c.pesos();
		Map<String, Long> contribucion = new LinkedHashMap<>();
		porTermino(c, e, entrada, movilidad).forEach((t, v) -> contribucion.put(t, v * series));
		contribucion.put(VARIEDAD, -(long) p.variedad() * diasDeMas);
		contribucion.put(VOLUMEN, volumen);
		return contribucion;
	}
}
