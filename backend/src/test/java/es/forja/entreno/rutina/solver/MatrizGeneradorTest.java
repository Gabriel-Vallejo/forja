package es.forja.entreno.rutina.solver;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.PruebaConMysql;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.DiaPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.EjercicioPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.Holgura;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.filtro.Decision;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.modelo.Region;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.TipoRestriccion;

/**
 * Matriz de medición del generador: 30 configuraciones (2 a 6 días; 45, 60 y 90 min; gimnasio y casa) sobre el
 * catálogo real y sin limitaciones; lo que sustituye y retira el filtro con una sola limitación, y un plan por cada
 * limitación de {@link #CASOS_CON_LIMITACION}. La línea base está en {@code eval/generador/}; ver su
 * {@code DATASET.md}. Datos sintéticos: miden el código, no a personas.
 *
 * <p>Falla ante cualquier diferencia con la línea base, sea a peor, a mejor o una medición que deja de medir. Para
 * fijar una línea base nueva, a propósito y con la comparación en el PR:
 * {@code ./mvnw test -Dtest=MatrizGeneradorTest -Dforja.matriz.escribir=true}.
 */
@PruebaConMysql
class MatrizGeneradorTest {

	private static final Path LINEA_BASE = Path.of("..", "eval", "generador");
	private static final Path SALIDA = Path.of("target", "matriz");
	private static final String CONFIGURACIONES = "configuraciones.csv";
	private static final String PLANES = "planes.txt";
	private static final String SUSTITUCIONES = "sustituciones.csv";
	private static final String RETIRADAS = "retiradas.csv";
	private static final String LIMITACIONES = "limitaciones.csv";
	private static final String TIEMPOS = "tiempos.csv";

	private static final Map<String, Set<String>> MATERIALES = materiales();
	private static final int[] MINUTOS = { 45, 60, 90 };

	private static final String METRICAS = "estado;objetivo;relajado;musculos_bajo_minimo;"
			+ "series_que_faltan;frecuencias_incumplidas;basicos_que_faltan;series;series_core;"
			+ "familias_repetidas_en_dia;sesion_min;sesion_max;detalle_bajo_minimo;"
			+ "dias_seguidos_familia_pesada;familias_pesadas_dias_series";
	private static final int DIAS_CON_LIMITACION = 4;
	private static final int MINUTOS_CON_LIMITACION = 60;
	/**
	 * {@code material;zona_o_patron;tipo} que daban alguna sustitución sin músculo primario común antes de corregirlo.
	 * La lista es fija para seguir midiendo esos casos.
	 */
	private static final List<String> CASOS_CON_LIMITACION = List.of(
			"casa;AISLAMIENTO_BRAZO;SIN_POR_ENCIMA_CABEZA", "casa;CODO;LIMITAR_RANGO",
			"casa;CODO;SIN_POR_ENCIMA_CABEZA", "casa;HOMBRO;LIMITAR_RANGO", "casa;HOMBRO;SIN_POR_ENCIMA_CABEZA",
			"gimnasio;AISLAMIENTO_BRAZO;SIN_POR_ENCIMA_CABEZA", "gimnasio;AISLAMIENTO_PIERNA;LIMITAR_CARGA",
			"gimnasio;AISLAMIENTO_PIERNA;SIN_CARGA_AXIAL", "gimnasio;CADERA;LIMITAR_RANGO",
			"gimnasio;CODO;LIMITAR_RANGO", "gimnasio;CODO;SIN_POR_ENCIMA_CABEZA",
			"gimnasio;COLUMNA_LUMBAR;LIMITAR_CARGA", "gimnasio;COLUMNA_LUMBAR;LIMITAR_RANGO",
			"gimnasio;COLUMNA_LUMBAR;SIN_CARGA_AXIAL", "gimnasio;EMPUJE_HORIZONTAL;LIMITAR_RANGO",
			"gimnasio;HOMBRO;LIMITAR_RANGO", "gimnasio;HOMBRO;SIN_POR_ENCIMA_CABEZA",
			"gimnasio;MUNECA;LIMITAR_RANGO", "gimnasio;RODILLA;LIMITAR_RANGO", "gimnasio;TOBILLO;LIMITAR_CARGA",
			"gimnasio;TOBILLO;LIMITAR_RANGO", "gimnasio;TOBILLO;SIN_CARGA_AXIAL", "gimnasio;RODILLA;EVITAR",
			"gimnasio;HOMBRO;EVITAR");

