package es.forja.entreno.plan.servicio;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.Set;

import org.jspecify.annotations.Nullable;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.cifrado.Cifrador;
import es.forja.consentimiento.modelo.ConsentimientoRevocado;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.entreno.plan.modelo.NotasPlan;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.entreno.plan.modelo.GrupoMuscular;
import es.forja.entreno.plan.modelo.GrupoMuscular.MusculoEjercicio;
import es.forja.entreno.plan.modelo.HistorialSesiones;
import es.forja.entreno.plan.modelo.PlanActual;
import es.forja.entreno.plan.modelo.PlanManual;
import es.forja.entreno.plan.modelo.PlanActual.DiaEntreno;
import es.forja.entreno.plan.modelo.PlanActual.ObjetivoEjercicio;
import es.forja.entreno.plan.modelo.PlanGenerado;
import es.forja.entreno.plan.modelo.MaquinaProgresion;
import es.forja.entreno.plan.modelo.ProgresionEjercicio;
import es.forja.entreno.plan.modelo.ReglaEjercicio;
import es.forja.entreno.plan.modelo.ReglasDia;
import es.forja.entreno.plan.modelo.ResultadoProgresion;
import es.forja.entreno.plan.modelo.SesionEjercicio;
import es.forja.entreno.plan.modelo.TrazaGuardada;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.Alternativa;
import es.forja.entreno.plan.modelo.VersionPlan;
import es.forja.entreno.plan.modelo.VersionPlan.EjercicioVersion;
import es.forja.entreno.plan.repositorio.PlanRepositorio;
import es.forja.entreno.plan.repositorio.PlanRepositorio.CabeceraPlan;
import es.forja.entreno.plan.repositorio.PlanRepositorio.FichaEjercicio;
import es.forja.entreno.plan.repositorio.PlanRepositorio.FilaEjercicio;
import es.forja.entreno.plan.repositorio.PlanRepositorio.FilaLeida;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.DiaPlan;
import es.forja.entreno.rutina.modelo.PlanRutina.EjercicioPlan;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.modelo.RestriccionesCambiadas;
import es.forja.restricciones.servicio.ServicioEfecto;
import es.forja.restricciones.servicio.ServicioRestricciones;
import tools.jackson.databind.json.JsonMapper;

/**
 * Planes versionados (ADR 0008 §5 y §6): guarda cada plan generado como una versión inmutable y sirve el último con
 * el objetivo de carga que corresponde a lo ya entrenado. Al servirlo lo revalida con el bloqueo y las limitaciones
 * actuales (ADR 0010 §3): la versión guardada no cambia.
 */
@Service
public class ServicioPlan {

	public static final String ESTADO_MANUAL = "manual";

	public static final String NO_COMPATIBLE = "ejercicio_no_compatible";
	public static final String PLAN_SIN_EJERCICIOS = "plan_sin_ejercicios_compatibles";
	static final String MOTIVO_LIMITAR_CARGA = "Tienes indicado limitar la carga en este ejercicio: elige tú un peso "
			+ "cómodo; no te proponemos uno.";

	/** Lo que dicen las limitaciones actuales de cada ejercicio, por {@code idExterno}. */
	private record Revision(List<Restriccion> activas, Map<String, EjercicioCandidato> catalogo) {

		boolean retirado(String idExterno) {
			EjercicioCandidato c = catalogo.get(idExterno);
			return c != null && !FiltroRestricciones.cumple(c, activas);
		}

		boolean limitaCarga(String idExterno) {
			EjercicioCandidato c = catalogo.get(idExterno);
			return c != null && FiltroRestricciones.limitaCarga(c, activas);
		}
	}

	private final PlanRepositorio planes;
	private final UsuarioRepositorio usuarios;
	private final HistorialSesiones historial;
	private final PropiedadesProgresion progresion;
	private final JsonMapper json;
	private final Clock reloj;
	private final ServicioBloqueo bloqueo;
	private final ServicioRestricciones restricciones;
	private final ServicioEfecto efecto;
	private final Cifrador cifrador;

