package es.forja.sesiones.api;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.comun.repositorio.Conversiones;
import es.forja.restricciones.api.SoporteLimitaciones;
import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.servicio.ServicioTrabajos;
import tools.jackson.databind.JsonNode;

/** Atajos de los tests del plan versionado y del registro de sesiones (ADR 0008). */
public abstract class SoporteSesiones extends SoporteLimitaciones {

	protected static final String RUTA_GENERAR = "/api/v1/rutinas/generar";
	protected static final String RUTA_PLAN_ACTUAL = "/api/v1/planes/actual";
	protected static final String RUTA_SESIONES = "/api/v1/sesiones";
	protected static final List<String> MATERIAL_COMPLETO = List.of("barra", "mancuerna", "maquina", "polea",
			"peso_corporal", "kettlebell", "banda", "barra_ez", "balon_medicinal", "fitball", "rodillo", "otro");

	@Autowired
	private ServicioTrabajos colaDeTrabajos;

	/** Lo que el plan dice de un ejercicio para entrenar: el objetivo y la regla de la siguiente. */
	protected record Objetivo(String idExterno, int series, int repeticionesMin, int repeticionesMax,
			int rirObjetivo, double incrementoKg, JsonNode cargaKg) {
	}

	/** Genera un plan de 3 días y devuelve el uuid de su versión. */
	protected String generarPlan(Cliente cliente) throws Exception {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("diasPorSemana", 3);
		cuerpo.put("minutosPorSesion", 60);
		cuerpo.put("material", MATERIAL_COMPLETO);
		cuerpo.put("exclusiones", List.of());
		cuerpo.put("prioritarios", List.of("pecho"));
		return cuerpoDe(enviarAutenticado(RUTA_GENERAR, cliente, cuerpo).andExpect(status().isOk())).get("uuid")
				.asString();
	}

	protected JsonNode planActual(Cliente cliente) throws Exception {
		return cuerpoDe(consultar(RUTA_PLAN_ACTUAL, cliente).andExpect(status().isOk()));
	}

	protected static List<Objetivo> objetivos(JsonNode plan) {
		List<Objetivo> objetivos = new ArrayList<>();
		plan.get("dias").forEach(d -> d.get("ejercicios").forEach(e -> objetivos.add(aObjetivo(e))));
		return objetivos;
	}

	protected static Objetivo aObjetivo(JsonNode e) {
		return new Objetivo(e.get("idExterno").asString(), e.get("series").asInt(),
				e.get("repeticionesMin").asInt(), e.get("repeticionesMax").asInt(), e.get("rirObjetivo").asInt(),
				e.get("incrementoKg").asDouble(), e.get("cargaKg"));
	}

	/** El objetivo de un ejercicio con incremento mayor que 0, para poder ver subir la carga. */
	protected Objetivo ejercicioConIncremento(Cliente cliente) throws Exception {
		return objetivos(planActual(cliente)).stream().filter(o -> o.incrementoKg() > 0).findFirst().orElseThrow();
	}

	protected static Map<String, Object> sesion(String planVersion, Instant realizadaEn,
			List<Map<String, Object>> series) {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("planVersion", planVersion);
		cuerpo.put("diaPlan", 1);
		cuerpo.put("realizadaEn", realizadaEn.toString());
		cuerpo.put("series", series);
		return cuerpo;
	}

	/** Serie de trabajo sintética. */
	protected static Map<String, Object> serie(UUID uuid, String ejercicio, int orden, String pesoKg,
			int repeticiones, Integer rir) {
		Map<String, Object> serie = new LinkedHashMap<>();
		serie.put("uuid", uuid.toString());
		serie.put("ejercicio", ejercicio);
		serie.put("orden", orden);
		serie.put("pesoKg", new java.math.BigDecimal(pesoKg));
		serie.put("repeticiones", repeticiones);
		serie.put("rir", rir);
		serie.put("rpe", null);
		serie.put("calentamiento", false);
		serie.put("dolor", null);
		serie.put("corrigeA", null);
		serie.put("anulada", false);
		serie.put("realizadaEn", Instant.now().toString());
		return serie;
	}

	protected static Map<String, Object> con(Map<String, Object> serie, String campo, Object valor) {
		Map<String, Object> copia = new LinkedHashMap<>(serie);
		copia.put(campo, valor);
		return copia;
	}

	protected ResultActions guardarSesion(Cliente cliente, UUID sesion, Map<String, Object> cuerpo)
			throws Exception {
		return actualizar(RUTA_SESIONES + "/" + sesion, cliente, cuerpo);
	}

	protected long seriesGuardadas(String correo) {
		return contar("""
				SELECT COUNT(*) FROM serie_realizada s JOIN sesion x ON x.uuid = s.sesion_uuid
				JOIN usuario u ON u.id = x.usuario_id WHERE u.correo = ?""", correo);
	}

	protected long sesionesGuardadas(String correo) {
		return contar("SELECT COUNT(*) FROM sesion x JOIN usuario u ON u.id = x.usuario_id WHERE u.correo = ?",
				correo);
	}

	protected List<UUID> vigentesDe(UUID sesion) {
		return jdbc.sql("SELECT uuid FROM serie_vigente WHERE sesion_uuid = :s ORDER BY orden, uuid")
				.param("s", Conversiones.aBytes(sesion)).query((rs, n) -> Conversiones.uuid(rs, "uuid")).list();
	}