	@Autowired
	private ServicioRutina servicio;

	private static Map<String, Set<String>> materiales() {
		Map<String, Set<String>> materiales = new LinkedHashMap<>();
		materiales.put("gimnasio", GeneradorCatalogoRealTest.MATERIAL_COMPLETO);
		materiales.put("casa", Set.of("mancuerna", "peso_corporal"));
		return materiales;
	}

	@Test
	void laMatrizCoincideConLaLineaBase() {
		Map<String, EjercicioRutina> porId = servicio.catalogo().ejercicios().stream()
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		List<String> filas = new ArrayList<>(List.of("material;dias;minutos;" + METRICAS));
		List<String> planes = new ArrayList<>();
		List<String> tiempos = new ArrayList<>(List.of("material;dias;minutos;milisegundos"));
		GeneradorRutina generador = new GeneradorRutina(ConfiguracionDePrueba.estandar());
		MATERIALES.forEach((material, codigos) -> {
			for (int dias = EntradaRutina.DIAS_MINIMOS; dias <= EntradaRutina.DIAS_MAXIMOS; dias++) {
				for (int minutos : MINUTOS) {
					long inicio = System.nanoTime();
					PlanRutina plan = generador.generar(servicio.catalogo(),
							entrada(dias, minutos, codigos, List.of()));
					String clave = material + ";" + dias + ";" + minutos;
					tiempos.add(clave + ";" + (System.nanoTime() - inicio) / 1_000_000);
					filas.add(clave + ";" + medidas(plan, porId));
					planes.add("# " + clave);
					plan.dias().forEach(d -> planes.add(linea(d)));
				}
			}
		});
		List<String> sustituciones = new ArrayList<>(List.of("material;zona_o_patron;tipo;ejercicio;sustituto"));
		List<String> retiradas = new ArrayList<>(List.of("material;zona_o_patron;tipo;sustituidos;retirados"));
		barrerLimitaciones(porId, sustituciones, retiradas);

		Map<String, List<String>> resultado = new LinkedHashMap<>();
		resultado.put(CONFIGURACIONES, filas);
		resultado.put(PLANES, planes);
		resultado.put(SUSTITUCIONES, sustituciones);
		resultado.put(RETIRADAS, retiradas);
		resultado.put(LIMITACIONES, planesConLimitacion(generador, porId));
		resultado.forEach((nombre, lineas) -> escribirFichero(SALIDA.resolve(nombre), lineas));
		escribirFichero(SALIDA.resolve(TIEMPOS), tiempos);
		if (Boolean.getBoolean("forja.matriz.escribir")) {
			resultado.forEach((nombre, lineas) -> escribirFichero(LINEA_BASE.resolve(nombre), lineas));
		}

		SoftAssertions.assertSoftly(comprobar -> {
			comprobar.assertThat(sustituciones).as("sustituciones sin músculo primario común, solo la cabecera")
					.hasSize(1);
			resultado.forEach((nombre, lineas) -> comprobar.assertThat(lineas).as(nombre)
					.containsExactlyElementsOf(leer(LINEA_BASE.resolve(nombre))));
		});
	}

