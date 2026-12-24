package es.forja.entreno.rutina.solver;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.SortedSet;
import java.util.TreeMap;
import java.util.function.Predicate;
import java.util.TreeSet;
import java.util.stream.IntStream;

import com.google.ortools.Loader;
import com.google.ortools.sat.BoolVar;
import com.google.ortools.sat.CpModel;
import com.google.ortools.sat.IntVar;
import com.google.ortools.sat.LinearExpr;
import com.google.ortools.sat.LinearExprBuilder;

import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina.Rango;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.restricciones.modelo.Patron;

/**
 * Modelo CP-SAT de la semana (ADR 0002 y enmiendas). Todo en enteros: las series de cada músculo van en unidades
 * dobles (primario 2, secundario 1) para contar los secundarios a 0,5.
 *
 * <ul>
 * <li>Duras: duración y series por sesión, ejercicios y series por patrón y día, series directas y fraccionales por
 * músculo y día, básicos pesados y sus series por sesión, básico pesado sin repetir en días seguidos, máximo de series
 * por músculo, días por semana con trabajo directo de un músculo, ejercicios por sesión y sesión mínima (porcentaje
 * del tiempo). Los topes del ADR 0010 §1 están en el constructor: valen también en las dos relajaciones.</li>
 * <li>Con holgura: mínimo de series y frecuencia mínima de los músculos con meta, y cada patrón principal al
 * menos una vez con un compuesto.</li>
 * <li>Volumen por músculo, lineal a trozos: premio por serie hasta el objetivo (menor en los complementarios) y
 * penalización suave por encima del objetivo o del tope suave. Diferencia entre la sesión más larga y la más corta, penalizada por minuto.</li>
 * </ul>
 */
final class ModeloRutina {

	static {
		// El nativo de la plataforma, una sola vez por JVM y antes de tocar cualquier clase de OR-Tools.
		Loader.loadNativeLibraries();
	}

	static final int REPETICIONES_SIN_PENALIZAR = 2;
	/** Sin tope de series por día: el aislamiento mezcla músculos (bíceps y tríceps) y el resto apenas carga. */
	static final Set<Patron> SIN_TOPE_DE_SERIES_POR_DIA = EnumSet.of(Patron.AISLAMIENTO_BRAZO,
			Patron.AISLAMIENTO_PIERNA, Patron.CORE, Patron.ACARREO, Patron.PLIOMETRIA, Patron.MOVILIDAD, Patron.CARDIO);
	private static final int SEGUNDOS_POR_MINUTO = 60;
	private static final int DOBLE = 2;
	private static final int CIEN = 100;

	private static final int DIAS_PARA_REPARTIR = 4;

	final CpModel cp = new CpModel();
	final List<EjercicioRutina> ejercicios;
	final int dias;
	final IntVar[][] series;
	final BoolVar[][] esta;
	final IntVar[] exceso;
	/** Puntos por serie que da el tramo de movilidad, por {@code idExterno} (ver {@link ReglasMovilidad}). */
	final Map<String, Integer> movilidad;
	/** {@code p[e]} de las palancas por {@code idExterno} (ver {@link ReglasPalancas}); solo cuenta en la fase 2. */
	final Map<String, Integer> palancas;
	final Map<String, IntVar> holguraVolumen = new TreeMap<>();
	final Map<String, IntVar> holguraFrecuencia = new TreeMap<>();
	final Map<String, BoolVar> faltaBasico = new TreeMap<>();
	private final Map<String, IntVar> hastaObjetivo = new TreeMap<>();
	private final Map<String, IntVar> sobreObjetivo = new TreeMap<>();
	private final Map<String, IntVar> complementario = new TreeMap<>();
	/** Ejercicios de una familia de sustitución por encima del primero en cada día. */
	private final List<IntVar> repetidosDeFamilia = new ArrayList<>();
	private final LinearExprBuilder[] duracion;
	private IntVar desequilibrio;
	/** El objetivo de la fase 1, con el coste de cambiar: la fase 2 no puede perder más que la tolerancia. */
	LinearExpr objetivoPrincipal;
	/** Cambios frente al plan de partida por encima de los libres; lo que se penaliza. 0 sin partida. */
	IntVar cambiosDeMas;
	private final ConfiguracionRutina config;
	private final EntradaRutina entrada;

	/**
	 * @param exigirMinimosPorSesion si se exigen el mínimo de ejercicios y de tiempo por sesión; sin ellos el
	 *            modelo siempre tiene solución (todo a cero)
	 */
	ModeloRutina(ConfiguracionRutina config, EntradaRutina entrada, List<EjercicioRutina> ejercicios,
			boolean exigirMinimosPorSesion) {
		this(config, entrada, ejercicios, exigirMinimosPorSesion, Map.of());
	}

