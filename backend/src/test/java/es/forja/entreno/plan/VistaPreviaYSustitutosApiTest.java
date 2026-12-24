package es.forja.entreno.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import es.forja.sesiones.api.SoporteSesiones;
import tools.jackson.databind.JsonNode;

/** Ver el plan antes de guardarlo y ver por qué otros ejercicios se puede cambiar uno. */
class VistaPreviaYSustitutosApiTest extends SoporteSesiones {

	private static final String VISTA_PREVIA = "/api/v1/planes/vista-previa";
	private static final String SUSTITUTOS = "/api/v1/catalogo/ejercicios/{id}/sustitutos";

	private JsonNode vistaPrevia(Cliente cliente) throws Exception {
		return json.readTree(enviarAutenticado(VISTA_PREVIA, cliente,
				Map.of("diasPorSemana", 3, "minutosPorSesion", 30, "material", MATERIAL_COMPLETO))
				.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
	}

	private List<String> sustitutos(Cliente cliente, String id) throws Exception {
		JsonNode lista = json.readTree(mvc.perform(get(SUSTITUTOS, id).header("Authorization", cliente.cabecera()))
				.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
		List<String> ids = new ArrayList<>();
		lista.forEach(e -> ids.add(e.get("idExterno").asString()));
		return ids;
	}

	private String unEjercicioConSustitutos() {
		return jdbc.sql("SELECT id_externo FROM ejercicio WHERE id_externo = 'Barbell_Squat'").query(String.class)
				.single();
	}

	@Test
	void laVistaPreviaEnsenaElPlanSinGuardarlo() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode plan = vistaPrevia(cliente);

		assertThat(plan.get("dias").size()).isEqualTo(3);
		assertThat(plan.get("dias").get(0).get("segundos").asInt()).isPositive();
		assertThat(contar("SELECT COUNT(*) FROM plan_version p JOIN usuario u ON u.id = p.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
	}

	@Test
	void losSustitutosCompartenMusculoPrimarioYSoloUsanSuMaterial() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		actualizar("/api/v1/perfil/entreno", cliente,
				Map.of("diasPorSemana", 3, "minutosPorSesion", 60, "material", List.of("mancuerna")))
				.andExpect(status().isOk());
		String id = unEjercicioConSustitutos();

		List<String> ids = sustitutos(cliente, id);

		assertThat(ids).isNotEmpty().doesNotContain(id);
		for (String otro : ids) {
			assertThat(contar("""
					SELECT COUNT(*) FROM ejercicio e JOIN material m ON m.id = e.implemento_id
					WHERE e.id_externo = ? AND m.codigo = 'mancuerna'""", otro)).isEqualTo(1);
			assertThat(contar("""
					SELECT COUNT(*) FROM ejercicio a
					JOIN ejercicio_musculo x ON x.ejercicio_id = a.id AND x.rol = 'primario'
					JOIN ejercicio_musculo y ON y.musculo_id = x.musculo_id AND y.rol = 'primario'
					JOIN ejercicio b ON b.id = y.ejercicio_id
					WHERE a.id_externo = ? AND b.id_externo = ?""", id, otro)).isPositive();
		}
	}

	@Test
	void lasLimitacionesQuitanSustitutos() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		String id = unEjercicioConSustitutos();
		List<String> antes = sustitutos(cliente, id);

		crearRestriccion(cliente, restriccion("rodilla", "sentadilla", "sin_carga_axial"));

		assertThat(sustitutos(cliente, id)).hasSizeLessThan(antes.size());
	}

	@Test
	void unEjercicioQueNoExisteEs404() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		mvc.perform(get(SUSTITUTOS, "No_Existe").header("Authorization", cliente.cabecera()))
				.andExpect(status().isNotFound());
	}
}
