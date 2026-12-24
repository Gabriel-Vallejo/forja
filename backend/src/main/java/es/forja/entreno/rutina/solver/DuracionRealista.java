package es.forja.entreno.rutina.solver;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;

/**
 * Lo que dura un ejercicio con descansos largos y series de aproximación (RUT-03). No entra en el solver: meterlo
 * recorta el volumen porque lo que falta es tiempo, así que el plan se limita a decirlo.
 */
final class DuracionRealista {

	private DuracionRealista() {
	}

	static int segundos(EjercicioRutina ejercicio, int series, ConfiguracionRutina.Tiempos t) {
		int descanso = ejercicio.basicoPesado() ? t.descansoBasicoPesado()
				: ejercicio.compuesto() ? t.descansoCompuesto() : t.descansoAislamiento();
		int trabajo = ejercicio.segundosPorSerie(t) - t.segundosDeDescanso();
		return series * (trabajo + descanso) + t.segundosDeTransicion()
				+ (ejercicio.basicoPesado() ? t.segundosDeAproximacion() : 0);
	}
}
