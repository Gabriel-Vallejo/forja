package es.forja.entreno.plan.servicio;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.entreno.perfil.modelo.PerfilEntreno;
import es.forja.entreno.perfil.servicio.ServicioPerfilEntreno;
import es.forja.entreno.plan.modelo.PlanManual;
import es.forja.entreno.plan.modelo.PlanManualGuardado;
import es.forja.entreno.plan.modelo.TrazaGuardada;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.VolumenMusculo;
import es.forja.entreno.rutina.servicio.PropiedadesRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.servicio.ServicioRestricciones;

/**
 * Revisa un plan armado a mano y lo guarda. Lo que tus limitaciones no permiten se rechaza; el volumen, el material y
 * la duración solo se avisan. Solo admite los ejercicios revisados que usa el generador, porque de los demás no hay
 * datos para comprobarlos.
 */
@Service
public class ServicioPlanManual {

	private static final String FUENTE_VOLUMEN = "heuristica";

	private final ServicioRutina rutinas;
	private final ServicioPlan planes;
	private final ServicioPerfilEntreno perfil;
	private final ServicioRestricciones restricciones;
	private final ServicioBloqueo bloqueo;
	private final ConfiguracionRutina config;

	public ServicioPlanManual(ServicioRutina rutinas, ServicioPlan planes, ServicioPerfilEntreno perfil,
			ServicioRestricciones restricciones, ServicioBloqueo bloqueo, PropiedadesRutina propiedades) {
		this.rutinas = rutinas;
		this.planes = planes;
		this.perfil = perfil;
		this.restricciones = restricciones;
		this.bloqueo = bloqueo;
		this.config = propiedades.aConfiguracion();
	}

	public PlanManualGuardado guardar(UUID usuario, PlanManual plan) {
		bloqueo.exigirSinBloqueo(usuario);
		if (plan.dias().stream().map(PlanManual.Dia::dia).distinct().count() != plan.dias().size()) {
			throw ErrorNegocio.datosNoValidos("Hay días repetidos.");
		}
		Map<String, EjercicioRutina> catalogo = rutinas.catalogo().ejercicios().stream()
				.filter(e -> e.candidato().curado() && e.aptoFuerza())
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		List<Restriccion> suyas = restricciones.paraLaRutina(usuario);
		PerfilEntreno ajustes = perfil.obtener(usuario);
		Set<String> material = Set.copyOf(ajustes.material());
		List<String> avisos = new ArrayList<>();
		Set<String> sinMaterial = new HashSet<>();
		Map<Integer, Integer> segundos = new TreeMap<>();
		Map<String, Integer> seriesDobles = new TreeMap<>();
		for (PlanManual.Dia dia : plan.dias()) {
			int total = 0;
			for (PlanManual.Ejercicio pedido : dia.ejercicios()) {
				EjercicioRutina e = catalogo.get(pedido.idExterno());
				if (e == null) {
					throw ErrorNegocio.noProcesable("Hay ejercicios que no se pueden planificar todavía.");
				}
				if (!FiltroRestricciones.cumple(e.candidato(), suyas)) {
					throw ErrorNegocio.noProcesable("«" + e.nombre() + "» no encaja con las limitaciones que has "
							+ "indicado. Cámbialo por uno de sus sustitutos.");
				}
				if (!material.contains(e.candidato().implemento()) && sinMaterial.add(e.idExterno())) {
					avisos.add("«" + e.nombre() + "» necesita " + e.nombreMaterial().toLowerCase(Locale.ROOT)
							+ " y no está en tu material.");
				}
				total += pedido.series() * e.segundosPorSerie(config.tiempos()) + config.tiempos().segundosDeTransicion();
				e.musculos().forEach((musculo, peso) -> seriesDobles.merge(musculo, peso * pedido.series(),
						Integer::sum));
			}
			segundos.put(dia.dia(), total);
			if (total > ajustes.minutosPorSesion() * 60) {
				avisos.add("El día " + dia.dia() + " dura unos " + (total + 59) / 60 + " minutos, más de los "
						+ ajustes.minutosPorSesion() + " que has indicado.");
			}
		}
		List<VolumenMusculo> volumen = volumen(seriesDobles, rutinas.catalogo().nombresMusculo(), avisos);
		return new PlanManualGuardado(planes.guardarManual(usuario, plan,
				new TrazaGuardada(0, volumen, List.of(), List.of(), segundos)), List.copyOf(avisos));
	}

	/** Series semanales por músculo (el principal cuenta una y el secundario media) con el tope de cada uno. */
	private List<VolumenMusculo> volumen(Map<String, Integer> seriesDobles, Map<String, String> nombres,
			List<String> avisos) {
		Map<String, VolumenMusculo> volumen = new LinkedHashMap<>();
		Set<String> musculos = new java.util.TreeSet<>(seriesDobles.keySet());
		musculos.addAll(config.volumen().musculosConMinimo());
		for (String musculo : musculos) {
			double series = seriesDobles.getOrDefault(musculo, 0) / (double) EjercicioRutina.PESO_PRIMARIO;
			ConfiguracionRutina.Rango rango = config.volumen().rango(musculo);
			boolean conMinimo = config.volumen().musculosConMinimo().contains(musculo);
			String nombre = nombres.getOrDefault(musculo, musculo);
			if (series > rango.maximo()) {
				avisos.add(nombre + ": " + numero(series) + " series a la semana, por encima de " + rango.maximo()
						+ " (referencia de entrenadores, no una regla científica).");
			} else if (conMinimo && series < rango.minimo()) {
				avisos.add(nombre + ": " + numero(series) + " series a la semana, por debajo de " + rango.minimo()
						+ " (referencia de entrenadores).");
			}
			volumen.put(musculo, new VolumenMusculo(musculo, nombre, series, conMinimo ? rango.minimo() : null,
					conMinimo ? rango.objetivo() : null, rango.maximo(), FUENTE_VOLUMEN));
		}
		return List.copyOf(volumen.values());
	}

	private static String numero(double series) {
		return series == Math.floor(series) ? String.valueOf((int) series) : String.valueOf(series).replace('.', ',');
	}
}
