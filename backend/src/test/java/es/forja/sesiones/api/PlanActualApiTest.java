package es.forja.sesiones.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import es.forja.entreno.plan.modelo.GrupoMuscular;
import tools.jackson.databind.JsonNode;

/** Músculos, nombre del día, «hoy» y primera sesión en {@code GET /planes/actual}. */
class PlanActualApiTest extends SoporteSesiones {

	private static final Set<String> GRUPOS = Set.of("pecho", "hombros", "brazos", "triceps", "antebrazos",
			"abdomen", "cuadriceps", "aductores", "gemelos", "trapecio", "dorsal", "lumbar", "gluteos", "isquios");
	private static final Set<String> NOMBRES = Set.of("PIERNA", "TORSO", "FULL BODY", "PECHO", "ESPALDA");

	private static List<JsonNode> ejercicios(JsonNode plan) {
		List<JsonNode> todos = new ArrayList<>();
		plan.get("dias").forEach(d -> d.get("ejercicios").forEach(todos::add));
		return todos;
	}

	private boolean sinBarraNiCargaPesada(String idExterno) {
		return jdbc.sql("""
				SELECT COUNT(*) FROM ejercicio e JOIN material m ON m.id = e.implemento_id
				WHERE e.id_externo = :id AND NOT e.carga_axial AND e.agarre <> 'pesado'
				AND m.codigo NOT IN ('barra', 'barra_ez')""").param("id", idExterno).query(Long.class).single() == 1;
	}

	private void entrenar(Cliente cliente, String plan, int dia, String ejercicio, long horasAtras) throws Exception {
		var serie = serie(UUID.randomUUID(), ejercicio, 0, "40", 8, 2);
		var cuerpo = con(sesion(plan, reloj.instant().minus(Duration.ofHours(horasAtras)), List.of(serie)), "diaPlan",
				dia);
		guardarSesion(cliente, UUID.randomUUID(), cuerpo).andExpect(status().isOk());
	}

	@Test
	void cadaEjercicioTraeSusMusculosSinRepetirYCadaDiaSuNombre() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		generarPlan(cliente);

		JsonNode plan = planActual(cliente);