	/**
	 * @param patrones patrón de cada {@code idExterno} del catálogo: el hueco que deja en la partida un ejercicio que
	 *            ya no es candidato se puede rellenar con otro de su patrón sin coste de cambio
	 */
	ModeloRutina(ConfiguracionRutina config, EntradaRutina entrada, List<EjercicioRutina> ejercicios,
			boolean exigirMinimosPorSesion, Map<String, Patron> patrones) {
		this.config = config;
		this.entrada = entrada;
		this.ejercicios = List.copyOf(ejercicios);
		this.dias = entrada.dias();
		this.series = new IntVar[ejercicios.size()][dias];
		this.esta = new BoolVar[ejercicios.size()][dias];
		this.exceso = new IntVar[ejercicios.size()];
		this.duracion = new LinearExprBuilder[dias];
		this.movilidad = ReglasMovilidad.puntos(entrada.movilidad());
		this.palancas = ReglasPalancas.puntos(entrada.proporciones());
		crearVariables();
		restriccionesPorDia(exigirMinimosPorSesion);
		tipoElegido();
		equilibrio(exigirMinimosPorSesion);
		basicosPesados();
		volumen();
		familias();
		frecuencia();
		basicos();
		seriesFijadas();
		topeDeComplementarios();
		partida(patrones);
		frecuenciaMaxima();
		objetivoPrincipal = objetivo(movilidad).build();
		cp.maximize(objetivoPrincipal);
	}

	/**
	 * Con un tipo elegido, cada día solo admite los ejercicios de su bloque y lleva al menos uno de él (en full body,
	 * uno de torso y otro de pierna), también cuando se rebajan los mínimos: si no cabe, no hay plan.
	 */
	private void tipoElegido() {
		TipoRutina tipo = entrada.tipo();
		if (tipo == TipoRutina.AUTO) {
			return;
		}
		List<TipoRutina.Bloque> reparto = tipo.reparto(dias);
		for (int d = 0; d < dias; d++) {
			for (int e = 0; e < ejercicios.size(); e++) {
				if (!tipo.admite(ejercicios.get(e), d)) {
					cp.addEquality(series[e][d], 0);
				}
			}
			if (tipo == TipoRutina.FULL_BODY) {
				alMenosUno(d, TipoRutina.Bloque.TORSO);
				alMenosUno(d, TipoRutina.Bloque.PIERNA);
			} else {
				alMenosUno(d, reparto.get(d));
			}
		}
	}

	private void alMenosUno(int dia, TipoRutina.Bloque bloque) {
		BoolVar[] suyos = IntStream.range(0, ejercicios.size()).filter(e -> bloque.propio(ejercicios.get(e)))
				.mapToObj(e -> esta[e][dia]).toArray(BoolVar[]::new);
		if (suyos.length > 0) {
			cp.addGreaterOrEqual(LinearExpr.sum(suyos), 1);
		}
	}

