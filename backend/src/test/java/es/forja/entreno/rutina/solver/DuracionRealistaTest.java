package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.restricciones.filtro.Agarre;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.RangoMovimiento;
import es.forja.restricciones.modelo.Patron;

/** El plan dice lo que duraría con descansos largos cuando no cabe en el tiempo pedido (RUT-03). */
class DuracionRealistaTest {

	private static final GeneradorRutina GENERADOR = new GeneradorRutina(ConfiguracionDePrueba.estandar());

	@Test
	void unBasicoPesadoDescansaMasYAnadeAproximacion() {
		EjercicioRutina sentadilla = ejercicio("sentadilla", Patron.SENTADILLA, "cuadriceps", true, true, false);
		var tiempos = ConfiguracionDePrueba.estandar().tiempos();

		// 4 series de 40 s + 180 s de descanso, 120 s de cambio y 180 s de aproximación.
		assertThat(DuracionRealista.segundos(sentadilla, 4, tiempos)).isEqualTo(4 * (40 + 180) + 120 + 180);
	}

	@Test
	void unUnilateralDeAislamientoCuentaLosDosLados() {
		EjercicioRutina curl = ejercicio("curl", Patron.AISLAMIENTO_BRAZO, "biceps", false, false, true);

		assertThat(DuracionRealista.segundos(curl, 3, ConfiguracionDePrueba.estandar().tiempos()))
				.isEqualTo(3 * (2 * 40 + 90) + 120);
	}

	@Test
	void siNoCabeElPlanLoDiceYSiCabeNo() {
		List<EjercicioRutina> pesados = List.of(
				ejercicio("sentadilla", Patron.SENTADILLA, "cuadriceps", true, true, false),
				ejercicio("banca", Patron.EMPUJE_HORIZONTAL, "pecho", true, true, false),
				ejercicio("remo", Patron.TRACCION_HORIZONTAL, "espalda_media", true, true, false),
				ejercicio("militar", Patron.EMPUJE_VERTICAL, "deltoides_lateral", true, true, false),
				ejercicio("jalon", Patron.TRACCION_VERTICAL, "dorsales", true, false, false),
				ejercicio("curl", Patron.AISLAMIENTO_BRAZO, "biceps", false, false, false));

		assertThat(generar(pesados, 45).notas()).anyMatch(n -> n.startsWith(Textos.PREFIJO_DURACION));
		assertThat(generar(List.of(ejercicio("curl", Patron.AISLAMIENTO_BRAZO, "biceps", false, false, false),
				ejercicio("extension", Patron.AISLAMIENTO_BRAZO, "triceps", false, false, false),
				ejercicio("gemelo", Patron.AISLAMIENTO_PIERNA, "gemelos", false, false, false)), 90).notas())
				.noneMatch(n -> n.startsWith(Textos.PREFIJO_DURACION));
	}

	private static EjercicioRutina ejercicio(String id, Patron patron, String musculo, boolean compuesto,
			boolean cargaAxial, boolean unilateral) {
		return new EjercicioRutina(
				new EjercicioCandidato(id, id, patron, Set.of(), cargaAxial, false, Agarre.NINGUNO, false, id,
						RangoMovimiento.COMPLETO, "maquina", true, Set.of(musculo)),
				true, compuesto, false, "Máquina", Map.of(musculo, EjercicioRutina.PESO_PRIMARIO), unilateral);
	}

	private static PlanRutina generar(List<EjercicioRutina> ejercicios, int minutos) {
		return GENERADOR.generar(new CatalogoRutina(ejercicios, Map.of()),
				new EntradaRutina(3, minutos, Set.of("maquina"), Set.of(), List.of(), 1, List.of()));
	}
}
