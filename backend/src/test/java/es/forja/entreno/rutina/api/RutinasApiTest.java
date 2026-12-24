package es.forja.entreno.rutina.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.oneOf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import es.forja.entreno.rutina.servicio.PropiedadesRutina;
import es.forja.entreno.rutina.solver.ConfiguracionDePrueba;
import es.forja.restricciones.api.SoporteLimitaciones;
import tools.jackson.databind.JsonNode;

class RutinasApiTest extends SoporteLimitaciones {

	private static final String RUTA = "/api/v1/rutinas/generar";
	private static final List<String> MATERIAL_COMPLETO = List.of("barra", "mancuerna", "maquina", "polea",
			"peso_corporal", "kettlebell", "banda", "barra_ez", "balon_medicinal", "fitball", "rodillo", "otro");

	@Autowired
	private PropiedadesRutina propiedades;

	private static Map<String, Object> cuerpo(int dias, int minutos) {
		Map<String, Object> cuerpo = new LinkedHashMap<>();
		cuerpo.put("diasPorSemana", dias);
		cuerpo.put("minutosPorSesion", minutos);
		cuerpo.put("material", MATERIAL_COMPLETO);
		cuerpo.put("exclusiones", List.of());
		cuerpo.put("prioritarios", List.of("pecho"));
		return cuerpo;
	}

	private static List<String> elegidos(JsonNode plan) {
		List<String> ids = new ArrayList<>();
		plan.get("dias").forEach(d -> d.get("ejercicios").forEach(e -> ids.add(e.get("idExterno").asString())));
		return ids;
	}

	private static List<String> tiposDeDescarte(JsonNode plan) {
		List<String> tipos = new ArrayList<>();
		plan.get("descartes").forEach(d -> tipos.add(d.get("tipo").asString()));
		return tipos;
	}

	private List<String> nombresDelPlanActual(Cliente cliente) throws Exception {
		List<String> nombres = new ArrayList<>();
		cuerpoDe(consultar("/api/v1/planes/actual", cliente).andExpect(status().isOk())).get("dias")
				.forEach(d -> nombres.add(d.get("nombre").asString()));
		return nombres;
	}

	@Test
	void laConfiguracionDeApplicationYmlEsLaDeLosTests() {
		assertThat(propiedades.aConfiguracion()).isEqualTo(ConfiguracionDePrueba.estandar());
	}

