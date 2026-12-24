package es.forja.entreno.rutina.solver;

import java.util.Locale;
import java.util.Set;

import es.forja.entreno.rutina.modelo.TipoRutina;

/**
 * Textos de la traza, en español y de tú. Finalidad de fitness (ADR 0007): nada de vocabulario sanitario.
 */
final class Textos {

	static final String RESUMEN_OPTIMO = "Es el mejor plan que cabe en lo que nos has dado.";
	static final String RESUMEN_FACTIBLE = "Es un buen plan: en el tiempo fijado no se ha podido demostrar que sea "
			+ "el mejor.";
	static final String FUENTE_VOLUMEN = "heurística de entrenadores (RP), nivel H";
	static final String VOLUMEN = "volumen";
	static final String FRECUENCIA = "frecuencia";
	static final String BASICO = "basico";

	private static final Locale ES = Locale.forLanguageTag("es-ES");

	private Textos() {
	}

	/** «con 3 días y 45 min no llegas a 10 series de espalda; te quedan 8» (ADR 0002 §3). */
	static final String SIN_TIRON = "Con lo que has indicado no queda ningún ejercicio de espalda, así que el plan "
			+ "no lleva tirones. El curl de bíceps va como mucho dos días y no la sustituye.";

	static final String PREFIJO_DURACION = "Con descansos largos";
	private static final int MARGEN_DE_DURACION_EN_MINUTOS = 5;

	static boolean noCabe(int minutosReales, int minutos) {
		return minutosReales > minutos + MARGEN_DE_DURACION_EN_MINUTOS;
	}

	static String duracionReal(int minimo, int maximo, int minutos) {
		String rango = minimo == maximo ? minimo + " min" : "entre " + minimo + " y " + maximo + " min";
		return PREFIJO_DURACION + " (3 min en los básicos pesados, 2 en otros compuestos) y series de aproximación, "
				+ "tus sesiones duran " + rango + ", no " + minutos + ".";
	}

	/** Si la nota dice que se ha rebajado una regla del plan; las demás solo informan. */
	static boolean esRelajacion(String nota) {
		return !nota.equals(SIN_TIRON) && !nota.startsWith(PREFIJO_DURACION) && !nota.startsWith(PREFIJO_ENFOQUE);
	}

	static final String PREFIJO_ENFOQUE = "Enfoque en ";

	static String enfoque(String musculo, double series, double sinEnfocar) {
		return enfoque(TipoRutina.AUTO, musculo, series, sinEnfocar);
	}

	static String enfoque(TipoRutina tipo, String musculo, double series, double sinEnfocar) {
		String inicio = PREFIJO_ENFOQUE + minusculaInicial(musculo) + ": " + numero(series) + " series por semana";
		if (series <= sinEnfocar) {
			return inicio + ". " + con(tipo) + "tus días, tu tiempo y tu material no hemos encontrado cómo añadir más.";
		}
		// Sin cifra «sin enfocar»: la de la primera búsqueda no coincide a menudo con el plan real sin enfoque.
		return inicio + ".";
	}

	/** «Con » o, con un tipo elegido, «Con «Torso y pierna», »: el aviso dice que el reparto lo pidió la persona. */
	private static String con(TipoRutina tipo) {
		return tipo == TipoRutina.AUTO ? "Con " : "Con «" + tipo.nombre() + "», ";
	}

	static String tipoAnteriorNoCabe(TipoRutina anterior, String motivo) {
		return "Tu plan anterior era de «%s» y ahora no cabe, así que este lo ha repartido Forja. %s"
				.formatted(anterior.nombre(), motivo);
	}

	static String holguraVolumen(TipoRutina tipo, int dias, int minutos, int minimo, String musculo, double series) {
		return con(tipo) + "%d días y %d min no llegas a %d series de %s; te quedan %s.".formatted(dias, minutos, minimo,
				musculo.toLowerCase(ES), numero(series));
	}

	static String holguraFrecuencia(TipoRutina tipo, int dias, int minutos, int minima, String musculo,
			int entrenado) {
		return con(tipo) + ("%d días y %d min no llegas a entrenar %s %d días por semana; lo entrenas %d. Repartirlo así es "
				+ "una heurística práctica, no un requisito de la evidencia.").formatted(dias, minutos,
						musculo.toLowerCase(ES), minima, entrenado);
	}

	static final String SERIES_NO_CABEN = "Las series que fijaste en algún ejercicio no caben con el resto del plan: "
			+ "este plan va sin ellas. Puedes quitarlas en Ajustes del plan.";

	static String minimoRebajado(TipoRutina tipo, int ejercicios, int porcentaje) {
		return con(tipo) + ("tu material y tus limitaciones no hay ejercicios compatibles para llenar todas las sesiones "
				+ "(%d ejercicios y el %d %% del tiempo): alguna lleva menos.").formatted(ejercicios, porcentaje);
	}

	static String basicoNoCabe(TipoRutina tipo, String patron, int dias, int minutos) {
		return "Sin %s: %s%d días y %d min no cabe un compuesto de este patrón.".formatted(patron,
				con(tipo).replace("Con ", "con "), dias, minutos);
	}

	/** @param tipos tipos de descarte de las variantes compuestas del patrón */
	static String basicoSinVariantes(String patron, Set<String> tipos) {
		String motivo;
		if (tipos.isEmpty()) {
			motivo = "el catálogo no tiene ninguna variante compuesta.";
		} else if (tipos.equals(Set.of(FiltroPrevio.RESTRICCION))) {
			motivo = "tus restricciones excluyen todas las variantes.";
		} else if (tipos.equals(Set.of(FiltroPrevio.MATERIAL))) {
			motivo = "con tu material no hay ninguna variante.";
		} else if (tipos.equals(Set.of(FiltroPrevio.EXCLUSION))) {
			motivo = "has quitado todas las variantes.";
		} else {
			motivo = "entre tu material, lo que has quitado y tus restricciones no queda ninguna variante.";
		}
		return "Sin " + patron + ": " + motivo;
	}

	/** @param exacta si la re-resolución demostró su óptimo; si no, la pérdida es como mucho la que se dice */
	static String alternativa(String nombre, Long diferencia, boolean inviable, boolean exacta) {
		String alternativa = minusculaInicial(nombre);
		if (inviable) {
			return "Con " + alternativa + " el plan no cabe en tus límites de tiempo y volumen.";
		}
		if (diferencia == null) {
			return "No se ha podido comparar con " + alternativa + " dentro del límite fijado.";
		}
		if (diferencia == 0) {
			return "Con " + alternativa + " en su lugar el plan queda igual de bien.";
		}
		if (diferencia > 0 && !exacta) {
			return "Con %s en su lugar el plan pierde como mucho %d puntos.".formatted(alternativa, diferencia);
		}
		return diferencia > 0 ? "Con %s en su lugar el plan pierde %d puntos.".formatted(alternativa, diferencia)
				: "Con %s en su lugar el plan gana %d puntos.".formatted(alternativa, -diferencia);
	}

	/** 8 → «8» y 8,5 → «8,5». */
	static String numero(double valor) {
		return valor == Math.rint(valor) ? Long.toString(Math.round(valor)) : String.format(ES, "%.1f", valor);
	}

	private static String minusculaInicial(String texto) {
		return texto.isEmpty() ? texto : Character.toLowerCase(texto.charAt(0)) + texto.substring(1);
	}
}
