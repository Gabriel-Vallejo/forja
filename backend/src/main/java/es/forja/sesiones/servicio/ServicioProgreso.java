package es.forja.sesiones.servicio;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import es.forja.sesiones.repositorio.SesionRepositorio.SerieMusculo;
import es.forja.sesiones.modelo.VolumenSemana;
import java.util.stream.IntStream;
import java.util.stream.Collectors;
import java.util.TreeMap;
import java.time.temporal.TemporalAdjusters;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.entreno.perfil.servicio.ServicioMedidas;
import es.forja.entreno.perfil.servicio.ServicioPerfilEntreno;
import es.forja.entreno.plan.modelo.E1rm;
import es.forja.entreno.plan.modelo.GrupoMuscular;
import es.forja.entreno.plan.modelo.SerieTrabajo;
import es.forja.sesiones.modelo.MarcaEjercicio;
import es.forja.sesiones.modelo.ResumenProgreso.SesionHecha;
import es.forja.sesiones.modelo.ResumenProgreso;
import es.forja.sesiones.repositorio.SesionRepositorio.SerieConCarga;
import es.forja.sesiones.repositorio.SesionRepositorio;

/** Racha y cifras del perfil (Hoy, Perfil y la pantalla de racha), en los días de la zona horaria del móvil. */
@Service
public class ServicioProgreso {

	private static final int SEMANAS_DE_VOLUMEN = 8;

	/** Como en la progresión: por encima, Epley no es fiable. */
	private static final int REPETICIONES_MAXIMAS_E1RM = 12;

	private final SesionRepositorio sesiones;
	private final ServicioPerfilEntreno perfiles;
	private final UsuarioRepositorio usuarios;
	private final ServicioConsentimientos consentimientos;
	private final ServicioMedidas medidas;
	private final Clock reloj;

	public ServicioProgreso(SesionRepositorio sesiones, ServicioPerfilEntreno perfiles, UsuarioRepositorio usuarios,
			ServicioConsentimientos consentimientos, ServicioMedidas medidas, Clock reloj) {
		this.consentimientos = consentimientos;
		this.medidas = medidas;
		this.sesiones = sesiones;
		this.perfiles = perfiles;
		this.usuarios = usuarios;
		this.reloj = reloj;
	}

	public ResumenProgreso resumen(UUID usuario, String zona) {
		ZoneId zonaId = zona(zona);
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		List<SesionHecha> hechas = sesiones.sesionesHechas(usuarioId).stream()
				.map(s -> new SesionHecha(LocalDate.ofInstant(s.realizadaEn(), zonaId), s.kg())).toList();
		return ResumenProgreso.de(hechas, perfiles.obtener(usuario).diasPorSemana(), LocalDate.now(reloj.withZone(zonaId)));
	}

	/** Las últimas {@code SEMANAS_DE_VOLUMEN} semanas, de la más antigua a la actual. */
	public List<VolumenSemana> volumen(UUID usuario, String zona) {
		ZoneId zonaId = zona(zona);
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		LocalDate primera = lunesDe(LocalDate.now(reloj.withZone(zonaId))).minusWeeks(SEMANAS_DE_VOLUMEN - 1L);
		Map<LocalDate, Map<String, List<SerieMusculo>>> porSemana = sesiones
				.seriesPorMusculo(usuarioId, primera.atStartOfDay(zonaId).toInstant()).stream()
				.collect(Collectors.groupingBy(f -> lunesDe(LocalDate.ofInstant(f.realizadaEn(), zonaId)),
						Collectors.groupingBy(SerieMusculo::musculo, TreeMap::new, Collectors.toList())));
		return IntStream.range(0, SEMANAS_DE_VOLUMEN).mapToObj(primera::plusWeeks)
				.map(lunes -> new VolumenSemana(lunes,
						porSemana.getOrDefault(lunes, Map.of()).values().stream().map(ServicioProgreso::musculo)
								.toList()))
				.toList();
	}

	private static VolumenSemana.Musculo musculo(List<SerieMusculo> series) {
		int directas = (int) series.stream().filter(SerieMusculo::directa).count();
		int indirectas = series.size() - directas;
		return new VolumenSemana.Musculo(series.get(0).musculo(), series.get(0).nombre(), directas, indirectas,
				directas + indirectas / 2.0);
	}