	public ServicioPlan(PlanRepositorio planes, UsuarioRepositorio usuarios, HistorialSesiones historial,
			PropiedadesProgresion progresion, JsonMapper json, Clock reloj, ServicioBloqueo bloqueo,
			ServicioRestricciones restricciones, ServicioEfecto efecto, Cifrador cifrador) {
		this.cifrador = cifrador;
		this.bloqueo = bloqueo;
		this.restricciones = restricciones;
		this.efecto = efecto;
		this.planes = planes;
		this.usuarios = usuarios;
		this.historial = historial;
		this.progresion = progresion;
		this.json = json;
		this.reloj = reloj;
	}

	/** Guarda el plan como versión nueva y lo devuelve con su uuid. */
	@Transactional
	public PlanGenerado guardar(UUID usuario, PlanRutina plan) {
		long usuarioId = idDe(usuario);
		List<EjercicioPlan> elegidos = plan.dias().stream().flatMap(d -> d.ejercicios().stream()).toList();
		if (elegidos.isEmpty()) {
			// Pasa con material que no tiene ejercicios curados (banda, fitball…) o si todo queda excluido.
			throw ErrorNegocio.noProcesable("No hay ejercicios compatibles con tu material y tus exclusiones: "
					+ "añade material o quita alguna exclusión.");
		}
		Map<String, FichaEjercicio> fichas = planes.fichas(elegidos.stream().map(EjercicioPlan::idExterno).distinct()
				.toList());
		Revision revision = revisar(usuario);
		Map<Long, List<SesionEjercicio>> sesiones = historial.sesionesDeTrabajo(usuarioId,
				fichas.values().stream().map(FichaEjercicio::id).toList());
		UUID uuid = UUID.randomUUID();
		long planId = planes.insertarVersion(uuid, usuarioId, reloj.instant(), estado(plan),
				json.writeValueAsString(TrazaGuardada.de(plan)));
		NotasPlan notas = NotasPlan.de(plan);
		if (notas != null) {
			planes.guardarNotas(planId, cifrador.cifrar("plan_version", "notas", uuid,
					json.writeValueAsString(notas).getBytes(StandardCharsets.UTF_8)));
		}
		for (DiaPlan dia : plan.dias()) {
			for (int orden = 0; orden < dia.ejercicios().size(); orden++) {
				EjercicioPlan e = dia.ejercicios().get(orden);
				FichaEjercicio ficha = fichas.get(e.idExterno());
				if (ficha == null) {
					throw new IllegalStateException("El generador eligió un ejercicio que no está en el catálogo.");
				}
				// Con limitar_carga no se arrastra la carga de la última sesión (ADR 0010 §3.2).
				BigDecimal carga = revision.limitaCarga(e.idExterno()) ? null
						: cargaDeLaUltimaSesion(sesiones.getOrDefault(ficha.id(), List.of()));
				planes.insertarEjercicio(planId, filaDe(dia.dia(), orden, e.series(), ficha, carga));
			}
		}
		return new PlanGenerado(uuid, plan);
	}

	/**
	 * El último plan del usuario. Cada ejercicio trae lo que dice la máquina de estados (RF-26) sobre su historial: el
	 * servidor manda sobre el móvil; sin sesiones, la carga inicial que se guardó con el plan. Con bloqueo, 409. Los
	 * ejercicios que las limitaciones actuales excluyen o sustituyen salen de la respuesta (sus nombres, en
	 * {@code retirados}); un día que se queda vacío no sale, y si no queda ninguno, 409. Una sola consulta de historial.
	 */
	/** Versión armada a mano, ya revisada por {@link ServicioPlanManual}. La carga sale de tu última sesión. */
	@Transactional
	public UUID guardarManual(UUID usuario, PlanManual plan, TrazaGuardada traza) {
		long usuarioId = idDe(usuario);
		Map<String, FichaEjercicio> fichas = planes.fichas(plan.dias().stream().flatMap(d -> d.ejercicios().stream())
				.map(PlanManual.Ejercicio::idExterno).distinct().toList());
		Revision revision = revisar(usuario);
		Map<Long, List<SesionEjercicio>> sesiones = historial.sesionesDeTrabajo(usuarioId,
				fichas.values().stream().map(FichaEjercicio::id).toList());
		UUID uuid = UUID.randomUUID();
		long planId = planes.insertarVersion(uuid, usuarioId, reloj.instant(), ESTADO_MANUAL,
				json.writeValueAsString(traza));
		for (PlanManual.Dia dia : plan.dias()) {
			for (int orden = 0; orden < dia.ejercicios().size(); orden++) {
				PlanManual.Ejercicio e = dia.ejercicios().get(orden);
				FichaEjercicio ficha = fichas.get(e.idExterno());
				BigDecimal carga = revision.limitaCarga(e.idExterno()) ? null
						: cargaDeLaUltimaSesion(sesiones.getOrDefault(ficha.id(), List.of()));
				planes.insertarEjercicio(planId, new FilaEjercicio(dia.dia(), orden, ficha.id(), e.series(),
						e.repeticionesMin(), e.repeticionesMax(), e.rirObjetivo(), carga,
						progresion.incremento(ficha.material())));
			}
		}
		return uuid;
	}

