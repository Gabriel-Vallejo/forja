package es.forja.sesiones.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.entreno.plan.modelo.HistorialSesiones;
import es.forja.entreno.plan.modelo.SesionEjercicio;

/**
 * El plan actual lee el historial de todos sus ejercicios con una sola consulta (antes, una por ejercicio): el lote
 * da exactamente lo mismo que la consulta de uno en uno.
 */
class HistorialEnLoteTest extends SoporteSesiones {

	@Autowired
	private HistorialSesiones historial;

	@Test
	void elLoteDaLoMismoQueUnoAUno() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		String plan = generarPlan(cliente);
		List<String> ids = objetivos(planActual(cliente)).stream().map(Objetivo::idExterno).distinct().toList();
		String a = ids.get(0);
		String b = ids.get(1);
		for (int i = 0; i < 2; i++) {
			guardarSesion(cliente, UUID.randomUUID(), sesion(plan, Instant.now().minusSeconds(600L * (i + 1)), List.of(
					serie(UUID.randomUUID(), a, 0, "40", 8, 2), serie(UUID.randomUUID(), a, 1, "42.5", 7, 1),
					serie(UUID.randomUUID(), b, 2, "20", 10, 2)))).andExpect(status().isOk());
		}
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", cliente.correo());
		long idA = contar("SELECT id FROM ejercicio WHERE id_externo = ?", a);
		long idB = contar("SELECT id FROM ejercicio WHERE id_externo = ?", b);
		long sinHacer = contar("SELECT id FROM ejercicio WHERE id_externo = ?", ids.get(2));

		Map<Long, List<SesionEjercicio>> lote = historial.sesionesDeTrabajo(usuario, List.of(idA, idB, sinHacer));

		assertThat(lote.get(idA)).containsExactlyInAnyOrderElementsOf(historial.sesionesDeTrabajo(usuario, idA));
		assertThat(lote.get(idB)).containsExactlyInAnyOrderElementsOf(historial.sesionesDeTrabajo(usuario, idB));
		assertThat(lote.get(idA)).hasSize(2).allSatisfy(s -> assertThat(s.series()).hasSize(2));
		assertThat(lote).doesNotContainKey(sinHacer);
		assertThat(historial.sesionesDeTrabajo(usuario, List.of())).isEmpty();
	}
}
