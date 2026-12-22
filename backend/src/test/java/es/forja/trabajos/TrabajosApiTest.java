package es.forja.trabajos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.entreno.plan.servicio.ServicioExplicacion;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.PruebaConMysql;
import es.forja.comun.api.ErrorNegocio;
import es.forja.sesiones.api.SoporteSesiones;
import es.forja.trabajos.modelo.Cargas.CargaTranscripcion;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.servicio.ServicioTrabajos;
import tools.jackson.databind.JsonNode;

/** Cola de trabajos (ADR 0010 §5.3 y §5.4): rutas del worker con su token, validación, leases y rutas de la app. */
@TestPropertySource(properties = "forja.explicacion.activa=true")
class TrabajosApiTest extends SoporteSesiones {

	private static final String WORKER = "/api/v1/worker/trabajos";
	private static final String TEXTO = "Me molesta la rodilla derecha al bajar en sentadilla.";

	@Autowired
	private ServicioTrabajos trabajos;

	/** La cola es de todos: lo que dejaron otros tests no se reclama aquí. */
	@BeforeEach
	void colaVacia() {
		jdbc.sql("UPDATE trabajo SET estado = 'expirado', terminado_en = NOW(6) WHERE estado IN ('pendiente', "
				+ "'en_curso')").update();
	}

	private ResultActions worker(String ruta, Object cuerpo, String token) throws Exception {
		var peticion = post(WORKER + ruta).contentType(MediaType.APPLICATION_JSON)
				.content(json.writeValueAsString(cuerpo));
		return mvc.perform(token == null ? peticion : peticion.header("Authorization", "Bearer " + token));
	}

	private JsonNode reclamar() throws Exception {
		return cuerpoDe(worker("/reclamar", Map.of("workerId", "portatil-1", "tipos",
				List.of("transcribir_limitaciones", "explicar_ejercicio")), PruebaConMysql.TOKEN_WORKER)
				.andExpect(status().isOk()));
	}

	private long usuarioId(Cliente cliente) {
		return contar("SELECT id FROM usuario WHERE correo = ?", cliente.correo());
	}

	private UUID transcripcion(Cliente cliente) {
		return trabajos.crear(usuarioId(cliente), TipoTrabajo.TRANSCRIBIR_LIMITACIONES, new CargaTranscripcion(TEXTO),
				null);
	}

	private static Map<String, Object> resultadoValido() {
		Map<String, Object> r = new LinkedHashMap<>();
		Map<String, Object> restriccion = new LinkedHashMap<>();
		restriccion.put("region", "rodilla");
		restriccion.put("lado", "derecho");
		restriccion.put("patron", "sentadilla");
		restriccion.put("tipo", "limitar_rango");
		restriccion.put("estado", "actual");
		restriccion.put("origen", "usuario");
		restriccion.put("cita", "la rodilla derecha al bajar");
		r.put("restricciones", List.of(restriccion));
		r.put("ambiguedades", List.of());
		r.put("requiereRevision", false);
		return r;
	}

	private String estado(UUID uuid) {
		return jdbc.sql("SELECT estado FROM trabajo WHERE uuid = UUID_TO_BIN(:u)").param("u", uuid.toString())
				.query(String.class).single();
	}

	@Test
	void sinTokenDelWorkerOConUnJwtDeUsuario401YElTokenDelWorkerNoAbreRutasDeUsuario() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> cuerpo = Map.of("workerId", "w", "tipos", List.of("explicar_ejercicio"));

