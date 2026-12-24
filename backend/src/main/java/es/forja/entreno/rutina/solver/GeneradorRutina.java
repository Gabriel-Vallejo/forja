package es.forja.entreno.rutina.solver;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.http.HttpStatus;

import es.forja.comun.api.ErrorNegocio;
import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.Alternativa;
import es.forja.entreno.rutina.modelo.PlanRutina.Holgura;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.entreno.rutina.solver.Resolutor.Resultado;
import es.forja.entreno.rutina.solver.Resolutor.Solucion;
import es.forja.restricciones.modelo.Patron;

/**
 * Genera la rutina semanal con CP-SAT (ADR 0002): filtro previo, modelo, solución, traza y «por qué este y no
 * aquel». Sin Spring y sin estado: la misma entrada da siempre el mismo plan.
 */
public class GeneradorRutina {

	static final String SIN_PLAN = "plan_no_disponible";
	static final String TIPO_NO_CABE = "tipo_no_cabe";
	private static final String SIN_HUECO = "Ese tipo de rutina no cabe con tus días, tu material y tus limitaciones.";
	private static final int AMPLIACION_DEL_ULTIMO_INTENTO = 5;

	/** Tope de re-resoluciones del «por qué este y no aquel» en una misma petición: cada una cuesta CPU. */
	public static final int MAXIMO_RESOLUCIONES_ALTERNATIVAS = 6;
	static final int ALTERNATIVAS_POR_EJERCICIO = 2;

	private final ConfiguracionRutina config;

	public GeneradorRutina(ConfiguracionRutina config) {
		this.config = Objects.requireNonNull(config, "config es obligatoria");
	}

	/** Los ejercicios que encajan con el material, las exclusiones y las limitaciones. */
	public List<EjercicioRutina> candidatos(CatalogoRutina catalogo, EntradaRutina entrada) {
		return FiltroPrevio.aplicar(catalogo.ejercicios(), entrada).candidatos();
	}

	/** Por qué el tipo pedido no se puede hacer; vacío si cabe. */
	public Optional<String> porQueNoCabe(CatalogoRutina catalogo, EntradaRutina entrada) {
		return porQueNoCabe(entrada.tipo(), entrada, candidatos(catalogo, entrada));
	}

	/** Lo que se ve sin resolver y, con un tipo elegido, si hay algún plan que lo cumpla todos los días. */
	private Optional<String> porQueNoCabe(TipoRutina tipo, EntradaRutina entrada, List<EjercicioRutina> candidatos) {
		Optional<String> motivo = tipo.porQueNoCabe(entrada.dias(), candidatos);
		if (motivo.isPresent() || tipo == TipoRutina.AUTO) {
			return motivo;
		}
		ModeloRutina modelo = new ModeloRutina(config, entrada.conTipo(tipo).sinSeriesFijadas().sinPartida(),
				candidatos, false);
		return Resolutor.factible(modelo, config.solver()) ? motivo
				: Optional.of("Con %d días, %s no cabe con tu material, tus limitaciones y los topes por sesión."
						.formatted(entrada.dias(), tipo.nombre()));
	}

	/**
	 * Cuando la petición no dice el tipo: se conserva {@code anterior}, el del plan vigente, si todavía cabe; si no,
	 * decide Forja y el plan lo dice.
	 */
	public PlanRutina generar(CatalogoRutina catalogo, EntradaRutina entrada, TipoRutina anterior) {
		if (anterior == TipoRutina.AUTO) {
			return generar(catalogo, entrada);
		}
		Optional<String> motivo = porQueNoCabe(catalogo, entrada.conTipo(anterior));
		if (motivo.isEmpty()) {
			return generar(catalogo, entrada.conTipo(anterior));
		}
		PlanRutina plan = generar(catalogo, entrada);
		List<String> notas = new ArrayList<>(plan.notas());
		notas.add(Textos.tipoAnteriorNoCabe(anterior, motivo.get()));
		return plan.conNotas(notas);
	}