	/** El del bloque si la persona eligió el tipo de rutina; si no, sale de lo que trabaja el día. */
	private static String nombreDelDia(TrazaGuardada traza, int dia, List<ObjetivoEjercicio> ejercicios) {
		return traza.tipo() == TipoRutina.AUTO ? ReglasDia.nombre(ejercicios)
				: traza.tipo().reparto(dia).get(dia - 1).nombre();
	}

	public PlanActual actual(UUID usuario) {
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		long usuarioId = idDe(usuario);
		CabeceraPlan cabecera = planes.ultimo(usuarioId)
				.orElseThrow(() -> ErrorNegocio.noEncontrado("Todavía no has generado ningún plan."));
		List<FilaLeida> todas = planes.ejercicios(cabecera.id());
		Revision revision = revisar(usuario);
		List<String> retirados = todas.stream().filter(f -> revision.retirado(f.idExterno())).map(FilaLeida::nombre)
				.distinct().sorted().toList();
		List<FilaLeida> filas = todas.stream().filter(f -> !revision.retirado(f.idExterno())).toList();
		if (filas.isEmpty()) {
			throw ErrorNegocio.conflicto("Tus limitaciones de ahora dejan este plan sin ejercicios: genera uno nuevo.",
					PLAN_SIN_EJERCICIOS);
		}
		Map<Long, List<MusculoEjercicio>> musculos = musculosDe(filas);
		Map<Long, List<SesionEjercicio>> sesiones = historial.sesionesDeTrabajo(usuarioId,
				filas.stream().map(f -> f.fila().ejercicioId()).distinct().toList());
		Map<Integer, List<ObjetivoEjercicio>> porDia = new LinkedHashMap<>();
		for (FilaLeida leida : filas) {
			List<ObjetivoEjercicio> delDia = porDia.computeIfAbsent(leida.fila().dia(), d -> new ArrayList<>());
			// El orden se renumera dentro del día: sin huecos aunque se haya retirado alguno.
			delDia.add(objetivo(leida, delDia.size(), sesiones.getOrDefault(leida.fila().ejercicioId(), List.of()),
					musculos.getOrDefault(leida.fila().ejercicioId(), List.of()),
					revision.limitaCarga(leida.idExterno())));
		}
		TrazaGuardada traza = json.readValue(planes.traza(cabecera.id()), TrazaGuardada.class);
		Set<Integer> recortados = todas.stream().filter(f -> revision.retirado(f.idExterno())).map(f -> f.fila().dia())
				.collect(Collectors.toSet());
		List<DiaEntreno> dias = porDia.entrySet().stream()
				.map(e -> new DiaEntreno(e.getKey(), nombreDelDia(traza, e.getKey(), e.getValue()), e.getValue(),
						traza.segundosPorDia() == null || recortados.contains(e.getKey()) ? null
								: traza.segundosPorDia().get(e.getKey())))
				.toList();
		List<Integer> todosLosDias = todas.stream().map(f -> f.fila().dia()).distinct().toList();
		int diaDeHoy = siguienteQueQueda(ReglasDia.diaDeHoy(todosLosDias,
				historial.ultimoDiaDePlan(usuarioId, cabecera.id())), todosLosDias, porDia.keySet());
		return new PlanActual(cabecera.uuid(), cabecera.creadoEn(), cabecera.estado(), diaDeHoy, dias, retirados, notasDelPlan(cabecera), traza.tipo(),
				planes.versiones(usuarioId).size());
	}