	/**
	 * Convierte este modelo (recién construido con la misma entrada) en la fase 2 del desempate por proporciones (ADR
	 * 0010 §2): mismas duras, objetivo principal como mucho {@code tolerancia} por debajo del de la fase 1, series dobles
	 * de cada músculo y series de cada día iguales, ninguna holgura peor, y se maximizan las series que puntúan.
	 */
	void fase2(Resolutor.Solucion base, long tolerancia) {
		cp.addGreaterOrEqual(objetivoPrincipal, base.bruto() - tolerancia);
		LinearExprBuilder fuera = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			for (int d = 0; d < dias; d++) {
				if (fueraDeSuDia(e, d)) {
					fuera.add(esta[e][d]);
				}
			}
		}
		cp.addLessOrEqual(fuera, fueraDeReparto(base.series()));
		for (String m : musculos()) {
			long dobles = 0;
			for (int e = 0; e < ejercicios.size(); e++) {
				dobles += (long) ejercicios.get(e).pesoDoble(m) * IntStream.of(base.series()[e]).sum();
			}
			cp.addEquality(seriesDobles(m), dobles);
		}
		for (int d = 0; d < dias; d++) {
			long delDia = 0;
			for (int e = 0; e < ejercicios.size(); e++) {
				delDia += base.series()[e][d];
			}
			cp.addEquality(seriesDelDia(d), delDia);
		}
		mantenerHolguras(base);
		sugerir(base.series());
		LinearExprBuilder puntos = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			int p = palancas.getOrDefault(ejercicios.get(e).idExterno(), 0);
			for (int d = 0; d < dias; d++) {
				puntos.addTerm(series[e][d], p);
			}
		}
		cp.maximize(puntos);
	}

	/**
	 * Convierte este modelo (recién construido con la misma entrada) en la fase de complementarios: ninguna holgura
	 * peor que la del plan base, así que no se pierde ningún mínimo, frecuencia ni básico, y además del objetivo
	 * principal se premia cada serie de un músculo complementario hasta las suyas.
	 */
	void complementar(Resolutor.Solucion base) {
		mantenerHolguras(base);
		soloRecortar(base.series());
		sugerir(base.series());
		LinearExprBuilder objetivo = LinearExpr.newBuilder().add(objetivoPrincipal);
		complementario.values().forEach(h -> objetivo.addTerm(h, config.pesos().serieComplementaria()));
		cp.maximize(objetivo);
	}

	/**
	 * Convierte este modelo (recién construido con la misma entrada) en la fase de reparto: ninguna holgura peor que
	 * la del plan base, ni más ejercicios de la misma familia en un día, ni menos series; además del objetivo
	 * principal se penaliza cada ejercicio de pierna en un día de torso y al revés.
	 */
	void repartir(Resolutor.Solucion base) {
		mantenerHolguras(base);
		// Ningún músculo gana volumen aquí: el hueco que quede es el que luego usa «enfocar».
		for (String musculo : config.volumen().musculosConMinimo()) {
			long dobles = 0;
			for (int e = 0; e < ejercicios.size(); e++) {
				dobles += (long) ejercicios.get(e).pesoDoble(musculo) * IntStream.of(base.series()[e]).sum();
			}
			cp.addLessOrEqual(seriesDobles(musculo), dobles);
		}
		sugerir(base.series());
		cp.addLessOrEqual(LinearExpr.sum(repetidosDeFamilia.toArray(IntVar[]::new)), repetidos(base.series()));
		LinearExprBuilder total = LinearExpr.newBuilder();
		LinearExprBuilder objetivo = LinearExpr.newBuilder().add(objetivoPrincipal);
		for (int e = 0; e < ejercicios.size(); e++) {
			for (int d = 0; d < dias; d++) {
				total.add(series[e][d]);
				if (fueraDeSuDia(e, d)) {
					objetivo.addTerm(esta[e][d], -config.pesos().fueraDeReparto());
				}
			}
		}
		cp.addGreaterOrEqual(total, Arrays.stream(base.series()).flatMapToInt(IntStream::of).sum());
		cp.maximize(objetivo);
	}

	/** Ejercicios de pierna puestos en un día de torso, y de torso en uno de pierna. */
	int fueraDeReparto(int[][] plan) {
		int fuera = 0;
		for (int e = 0; e < ejercicios.size(); e++) {
			for (int d = 0; d < dias; d++) {
				fuera += plan[e][d] > 0 && fueraDeSuDia(e, d) ? 1 : 0;
			}
		}
		return fuera;
	}

	/**
	 * Con cuatro días o más, los impares son de torso y los pares de pierna; con cinco, el último es libre. El core y
	 * lo demás entra cualquier día. Con menos días cada sesión es de cuerpo completo.
	 */
	private boolean fueraDeSuDia(int e, int d) {
		if (entrada.tipo() != TipoRutina.AUTO || dias < DIAS_PARA_REPARTIR || (dias % 2 == 1 && d == dias - 1)) {
			return false;
		}
		// Lo que la persona ha pedido enfocar entra cualquier día.
		if (entrada.prioritarios().stream()
				.anyMatch(m -> ejercicios.get(e).pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO)) {
			return false;
		}
		return switch (ejercicios.get(e).patron()) {
			case SENTADILLA, BISAGRA, ZANCADA, AISLAMIENTO_PIERNA -> d % 2 == 0;
			case EMPUJE_HORIZONTAL, EMPUJE_VERTICAL, TRACCION_HORIZONTAL, TRACCION_VERTICAL, AISLAMIENTO_BRAZO -> d % 2 == 1;
			case CORE, ACARREO, PLIOMETRIA, MOVILIDAD, CARDIO -> false;
		};
	}

	private long repetidos(int[][] plan) {
		long total = 0;
		for (int d = 0; d < dias; d++) {
			Map<String, Integer> porFamilia = new TreeMap<>();
			for (int e = 0; e < ejercicios.size(); e++) {
				String familia = ejercicios.get(e).candidato().familiaSustitucion();
				if (plan[e][d] > 0 && familia != null) {
					porFamilia.merge(familia, 1, Integer::sum);
				}
			}
			total += porFamilia.values().stream().mapToInt(n -> n - 1).sum();
		}
		return total;
	}

	/** Ningún músculo de {@code dobles} baja de esas series dobles. */
	void noBajarDe(Map<String, Long> dobles) {
		dobles.forEach((musculo, minimo) -> cp.addGreaterOrEqual(seriesDobles(musculo), minimo));
	}

	/** Series dobles de la semana de un músculo en un plan. */
	long doblesDe(String musculo, int[][] plan) {
		long total = 0;
		for (int e = 0; e < ejercicios.size(); e++) {
			total += (long) ejercicios.get(e).pesoDoble(musculo) * IntStream.of(plan[e]).sum();
		}
		return total;
	}

	/** Series dobles de complementarios que se premian en un plan: lo que busca ampliar esa fase. */
	long complementarios(int[][] plan) {
		long total = 0;
		for (String m : complementario.keySet()) {
			long dobles = 0;
			for (int e = 0; e < ejercicios.size(); e++) {
				dobles += (long) ejercicios.get(e).pesoDoble(m) * IntStream.of(plan[e]).sum();
			}
			total += Math.min(dobles, (long) DOBLE * config.volumen().premiadas(m));
		}
		return total;
	}

	/**
	 * El resto de ejercicios solo puede quedarse como en el plan base o recortar series para hacer sitio: así la
	 * búsqueda es pequeña y no reordena un plan que ya valía.
	 */
	private void soloRecortar(int[][] base) {
		for (int e = 0; e < ejercicios.size(); e++) {
			EjercicioRutina ejercicio = ejercicios.get(e);
			if (complementario.keySet().stream().noneMatch(m -> ejercicio.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO)) {
				for (int d = 0; d < dias; d++) {
					cp.addLessOrEqual(series[e][d], base[e][d]);
				}
			}
		}
	}

	private void mantenerHolguras(Resolutor.Solucion base) {
		holguraVolumen.forEach((m, v) -> cp.addLessOrEqual(v, base.holguraVolumen().get(m)));
		holguraFrecuencia.forEach((m, v) -> cp.addLessOrEqual(v, base.holguraFrecuencia().get(m)));
		faltaBasico.forEach((c, v) -> cp.addLessOrEqual(v,
				tieneCompuesto(base.series(), c) ? 0 : base.faltaBasico().get(c)));
	}

	/** Si el plan tiene algún compuesto del patrón principal con ese código. */
	private boolean tieneCompuesto(int[][] plan, String codigo) {
		Patron patron = Patron.desdeCodigo(codigo);
		for (int e = 0; e < ejercicios.size(); e++) {
			EjercicioRutina ej = ejercicios.get(e);
			if (ej.compuesto() && ej.patron() == patron && IntStream.of(plan[e]).sum() > 0) {
				return true;
			}
		}
		return false;
	}

	/** Series que puntúan por las palancas en un plan: lo que maximiza la fase 2. */
	long puntosPalancas(int[][] plan) {
		long puntos = 0;
		for (int e = 0; e < ejercicios.size(); e++) {
			puntos += (long) palancas.getOrDefault(ejercicios.get(e).idExterno(), 0) * IntStream.of(plan[e]).sum();
		}
		return puntos;
	}

	long pesoCambios() {
		return config.pesos().cambioPlan();
	}

	/** Todos los músculos que tocan los candidatos más los que tienen meta, ordenados. */
	SortedSet<String> musculos() {
		SortedSet<String> musculos = new TreeSet<>(config.volumen().musculosConMinimo());
		ejercicios.forEach(e -> musculos.addAll(e.musculos().keySet()));
		return musculos;
	}

	/** Sugiere al solver una solución de partida (la del plan base), para que las re-resoluciones vayan rápido. */
	void sugerir(int[][] seriesBase) {
		for (int e = 0; e < ejercicios.size(); e++) {
			for (int d = 0; d < dias; d++) {
				cp.addHint(series[e][d], seriesBase[e][d]);
				cp.addHint(esta[e][d], seriesBase[e][d] > 0);
			}
		}
	}

	/** Prohíbe un ejercicio en toda la semana. */
	void prohibir(int indice) {
		for (int d = 0; d < dias; d++) {
			cp.addEquality(esta[indice][d], 0);
		}
	}

	/** Obliga a que un ejercicio salga al menos un día. */
	void forzar(int indice) {
		cp.addGreaterOrEqual(LinearExpr.sum(esta[indice]), 1);
	}

	/**
	 * Un ajuste parte del plan actual: pista con sus series y, en {@code cambios}, cada serie y cada presencia por día
	 * que difiere. Lo que ya no está entre los candidatos o cae en un día que ya no existe se ignora, así que la
	 * partida nunca hace inviable el modelo (es blanda); el hueco de un ejercicio que ya no está queda libre para
	 * otro de su patrón ese día («no recomendar» lo cambia por otro). Los días que el plan de partida no tenía se
	 * llenan sin coste.
	 */
	private void partida(Map<String, Patron> patrones) {
		cambiosDeMas = cp.newConstant(0);
		if (entrada.partida().series().isEmpty()) {
			return;
		}
		LinearExprBuilder cambios = LinearExpr.newBuilder();
		Set<String> candidatos = new TreeSet<>();
		ejercicios.forEach(e -> candidatos.add(e.idExterno()));
		Set<String> huecos = new TreeSet<>();
		entrada.partida().series().forEach((id, porDia) -> {
			for (int d = 0; d < Math.min(dias, porDia.size()); d++) {
				if (!candidatos.contains(id) && patrones.containsKey(id) && porDia.get(d) > 0) {
					huecos.add(patrones.get(id) + "/" + d);
				}
			}
		});
		int diasDePartida = entrada.partida().series().values().stream().mapToInt(List::size).max().orElse(0);
		int[][] base = new int[ejercicios.size()][dias];
		for (int e = 0; e < ejercicios.size(); e++) {
			List<Integer> porDia = entrada.partida().series().getOrDefault(ejercicios.get(e).idExterno(), List.of());
			for (int d = 0; d < dias; d++) {
				base[e][d] = d < porDia.size() ? porDia.get(d) : 0;
				if (base[e][d] > 0) {
					IntVar diferencia = cp.newIntVar(0, Math.max(base[e][d], config.sesion().seriesMaximasPorEjercicio()),
							"cambio_" + e + "_" + d);
					cp.addGreaterOrEqual(LinearExpr.newBuilder().add(diferencia).add(series[e][d]), base[e][d]);
					cp.addGreaterOrEqual(LinearExpr.newBuilder().add(diferencia).addTerm(series[e][d], -1), -base[e][d]);
					cambios.add(diferencia).add(1).addTerm(esta[e][d], -1);
				} else if (d < diasDePartida && !huecos.contains(ejercicios.get(e).patron() + "/" + d)) {
					cambios.add(series[e][d]).add(esta[e][d]);
				}
			}
		}
		sugerir(base);
		cambiosDeMas = cp.newIntVar(0, (long) ejercicios.size() * dias * (config.sesion().seriesMaximasPorEjercicio() + 1),
				"cambios_de_mas");
		cp.addGreaterOrEqual(LinearExpr.newBuilder().add(cambiosDeMas).add(entrada.partida().cambiosLibres()), cambios);
	}

	/** «Una serie más o menos»: las series de la semana que fijó el usuario, duras; si no caben, el modelo es inviable. */
	private void seriesFijadas() {
		for (int e = 0; e < ejercicios.size(); e++) {
			Integer fijadas = entrada.seriesSemana().get(ejercicios.get(e).idExterno());
			if (fijadas != null) {
				cp.addEquality(LinearExpr.sum(series[e]), fijadas);
			}
		}
	}

	private void crearVariables() {
		ConfiguracionRutina.Sesion s = config.sesion();
		for (int e = 0; e < ejercicios.size(); e++) {
			for (int d = 0; d < dias; d++) {
				series[e][d] = cp.newIntVar(0, s.seriesMaximasPorEjercicio(), "x_" + e + "_" + d);
				esta[e][d] = cp.newBoolVar("y_" + e + "_" + d);
				cp.addLessOrEqual(series[e][d], LinearExpr.term(esta[e][d], s.seriesMaximasPorEjercicio()));
				cp.addGreaterOrEqual(series[e][d], LinearExpr.term(esta[e][d], s.seriesMinimasPorEjercicio()));
			}
			exceso[e] = cp.newIntVar(0, dias, "exceso_" + e);
			cp.addGreaterOrEqual(LinearExpr.newBuilder().add(exceso[e]).add(REPETICIONES_SIN_PENALIZAR).build(),
					LinearExpr.sum(esta[e]));
		}
	}

	private void restriccionesPorDia(boolean exigirMinimos) {
		ConfiguracionRutina.Tiempos t = config.tiempos();
		int ejerciciosMinimos = exigirMinimos ? config.sesion().ejerciciosMinimos() : 0;
		for (int d = 0; d < dias; d++) {
			LinearExprBuilder duracion = LinearExpr.newBuilder();
			this.duracion[d] = duracion;
			LinearExprBuilder cuantos = LinearExpr.newBuilder();
			Map<Patron, LinearExprBuilder> porPatron = new TreeMap<>();
			Map<Patron, LinearExprBuilder> seriesPorPatron = new TreeMap<>();
			for (int e = 0; e < ejercicios.size(); e++) {
				Patron patron = ejercicios.get(e).patron();
				duracion.addTerm(series[e][d], ejercicios.get(e).segundosPorSerie(t))
						.addTerm(esta[e][d], t.segundosDeTransicion());
				cuantos.add(esta[e][d]);
				porPatron.computeIfAbsent(patron, p -> LinearExpr.newBuilder()).add(esta[e][d]);
				if (!SIN_TOPE_DE_SERIES_POR_DIA.contains(patron)) {
					seriesPorPatron.computeIfAbsent(patron, p -> LinearExpr.newBuilder()).add(series[e][d]);
				}
			}
			cp.addLessOrEqual(duracion, (long) entrada.minutos() * SEGUNDOS_POR_MINUTO);
			cp.addLessOrEqual(seriesDelDia(d), config.sesion().seriesMaximasPorSesion());
			for (String m : musculos()) {
				cp.addLessOrEqual(seriesDirectas(m, d), config.sesion().seriesMaximasPorMusculoYDia());
				cp.addLessOrEqual(seriesDoblesDelDia(m, d),
						(long) DOBLE * config.sesion().seriesFraccionalesMaximasPorMusculoYDia());
			}
			pesadosDelDia(d);
			cp.addGreaterOrEqual(cuantos, ejerciciosMinimos);
			cp.addLessOrEqual(cuantos, config.sesion().ejerciciosMaximos());
			porPatron.values().forEach(p -> cp.addLessOrEqual(p, config.sesion().maximoPorPatron()));
			seriesPorPatron.values().forEach(p -> cp.addLessOrEqual(p, config.sesion().seriesMaximasPorPatronYDia()));
		}
	}

	private LinearExprBuilder seriesDelDia(int dia) {
		LinearExprBuilder suma = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			suma.add(series[e][dia]);
		}
		return suma;
	}

	/** Series dobles (primario 2, secundario 1) del músculo en el día. */
	private LinearExprBuilder seriesDoblesDelDia(String musculo, int dia) {
		LinearExprBuilder suma = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			int peso = ejercicios.get(e).pesoDoble(musculo);
			if (peso > 0) {
				suma.addTerm(series[e][dia], peso);
			}
		}
		return suma;
	}

	/** Como mucho N básicos pesados distintos por sesión y M series entre todos ellos (ADR 0010 §1). */
	private void pesadosDelDia(int dia) {
		LinearExprBuilder cuantos = LinearExpr.newBuilder();
		LinearExprBuilder suyas = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			if (ejercicios.get(e).basicoPesado()) {
				cuantos.add(esta[e][dia]);
				suyas.add(series[e][dia]);
			}
		}
		cp.addLessOrEqual(cuantos, config.sesion().basicosPesadosMaximos());
		cp.addLessOrEqual(suyas, config.sesion().seriesPesadasMaximas());
	}

	/**
	 * Días por semana con trabajo directo (primario) de cada músculo, como mucho {@code frecuencia-maxima}. Con menos
	 * días en el plan que el tope no hace falta.
	 */
	private void frecuenciaMaxima() {
		int maxima = config.sesion().frecuenciaMaxima();
		if (dias <= maxima) {
			return;
		}
		for (String m : musculos()) {
			LinearExprBuilder diasDirectos = LinearExpr.newBuilder();
			boolean alguno = false;
			for (int d = 0; d < dias; d++) {
				BoolVar directo = cp.newBoolVar("fmax_" + m + "_" + d);
				for (int e = 0; e < ejercicios.size(); e++) {
					if (ejercicios.get(e).pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO) {
						cp.addImplication(esta[e][d], directo);
						alguno = true;
					}
				}
				diasDirectos.add(directo);
			}
			if (alguno) {
				cp.addLessOrEqual(diasDirectos, maxima);
			}
		}
	}

	/** Series del día en ejercicios donde el músculo es primario. */
	private LinearExprBuilder seriesDirectas(String musculo, int dia) {
		LinearExprBuilder suma = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			if (ejercicios.get(e).pesoDoble(musculo) == EjercicioRutina.PESO_PRIMARIO) {
				suma.add(series[e][dia]);
			}
		}
		return suma;
	}

	/**
	 * Sesión mínima dura y diferencia entre la más larga y la más corta, en minutos, para penalizarla. Con sesiones
	 * largas el tope de series manda sobre el tiempo: la mínima no pasa de lo que dura una sesión en el tope.
	 */
	private void equilibrio(boolean exigirMinimos) {
		long disponible = (long) entrada.minutos() * SEGUNDOS_POR_MINUTO;
		ConfiguracionRutina.Sesion s = config.sesion();
		long enElTope = (long) s.seriesMaximasPorSesion() * config.tiempos().segundosPorSerieConDescanso()
				+ (long) s.ejerciciosMinimos() * config.tiempos().segundosDeTransicion();
		long minima = exigirMinimos ? Math.min(disponible * s.porcentajeMinimoDelTiempo() / CIEN, enElTope) : 0;
		IntVar larga = cp.newIntVar(0, disponible, "sesion_larga");
		IntVar corta = cp.newIntVar(0, disponible, "sesion_corta");
		for (LinearExprBuilder d : duracion) {
			cp.addGreaterOrEqual(d, minima);
			cp.addGreaterOrEqual(larga, d);
			cp.addLessOrEqual(corta, d);
		}
		desequilibrio = cp.newIntVar(0, entrada.minutos(), "desequilibrio");
		cp.addGreaterOrEqual(LinearExpr.term(desequilibrio, SEGUNDOS_POR_MINUTO),
				LinearExpr.newBuilder().add(larga).addTerm(corta, -1));
	}

	/** Cada patrón principal, al menos un día con un compuesto; si no puede, {@code faltaBasico} lo absorbe. */
	private void basicos() {
		for (String codigo : config.basicos().patrones()) {
			Patron patron = Patron.desdeCodigo(codigo);
			LinearExprBuilder presencias = LinearExpr.newBuilder();
			for (int e = 0; e < ejercicios.size(); e++) {
				if (ejercicios.get(e).compuesto() && ejercicios.get(e).patron() == patron) {
					presencias.addSum(esta[e]);
				}
			}
			BoolVar falta = cp.newBoolVar("falta_" + codigo);
			faltaBasico.put(codigo, falta);
			cp.addGreaterOrEqual(presencias.add(falta), 1);
		}
	}

	private void basicosPesados() {
		config.sesion().diasMaximosPorFamilia().forEach((familia, maximo) -> espaciar(familia,
				e -> familia.equals(e.candidato().familiaSustitucion()), maximo));
		espaciar("bisagra_pesada", e -> e.patron() == Patron.BISAGRA && e.basicoPesado(),
				config.sesion().diasMaximosBisagraPesada());
		if (ejercicios.stream().noneMatch(e -> Patron.TRACCIONES.contains(e.patron()))) {
			espaciar("curl", e -> "curl_biceps".equals(e.candidato().familiaSustitucion()),
					config.sesion().diasMaximosCurlSinTiron());
		}
		for (int e = 0; e < ejercicios.size(); e++) {
			if (!ejercicios.get(e).basicoPesado()) {
				continue;
			}
			for (int d = 0; d + 1 < dias; d++) {
				cp.addLessOrEqual(LinearExpr.sum(new BoolVar[] { esta[e][d], esta[e][d + 1] }), 1);
			}
		}
	}

	/** Un grupo entero de ejercicios: uno por sesión, nunca en días seguidos y con un tope semanal. */
	private void espaciar(String grupo, Predicate<EjercicioRutina> delGrupo, int diasMaximos) {
		List<Integer> miembros = IntStream.range(0, ejercicios.size())
				.filter(e -> delGrupo.test(ejercicios.get(e))).boxed().toList();
		BoolVar[] hay = new BoolVar[dias];
		for (int d = 0; d < dias; d++) {
			hay[d] = cp.newBoolVar("grupo_" + grupo + "_" + d);
			LinearExprBuilder delDia = LinearExpr.newBuilder();
			for (int e : miembros) {
				delDia.add(esta[e][d]);
			}
			cp.addLessOrEqual(delDia, hay[d]);
		}
		for (int d = 0; d + 1 < dias; d++) {
			cp.addLessOrEqual(LinearExpr.sum(new BoolVar[] { hay[d], hay[d + 1] }), 1);
		}
		cp.addLessOrEqual(LinearExpr.sum(hay), diasMaximos);
	}

	/** Series dobles de la semana para un músculo. */
	LinearExprBuilder seriesDobles(String musculo) {
		LinearExprBuilder suma = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			int peso = ejercicios.get(e).pesoDoble(musculo);
			if (peso > 0) {
				for (int d = 0; d < dias; d++) {
					suma.addTerm(series[e][d], peso);
				}
			}
		}
		return suma;
	}

	/**
	 * Los ejercicios de un músculo complementario (core) no pasan de sus series premiadas: sin tope rellenaban el
	 * tiempo que dejan libre los demás. Las medias series de otros ejercicios no cuentan, y enfocarlo lo quita.
	 */
	private void topeDeComplementarios() {
		for (String m : config.volumen().complementarios().keySet()) {
			if (entrada.prioritarios().contains(m)) {
				continue;
			}
			LinearExprBuilder directas = LinearExpr.newBuilder();
			for (int e = 0; e < ejercicios.size(); e++) {
				if (ejercicios.get(e).pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO) {
					for (int d = 0; d < dias; d++) {
						directas.add(series[e][d]);
					}
				}
			}
			cp.addLessOrEqual(directas, config.volumen().premiadas(m));
		}
	}

	private void volumen() {
		List<String> conMinimo = config.volumen().musculosConMinimo();
		for (String m : musculos()) {
			Rango rango = config.volumen().rango(m);
			cp.addLessOrEqual(seriesDobles(m), (long) DOBLE * rango.maximo());
			objetivoDeVolumen(m, rango);
			if (conMinimo.contains(m)) {
				IntVar holgura = cp.newIntVar(0, (long) DOBLE * rango.minimo(), "hv_" + m);
				holguraVolumen.put(m, holgura);
				cp.addGreaterOrEqual(seriesDobles(m).add(holgura), (long) DOBLE * rango.minimo());
			}
		}
	}

	/** {@code hasta} = min(series, premiadas) y {@code sobre} = max(0, series − penalizadasDesde), en dobles. */
	private void objetivoDeVolumen(String musculo, Rango rango) {
		ConfiguracionRutina.Volumen v = config.volumen();
		long premiadas = (long) DOBLE * v.premiadas(musculo);
		if (premiadas > 0) {
			IntVar hasta = cp.newIntVar(0, premiadas, "hasta_" + musculo);
			cp.addLessOrEqual(hasta, seriesDobles(musculo));
			(v.musculosConMinimo().contains(musculo) ? hastaObjetivo : complementario).put(musculo, hasta);
		}
		v.penalizadasDesde(musculo).ifPresent(desde -> {
			IntVar sobre = cp.newIntVar(0, (long) DOBLE * rango.maximo(), "sobre_" + musculo);
			cp.addGreaterOrEqual(LinearExpr.newBuilder().add(sobre).add((long) DOBLE * desde), seriesDobles(musculo));
			sobreObjetivo.put(musculo, sobre);
		});
	}

	/**
	 * Dos ejercicios de la misma familia el mismo día son redundantes: cada uno de más resta, sin prohibirlo, para que
	 * siga habiendo plan cuando no hay con qué cambiarlo.
	 */
	private void familias() {
		Map<String, List<Integer>> familias = new TreeMap<>();
		for (int e = 0; e < ejercicios.size(); e++) {
			String familia = ejercicios.get(e).candidato().familiaSustitucion();
			if (familia != null) {
				familias.computeIfAbsent(familia, f -> new ArrayList<>()).add(e);
			}
		}
		familias.forEach((familia, miembros) -> {
			if (miembros.size() < 2) {
				return;
			}
			for (int d = 0; d < dias; d++) {
				LinearExprBuilder cuantos = LinearExpr.newBuilder();
				for (int e : miembros) {
					cuantos.add(esta[e][d]);
				}
				IntVar demas = cp.newIntVar(0, miembros.size() - 1L, "familia_" + familia + "_" + d);
				cp.addGreaterOrEqual(LinearExpr.newBuilder().add(demas).add(1), cuantos);
				repetidosDeFamilia.add(demas);
			}
		});
	}

	private void frecuencia() {
		int minima = entrada.frecuenciaMinima();
		for (String m : config.volumen().musculosConMinimo()) {
			LinearExprBuilder diasEntrenado = LinearExpr.newBuilder();
			for (int d = 0; d < dias; d++) {
				BoolVar entrenado = cp.newBoolVar("f_" + m + "_" + d);
				LinearExprBuilder primarios = LinearExpr.newBuilder();
				for (int e = 0; e < ejercicios.size(); e++) {
					if (ejercicios.get(e).pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO) {
						primarios.add(esta[e][d]);
					}
				}
				cp.addLessOrEqual(entrenado, primarios);
				diasEntrenado.add(entrenado);
			}
			IntVar holgura = cp.newIntVar(0, minima, "hf_" + m);
			holguraFrecuencia.put(m, holgura);
			cp.addGreaterOrEqual(diasEntrenado.add(holgura), minima);
		}
	}

	/**
	 * Objetivo a maximizar. {@code movilidad} es la puntuación por {@code idExterno}. Las palancas no entran: un peso
	 * «pequeño» podría cambiar el volumen (ADR 0010 §2); desempatan después, en {@link #fase2}.
	 */
	private LinearExprBuilder objetivo(Map<String, Integer> movilidad) {
		ConfiguracionRutina.Pesos p = config.pesos();
		LinearExprBuilder objetivo = LinearExpr.newBuilder();
		for (int e = 0; e < ejercicios.size(); e++) {
			long porSerie = Terminos.porSerie(config, ejercicios.get(e), entrada, movilidad);
			for (int d = 0; d < dias; d++) {
				objetivo.addTerm(series[e][d], porSerie);
			}
			objetivo.addTerm(exceso[e], -p.variedad());
		}
		hastaObjetivo.values().forEach(h -> objetivo.addTerm(h, p.serieHastaObjetivo()));
		sobreObjetivo.values().forEach(s -> objetivo.addTerm(s, -p.serieSobreObjetivo()));
		holguraVolumen.values().forEach(h -> objetivo.addTerm(h, -p.holguraVolumen()));
		holguraFrecuencia.values().forEach(h -> objetivo.addTerm(h, -p.holguraFrecuencia()));
		faltaBasico.values().forEach(f -> objetivo.addTerm(f, -p.holguraBasicos()));
		repetidosDeFamilia.forEach(r -> objetivo.addTerm(r, -p.familiaRepetida()));
		objetivo.addTerm(desequilibrio, -p.desequilibrioSesiones());
		objetivo.addTerm(cambiosDeMas, -p.cambioPlan());
		// Al ajustar un plan ya repartido, el reparto cuenta: si no, los cambios libres lo volverían a mezclar.
		if (!entrada.partida().series().isEmpty()) {
			for (int e = 0; e < ejercicios.size(); e++) {
				for (int d = 0; d < dias; d++) {
					if (fueraDeSuDia(e, d)) {
						objetivo.addTerm(esta[e][d], -p.fueraDeReparto());
					}
				}
			}
		}
		return objetivo;
	}
}
