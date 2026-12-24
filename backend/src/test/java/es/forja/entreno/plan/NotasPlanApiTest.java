package es.forja.entreno.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

import es.forja.sesiones.api.SoporteSesiones;
import tools.jackson.databind.JsonNode;

/** Las notas de la generación siguen en el plan actual, cifradas, y se van cuando se van las limitaciones. */
class NotasPlanApiTest extends SoporteSesiones {

	private Cliente conPlanLimitado() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));
		generarPlan(cliente);
		return cliente;
	}

	private byte[] guardadas(Cliente cliente) {
		return jdbc.sql("""
				SELECT p.notas FROM plan_version p JOIN usuario u ON u.id = p.usuario_id
				WHERE u.correo = :c ORDER BY p.id DESC LIMIT 1""").param("c", cliente.correo())
				.query((rs, n) -> java.util.Optional.ofNullable(rs.getBytes(1))).single().orElse(null);
	}

	@Test
	void elPlanActualDevuelveLosCambiosPorLimitacionesYNoSeGuardanEnClaro() throws Exception {
		Cliente cliente = conPlanLimitado();

		JsonNode notas = planActual(cliente).get("notas");

		assertThat(notas.get("cambios").size()).isPositive();
		assertThat(notas.get("cambios").get(0).get("motivo").asString()).isNotBlank();
		assertThat(new String(guardadas(cliente), StandardCharsets.ISO_8859_1)).doesNotContain("sentadilla")
				.doesNotContain("cambios");
	}

	@Test
	void salenEnLaExportacion() throws Exception {
		Cliente cliente = conPlanLimitado();

		JsonNode datos = json.readTree(mvc.perform(get("/api/v1/cuenta/datos").header("Authorization",
				cliente.cabecera())).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());

		assertThat(datos.get("planes").get(0).get("notas").get("cambios").size()).isPositive();
	}

	@Test
	void borrarUnaLimitacionBorraLasNotasQueLaCitaban() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		String uuid = crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));
		generarPlan(cliente);

		borrarRecurso("/api/v1/restricciones/" + uuid, cliente).andExpect(status().isNoContent());

		assertThat(guardadas(cliente)).isNull();
		assertThat(planActual(cliente).get("notas").isNull()).isTrue();
	}

	@Test
	void revocarElConsentimientoTambienLasBorra() throws Exception {
		Cliente cliente = conPlanLimitado();

		borrarRecurso("/api/v1/consentimientos/limitaciones", cliente).andExpect(status().is2xxSuccessful());

		assertThat(guardadas(cliente)).isNull();
	}
}