	/** El día que toca o, si se quedó vacío, el siguiente del ciclo que tiene ejercicios. */
	public static int siguienteQueQueda(int toca, List<Integer> dias, java.util.Set<Integer> quedan) {
		int desde = dias.indexOf(toca);
		for (int i = 0; i < dias.size(); i++) {
			int dia = dias.get((desde + i) % dias.size());
			if (quedan.contains(dia)) {
				return dia;
			}
		}
		throw new IllegalStateException("No queda ningún día con ejercicios.");
	}

	/** Limitaciones vigentes (vacías sin consentimiento) y el catálogo visto por el filtro. */
	private Revision revisar(UUID usuario) {
		List<Restriccion> activas = restricciones.paraLaRutina(usuario);
		Map<String, EjercicioCandidato> catalogo = new HashMap<>();
		if (!activas.isEmpty()) {
			efecto.catalogo().forEach(c -> catalogo.put(c.idExterno(), c));
		}
		return new Revision(activas, catalogo);
	}

	/**
	 * Todas las versiones del plan con lo que se guardó de cada una, para la exportación.
	 *
	 * <p>shortcut: una consulta de ejercicios por versión; si un usuario acumula cientos, leerlas de una vez.
	 */
	public List<VersionPlan> versiones(UUID usuario) {
		List<CabeceraPlan> cabeceras = planes.versiones(idDe(usuario));
		List<VersionPlan> versiones = new ArrayList<>();
		for (int i = 0; i < cabeceras.size(); i++) {
			CabeceraPlan c = cabeceras.get(i);
			List<EjercicioVersion> ejercicios = planes.ejercicios(c.id()).stream().map(l -> new EjercicioVersion(
					l.fila().dia(), l.fila().orden(), l.idExterno(), l.nombre(), l.fila().series(),
					l.fila().repeticionesMin(), l.fila().repeticionesMax(), l.fila().rirObjetivo(),
					l.fila().cargaKg(), l.fila().incrementoKg())).toList();
			versiones.add(new VersionPlan(c.uuid(), c.creadoEn(), c.estado(), i == cabeceras.size() - 1, ejercicios,
					json.readValue(planes.traza(c.id()), TrazaGuardada.class), notas(c)));
		}
		return versiones;
	}

	private @Nullable NotasPlan notasDelPlan(CabeceraPlan cabecera) {
		NotasPlan notas = notas(cabecera);
		return notas == null ? null : notas.delPlan();
	}

	/** Lo que se comparó y descartó al generar ese plan para ese ejercicio; vacío si el plan no lo guardó. */
	List<Alternativa> alternativas(CabeceraPlan cabecera, String idExterno) {
		NotasPlan notas = notas(cabecera);
		return notas == null ? List.of()
				: notas.alternativas().stream().filter(a -> a.elegido().equals(idExterno)).toList();
	}

	private @Nullable NotasPlan notas(CabeceraPlan plan) {
		return planes.notas(plan.id())
				.map(cifradas -> json.readValue(new String(
						cifrador.descifrar("plan_version", "notas", plan.uuid(), cifradas), StandardCharsets.UTF_8),
						NotasPlan.class))
				.orElse(null);
	}

	/** Las notas citan limitaciones: al editar o borrar una, o al retirar el permiso, se borran de verdad. */
	@EventListener
	public void alCambiarLasRestricciones(RestriccionesCambiadas cambio) {
		planes.borrarNotas(cambio.usuarioId());
	}

	@EventListener
	public void alRevocarUnConsentimiento(ConsentimientoRevocado revocado) {
		if (revocado.tipo() == TipoConsentimiento.LIMITACIONES) {
			planes.borrarNotas(revocado.usuarioId());
		}
	}

	/** Los grupos del cuerpo de cada ejercicio del plan, con una sola consulta. */
	private Map<Long, List<MusculoEjercicio>> musculosDe(List<FilaLeida> filas) {
		Map<Long, List<MusculoEjercicio>> musculos = new HashMap<>();
		planes.musculos(filas.stream().map(f -> f.fila().ejercicioId()).distinct().toList())
				.forEach((ejercicio, lista) -> musculos.put(ejercicio, GrupoMuscular.agrupar(lista)));
		return musculos;
	}

	/** El id interno de una versión del plan, si es de este usuario. */
	public Optional<Long> idDeVersion(long usuarioId, UUID version) {
		return planes.idDeVersion(usuarioId, version);
	}