		worker("/reclamar", cuerpo, null).andExpect(status().isUnauthorized());
		worker("/reclamar", cuerpo, cliente.tokenAcceso()).andExpect(status().isUnauthorized());
		worker("/reclamar", cuerpo, "otro-token").andExpect(status().isUnauthorized());
		mvc.perform(get(RUTA_PLAN_ACTUAL).header("Authorization", "Bearer " + PruebaConMysql.TOKEN_WORKER))
				.andExpect(status().isUnauthorized());
		mvc.perform(get("/api/v1/trabajos/" + UUID.randomUUID()).header("Authorization",
				"Bearer " + PruebaConMysql.TOKEN_WORKER)).andExpect(status().isUnauthorized());
	}

	@Test
	void sinTrabajosReclamarEs204YUnTipoInventado400() throws Exception {
		worker("/reclamar", Map.of("workerId", "w", "tipos", List.of("explicar_ejercicio")),
				PruebaConMysql.TOKEN_WORKER).andExpect(status().isNoContent());
		worker("/reclamar", Map.of("workerId", "w", "tipos", List.of("otro")), PruebaConMysql.TOKEN_WORKER)
				.andExpect(status().isBadRequest());
		worker("/reclamar", Map.of("workerId", "con espacios", "tipos", List.of("explicar_ejercicio")),
				PruebaConMysql.TOKEN_WORKER).andExpect(status().isBadRequest());
	}

	@Test
	void cicloCompletoReclamarLatirEntregarYReentregar() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		UUID uuid = transcripcion(cliente);

		JsonNode reclamado = reclamar();
		assertThat(reclamado.get("id").asString()).isEqualTo(uuid.toString());
		assertThat(reclamado.at("/carga/texto").asString()).isEqualTo(TEXTO);
		assertThat(reclamado.get("leaseSegundos").asInt()).isEqualTo(120);
		String lease = reclamado.get("leaseToken").asString();
		worker("/" + uuid + "/latido", Map.of("leaseToken", lease), PruebaConMysql.TOKEN_WORKER)
				.andExpect(status().isNoContent());
		worker("/" + uuid + "/latido", Map.of("leaseToken", UUID.randomUUID().toString()),
				PruebaConMysql.TOKEN_WORKER).andExpect(status().isConflict());
		Map<String, Object> entrega = Map.of("leaseToken", lease, "modeloUsado", "qwen3.5:9b", "resultado",
				resultadoValido());

		worker("/" + uuid + "/resultado", entrega, PruebaConMysql.TOKEN_WORKER).andExpect(status().isNoContent());
		worker("/" + uuid + "/resultado", entrega, PruebaConMysql.TOKEN_WORKER).andExpect(status().isNoContent());
		worker("/" + uuid + "/resultado", Map.of("leaseToken", UUID.randomUUID().toString(), "modeloUsado", "m",
				"resultado", resultadoValido()), PruebaConMysql.TOKEN_WORKER).andExpect(status().isConflict());

		consultar("/api/v1/trabajos/" + uuid, cliente).andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("hecho")).andExpect(jsonPath("$.tipo")
						.value("transcribir_limitaciones"))
				.andExpect(jsonPath("$.resultado.restricciones[0].region").value("rodilla"))
				.andExpect(jsonPath("$.codigoFallo").doesNotExist());
		// Cifrados: el texto no está en claro en la base.
		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE carga LIKE '%rodilla%' OR resultado LIKE '%rodilla%'"))
				.isZero();
	}

	@Test
	void unResultadoQueNoCumpleElEsquemaEs422YCuentaComoIntento() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		UUID uuid = transcripcion(cliente);
		String lease = reclamar().get("leaseToken").asString();
		Map<String, Object> malo = new LinkedHashMap<>(resultadoValido());
		malo.put("restricciones", List.of(Map.of("cita", "inventada")));

		worker("/" + uuid + "/resultado", Map.of("leaseToken", lease, "modeloUsado", "m", "resultado", malo),
				PruebaConMysql.TOKEN_WORKER).andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.codigo").value(ServicioTrabajos.RESULTADO_NO_VALIDO));

		assertThat(estado(uuid)).isEqualTo("pendiente");
		// Espera 5 s tras el primer intento: antes no se puede reclamar.
		worker("/reclamar", Map.of("workerId", "w", "tipos", List.of("transcribir_limitaciones")),
				PruebaConMysql.TOKEN_WORKER).andExpect(status().isNoContent());
	}

	@Test
	void trasTresFallosQuedaFallidoYLaAppVeElCodigo() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		UUID uuid = transcripcion(cliente);
		for (int intento = 1; intento <= ServicioTrabajos.MAXIMO_INTENTOS; intento++) {
			// Más que la espera entre intentos y, sumados, menos que la vida del token de acceso (15 min).
			reloj.avanzar(Duration.ofMinutes(1));
			String lease = reclamar().get("leaseToken").asString();
			worker("/" + uuid + "/fallo", Map.of("leaseToken", lease, "codigo", "ollama_caido"),
					PruebaConMysql.TOKEN_WORKER).andExpect(status().isNoContent());
		}

		consultar("/api/v1/trabajos/" + uuid, cliente).andExpect(jsonPath("$.estado").value("fallido"))
				.andExpect(jsonPath("$.codigoFallo").value("ollama_caido"))
				.andExpect(jsonPath("$.resultado").doesNotExist());
	}

	@Test
	void unLeaseVencidoVuelveALaColaYLoCaducadoSeExpiraYSePurga() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		UUID uuid = transcripcion(cliente);
		String lease = reclamar().get("leaseToken").asString();

		reloj.avanzar(Duration.ofSeconds(ServicioTrabajos.LEASE_SEGUNDOS + 1));
		trabajos.mantenimiento();
		assertThat(estado(uuid)).isEqualTo("pendiente");
		worker("/" + uuid + "/latido", Map.of("leaseToken", lease), PruebaConMysql.TOKEN_WORKER)
				.andExpect(status().isConflict());

		reloj.avanzar(Duration.ofHours(24));
		trabajos.mantenimiento();
		assertThat(estado(uuid)).isEqualTo("expirado");
		reloj.avanzar(Duration.ofHours(24).plusMinutes(1));
		trabajos.mantenimiento();
		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE uuid = UUID_TO_BIN(?)", uuid.toString())).isZero();
	}

	@Test
	void masDeCincoVivosPorUsuarioEs429YLaClaveDevuelveElMismo() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		long id = usuarioId(cliente);
		UUID primero = trabajos.crear(id, TipoTrabajo.TRANSCRIBIR_LIMITACIONES, new CargaTranscripcion("a"), "k0");
		assertThat(trabajos.crear(id, TipoTrabajo.TRANSCRIBIR_LIMITACIONES, new CargaTranscripcion("a"), "k0"))
				.isEqualTo(primero);
		for (int i = 1; i < ServicioTrabajos.MAXIMO_VIVOS; i++) {
			transcripcion(cliente);
		}

		assertThatThrownBy(() -> transcripcion(cliente)).isInstanceOfSatisfying(ErrorNegocio.class,
				e -> assertThat(e.codigo()).isEqualTo(ServicioTrabajos.DEMASIADOS));
	}

	@Test
	void laExplicacionSeEncolaUnaVezYSoloLaVeSuDueno() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		generarPlan(cliente);
		String id = objetivos(planActual(cliente)).get(0).idExterno();
		String ruta = RUTA_PLAN_ACTUAL + "/ejercicios/1/" + id + "/explicacion";

		String trabajo = cuerpoDe(enviarAutenticado(ruta, cliente, Map.of()).andExpect(status().isAccepted()))
				.get("trabajo").asString();
		assertThat(cuerpoDe(enviarAutenticado(ruta, cliente, Map.of())).get("trabajo").asString())
				.isEqualTo(trabajo);
		enviarAutenticado(RUTA_PLAN_ACTUAL + "/ejercicios/1/No_Existe/explicacion", cliente, Map.of())
				.andExpect(status().isNotFound());

		consultar("/api/v1/trabajos/" + trabajo, cliente).andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("pendiente")).andExpect(jsonPath("$.tipo")
						.value("explicar_ejercicio"));
		consultar("/api/v1/trabajos/" + trabajo, cuentaConSesion("Otro")).andExpect(status().isNotFound());
		JsonNode carga = reclamar().get("carga");
		assertThat(carga.get("hechos").size()).isPositive();
		assertThat(carga.at("/referencias/0/id").asString()).isEqualTo("r1");
	}

	@Test
	void laClaveDeLaExplicacionCambiaConLasRazonesYCabeEnLaColumna() {
		UUID plan = UUID.randomUUID();
		String id = "x".repeat(80);
		CargaExplicacion antes = new CargaExplicacion("Sentadilla", List.of("a"), List.of());
		CargaExplicacion despues = new CargaExplicacion("Sentadilla", List.of("a", "b"), List.of());

		assertThat(ServicioExplicacion.clave(plan, 1, id, antes)).isEqualTo(ServicioExplicacion.clave(plan, 1, id, antes))
				.isNotEqualTo(ServicioExplicacion.clave(plan, 1, id, despues)).hasSizeLessThanOrEqualTo(100);
	}

	@Test
	void revocarLimitacionesBorraSusTrabajosYFotosLasExplicaciones() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		darConsentimiento(cliente, "fotos_cuerpo");
		long id = usuarioId(cliente);
		transcripcion(cliente);
		trabajos.crear(id, TipoTrabajo.EXPLICAR_EJERCICIO, Map.of("ejercicio", "x"), null);

		borrarRecurso(RUTA_CONSENTIMIENTOS + "/fotos_cuerpo", cliente).andExpect(status().isNoContent());
		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE usuario_id = ? AND tipo = 'explicar_ejercicio'", id))
				.isZero();
		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE usuario_id = ?", id)).isOne();

		borrarRecurso(RUTA_CONSENTIMIENTOS + "/limitaciones", cliente).andExpect(status().isNoContent());
		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE usuario_id = ?", id)).isZero();
	}
}
