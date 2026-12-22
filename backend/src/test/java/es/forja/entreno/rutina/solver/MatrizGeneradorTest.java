package es.forja.entreno.rutina.solver;

import static org.assertj.core.api.Assertions.assertThat;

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
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;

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
 * catálogo real y sin limitaciones, más las sustituciones que hace el filtro con una sola limitación. La línea base
 * está en {@code eval/generador/}; ver su {@code DATASET.md}. Datos sintéticos: miden el código, no a personas.
 *
 * <p>Falla si alguna métrica vigilada empeora en alguna configuración. Para fijar una línea base nueva, a propósito
 * y con la comparación en el PR: {@code ./mvnw test -Dtest=MatrizGeneradorTest -Dforja.matriz.escribir=true}.
 */
@PruebaConMysql
class MatrizGeneradorTest {

	private static final Path LINEA_BASE = Path.of("..", "eval", "generador");
	private static final Path SALIDA = Path.of("target", "matriz");
	private static final String CONFIGURACIONES = "configuraciones.csv";
	private static final String PLANES = "planes.txt";
	private static final String SUSTITUCIONES = "sustituciones.csv";
	private static final String TIEMPOS = "tiempos.csv";

	private static final Map<String, Set<String>> MATERIALES = materiales();
	private static final int[] MINUTOS = { 45, 60, 90 };

	private static final String CABECERA = "material;dias;minutos;estado;objetivo;relajado;musculos_bajo_minimo;"
			+ "series_que_faltan;frecuencias_incumplidas;basicos_que_faltan;series;series_core;"
			+ "familias_repetidas_en_dia;sesion_min;sesion_max;detalle_bajo_minimo";
	/** Columnas que no pueden subir respecto a la línea base. */
	private static final List<String> NO_SUBEN = List.of("relajado", "musculos_bajo_minimo", "series_que_faltan",
			"frecuencias_incumplidas", "basicos_que_faltan", "familias_repetidas_en_dia");
	/** Columnas que no pueden bajar. */
	private static final List<String> NO_BAJAN = List.of("series_core");

	@Autowired
	private ServicioRutina servicio;

	private static Map<String, Set<String>> materiales() {
		Map<String, Set<String>> materiales = new LinkedHashMap<>();
		materiales.put("gimnasio", GeneradorCatalogoRealTest.MATERIAL_COMPLETO);
		materiales.put("casa", Set.of("mancuerna", "peso_corporal"));
		return materiales;
	}

	@Test
	void ningunaConfiguracionEmpeoraLaLineaBase() {
		Map<String, EjercicioRutina> porId = servicio.catalogo().ejercicios().stream()
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		List<String> filas = new ArrayList<>(List.of(CABECERA));
		List<String> planes = new ArrayList<>();
		List<String> tiempos = new ArrayList<>(List.of("material;dias;minutos;milisegundos"));
		GeneradorRutina generador = new GeneradorRutina(ConfiguracionDePrueba.estandar());
		MATERIALES.forEach((material, codigos) -> {
			for (int dias = EntradaRutina.DIAS_MINIMOS; dias <= EntradaRutina.DIAS_MAXIMOS; dias++) {
				for (int minutos : MINUTOS) {
					EntradaRutina entrada = new EntradaRutina(dias, minutos, codigos, Set.of(), List.of(),
							EntradaRutina.FRECUENCIA_POR_DEFECTO, List.of());
					long inicio = System.nanoTime();
					PlanRutina plan = generador.generar(servicio.catalogo(), entrada);
					String clave = material + ";" + dias + ";" + minutos;
					tiempos.add(clave + ";" + (System.nanoTime() - inicio) / 1_000_000);
					filas.add(clave + ";" + medidas(plan, porId));
					planes.add("# " + clave);
					plan.dias().forEach(d -> planes.add(linea(d)));
				}
			}
		});
		List<String> sustituciones = sustitucionesSinPrimarioComun(porId);

		escribir(SALIDA, filas, planes, sustituciones);
		escribirFichero(SALIDA.resolve(TIEMPOS), tiempos);
		if (Boolean.getBoolean("forja.matriz.escribir")) {
			escribir(LINEA_BASE, filas, planes, sustituciones);
		}

		assertThat(empeoramientos(leer(LINEA_BASE.resolve(CONFIGURACIONES)), filas)).isEmpty();
		assertThat(sustituciones).as("sustituciones sin músculo primario común")
				.hasSizeLessThanOrEqualTo(leer(LINEA_BASE.resolve(SUSTITUCIONES)).size());
	}