	/**
	 * Estado, historial de e1RM y carga siguiente de un ejercicio. Con el ejercicio en el último plan se usan sus
	 * objetivos; si no, los de {@code forja.progresion}. 404 si el ejercicio no existe.
	 */
	public ProgresionEjercicio progresion(UUID usuario, String idExterno) {
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		long usuarioId = idDe(usuario);
		FichaEjercicio ficha = planes.fichas(List.of(idExterno)).get(idExterno);
		if (ficha == null) {
			throw ErrorNegocio.noEncontrado("No existe ese ejercicio.");
		}
		Revision revision = revisar(usuario);
		if (revision.retirado(idExterno)) {
			throw ErrorNegocio.conflicto("Con tus limitaciones de ahora este ejercicio no encaja en tu plan.",
					NO_COMPATIBLE);
		}
		FilaEjercicio fila = planes.ultimo(usuarioId).flatMap(c -> planes.ejercicios(c.id()).stream()
				.map(FilaLeida::fila).filter(f -> f.ejercicioId() == ficha.id()).findFirst())
				.orElseGet(() -> filaPorDefecto(ficha));
		ResultadoProgresion r = evaluar(fila, historial.sesionesDeTrabajo(usuarioId, fila.ejercicioId()));
		boolean limita = revision.limitaCarga(idExterno);
		return new ProgresionEjercicio(idExterno, r.estado(), limita ? null : r.cargaKg(), r.series(),
				r.repeticionesMin(), r.repeticionesMax(), limita ? MOTIVO_LIMITAR_CARGA : r.motivo(), r.historial());
	}

	private ResultadoProgresion evaluar(FilaEjercicio f, List<SesionEjercicio> sesiones) {
		ReglaEjercicio regla = new ReglaEjercicio(f.series(), f.repeticionesMin(), f.repeticionesMax(),
				f.rirObjetivo(), f.incrementoKg(), f.cargaKg());
		return MaquinaProgresion.evaluar(sesiones, regla, progresion.parametros());
	}

	/** Con {@code limitar_carga} activo no se propone carga: ni la guardada ni la que saldría del historial. */
	private ObjetivoEjercicio objetivo(FilaLeida leida, int orden, List<SesionEjercicio> sesiones,
			List<MusculoEjercicio> musculos, boolean limitaCarga) {
		FilaEjercicio f = leida.fila();
		ResultadoProgresion r = evaluar(f, sesiones);
		return new ObjetivoEjercicio(leida.idExterno(), leida.nombre(), orden, r.series(), r.repeticionesMin(),
				r.repeticionesMax(), f.rirObjetivo(), limitaCarga ? null : r.cargaKg(), f.incrementoKg(), r.estado(),
				limitaCarga ? MOTIVO_LIMITAR_CARGA : r.motivo(), musculos, sesiones.isEmpty());
	}

	private FilaEjercicio filaPorDefecto(FichaEjercicio ficha) {
		return filaDe(0, 0, progresion.seriesPorDefecto(), ficha, null);
	}

	/** La carga inicial es la de la última sesión del ejercicio (por {@code realizada_en}); nula si no hay. */
	private FilaEjercicio filaDe(int dia, int orden, int series, FichaEjercicio ficha, BigDecimal cargaInicial) {
		PropiedadesProgresion.Objetivo objetivo = progresion.objetivo(ficha.idExterno(), ficha.compuesto());
		return new FilaEjercicio(dia, orden, ficha.id(), series, objetivo.repeticionesMin(),
				objetivo.repeticionesMax(), objetivo.rir(), cargaInicial, progresion.incremento(ficha.material()));
	}

	private static BigDecimal cargaDeLaUltimaSesion(List<SesionEjercicio> sesiones) {
		return sesiones.stream()
				.max(Comparator.comparing(SesionEjercicio::realizadaEn).thenComparing(SesionEjercicio::sesion))
				.map(SesionEjercicio::cargaMaxima).orElse(null);
	}

	private static String estado(PlanRutina plan) {
		return switch (plan.estado()) {
			case PlanRutina.OPTIMO -> "optimo";
			case PlanRutina.FACTIBLE -> "factible";
			default -> throw new IllegalStateException("El solver devolvió un estado que no se puede guardar.");
		};
	}

	private long idDe(UUID usuario) {
		return usuarios.porUuid(usuario).orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida."))
				.id();
	}
}