	@Test
	void devuelveUnPlanValidoConSuTraza() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		enviarAutenticado(RUTA, cliente, cuerpo(3, 60)).andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value(oneOf("OPTIMAL", "FEASIBLE")))
				.andExpect(jsonPath("$.dias", hasSize(3))).andExpect(jsonPath("$.volumen").isArray())
				.andExpect(jsonPath("$.contribuciones").isArray()).andExpect(jsonPath("$.alternativas").isArray());
	}

	@Test
	void conSinCargaAxialYConsentimientoNoHaySentadillaConBarra() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		crearRestriccion(cliente, restriccion(null, "sentadilla", "sin_carga_axial"));

		JsonNode plan = cuerpoDe(enviarAutenticado(RUTA, cliente, cuerpo(4, 60)).andExpect(status().isOk()));

		assertThat(elegidos(plan)).doesNotContain("Barbell_Squat", "Front_Barbell_Squat");
		assertThat(tiposDeDescarte(plan)).contains("sustitucion");
	}

	@Test
	void sinConsentimientoLasRestriccionesGuardadasNoSeUsan() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		crearRestriccion(cliente, restriccion(null, "sentadilla", "evitar"));
		// Se revoca a mano, sin el evento que borra las restricciones, para que sigan guardadas.
		jdbc.sql("""
				UPDATE consentimiento c JOIN usuario u ON u.id = c.usuario_id SET c.revocado_en = NOW()
				WHERE u.correo = :correo""").param("correo", cliente.correo()).update();
		assertThat(contar("SELECT COUNT(*) FROM restriccion r JOIN usuario u ON u.id = r.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isEqualTo(1);

		JsonNode plan = cuerpoDe(enviarAutenticado(RUTA, cliente, cuerpo(4, 60)).andExpect(status().isOk()));

		assertThat(tiposDeDescarte(plan)).doesNotContain("restriccion", "sustitucion");
	}

	@Test
	void elTipoElegidoNombraLosDiasYSeConservaAlAjustar() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> cuerpo = cuerpo(4, 60);
		cuerpo.put("tipo", "ANTERIOR_POSTERIOR");

		enviarAutenticado(RUTA, cliente, cuerpo).andExpect(status().isOk())
				.andExpect(jsonPath("$.tipo").value("ANTERIOR_POSTERIOR"));
		assertThat(nombresDelPlanActual(cliente)).containsExactly("ANTERIOR", "POSTERIOR", "ANTERIOR", "POSTERIOR");

		JsonNode vista = cuerpoDe(enviarAutenticado("/api/v1/planes/actual/ajustes/vista-previa", cliente,
				Map.of("tipo", "variedad")).andExpect(status().isOk()));
		assertThat(vista.get("plan").get("tipo").asString()).isEqualTo("ANTERIOR_POSTERIOR");
	}

	@Test
	void sinMandarTipoSeConservaElDelPlanYAutoLoQuita() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> cuerpo = cuerpo(4, 60);
		cuerpo.put("tipo", "TORSO_PIERNA");
		enviarAutenticado(RUTA, cliente, cuerpo).andExpect(status().isOk());
		assertThat(tipoDelPlanActual(cliente)).isEqualTo("TORSO_PIERNA");

		enviarAutenticado(RUTA, cliente, cuerpo(4, 45)).andExpect(status().isOk())
				.andExpect(jsonPath("$.tipo").value("TORSO_PIERNA"));

		cuerpo.put("tipo", "AUTO");
		enviarAutenticado(RUTA, cliente, cuerpo).andExpect(status().isOk())
				.andExpect(jsonPath("$.tipo").value("AUTO"));
		assertThat(tipoDelPlanActual(cliente)).isEqualTo("AUTO");
	}

	private String tipoDelPlanActual(Cliente cliente) throws Exception {
		return cuerpoDe(consultar("/api/v1/planes/actual", cliente).andExpect(status().isOk())).get("tipo").asString();
	}

	@Test
	void elPorQueDeUnEjercicioEnsenaLaAlternativaQueSeDescartoAlGenerar() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		JsonNode generado = cuerpoDe(enviarAutenticado(RUTA, cliente, cuerpo(3, 60)).andExpect(status().isOk()));
		JsonNode alternativa = generado.get("alternativas").get(0);
		String elegido = alternativa.get("elegido").asString();

		JsonNode actual = cuerpoDe(consultar("/api/v1/planes/actual", cliente).andExpect(status().isOk()));
		assertThat(actual.path("notas").has("alternativas")).isFalse();
		int dia = 0;
		for (JsonNode d : actual.get("dias")) {
			for (JsonNode e : d.get("ejercicios")) {
				dia = dia == 0 && elegido.equals(e.get("idExterno").asString()) ? d.get("dia").asInt() : dia;
			}
		}
		String ruta = "/api/v1/planes/actual/ejercicios/" + dia + "/" + elegido + "/por-que";

		JsonNode porQue = cuerpoDe(consultar(ruta, cliente).andExpect(status().isOk()));
		assertThat(porQue.get("alternativas").get(0).get("mensaje")).isEqualTo(alternativa.get("mensaje"));
		assertThat(porQue.get("alternativas").get(0).get("nombreAlternativa"))
				.isEqualTo(alternativa.get("nombreAlternativa"));

		// Un plan sin ese dato (anterior a esto) no lo devuelve ni lo recalcula.
		jdbc.sql("UPDATE plan_version SET notas = NULL").update();
		assertThat(cuerpoDe(consultar(ruta, cliente).andExpect(status().isOk())).has("alternativas")).isFalse();
	}

	@Test
	void losTiposDicenCualesCabenConLosDiasPedidos() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");

		JsonNode tipos = cuerpoDe(consultar("/api/v1/rutinas/tipos?dias=2", cliente)
				.andExpect(status().isOk()));

		assertThat(tipos).hasSize(5);
		tipos.forEach(t -> assertThat(t.get("cabe").asBoolean()).as(t.get("codigo").asString())
				.isEqualTo(!"EMPUJE_TIRON_PIERNA".equals(t.get("codigo").asString())));
	}

	@Test
	void unTipoQueNoCabeDa422ConSuCodigo() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> cuerpo = cuerpo(2, 60);
		cuerpo.put("tipo", "EMPUJE_TIRON_PIERNA");

		enviarAutenticado(RUTA, cliente, cuerpo).andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.codigo").value("tipo_no_cabe"));
	}

	@Test
	void validaLaEntrada() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> muchosDias = cuerpo(7, 60);
		Map<String, Object> musculoRaro = cuerpo(3, 60);
		musculoRaro.put("prioritarios", List.of("no_existe"));
		Map<String, Object> frecuenciaRara = cuerpo(3, 60);
		frecuenciaRara.put("frecuenciaMinima", 3);

		enviarAutenticado(RUTA, cliente, muchosDias).andExpect(status().isBadRequest());
		enviarAutenticado(RUTA, cliente, cuerpo(3, 20)).andExpect(status().isBadRequest());
		enviarAutenticado(RUTA, cliente, musculoRaro).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400));
		enviarAutenticado(RUTA, cliente, frecuenciaRara).andExpect(status().isBadRequest());
	}

	@Test
	void sinMaterialOConMaterialSinEjerciciosLoDiceYNoGuardaUnPlanVacio() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		Map<String, Object> sinMaterial = cuerpo(3, 60);
		sinMaterial.put("material", List.of());
		Map<String, Object> soloBanda = cuerpo(3, 60);
		soloBanda.put("material", List.of("banda"));

		enviarAutenticado(RUTA, cliente, sinMaterial).andExpect(status().isBadRequest());
		enviarAutenticado(RUTA, cliente, soloBanda).andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("material")));
		assertThat(contar("SELECT COUNT(*) FROM plan_version p JOIN usuario u ON u.id = p.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
	}

	@Test
	void sinSesionDa401() throws Exception {
		mvc.perform(post(RUTA).contentType(MediaType.APPLICATION_JSON)
				.content(json.writeValueAsString(cuerpo(3, 60)))).andExpect(status().isUnauthorized());
	}
}