	/** Con cualquier limitación hay plan, el peso muerto va espaciado y con todo el material no salen flexiones. */
	@Test
	void conCualquierLimitacionElPesoMuertoVaEspaciado() {
		Map<String, EjercicioRutina> porId = servicio.catalogo().ejercicios().stream()
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		// Las reglas son duras: con poco tiempo de búsqueda se cumplen igual y son decenas de planes.
		GeneradorRutina generador = new GeneradorRutina(ConfiguracionDePrueba.conTiempo(0.2, 0.01));
		SoftAssertions comprobar = new SoftAssertions();
		for (TipoRestriccion tipo : TipoRestriccion.values()) {
			for (Region region : Region.values()) {
				for (int dias = 3; dias <= 4; dias++) {
					PlanRutina plan = generador.generar(servicio.catalogo(), entrada(dias, MINUTOS_CON_LIMITACION,
							MATERIALES.get("gimnasio"), List.of(limitacion(region, null, tipo))));
					String caso = dias + " días, " + region + ", " + tipo;
					List<Long> muertos = plan.dias().stream().map(d -> d.ejercicios().stream()
							.filter(e -> "peso_muerto"
									.equals(porId.get(e.idExterno()).candidato().familiaSustitucion()))
							.count()).toList();
					comprobar.assertThat(plan.dias()).as(caso).hasSize(dias)
							.allSatisfy(d -> org.assertj.core.api.Assertions.assertThat(d.ejercicios()).isNotEmpty());
					comprobar.assertThat(muertos.stream().mapToLong(Long::longValue).sum()).as(caso)
							.isLessThanOrEqualTo(2);
					List<Long> bisagras = plan.dias().stream().map(d -> d.ejercicios().stream()
							.map(e -> porId.get(e.idExterno()))
							.filter(e -> e.patron() == Patron.BISAGRA && e.basicoPesado()).count()).toList();
					comprobar.assertThat(bisagras).as(caso + ", bisagra con carga").allMatch(n -> n <= 1);
					comprobar.assertThat(bisagras.stream().filter(n -> n > 0).count()).as(caso + ", bisagra con carga")
							.isLessThanOrEqualTo(2);
					for (int d = 0; d + 1 < muertos.size(); d++) {
						comprobar.assertThat(muertos.get(d) + muertos.get(d + 1)).as(caso).isLessThanOrEqualTo(1);
					}
				}
			}
		}
		comprobar.assertAll();
	}

	private static EntradaRutina entrada(int dias, int minutos, Set<String> material,
			List<Restriccion> restricciones) {
		return new EntradaRutina(dias, minutos, material, Set.of(), List.of(),
				EntradaRutina.FRECUENCIA_POR_DEFECTO, restricciones);
	}

	/** Un plan de {@value #DIAS_CON_LIMITACION} días por caso, con lo que se retira y se sustituye al generarlo. */
	private List<String> planesConLimitacion(GeneradorRutina generador, Map<String, EjercicioRutina> porId) {
		List<String> filas = new ArrayList<>(
				List.of("material;zona_o_patron;tipo;retirados;sustituidos;" + METRICAS));
		for (String caso : CASOS_CON_LIMITACION) {
			String[] partes = caso.split(";");
			boolean esRegion = Stream.of(Region.values()).anyMatch(r -> r.name().equals(partes[1]));
			Restriccion restriccion = limitacion(esRegion ? Region.valueOf(partes[1]) : null,
					esRegion ? null : Patron.valueOf(partes[1]), TipoRestriccion.valueOf(partes[2]));
			PlanRutina plan = generador.generar(servicio.catalogo(), entrada(DIAS_CON_LIMITACION,
					MINUTOS_CON_LIMITACION, MATERIALES.get(partes[0]), List.of(restriccion)));
			filas.add(String.join(";", caso, Long.toString(descartados(plan, FiltroPrevio.RESTRICCION)),
					Long.toString(descartados(plan, FiltroPrevio.SUSTITUCION)), medidas(plan, porId)));
		}
		return filas;
	}

	private static long descartados(PlanRutina plan, String tipo) {
		return plan.descartes().stream().filter(d -> d.tipo().equals(tipo)).count();
	}

	private static String medidas(PlanRutina plan, Map<String, EjercicioRutina> porId) {
		List<Holgura> volumen = plan.holguras().stream().filter(h -> h.tipo().equals(Textos.VOLUMEN)).toList();
		int series = 0;
		int core = 0;
		int repetidas = 0;
		Map<String, TreeMap<Integer, Integer>> pesadas = new TreeMap<>();
		for (DiaPlan dia : plan.dias()) {
			Set<String> familias = new HashSet<>();
			for (EjercicioPlan e : dia.ejercicios()) {
				EjercicioRutina ejercicio = porId.get(e.idExterno());
				series += e.series();
				core += ejercicio.patron() == Patron.CORE ? e.series() : 0;
				String familia = ejercicio.candidato().familiaSustitucion();
				if (ejercicio.basicoPesado() && familia != null) {
					pesadas.computeIfAbsent(familia, f -> new TreeMap<>()).merge(dia.dia(), e.series(), Integer::sum);
				}
				repetidas += Objects.nonNull(familia) && !familias.add(familia) ? 1 : 0;
			}
		}
		return String.join(";", plan.estado(), Long.toString(plan.objetivo()), plan.notas().stream().anyMatch(Textos::esRelajacion) ? "1" : "0",
				Integer.toString(volumen.size()), numero(volumen.stream().mapToDouble(Holgura::faltan).sum()),
				Long.toString(cuantas(plan, Textos.FRECUENCIA)), Long.toString(cuantas(plan, Textos.BASICO)),
				Integer.toString(series), Integer.toString(core), Integer.toString(repetidas),
				Integer.toString(plan.dias().stream().mapToInt(DiaPlan::segundos).min().orElse(0) / 60),
				Integer.toString(plan.dias().stream().mapToInt(DiaPlan::segundos).max().orElse(0) / 60),
				volumen.stream().map(h -> h.codigo() + "-" + numero(h.faltan())).collect(Collectors.joining("|")),
				Long.toString(pesadas.values().stream().mapToLong(d -> d.keySet().stream()
						.filter(n -> d.containsKey(n + 1)).count()).sum()),
				pesadas.entrySet().stream()
						.map(f -> f.getKey() + ":" + f.getValue().size() + "d/"
								+ f.getValue().values().stream().mapToInt(Integer::intValue).sum() + "s")
						.collect(Collectors.joining("|")));
	}