	private static String medidas(PlanRutina plan, Map<String, EjercicioRutina> porId) {
		List<Holgura> volumen = plan.holguras().stream().filter(h -> h.tipo().equals(Textos.VOLUMEN)).toList();
		int series = 0;
		int core = 0;
		int repetidas = 0;
		for (DiaPlan dia : plan.dias()) {
			Set<String> familias = new HashSet<>();
			for (EjercicioPlan e : dia.ejercicios()) {
				EjercicioRutina ejercicio = porId.get(e.idExterno());
				series += e.series();
				core += ejercicio.patron() == Patron.CORE ? e.series() : 0;
				String familia = ejercicio.candidato().familiaSustitucion();
				repetidas += Objects.nonNull(familia) && !familias.add(familia) ? 1 : 0;
			}
		}
		return String.join(";", plan.estado(), Long.toString(plan.objetivo()), plan.notas().isEmpty() ? "0" : "1",
				Integer.toString(volumen.size()), numero(volumen.stream().mapToDouble(Holgura::faltan).sum()),
				Long.toString(cuantas(plan, Textos.FRECUENCIA)), Long.toString(cuantas(plan, Textos.BASICO)),
				Integer.toString(series), Integer.toString(core), Integer.toString(repetidas),
				Integer.toString(plan.dias().stream().mapToInt(DiaPlan::segundos).min().orElse(0) / 60),
				Integer.toString(plan.dias().stream().mapToInt(DiaPlan::segundos).max().orElse(0) / 60),
				volumen.stream().map(h -> h.codigo() + "-" + numero(h.faltan())).collect(Collectors.joining("|")));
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
	 * Cambios de un ejercicio por otro sin ningún músculo primario en común, con cada material y una sola limitación
	 * (cada zona o patrón con cada tipo).
	 */
	private List<String> sustitucionesSinPrimarioComun(Map<String, EjercicioRutina> porId) {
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
		FiltroRestricciones filtro = new FiltroRestricciones();
		MATERIALES.forEach((material, codigos) -> {
			var candidatos = porId.values().stream()
					.filter(e -> e.candidato().curado() && e.aptoFuerza() && codigos.contains(e.candidato().implemento()))
					.map(EjercicioRutina::candidato).toList();
			for (Restriccion r : limitaciones) {
				filtro.aplicar(candidatos, List.of(r)).forEach((id, decision) -> {
					if (decision instanceof Decision.Sustituido s
							&& !compartenPrimario(porId.get(id), porId.get(s.porIdExterno()))) {
						casos.add(String.join(";", material,
								r.region() == null ? r.patron().name() : r.region().name(), r.tipo().name(), id,
								s.porIdExterno()));
					}
				});
			}
		});
		List<String> filas = new ArrayList<>(List.of("material;zona_o_patron;tipo;ejercicio;sustituto"));
		filas.addAll(casos);
		return filas;
	}

	private static Restriccion limitacion(Region region, Patron patron, TipoRestriccion tipo) {
		return new Restriccion(region, Lado.values()[0], patron, tipo, null, Estado.ACTUAL, Origen.USUARIO, null);
	}

	private static boolean compartenPrimario(EjercicioRutina uno, EjercicioRutina otro) {
		return uno.musculos().keySet().stream().anyMatch(m -> uno.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO
				&& otro.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO);
	}

	private static List<String> empeoramientos(List<String> base, List<String> ahora) {
		assertThat(base).as("la línea base y la matriz tienen las mismas configuraciones").hasSameSizeAs(ahora);
		List<String> columnas = List.of(CABECERA.split(";"));
		List<String> peores = new ArrayList<>();
		for (int i = 1; i < ahora.size(); i++) {
			String[] antes = base.get(i).split(";", -1);
			String[] despues = ahora.get(i).split(";", -1);
			String clave = despues[0] + " " + despues[1] + "×" + despues[2];
			assertThat(List.of(antes).subList(0, 3)).isEqualTo(List.of(despues).subList(0, 3));
			for (String columna : columnas) {
				if (!NO_SUBEN.contains(columna) && !NO_BAJAN.contains(columna)) {
					continue;
				}
				int c = columnas.indexOf(columna);
				double diferencia = Double.parseDouble(despues[c]) - Double.parseDouble(antes[c]);
				if (NO_SUBEN.contains(columna) ? diferencia > 0 : diferencia < 0) {
					peores.add(clave + ": " + columna + " " + antes[c] + " → " + despues[c]);
				}
			}
		}
		return peores;
	}

	private static void escribir(Path carpeta, List<String> filas, List<String> planes, List<String> sustituciones) {
		escribirFichero(carpeta.resolve(CONFIGURACIONES), filas);
		escribirFichero(carpeta.resolve(PLANES), planes);
		escribirFichero(carpeta.resolve(SUSTITUCIONES), sustituciones);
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
