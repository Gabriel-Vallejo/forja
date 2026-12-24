package es.forja.entreno.rutina.solver;

import java.util.List;
import java.util.Map;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina.Pesos;

/** La misma configuración que {@code application.yml}; {@code RutinasApiTest} comprueba que no se separan. */
public final class ConfiguracionDePrueba {

	public static final List<String> MUSCULOS_GRANDES = List.of("pecho", "dorsales", "espalda_media",
			"cuadriceps", "isquiotibiales", "gluteos");
	public static final List<String> PATRONES_PRINCIPALES = List.of("sentadilla", "bisagra", "empuje_horizontal",
			"empuje_vertical", "traccion_horizontal", "traccion_vertical");
	private static final int MOVILIDAD = 7;
	private static final int REPETIR_PLAN = 3;
	private static final int CAMBIO_PLAN = 70;
	private static final int CAMBIOS_LIBRES_ENFOCAR = 6;
	private static final int PALANCAS_TOLERANCIA = 3;

	private ConfiguracionDePrueba() {
	}

	public static ConfiguracionRutina estandar() {
		return new ConfiguracionRutina(
				pesos(2),
				new ConfiguracionRutina.Volumen(10, 14, 20,
						List.of("pecho", "dorsales", "espalda_media", "deltoides_lateral", "deltoides_posterior",
								"cuadriceps", "isquiotibiales", "gluteos", "biceps", "triceps", "gemelos"),
						Map.of("deltoides_lateral", new ConfiguracionRutina.Rango(6, 10, 20), "deltoides_posterior",
								new ConfiguracionRutina.Rango(6, 10, 20)),
						Map.of("abdominales", 4), Map.of("deltoides_anterior", 14)),
				new ConfiguracionRutina.Basicos(PATRONES_PRINCIPALES),
				new ConfiguracionRutina.Tiempos(40, 90, 120, 180, 120, 90, 180),
				new ConfiguracionRutina.Sesion(2, 5, 3, 8, 2, 50, 6, 6, 25, 11, 2, 10, 4,
						Map.of("peso_muerto", 2), List.of("Pushups"), 2, 2),
				new ConfiguracionRutina.Solver(1.0, 0.2, 1, 42));
	}

	/** La estándar con otro límite determinista, para los tests que resuelven cientos de casos. */
	public static ConfiguracionRutina conTiempo(double plan, double alternativas) {
		ConfiguracionRutina c = estandar();
		return new ConfiguracionRutina(c.pesos(), c.volumen(), c.basicos(), c.tiempos(), c.sesion(),
				new ConfiguracionRutina.Solver(plan, alternativas, c.solver().workers(), c.solver().semilla()));
	}

	/** La estándar con otro peso de posición estirada. */
	public static ConfiguracionRutina conPesoEstirada(int peso) {
		ConfiguracionRutina c = estandar();
		return new ConfiguracionRutina(pesos(peso), c.volumen(), c.basicos(), c.tiempos(), c.sesion(), c.solver());
	}

	private static Pesos pesos(int posicionEstirada) {
		return new Pesos(15, posicionEstirada, 34, 2, 10, 3, 4, 100, 300, 500, 5, MOVILIDAD, REPETIR_PLAN, CAMBIO_PLAN,
				CAMBIOS_LIBRES_ENFOCAR, PALANCAS_TOLERANCIA, 50, 3, 60, 4, 60);
	}
}