	private static long cuantas(PlanRutina plan, String tipo) {
		return plan.holguras().stream().filter(h -> h.tipo().equals(tipo)).count();
	}

	private static String numero(double valor) {
		return String.format(Locale.ROOT, "%.1f", valor);
	}

	private static String linea(DiaPlan dia) {
		return "d" + dia.dia() + " " + dia.ejercicios().stream().map(e -> e.idExterno() + " x" + e.series())
				.collect(Collectors.joining(", "));
	}

	/**
	 * Con cada material y una sola limitación (cada zona o patrón con cada tipo): cuántos ejercicios se sustituyen y
	 * cuántos se retiran, y qué cambios son entre ejercicios sin ningún músculo primario en común.
	 */
	private void barrerLimitaciones(Map<String, EjercicioRutina> porId, List<String> sustituciones,
			List<String> retiradas) {
		List<Restriccion> limitaciones = new ArrayList<>();
		for (TipoRestriccion tipo : TipoRestriccion.values()) {
			for (Region region : Region.values()) {
				limitaciones.add(limitacion(region, null, tipo));
			}
			for (Patron patron : Patron.values()) {
				limitaciones.add(limitacion(null, patron, tipo));
			}
		}
		Set<String> casos = new TreeSet<>();
		Set<String> cuentas = new TreeSet<>();
		FiltroRestricciones filtro = new FiltroRestricciones();
		MATERIALES.forEach((material, codigos) -> {
			var candidatos = porId.values().stream()
					.filter(e -> e.candidato().curado() && e.aptoFuerza() && codigos.contains(e.candidato().implemento()))
					.map(EjercicioRutina::candidato).toList();
			for (Restriccion r : limitaciones) {
				String clave = String.join(";", material,
						r.region() == null ? r.patron().name() : r.region().name(), r.tipo().name());
				var decisiones = filtro.aplicar(candidatos, List.of(r));
				long sustituidos = decisiones.values().stream().filter(Decision.Sustituido.class::isInstance).count();
				long retirados = decisiones.values().stream().filter(Decision.Excluido.class::isInstance).count();
				if (sustituidos + retirados > 0) {
					cuentas.add(clave + ";" + sustituidos + ";" + retirados);
				}
				decisiones.forEach((id, decision) -> {
					if (decision instanceof Decision.Sustituido s
							&& !compartenPrimario(porId.get(id), porId.get(s.porIdExterno()))) {
						casos.add(String.join(";", clave, id, s.porIdExterno()));
					}
				});
			}
		});
		sustituciones.addAll(casos);
		retiradas.addAll(cuentas);
	}

	private static Restriccion limitacion(Region region, Patron patron, TipoRestriccion tipo) {
		return new Restriccion(region, Lado.values()[0], patron, tipo, null, Estado.ACTUAL, Origen.USUARIO, null);
	}

	private static boolean compartenPrimario(EjercicioRutina uno, EjercicioRutina otro) {
		return uno.musculos().keySet().stream().anyMatch(m -> uno.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO
				&& otro.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO);
	}

	private static void escribirFichero(Path fichero, List<String> lineas) {
		try {
			Files.createDirectories(fichero.getParent());
			Files.write(fichero, lineas);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	private static List<String> leer(Path fichero) {
		try {
			return Files.readAllLines(fichero);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}
}