	public PlanRutina generar(CatalogoRutina catalogo, EntradaRutina solicitada) {
		EntradaRutina entrada = solicitada;
		FiltroPrevio.Resultado filtro = FiltroPrevio.aplicar(catalogo.ejercicios(), entrada);
		// Lo barato primero: que el plan exista lo dice luego la propia búsqueda.
		exigirQueQuepa(entrada, filtro.candidatos());
		List<String> notas = new ArrayList<>();
		if (sinTironPorRestriccion(catalogo, entrada, filtro.candidatos())) {
			notas.add(Textos.SIN_TIRON);
		}
		boolean minimos = true;
		Map<String, Patron> patrones = new TreeMap<>();
		catalogo.ejercicios().forEach(e -> patrones.put(e.idExterno(), e.patron()));
		ModeloRutina modelo = new ModeloRutina(config, entrada, filtro.candidatos(), minimos, patrones);
		// La búsqueda sin enfocar va a la vez que la principal: son independientes y deterministas, y así enfocar no
		// cuesta una espera más.
		EntradaRutina alEmpezar = entrada;
		CompletableFuture<Map<String, Long>> adelantada = CompletableFuture
				.supplyAsync(() -> sinEnfocar(alEmpezar, filtro.candidatos(), true, patrones));
		Resultado resultado = Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista());
		// Sin solución en el límite cuenta como inviable: antes era un 500; así se relaja como cuando no cabe.
		if (resultado.solucion().isEmpty() && !entrada.seriesSemana().isEmpty()) {
			// Las series fijadas son duras: si no caben, mejor un plan sin ellas (y decirlo) que ninguno.
			notas.add(Textos.SERIES_NO_CABEN);
			entrada = entrada.sinSeriesFijadas();
			modelo = new ModeloRutina(config, entrada, filtro.candidatos(), minimos, patrones);
			resultado = Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista());
		}
		if (resultado.solucion().isEmpty()) {
			// Con pocos candidatos los mínimos por sesión pueden no caber; sin ellos, el modelo siempre tiene
			// solución (todo a cero) y la holgura cuenta lo que falta.
			notas.add(Textos.minimoRebajado(entrada.tipo(), config.sesion().ejerciciosMinimos(),
					config.sesion().porcentajeMinimoDelTiempo()));
			minimos = false;
			modelo = new ModeloRutina(config, entrada, filtro.candidatos(), minimos, patrones);
			resultado = Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista());
		}
		if (resultado.solucion().isEmpty()) {
			// Sin los mínimos el modelo tiene solución: si no ha salido es por el límite. Una oportunidad más, holgada.
			resultado = Resolutor.resolver(modelo, config.solver(),
					config.solver().tiempoDeterminista() * AMPLIACION_DEL_ULTIMO_INTENTO);
		}
		if (resultado.inviable() && entrada.tipo() != TipoRutina.AUTO) {
			throw noCabe(entrada, filtro.candidatos(),
					porQueNoCabe(entrada.tipo(), entrada, filtro.candidatos()).orElse(SIN_HUECO));
		}
		Solucion fase1 = resultado.solucion().orElseThrow(() -> ErrorNegocio.noDisponible(
				"No hemos podido armar tu plan a tiempo. Inténtalo de nuevo o cambia algún ajuste.", SIN_PLAN));
		// Si ha habido que soltar las series fijadas o los mínimos, la adelantada no vale: se repite con lo que quedó.
		Map<String, Long> sinEnfocar = entrada == alEmpezar && minimos ? adelantada.join()
				: sinEnfocar(entrada, filtro.candidatos(), minimos, patrones);
		Map<String, Long> suelo = sinEnfocar.isEmpty() ? unaSerieMas(entrada, filtro.candidatos()) : sinEnfocar;
		EntradaRutina pedida = entrada;
		boolean conMinimos = minimos;
		Supplier<ModeloRutina> nuevo = () -> {
			ModeloRutina otro = new ModeloRutina(config, pedida, filtro.candidatos(), conMinimos, patrones);
			otro.noBajarDe(suelo);
			return otro;
		};
		fase1 = sinPerderEnfoque(fase1, modelo, nuevo, suelo);
		Solucion completa = complementar(entrada, filtro.candidatos(), nuevo, modelo, fase1);
		Solucion repartida = repartir(entrada, nuevo, modelo, completa);
		Solucion solucion = desempatar(filtro.candidatos(), nuevo, modelo, repartida);
		for (var musculo : sinEnfocar.entrySet()) {
			notas.add(Textos.enfoque(entrada.tipo(), catalogo.nombresMusculo().getOrDefault(musculo.getKey(), musculo.getKey()),
					modelo.doblesDe(musculo.getKey(), solucion.series()) / 2.0, musculo.getValue() / 2.0));
		}
		Traza traza = new Traza(config, entrada, modelo, solucion, catalogo.nombresMusculo());
		List<Holgura> holguras = new ArrayList<>(traza.holguras());
		holguras.addAll(TrazaBasicos.holguras(config.basicos().patrones(), entrada, catalogo.ejercicios(), filtro,
				traza.elegidos().stream().map(filtro.candidatos()::get).toList()));
		String resumen = PlanRutina.OPTIMO.equals(solucion.estado()) ? Textos.RESUMEN_OPTIMO
				: Textos.RESUMEN_FACTIBLE;
		List<PlanRutina.DiaPlan> dias = traza
				.dias(conMotivosDeMovilidad(filtro.anotaciones(), filtro.candidatos(), entrada));
		avisarDeLaDuracion(dias, filtro.candidatos(), entrada, notas);
		return new PlanRutina(solucion.estado(), resumen, solucion.objetivo(), dias,
				traza.volumen(), holguras, traza.contribuciones(),
				alternativas(entrada, filtro.candidatos(), minimos, traza, solucion, fase1.objetivo()), filtro.descartes(),
				notas, entrada.tipo());
	}

	/**
	 * Series dobles que cada músculo enfocado tendría sin enfocar: su suelo. Vacío sin enfoque o en un ajuste, que
	 * parte del plan actual.
	 */
	private Map<String, Long> sinEnfocar(EntradaRutina entrada, List<EjercicioRutina> candidatos, boolean minimos,
			Map<String, Patron> patrones) {
		if (entrada.prioritarios().isEmpty() || !entrada.partida().series().isEmpty()) {
			return Map.of();
		}
		ModeloRutina modelo = new ModeloRutina(config, entrada.sinEnfoque(), candidatos, minimos, patrones);
		return Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista()).solucion().map(s -> {
			Map<String, Long> suelo = new TreeMap<>();
			entrada.prioritarios().forEach(m -> suelo.put(m, modelo.doblesDe(m, s.series())));
			return suelo;
		}).orElse(Map.of());
	}

	/**
	 * Al pedir «enfocar» sobre un plan: el suelo de cada músculo enfocado es una serie más de las que ya tiene. Si no
	 * cabe, la búsqueda con suelo no tiene solución y queda el ajuste normal.
	 */
	private static Map<String, Long> unaSerieMas(EntradaRutina entrada, List<EjercicioRutina> candidatos) {
		if (entrada.partida().cambiosLibres() == 0 || entrada.partida().series().isEmpty()) {
			return Map.of();
		}
		Map<String, Long> suelo = new TreeMap<>();
		for (String musculo : entrada.prioritarios()) {
			long dobles = candidatos.stream()
					.mapToLong(e -> (long) e.pesoDoble(musculo) * entrada.partida().series()
							.getOrDefault(e.idExterno(), List.of()).stream().mapToInt(Integer::intValue).sum())
					.sum();
			suelo.put(musculo, dobles + EjercicioRutina.PESO_PRIMARIO);
		}
		return suelo;
	}

	/** Si al enfocar la búsqueda ha dejado algún músculo enfocado por debajo de su suelo, se repite exigiéndolo. */
	private Solucion sinPerderEnfoque(Solucion fase1, ModeloRutina base, Supplier<ModeloRutina> nuevo,
			Map<String, Long> suelo) {
		if (suelo.entrySet().stream().allMatch(m -> base.doblesDe(m.getKey(), fase1.series()) >= m.getValue())) {
			return fase1;
		}
		ModeloRutina modelo = nuevo.get();
		return Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista()).solucion()
				.orElse(fase1);
	}

	/** Con descansos largos, si alguna sesión se pasa del tiempo pedido, el plan lo dice. */
	private void avisarDeLaDuracion(List<PlanRutina.DiaPlan> dias, List<EjercicioRutina> candidatos,
			EntradaRutina entrada, List<String> notas) {
		Map<String, EjercicioRutina> porId = new TreeMap<>();
		candidatos.forEach(e -> porId.put(e.idExterno(), e));
		var minutos = dias.stream().mapToInt(d -> d.ejercicios().stream()
				.mapToInt(e -> DuracionRealista.segundos(porId.get(e.idExterno()), e.series(), config.tiempos())).sum()
				/ 60).summaryStatistics();
		if (Textos.noCabe(minutos.getMax(), entrada.minutos())) {
			notas.add(Textos.duracionReal(minutos.getMin(), minutos.getMax(), entrada.minutos()));
		}
	}

	/**
	 * Segunda búsqueda para los músculos complementarios (core): solo se queda si añade series suyas y no empeora
	 * ningún mínimo, frecuencia ni básico. No se hace en un ajuste, que parte del plan actual y solo cambia lo pedido.
	 */
	private Solucion complementar(EntradaRutina entrada, List<EjercicioRutina> candidatos,
			Supplier<ModeloRutina> nuevo, ModeloRutina base, Solucion fase1) {
		long posibles = base.complementarios(unos(candidatos.size(), base.dias));
		if (posibles == 0 || !entrada.partida().series().isEmpty()) {
			return fase1;
		}
		ModeloRutina modelo = nuevo.get();
		modelo.complementar(fase1);
		return Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista()).solucion()
				.filter(s -> modelo.complementarios(s.series()) > base.complementarios(fase1.series()))
				.map(s -> s.conEstado(fase1.estado())).orElse(fase1);
	}

	private void exigirQueQuepa(EntradaRutina entrada, List<EjercicioRutina> candidatos) {
		entrada.tipo().porQueNoCabe(entrada.dias(), candidatos).ifPresent(motivo -> {
			throw noCabe(entrada, candidatos, motivo);
		});
	}

	/** 422 con el porqué y los tipos que sí caben. */
	private ErrorNegocio noCabe(EntradaRutina entrada, List<EjercicioRutina> candidatos, String motivo) {
		String caben = Arrays.stream(TipoRutina.values())
				.filter(t -> t != entrada.tipo() && porQueNoCabe(t, entrada, candidatos).isEmpty())
				.map(TipoRutina::nombre).collect(Collectors.joining(", "));
		return ErrorNegocio.conCodigo(HttpStatus.UNPROCESSABLE_CONTENT, motivo + " Sí caben: " + caben + ".",
				TIPO_NO_CABE);
	}

	/** Había tracciones con tu material y las restricciones no dejan ninguna. */
	private static boolean sinTironPorRestriccion(CatalogoRutina catalogo, EntradaRutina entrada,
			List<EjercicioRutina> candidatos) {
		return candidatos.stream().noneMatch(e -> Patron.TRACCIONES.contains(e.patron())) && catalogo.ejercicios()
				.stream().anyMatch(e -> Patron.TRACCIONES.contains(e.patron())
						&& entrada.material().contains(e.candidato().implemento()));
	}

	/**
	 * Separa torso y pierna en días distintos (RUT-01) sin perder mínimos, frecuencias, básicos ni series. Sin ajustes
	 * de por medio: un plan que ya se está ajustando solo se mueve lo que el ajuste obliga.
	 */
	private Solucion repartir(EntradaRutina entrada, Supplier<ModeloRutina> nuevo, ModeloRutina base,
			Solucion previa) {
		int fuera = base.fueraDeReparto(previa.series());
		if (fuera == 0 || !entrada.partida().series().isEmpty()) {
			return previa;
		}
		ModeloRutina modelo = nuevo.get();
		modelo.repartir(previa);
		return Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista()).solucion()
				.filter(s -> modelo.fueraDeReparto(s.series()) < fuera).map(s -> s.conEstado(previa.estado()))
				.orElse(previa);
	}

	/**
	 * Fase 2 del desempate por proporciones (ADR 0010 §2): solo con proporciones que puntúen a algún candidato. Sin
	 * solución o sin mejora, queda el plan base; si mejora, con el estado de la fase 1.
	 */
	private Solucion desempatar(List<EjercicioRutina> candidatos, Supplier<ModeloRutina> nuevo, ModeloRutina base,
			Solucion fase1) {
		if (base.puntosPalancas(unos(candidatos.size(), base.dias)) == 0) {
			return fase1;
		}
		ModeloRutina modelo = nuevo.get();
		modelo.fase2(fase1, config.pesos().palancasTolerancia());
		return Resolutor.resolver(modelo, config.solver(), config.solver().tiempoDeterminista()).solucion()
				.filter(s -> modelo.puntosPalancas(s.series()) > base.puntosPalancas(fase1.series()))
				.map(s -> s.conEstado(fase1.estado())).orElse(fase1);
	}

	private static int[][] unos(int ejercicios, int dias) {
		int[][] unos = new int[ejercicios][dias];
		for (int[] fila : unos) {
			java.util.Arrays.fill(fila, 1);
		}
		return unos;
	}

	/** Las anotaciones del filtro más, en los ejercicios que favorecen la movilidad o las proporciones, el porqué. */
	private static Map<String, List<String>> conMotivosDeMovilidad(Map<String, List<String>> anotaciones,
			List<EjercicioRutina> candidatos, EntradaRutina entrada) {
		Map<String, List<String>> todas = new TreeMap<>(anotaciones);
		for (EjercicioRutina e : candidatos) {
			List<String> motivos = new ArrayList<>(ReglasMovilidad.motivos(e.idExterno(), entrada.movilidad()));
			motivos.addAll(ReglasPalancas.motivos(e.idExterno(), entrada.proporciones()));
			if (!motivos.isEmpty()) {
				List<String> lista = new ArrayList<>(todas.getOrDefault(e.idExterno(), List.of()));
				lista.addAll(motivos);
				todas.put(e.idExterno(), lista);
			}
		}
		return todas;
	}

	/**
	 * Para cada elegido, hasta {@value #ALTERNATIVAS_POR_EJERCICIO} candidatos de su patrón que no están en el plan
	 * (familia primero): se prohíbe el elegido, se fuerza la alternativa y se vuelve a resolver, con el límite de las
	 * alternativas y el plan base como pista.
	 */
	private List<Alternativa> alternativas(EntradaRutina entrada, List<EjercicioRutina> candidatos, boolean minimos,
			Traza traza, Solucion base, long objetivoAntesDelDesempate) {
		List<Integer> elegidos = traza.elegidos();
		List<Alternativa> alternativas = new ArrayList<>();
		for (int e : elegidos) {
			for (int a : cercanas(candidatos, elegidos, e)) {
				if (alternativas.size() == MAXIMO_RESOLUCIONES_ALTERNATIVAS) {
					return alternativas;
				}
				alternativas.add(comparar(entrada, candidatos, minimos, base, objetivoAntesDelDesempate, e, a));
			}
		}
		return alternativas;
	}

	private static List<Integer> cercanas(List<EjercicioRutina> candidatos, List<Integer> elegidos, int e) {
		EjercicioRutina elegido = candidatos.get(e);
		Comparator<Integer> familiaPrimero = Comparator.comparing(
				i -> !Objects.equals(elegido.candidato().familiaSustitucion(),
						candidatos.get(i).candidato().familiaSustitucion()));
		return IntStream.range(0, candidatos.size()).boxed()
				.filter(i -> !elegidos.contains(i) && candidatos.get(i).patron() == elegido.patron())
				.sorted(familiaPrimero.thenComparing(i -> candidatos.get(i).idExterno()))
				.limit(ALTERNATIVAS_POR_EJERCICIO).toList();
	}

	private Alternativa comparar(EntradaRutina entrada, List<EjercicioRutina> candidatos, boolean minimos,
			Solucion base, long objetivoAntesDelDesempate, int elegido, int alternativa) {
		// Sin la partida: la diferencia es la del plan, no el coste de alejarse del actual.
		ModeloRutina modelo = new ModeloRutina(config, entrada.sinPartida(), candidatos, minimos);
		modelo.sugerir(base.series());
		modelo.prohibir(elegido);
		modelo.forzar(alternativa);
		Resultado resultado = Resolutor.resolver(modelo, config.solver(),
				config.solver().tiempoDeterministaAlternativas());
		// La fase 2 puede ceder puntos del objetivo por las palancas; la alternativa se compara con el óptimo de la
		// fase 1 para no convertir ese margen permitido en una ganancia aparente.
		Long diferencia = resultado.solucion().map(s -> objetivoAntesDelDesempate - s.objetivo()).orElse(null);
		EjercicioRutina alt = candidatos.get(alternativa);
		return new Alternativa(candidatos.get(elegido).idExterno(), alt.idExterno(), alt.nombre(), diferencia,
				Textos.alternativa(alt.nombre(), diferencia, resultado.inviable(), resultado.solucion()
						.map(sol -> PlanRutina.OPTIMO.equals(sol.estado())).orElse(false)));
	}
}
