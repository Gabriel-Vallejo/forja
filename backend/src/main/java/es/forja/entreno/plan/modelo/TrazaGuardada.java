package es.forja.entreno.plan.modelo;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.ContribucionEjercicio;
import es.forja.entreno.rutina.modelo.PlanRutina.Descarte;
import es.forja.entreno.rutina.modelo.PlanRutina.VolumenMusculo;
import es.forja.entreno.rutina.solver.ReglasExplicadas;

/**
 * La parte de la traza que se guarda con cada versión del plan. Se deja fuera todo texto que cite las limitaciones
 * del usuario (descartes por restricción o sustitución, anotaciones, holguras, alternativas y notas): son datos de
 * salud (ADR 0004) y la columna es JSON en claro. Lo que queda es numérico o habla de material y exclusiones. Los
 * términos de movilidad y de palancas también se quitan: delatan el tramo de cada test y de cada proporción.
 */
public record TrazaGuardada(long objetivo, List<VolumenMusculo> volumen, List<ContribucionEjercicio> contribuciones,
		List<Descarte> descartes, Map<Integer, Integer> segundosPorDia, TipoRutina tipo) {

	private static final List<String> DESCARTES_SIN_SALUD = List.of("material", "exclusion");
	private static final List<String> TERMINOS_DE_SALUD = List.of(ReglasExplicadas.MOVILIDAD,
			ReglasExplicadas.PALANCAS);

	public TrazaGuardada {
		tipo = tipo == null ? TipoRutina.AUTO : tipo;
	}

	/** Sin tipo elegido: planes manuales y los guardados antes de que se pudiera elegir. */
	public TrazaGuardada(long objetivo, List<VolumenMusculo> volumen, List<ContribucionEjercicio> contribuciones,
			List<Descarte> descartes, Map<Integer, Integer> segundosPorDia) {
		this(objetivo, volumen, contribuciones, descartes, segundosPorDia, TipoRutina.AUTO);
	}

	public static TrazaGuardada de(PlanRutina plan) {
		return new TrazaGuardada(plan.objetivo(), plan.volumen(),
				plan.contribuciones().stream().map(TrazaGuardada::sinMovilidad).toList(), plan.descartes().stream()
						.filter(d -> DESCARTES_SIN_SALUD.contains(d.tipo())).toList(),
				plan.dias().stream().collect(Collectors.toMap(PlanRutina.DiaPlan::dia, PlanRutina.DiaPlan::segundos)), plan.tipo());
	}

	private static ContribucionEjercicio sinMovilidad(ContribucionEjercicio c) {
		Map<String, Long> terminos = c.terminos().entrySet().stream()
				.filter(t -> !TERMINOS_DE_SALUD.contains(t.getKey()))
				.collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue, (a, b) -> a, LinkedHashMap::new));
		return new ContribucionEjercicio(c.idExterno(), c.nombre(), terminos);
	}
}