	private static LocalDate lunesDe(LocalDate dia) {
		return dia.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
	}

	/** Los ejercicios con tabla de OpenPowerlifting (RF-30): la sentadilla, la banca y el peso muerto con barra. */
	private static final Map<String, String> LEVANTAMIENTOS = Map.of("Barbell_Squat", "sentadilla",
			"Barbell_Full_Squat", "sentadilla", "Barbell_Bench_Press_-_Medium_Grip", "banca", "Barbell_Deadlift",
			"peso_muerto", "Pullups", "dominada_lastre", "Chin-Up", "dominada_lastre", "Dips_-_Chest_Version",
			"fondo_lastre", "Dips_-_Triceps_Version", "fondo_lastre");
	/** De OpenStreetlifting (datos CC0): su estándar es el lastre añadido; aquí también cuentan las series sin lastre. */
	private static final Set<String> CON_LASTRE = Set.of("dominada_lastre", "fondo_lastre");

	/** La mejor serie de cada ejercicio hecho, por e1RM; sin sesiones, la lista vacía (y la app, «sin rango»). */
	public List<MarcaEjercicio> marcas(UUID usuario) {
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		BigDecimal pesoCorporal = pesoCorporal(usuario);
		Map<String, MarcaEjercicio> mejores = new LinkedHashMap<>();
		for (SerieConCarga s : sesiones.seriesConCarga(usuarioId)) {
			e1rm(s, LEVANTAMIENTOS.get(s.idExterno()), pesoCorporal)
					.ifPresent(e1rm -> mejores.merge(s.idExterno(),
							new MarcaEjercicio(s.idExterno(), s.nombre(), List.of(), s.pesoKg(), s.repeticiones(), e1rm,
									LEVANTAMIENTOS.get(s.idExterno())),
							(a, b) -> b.e1rmKg().compareTo(a.e1rmKg()) > 0 ? b : a));
		}
		Map<String, List<String>> musculos = sesiones.musculosPrimarios(mejores.keySet());
		return mejores.values().stream().map(m -> new MarcaEjercicio(m.idExterno(), m.nombre(),
				musculos.getOrDefault(m.idExterno(), List.of()).stream().map(GrupoMuscular::delCatalogo)
						.map(GrupoMuscular::codigo).distinct().toList(),
				m.pesoKg(), m.repeticiones(), m.e1rmKg(), m.levantamiento())).toList();
	}

	/**
	 * Con lastre y sabiendo el peso corporal, Epley sobre la carga total (peso + lastre) menos el peso: Epley solo sobre el
	 * lastre infravaloraría las series de muchas repeticiones con poco lastre, y las de 0 kg no contarían.
	 */
	static Optional<BigDecimal> e1rm(SerieConCarga s, @Nullable String levantamiento, @Nullable BigDecimal pesoCorporal) {
		if (levantamiento == null || !CON_LASTRE.contains(levantamiento) || pesoCorporal == null) {
			return E1rm.deSerie(new SerieTrabajo(s.pesoKg(), s.repeticiones(), null), REPETICIONES_MAXIMAS_E1RM);
		}
		if (s.repeticiones() < 1 || s.repeticiones() > REPETICIONES_MAXIMAS_E1RM || s.pesoKg().signum() < 0) {
			return Optional.empty();
		}
		BigDecimal total = pesoCorporal.add(s.pesoKg());
		return Optional.of(E1rm.epley(total, s.repeticiones()).subtract(pesoCorporal));
	}

	/** El peso de las medidas, solo con su consentimiento; sin él, los lastres se comparan sin contar el cuerpo. */
	private @Nullable BigDecimal pesoCorporal(UUID usuario) {
		if (!consentimientos.tiene(usuario, TipoConsentimiento.MEDIDAS_SALUD)) {
			return null;
		}
		Double peso = medidas.obtener(usuario).pesoKg();
		return peso == null ? null : BigDecimal.valueOf(peso);
	}

	private static ZoneId zona(String zona) {
		if (zona == null || zona.isBlank()) {
			return ZoneId.of("UTC");
		}
		try {
			return ZoneId.of(zona);
		} catch (RuntimeException e) {
			throw ErrorNegocio.datosNoValidos("Esa zona horaria no existe.");
		}
	}
}