		for (JsonNode dia : plan.get("dias")) {
			assertThat(dia.get("nombre").asString()).isIn(NOMBRES);
		}
		for (JsonNode ej : ejercicios(plan)) {
			List<String> grupos = new ArrayList<>();
			ej.get("musculos").forEach(m -> {
				grupos.add(m.get("grupo").asString());
				assertThat(m.get("grupo").asString()).isIn(GRUPOS);
				assertThat(m.get("rol").asString()).isIn("primario", "secundario");
			});
			assertThat(grupos).isNotEmpty().doesNotHaveDuplicates();
			assertThat(ej.get("musculos").get(0).get("rol").asString()).isEqualTo("primario");
		}
	}

	@Test
	void sinSesionesTocaElDiaUnoYTodoEsPrimeraSesion() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		generarPlan(cliente);

		JsonNode plan = planActual(cliente);

		assertThat(plan.get("diaDeHoy").asInt()).isEqualTo(1);
		assertThat(ejercicios(plan)).allSatisfy(ej -> assertThat(ej.get("primeraSesion").asBoolean()).isTrue());
		assertThat(plan.get("version").asInt()).isEqualTo(1);
		generarPlan(cliente);
		assertThat(planActual(cliente).get("version").asInt()).isEqualTo(2);
	}

	@Test
	void despuesDeEntrenarUnDiaTocaElSiguienteYElEjercicioDejaDeSerPrimeraSesion() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		String plan = generarPlan(cliente);
		String entrenado = objetivos(planActual(cliente)).get(0).idExterno();

		entrenar(cliente, plan, 1, entrenado, 2);

		JsonNode actual = planActual(cliente);
		assertThat(actual.get("diaDeHoy").asInt()).isEqualTo(2);
		for (JsonNode ej : ejercicios(actual)) {
			assertThat(ej.get("primeraSesion").asBoolean()).isEqualTo(!ej.get("idExterno").asString().equals(entrenado));
		}
	}

	@Test
	void despuesDelUltimoDiaVuelveAlPrimero() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		String plan = generarPlan(cliente);
		String ejercicio = objetivos(planActual(cliente)).get(0).idExterno();
		int ultimo = planActual(cliente).get("dias").size();

		entrenar(cliente, plan, ultimo, ejercicio, 1);

		assertThat(planActual(cliente).get("diaDeHoy").asInt()).isEqualTo(1);
	}

	@Test
	void todoMusculoDelCatalogoTieneGrupoEnElCuerpo() {
		List<String> codigos = jdbc.sql("SELECT codigo FROM musculo").query(String.class).list();

		assertThat(codigos).isNotEmpty().allSatisfy(c -> assertThat(GrupoMuscular.delCatalogo(c)).isNotNull());
	}

	private static Set<String> ids(JsonNode plan) {
		Set<String> ids = new java.util.TreeSet<>();
		ejercicios(plan).forEach(e -> ids.add(e.get("idExterno").asString()));
		return ids;
	}

	@Test
	void unaLimitacionNuevaRetiraDelPlanVigenteLoQueYaNoEncajaSinTocarLaVersion() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		String version = generarPlan(cliente);
		JsonNode antes = planActual(cliente);
		assertThat(antes.get("retirados")).isEmpty();
		long filas = contar("SELECT COUNT(*) FROM ejercicio_plan ep JOIN plan_version p ON p.id = ep.plan_version_id "
				+ "WHERE p.uuid = UUID_TO_BIN(?)", version);

		crearRestriccion(cliente, restriccion(null, "sentadilla", "evitar"));
		JsonNode despues = planActual(cliente);

		Set<String> quitados = new java.util.TreeSet<>(ids(antes));
		quitados.removeAll(ids(despues));
		assertThat(quitados).isNotEmpty();
		assertThat(despues.get("retirados")).hasSize(quitados.size());
		assertThat(despues.get("uuid").asString()).isEqualTo(version);
		despues.get("dias").forEach(d -> {
			assertThat(d.get("ejercicios")).isNotEmpty();
			for (int i = 0; i < d.get("ejercicios").size(); i++) {
				assertThat(d.get("ejercicios").get(i).get("orden").asInt()).isEqualTo(i);
			}
		});
		assertThat(contar("SELECT COUNT(*) FROM ejercicio_plan ep JOIN plan_version p ON p.id = ep.plan_version_id "
				+ "WHERE p.uuid = UUID_TO_BIN(?)", version)).isEqualTo(filas);
		String quitado = quitados.iterator().next();
		int diaQuitado = 0;
		for (JsonNode d : antes.get("dias")) {
			for (JsonNode e : d.get("ejercicios")) {
				if (e.get("idExterno").asString().equals(quitado)) {
					diaQuitado = d.get("dia").asInt();
				}
			}
		}
		consultar(RUTA_PLAN_ACTUAL + "/ejercicios/" + diaQuitado + "/" + quitado + "/por-que", cliente)
				.andExpect(status().isConflict())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.codigo")
						.value("ejercicio_no_compatible"));
		consultar("/api/v1/progresion/" + quitado, cliente).andExpect(status().isConflict())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.codigo")
						.value("ejercicio_no_compatible"));
	}

	@Test
	void conLimitarCargaNoSeProponeCargaAunqueHayaHistorial() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		String plan = generarPlan(cliente);
		// Uno que el límite de carga anota sin retirarlo: sin barra, sin carga axial y sin agarre pesado (ADR 0010 §3.2).
		Objetivo objetivo = objetivos(planActual(cliente)).stream()
				.filter(o -> o.incrementoKg() > 0 && sinBarraNiCargaPesada(o.idExterno())).findFirst().orElseThrow();
		entrenar(cliente, plan, 1, objetivo.idExterno(), 2);
		assertThat(cargaDe(cliente, objetivo.idExterno()).isNull()).isFalse();
		String patron = jdbc.sql("""
				SELECT pm.codigo FROM ejercicio e JOIN patron_movimiento pm ON pm.id = e.patron_id
				WHERE e.id_externo = :id""").param("id", objetivo.idExterno()).query(String.class).single();

		crearRestriccion(cliente, restriccion(null, patron, "limitar_carga"));

		JsonNode plan2 = planActual(cliente);
		assertThat(ejercicios(plan2)).filteredOn(e -> e.get("idExterno").asString().equals(objetivo.idExterno()))
				.isNotEmpty().allSatisfy(e -> {
					assertThat(e.get("cargaKg").isNull()).isTrue();
					assertThat(e.get("motivo").asString()).contains("limitar la carga");
				});
		consultar("/api/v1/progresion/" + objetivo.idExterno(), cliente).andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.jsonPath("$.cargaSiguienteKg").doesNotExist());
	}

	@Test
	void conBloqueoNiPlanNiProgresion() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		generarPlan(cliente);
		String id = objetivos(planActual(cliente)).get(0).idExterno();
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", cliente.correo());
		bloqueos.registrar(usuario, es.forja.restricciones.bloqueo.OrigenBloqueo.TEXTO,
				es.forja.restricciones.bloqueo.NivelBloqueo.PROFESIONAL_EN_DIAS);

		consultar(RUTA_PLAN_ACTUAL, cliente).andExpect(status().isConflict());
		consultar("/api/v1/progresion/" + id, cliente).andExpect(status().isConflict());
		consultar(RUTA_PLAN_ACTUAL + "/ejercicios/1/" + id + "/por-que", cliente).andExpect(status().isConflict());
	}

	@Test
	void siLasLimitacionesVacianElPlanEntero409() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		generarPlan(cliente);
		for (es.forja.restricciones.modelo.Patron patron : es.forja.restricciones.modelo.Patron.values()) {
			crearRestriccion(cliente, restriccion(null, patron.name().toLowerCase(java.util.Locale.ROOT), "evitar"));
		}

		consultar(RUTA_PLAN_ACTUAL, cliente).andExpect(status().isConflict())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.codigo")
						.value("plan_sin_ejercicios_compatibles"));
	}

	@org.springframework.beans.factory.annotation.Autowired
	private es.forja.restricciones.bloqueo.ServicioBloqueo bloqueos;

	@Test
	void elDiaQueSeQuedaVacioSeSaltaAlCalcularHoy() {
		assertThat(es.forja.entreno.plan.servicio.ServicioPlan.siguienteQueQueda(2, List.of(1, 2, 3), Set.of(1, 3)))
				.isEqualTo(3);
		assertThat(es.forja.entreno.plan.servicio.ServicioPlan.siguienteQueQueda(3, List.of(1, 2, 3), Set.of(1)))
				.isEqualTo(1);
	}
}