	protected JsonNode cargaDe(Cliente cliente, String idExterno) throws Exception {
		return objetivos(planActual(cliente)).stream().filter(o -> o.idExterno().equals(idExterno)).findFirst()
				.orElseThrow().cargaKg();
	}

	protected static final List<String> CONSENTIMIENTOS = List.of("fotos_cuerpo", "medidas_salud", "lesiones",
			"limitaciones", "suplementos");

	/** Lo que deja {@link #rellenarTodasLasTablas}: la versión del plan, la sesión y su serie con dolor. */
	protected record Rellenado(String plan, Objetivo objetivo, UUID sesion, UUID serie) {
	}

	/**
	 * Deja al menos una fila del usuario en cada tabla con datos suyos (salvo los tokens, que dependen del login): la
	 * base del borrado total y de la exportación. Si añades una tabla con datos del usuario, rellénala aquí.
	 */
	protected Rellenado rellenarTodasLasTablas(Cliente cliente) throws Exception {
		for (String tipo : CONSENTIMIENTOS) {
			darConsentimiento(cliente, tipo).andExpect(status().isOk());
		}
		crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));
		crearRestriccion(cliente, restriccion("hombro", "empuje_vertical", "sin_por_encima_cabeza"));
		// Plan versionado y una sesión con una serie con dolor cifrado.
		String plan = generarPlan(cliente);
		Objetivo objetivo = ejercicioConIncremento(cliente);
		UUID sesion = UUID.randomUUID();
		UUID serie = UUID.randomUUID();
		guardarSesion(cliente, sesion, sesion(plan, Instant.now().minusSeconds(60),
				List.of(con(serie(serie, objetivo.idExterno(), 0, "50", 8, 2), "dolor", 3)))).andExpect(status().isOk());
		// Ajustes del plan: perfil_entreno y su tabla puente de material.
		actualizar("/api/v1/perfil/entreno", cliente, Map.of("diasPorSemana", 4, "minutosPorSesion", 45, "material",
				List.of("barra", "mancuerna"))).andExpect(status().isOk());
		// Tests de movilidad (con el consentimiento de medidas de salud).
		actualizar("/api/v1/movilidad", cliente, Map.of("tobillo", "limitado", "cadera", "medio", "hombro", "bueno"))
				.andExpect(status().isOk());
		// Perfil manual: sexo, experiencia y objetivo (en claro) y las medidas (cifradas, con el consentimiento).
		actualizar("/api/v1/perfil/datos", cliente, Map.of("sexo", "hombre", "experiencia", "intermedio", "objetivo",
				"fuerza")).andExpect(status().isOk());
		actualizar("/api/v1/perfil/medidas", cliente, Map.of("alturaCm", 180.0, "pesoKg", 78.5))
				.andExpect(status().isOk());
		// Preferencias de los ajustes del plan (V9): las tres tablas.
		actualizar("/api/v1/planes/preferencias", cliente, Map.of("exclusiones", List.of(objetivo.idExterno()),
				"prioritarios", List.of("pecho"), "series", Map.of(), "variedad", true)).andExpect(status().isOk());
		// Ajustes de la app (V18), con sus días preferidos.
		actualizar("/api/v1/perfil/ajustes-app", cliente, Map.of("unidad", "lb", "tema", "claro", "diasPreferidos",
				List.of(1, 3), "avisoEntreno", true, "avisoDescanso", true, "avisoSincronizacion", true))
				.andExpect(status().isOk());
		// Un producto de la cesta con su precio (V17).
		enviarAutenticado("/api/v1/dieta/productos", cliente, Map.of("nombre", "Pechuga", "gramosEnvase", 500,
				"proteinaPor100g", 23, "carbohidratosPor100g", 0, "kcalPor100g", 110, "maximoEnvases", 14,
				"precioCentimos", 300)).andExpect(status().isCreated());
		// Proporciones (V15, con el consentimiento de fotos del cuerpo) y un trabajo del LLM: la explicación de un
		// ejercicio del plan, que no necesita vision-service.
		actualizar("/api/v1/perfil/proporciones", cliente, Map.of("proporciones", List.of(Map.of("nombre",
				"humero_antebrazo", "tramo", "largo")))).andExpect(status().isOk());
		// Directo a la cola: la ruta de «Explícamelo» está apagada por defecto.
		colaDeTrabajos.crear(contar("SELECT id FROM usuario WHERE correo = ?", cliente.correo()),
				TipoTrabajo.EXPLICAR_EJERCICIO, new CargaExplicacion("Sentadilla", List.of("a"), List.of()), null);
		// Al final: con una bandera roja activa ya no se genera el plan. Deja un bloqueo guardado.
		enviarAutenticado("/api/v1/banderas", cliente, banderasConDolorToracico()).andExpect(status().isOk());
		return new Rellenado(plan, objetivo, sesion, serie);
	}

	private static Map<String, Object> banderasConDolorToracico() {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("dolorPorZona", Map.of());
		for (String senal : List.of("dolorEnReposo", "dolorNocturnoQueDespierta", "hormigueoOEntumecimiento",
				"perdidaDeFuerza", "perdidaControlEsfinteresOAnestesiaSillaDeMontar", "fiebreConDolorDeEspalda",
				"traumatismoReciente", "perdidaDePesoSinExplicacion", "dolorToracico", "mareoODesmayo")) {
			cuerpo.put(senal, senal.equals("dolorToracico"));
		}
		return cuerpo;
	}
}
