package es.forja.entreno.rutina.modelo;

import java.util.List;
import java.util.Map;
import java.util.OptionalInt;

/**
 * Parámetros del generador. Salen de {@code forja.rutina.*} en {@code application.yml}: los pesos, los rangos y los
 * objetivos no se tocan en el código.
 */
public record ConfiguracionRutina(Pesos pesos, Volumen volumen, Basicos basicos, Tiempos tiempos, Sesion sesion,
		Solver solver) {

	/**
	 * Pesos de cada término del objetivo.
	 *
	 * @param serieHastaObjetivo premio por serie doble de un músculo hasta su volumen objetivo
	 * @param serieSobreObjetivo penalización suave por serie doble por encima del objetivo o del tope suave
	 * @param serieCompuesto premio por serie de un compuesto; mayor que {@code fatiga}
	 * @param holguraBasicos por cada patrón principal que falta en la semana
	 * @param desequilibrioSesiones por minuto de diferencia entre la sesión más larga y la más corta
	 * @param repetirPlan por serie de un ejercicio del plan anterior, si el usuario pidió más variedad
	 * @param cambioPlan en un ajuste, por cada serie o presencia de un ejercicio en un día que cambia frente al plan
	 *            actual
	 * @param cambiosLibresEnfocar series o presencias por día que «enfocar» puede cambiar sin pagar {@code cambioPlan}
	 * @param palancasTolerancia puntos del objetivo que puede perder la fase 2 del desempate por proporciones (ADR
	 *            0010 §2); las palancas no tienen peso en el objetivo
	 * @param serieComplementaria premio por serie doble de un músculo complementario hasta las que se premian, solo
	 *            en la segunda búsqueda (no entra en el objetivo principal)
	 * @param serieSinMeta coste por serie de un ejercicio que no es básico principal ni tiene un primario con meta,
	 *            para que no rellene la sesión
	 * @param familiaRepetida coste por cada ejercicio de más de una familia de sustitución en un mismo día
	 * @param serieSinCarga coste por serie de un ejercicio sin carga progresiva cuando hay material con el que cargar
	 * @param fueraDeReparto coste, en la fase de reparto, por cada ejercicio de pierna en un día de torso o al revés
	 */
	public record Pesos(int coberturaPrioritarios, int posicionEstirada, int variedad, int fatiga,
			int serieHastaObjetivo, int serieSobreObjetivo, int serieCompuesto, int holguraVolumen,
			int holguraFrecuencia, int holguraBasicos, int desequilibrioSesiones, int movilidad, int repetirPlan,
			int cambioPlan, int cambiosLibresEnfocar, int palancasTolerancia, int serieComplementaria,
			int serieSinMeta, int familiaRepetida,
			int serieSinCarga, int fueraDeReparto) {
	}

	/** Series semanales efectivas por músculo; los secundarios cuentan 0,5. */
	public record Rango(int minimo, int objetivo, int maximo) {
	}

	/**
	 * Tres clases de músculo: con meta (mínimo, objetivo y frecuencia), complementario (se premia hasta unas pocas
	 * series, sin mínimo) y sin objetivo (ni premio ni penalización). Todos respetan el máximo.
	 *
	 * @param minimo {@code objetivo} y {@code maximo}: el rango por defecto (heurística de entrenadores, RP,
	 *            nivel H)
	 * @param musculosConMinimo músculos con meta de volumen y de frecuencia
	 * @param porMusculo rangos que cambian el de por defecto para un músculo
	 * @param complementarios músculo → series semanales que se premian
	 * @param topeSuave músculo sin meta → series semanales a partir de las que se penaliza
	 */
	public record Volumen(int minimo, int objetivo, int maximo, List<String> musculosConMinimo,
			Map<String, Rango> porMusculo, Map<String, Integer> complementarios, Map<String, Integer> topeSuave) {

		public Volumen {
			musculosConMinimo = List.copyOf(musculosConMinimo);
			porMusculo = porMusculo == null ? Map.of() : Map.copyOf(porMusculo);
			complementarios = complementarios == null ? Map.of() : Map.copyOf(complementarios);
			topeSuave = topeSuave == null ? Map.of() : Map.copyOf(topeSuave);
		}

		public Rango rango(String musculo) {
			return porMusculo.getOrDefault(musculo, new Rango(minimo, objetivo, maximo));
		}

		/** Series semanales que se premian: el objetivo si tiene meta, las del complementario o ninguna. */
		public int premiadas(String musculo) {
			return musculosConMinimo.contains(musculo) ? rango(musculo).objetivo()
					: complementarios.getOrDefault(musculo, 0);
		}

		/** Series semanales a partir de las que se penaliza, si las hay. */
		public OptionalInt penalizadasDesde(String musculo) {
			if (musculosConMinimo.contains(musculo)) {
				return OptionalInt.of(rango(musculo).objetivo());
			}
			Integer tope = topeSuave.get(musculo);
			return tope == null ? OptionalInt.empty() : OptionalInt.of(tope);
		}
	}

	/** Patrones principales (códigos de {@code patron_movimiento}) que la semana debe tener con un compuesto. */
	public record Basicos(List<String> patrones) {

		public Basicos {
			patrones = List.copyOf(patrones);
		}
	}

	/**
	 * El solver usa el descanso único; los descansos por tipo y la aproximación solo sirven para avisar de lo que la
	 * sesión duraría de verdad (heurísticas).
	 */
	public record Tiempos(int segundosPorSerie, int segundosDeDescanso, int segundosDeTransicion,
			int descansoBasicoPesado, int descansoCompuesto, int descansoAislamiento, int segundosDeAproximacion) {

		public int segundosPorSerieConDescanso() {
			return segundosPorSerie + segundosDeDescanso;
		}
	}

	/**
	 * @param porcentajeMinimoDelTiempo ninguna sesión por debajo de este porcentaje del tiempo disponible
	 * @param seriesMaximasPorPatronYDia tope de series de un mismo patrón en una sesión (salvo los de aislamiento)
	 * @param seriesMaximasPorMusculoYDia tope de series en las que un músculo es primario en una sesión, también
	 *            con aislamiento: el volumen semanal de un músculo enfocado se reparte entre días
	 * @param seriesMaximasPorSesion tope de series de una sesión, con o sin «enfocar»
	 * @param seriesFraccionalesMaximasPorMusculoYDia tope de series de un músculo en una sesión con los secundarios a
	 *            0,5 (ADR 0010 §1)
	 * @param basicosPesadosMaximos compuestos con carga axial distintos en una sesión
	 * @param seriesPesadasMaximas series de compuestos con carga axial en una sesión
	 * @param frecuenciaMaxima días por semana con trabajo directo (primario) de un músculo
	 * @param diasMaximosPorFamilia familias de básicos que van como mucho esos días por semana, nunca en días seguidos
	 *            ni dos en la misma sesión, se cambie o no de variante
	 * @param sinCargaProgresiva ejercicios que no se pueden cargar: restan cuando hay material con el que hacerlo
	 * @param diasMaximosBisagraPesada días con alguna bisagra con carga axial, de la familia que sea; como los de
	 *            {@code diasMaximosPorFamilia}, no seguidos y una por sesión
	 * @param diasMaximosCurlSinTiron días con curl de bíceps cuando no queda ningún ejercicio de tracción
	 */
	public record Sesion(int seriesMinimasPorEjercicio, int seriesMaximasPorEjercicio, int ejerciciosMinimos,
			int ejerciciosMaximos, int maximoPorPatron, int porcentajeMinimoDelTiempo, int seriesMaximasPorPatronYDia,
			int seriesMaximasPorMusculoYDia, int seriesMaximasPorSesion, int seriesFraccionalesMaximasPorMusculoYDia,
			int basicosPesadosMaximos, int seriesPesadasMaximas, int frecuenciaMaxima,
			Map<String, Integer> diasMaximosPorFamilia, List<String> sinCargaProgresiva, int diasMaximosBisagraPesada,
			int diasMaximosCurlSinTiron) {
	}

	/**
	 * Reproducible (ADR 0002, enmienda): límite determinista, workers y semilla fijos.
	 *
	 * @param tiempoDeterministaAlternativas límite de cada re-resolución del «por qué este y no aquel»
	 */
	public record Solver(double tiempoDeterminista, double tiempoDeterministaAlternativas, int workers, int semilla) {
	}
}
