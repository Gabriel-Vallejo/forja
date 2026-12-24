package es.forja.entreno.plan.modelo;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

/** e1RM con Epley: {@code peso × (1 + repeticiones / 30)}, con dos decimales. */
public final class E1rm {

	private static final int DIVISOR_EPLEY = 30;
	private static final int DECIMALES = 2;

	private E1rm() {
	}

	/** De una serie; vacío si no cuenta (sin repeticiones, sin carga o por encima de {@code maximoRepeticiones}). */
	public static Optional<BigDecimal> deSerie(SerieTrabajo serie, int maximoRepeticiones) {
		if (serie.repeticiones() < 1 || serie.repeticiones() > maximoRepeticiones || serie.pesoKg().signum() <= 0) {
			return Optional.empty();
		}
		return Optional.of(epley(serie.pesoKg(), serie.repeticiones()));
	}

	/** Epley, salvo con una repetición: ahí el máximo es lo levantado y la fórmula le sumaría un 3,3 %. */
	public static BigDecimal epley(BigDecimal pesoKg, int repeticiones) {
		// peso × (30 + repeticiones) / 30: se redondea una sola vez, al final.
		int factor = repeticiones == 1 ? DIVISOR_EPLEY : DIVISOR_EPLEY + repeticiones;
		return pesoKg.multiply(BigDecimal.valueOf(factor))
				.divide(BigDecimal.valueOf(DIVISOR_EPLEY), DECIMALES, RoundingMode.HALF_UP);
	}

	/**
	 * El máximo de la sesión contando las repeticiones en reserva como hechas. Solo para detectar estancamiento; las
	 * marcas y los percentiles no lo usan. El tope de repeticiones se aplica después de sumar el RIR.
	 */
	public static Optional<BigDecimal> deSesionConReserva(List<SerieTrabajo> series, int maximoRepeticiones) {
		return deSesion(series.stream().map(s -> new SerieTrabajo(s.pesoKg(),
				s.repeticiones() + (s.rir() == null ? 0 : s.rir()), s.rir())).toList(), maximoRepeticiones);
	}

	/** El máximo de las series que cuentan. */
	public static Optional<BigDecimal> deSesion(List<SerieTrabajo> series, int maximoRepeticiones) {
		return series.stream().map(s -> deSerie(s, maximoRepeticiones)).flatMap(Optional::stream)
				.max(BigDecimal::compareTo);
	}
}
