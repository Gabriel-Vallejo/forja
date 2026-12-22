package es.forja.comun.vision;

import java.time.Instant;
import org.springframework.beans.factory.annotation.Autowired;
import es.forja.entreno.proporciones.repositorio.ProporcionesRepositorio;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.cuenta.modelo.Usuario;
import es.forja.comun.cifrado.Cifrador;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.api.LimiteCuerpoFiltro;
import es.forja.comun.vision.ContratoVision.AnalisisPose;
import es.forja.comun.vision.ContratoVision.BanderaTexto;
import es.forja.comun.vision.ContratoVision.CoberturaAlertas;
import es.forja.comun.vision.ContratoVision.EscaneoSuplemento;
import es.forja.comun.vision.ContratoVision.ProporcionMedida;
import es.forja.sesiones.api.SoporteSesiones;

/**
 * Rutas de la app que usan vision-service (ADR 0010 §5.4), con el cliente simulado: consentimientos, qué se guarda,
 * bloqueo por texto libre, falla cerrado y el tope de 8 MiB solo en las dos rutas exactas de imagen.
 */
@TestPropertySource(properties = "forja.texto-libre.activo=true")
class VisionApiTest extends SoporteSesiones {

	private static final String FOTO = "/api/v1/perfil/proporciones/foto";
	private static final String PROPORCIONES = "/api/v1/perfil/proporciones";
	private static final String ESCANEO = "/api/v1/suplementos/escaneo";
	private static final String TEXTO = "/api/v1/limitaciones/texto";
	private static final ErrorNegocio NO_DISPONIBLE = ErrorNegocio.noDisponible("x", ClienteVision.NO_DISPONIBLE);

	@MockitoBean
	private ClienteVision vision;

	/** El cuerpo de «Cuéntame»: el texto y las diez respuestas, todas en «no» salvo las indicadas (INV-26). */
	private static Map<String, Object> cuerpoTexto(String texto, String... afirmativas) {
		Map<String, Object> senales = new java.util.HashMap<>(Map.of("dolorPorZona", Map.of()));
		SENALES.forEach(s -> senales.put(s, java.util.List.of(afirmativas).contains(s)));
		return Map.of("texto", texto, "senales", senales);
	}

	private static final java.util.List<String> SENALES = java.util.List.of("dolorEnReposo", "dolorNocturnoQueDespierta",
			"hormigueoOEntumecimiento", "perdidaDeFuerza", "perdidaControlEsfinteresOAnestesiaSillaDeMontar",
			"fiebreConDolorDeEspalda", "traumatismoReciente", "perdidaDePesoSinExplicacion", "dolorToracico",
			"mareoODesmayo");

	private ResultActions imagen(String ruta, Cliente cliente, byte[] bytes) throws Exception {
		return mvc.perform(post(ruta).header("Authorization", cliente.cabecera())
				.contentType(MediaType.APPLICATION_OCTET_STREAM).content(bytes));
	}

	private Cliente con(String... consentimientos) throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		for (String c : consentimientos) {
			darConsentimiento(cliente, c).andExpect(status().isOk());
		}
		return cliente;
	}

	@Test
	void laFotoGuardaSoloLosTramosDeterminadosYCifrados() throws Exception {
		Cliente cliente = con("fotos_cuerpo");
		when(vision.analizarPose(any(InputStream.class))).thenReturn(new AnalisisPose("pose-1", List.of(
				new ProporcionMedida("femur_torso", "largo", "media"),
				new ProporcionMedida("humero_antebrazo", "largo", "media"))));

		imagen(FOTO, cliente, new byte[] { 1, 2, 3 }).andExpect(status().isOk())
				.andExpect(jsonPath("$.proporciones.length()").value(1))
				.andExpect(jsonPath("$.proporciones[0].nombre").value("humero_antebrazo"));

		consultar(PROPORCIONES, cliente).andExpect(status().isOk())
				.andExpect(jsonPath("$.proporciones.length()").value(1))
				.andExpect(jsonPath("$.proporciones[0].nombre").value("humero_antebrazo"))
				.andExpect(jsonPath("$.proporciones[0].origen").value("foto"));
		assertThat(contar("SELECT COUNT(*) FROM ratio_corporal WHERE datos LIKE '%femur%'")).isZero();
	}

	@Test
	void siSeRevocaElConsentimientoMientrasSeAnalizaNoSeGuardaNada() throws Exception {
		Cliente cliente = con("fotos_cuerpo");
		when(vision.analizarPose(any(InputStream.class))).thenAnswer(llamada -> {
			borrarRecurso(RUTA_CONSENTIMIENTOS + "/fotos_cuerpo", cliente).andExpect(status().isNoContent());
			return new AnalisisPose("pose-1", List.of(new ProporcionMedida("humero_antebrazo", "largo", "media")));
		});

		imagen(FOTO, cliente, new byte[] { 1 }).andExpect(status().isForbidden());

		assertThat(contar("SELECT COUNT(*) FROM ratio_corporal r JOIN usuario u ON u.id = r.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
	}

	@Test
	void sinConsentimientoDeFotosNadaDeProporcionesYNoSeLlamaAlServicio() throws Exception {
		Cliente cliente = con();

		imagen(FOTO, cliente, new byte[] { 1 }).andExpect(status().isForbidden());
		consultar(PROPORCIONES, cliente).andExpect(status().isForbidden());
		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of())).andExpect(status().isForbidden());
		verify(vision, never()).analizarPose(any());
	}

	@Test
	void laEntradaManualReemplazaYValidaYRevocarLaBorra() throws Exception {
		Cliente cliente = con("fotos_cuerpo");

		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of(Map.of("nombre", "envergadura_altura",
				"tramo", "corto")))).andExpect(status().isOk())
				.andExpect(jsonPath("$.proporciones[0].origen").value("manual"));
		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of(Map.of("nombre", "envergadura_altura",
				"tramo", "indeterminado")))).andExpect(status().isBadRequest());
		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of(Map.of("nombre", "otra", "tramo",
				"corto")))).andExpect(status().isBadRequest());
		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of(
				Map.of("nombre", "femur_torso", "tramo", "corto"), Map.of("nombre", "femur_torso", "tramo",
						"largo")))).andExpect(status().isBadRequest());
		assertThat(contar("SELECT COUNT(*) FROM ratio_corporal r JOIN usuario u ON u.id = r.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isOne();

		borrarRecurso(RUTA_CONSENTIMIENTOS + "/fotos_cuerpo", cliente).andExpect(status().isNoContent());
		assertThat(contar("SELECT COUNT(*) FROM ratio_corporal r JOIN usuario u ON u.id = r.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
	}

	@Autowired
	private UsuarioRepositorio usuarios;

	@Autowired
	private ProporcionesRepositorio tramos;

	@Autowired
	private Cifrador cifrador;

	@Test
	void femurTorsoNoSeGuardaYElQueYaHabiaSeConserva() throws Exception {
		Cliente nuevo = con("fotos_cuerpo");
		Map<String, Object> envio = Map.of("proporciones", List.of(Map.of("nombre", "femur_torso", "tramo", "corto"),
				Map.of("nombre", "envergadura_altura", "tramo", "medio")));

		actualizar(PROPORCIONES, nuevo, envio).andExpect(status().isOk())
				.andExpect(jsonPath("$.proporciones.length()").value(1))
				.andExpect(jsonPath("$.proporciones[0].nombre").value("envergadura_altura"));

		// Un dato de antes de INV-13: sigue tal cual, lo mande la app o no.
		Cliente antiguo = con("fotos_cuerpo");
		Usuario u = usuarios.porCorreo(antiguo.correo()).orElseThrow();
		tramos.guardar(u.id(), cifrador.cifrar(ProporcionesRepositorio.TABLA, ProporcionesRepositorio.COLUMNA_DATOS,
				u.uuid(), "{\"proporciones\":[{\"nombre\":\"femur_torso\",\"tramo\":\"largo\",\"origen\":\"manual\"}]}"
						.getBytes(java.nio.charset.StandardCharsets.UTF_8)), Instant.now());

		actualizar(PROPORCIONES, antiguo, envio).andExpect(status().isOk());
		actualizar(PROPORCIONES, antiguo, Map.of("proporciones", List.of())).andExpect(status().isOk())
				.andExpect(jsonPath("$.proporciones.length()").value(1))
				.andExpect(jsonPath("$.proporciones[0].nombre").value("femur_torso"))
				.andExpect(jsonPath("$.proporciones[0].tramo").value("largo"))
				.andExpect(jsonPath("$.proporciones[0].origen").value("manual"));
		borrarRecurso(PROPORCIONES, antiguo).andExpect(status().isNoContent());
		consultar(PROPORCIONES, antiguo).andExpect(jsonPath("$.proporciones.length()").value(0));
	}

	@Test
	void borrarLasProporcionesEs204() throws Exception {
		Cliente cliente = con("fotos_cuerpo");
		actualizar(PROPORCIONES, cliente, Map.of("proporciones", List.of(Map.of("nombre", "femur_torso", "tramo",
				"medio")))).andExpect(status().isOk());

		borrarRecurso(PROPORCIONES, cliente).andExpect(status().isNoContent());
		consultar(PROPORCIONES, cliente).andExpect(jsonPath("$.proporciones.length()").value(0));
	}

	@Test
	void losErroresDelServicioPasanConSuCodigo() throws Exception {
		Cliente cliente = con("fotos_cuerpo", "suplementos");
		when(vision.analizarPose(any(InputStream.class))).thenThrow(ErrorNegocio.conCodigo(
				org.springframework.http.HttpStatus.UNPROCESSABLE_CONTENT, "Repite la foto.", "imagen_borrosa"));
		when(vision.escanearSuplemento(any(InputStream.class))).thenThrow(NO_DISPONIBLE);

		imagen(FOTO, cliente, new byte[] { 1 }).andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.codigo").value("imagen_borrosa"));
		imagen(ESCANEO, cliente, new byte[] { 1 }).andExpect(status().isServiceUnavailable())
				.andExpect(jsonPath("$.codigo").value(ClienteVision.NO_DISPONIBLE));
	}

	@Test
	void elEscaneoExigeSuConsentimientoYNoGuardaNada() throws Exception {
		Cliente sin = con();
		Cliente cliente = con("suplementos");
		when(vision.escanearSuplemento(any(InputStream.class))).thenReturn(new EscaneoSuplemento("NO_LEGIBLE",
				true, 0.5, "rapidocr-3.10.0", "boe-2026", false, new CoberturaAlertas(List.of("AESAN"), 3, "2026-11-01",
						false), List.of(), List.of(), "Riesgo por ingredientes declarados."));

		imagen(ESCANEO, sin, new byte[] { 1 }).andExpect(status().isForbidden());
		imagen(ESCANEO, cliente, new byte[] { 1 }).andExpect(status().isOk())
				.andExpect(jsonPath("$.veredicto").value("NO_LEGIBLE"))
				.andExpect(jsonPath("$.coberturaAlertas.fechaCorte").value("2026-11-01"));
	}

	@Test
	void elTopeDeOchoMegasSoloValeEnLasRutasExactasDeImagen() throws Exception {
		Cliente cliente = con("fotos_cuerpo");
		when(vision.analizarPose(any(InputStream.class))).thenReturn(new AnalisisPose("pose-1", List.of()));
		byte[] grande = new byte[LimiteCuerpoFiltro.MAXIMO_BYTES + 1];

		imagen(FOTO, cliente, grande).andExpect(status().isOk());
		imagen(FOTO + "/", cliente, grande).andExpect(status().isContentTooLarge());
		imagen("/api/v1/perfil/proporciones", cliente, grande).andExpect(status().isContentTooLarge());
		imagen(FOTO, cliente, new byte[LimiteCuerpoFiltro.MAXIMO_BYTES_IMAGEN + 1])
				.andExpect(status().isContentTooLarge());
	}

	@org.junit.jupiter.params.ParameterizedTest
	@org.junit.jupiter.params.provider.ValueSource(strings = { "dolorEnReposo", "dolorNocturnoQueDespierta",
			"hormigueoOEntumecimiento", "perdidaDeFuerza", "perdidaControlEsfinteresOAnestesiaSillaDeMontar",
			"fiebreConDolorDeEspalda", "traumatismoReciente", "perdidaDePesoSinExplicacion", "dolorToracico",
			"mareoODesmayo" })
	@SuppressWarnings("unchecked")
	void sinUnaDeLasDiezRespuestasEs400YNoSeMiraElTexto(String falta) throws Exception {
		Cliente cliente = con("limitaciones");
		Map<String, Object> cuerpo = cuerpoTexto("La rodilla me molesta");
		((Map<String, Object>) cuerpo.get("senales")).remove(falta);

		enviarAutenticado(TEXTO, cliente, cuerpo).andExpect(status().isBadRequest());

		verifyNoInteractions(vision);
		assertThat(contar("SELECT COUNT(*) FROM trabajo t JOIN usuario u ON u.id = t.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
	}

	@Test
	void sinSenalesEs400() throws Exception {
		enviarAutenticado(TEXTO, con("limitaciones"), Map.of("texto", "La rodilla me molesta"))
				.andExpect(status().isBadRequest());
		verifyNoInteractions(vision);
	}

	@Test
	void unaSenalEnLosBotonesBloqueaSinMandarElTextoYBorraLaTranscripcionAnterior() throws Exception {
		Cliente cliente = con("limitaciones");
		when(vision.banderas(any())).thenReturn(java.util.List.of());
		enviarAutenticado(TEXTO, cliente, cuerpoTexto("La rodilla me molesta")).andExpect(status().isAccepted());
		org.mockito.Mockito.clearInvocations(vision);

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("La rodilla me molesta", "dolorToracico"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.banderas[0].nivel").value("urgencias_hoy"))
				.andExpect(jsonPath("$.trabajo").doesNotExist());

		verifyNoInteractions(vision);
		assertThat(contar("SELECT COUNT(*) FROM trabajo t JOIN usuario u ON u.id = t.usuario_id "
				+ "WHERE u.correo = ?", cliente.correo())).isZero();
		assertThat(contar("SELECT COUNT(*) FROM bloqueo_salud b JOIN usuario u ON u.id = b.usuario_id "
				+ "WHERE u.correo = ? AND b.origen = 'banderas'", cliente.correo())).isOne();
	}

	@Test
	void unTextoLimpioNoLevantaElBloqueoSiLosBotonesMarcanUnaSenalYSiLoLevantaTodoLimpio() throws Exception {
		Cliente cliente = con("limitaciones");
		when(vision.banderas(any())).thenReturn(java.util.List.of());
		String sql = "SELECT COUNT(*) FROM bloqueo_salud b JOIN usuario u ON u.id = b.usuario_id "
				+ "WHERE u.correo = ?";

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("Todo bien", "mareoODesmayo")).andExpect(status().isOk());
		assertThat(contar(sql, cliente.correo())).isOne();

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("Todo bien")).andExpect(status().isAccepted());
		assertThat(contar(sql, cliente.correo())).isZero();
	}

	@Test
	void unTextoConBanderasBloqueaElPlanYNoEncola() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		generarPlan(cliente);
		when(vision.banderas(anyString())).thenReturn(List.of(new BanderaTexto("dolor_toracico", "urgencias_hoy",
				"Dolor en el pecho al hacer esfuerzo.")));

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("Me duele el pecho al subir escaleras"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.banderas[0].codigo").value("dolor_toracico"))
				.andExpect(jsonPath("$.trabajo").doesNotExist());

		assertThat(contar("SELECT COUNT(*) FROM bloqueo_salud b JOIN usuario u ON u.id = b.usuario_id "
				+ "WHERE u.correo = ? AND b.origen = 'texto'", cliente.correo())).isOne();
		assertThat(contar("SELECT COUNT(*) FROM trabajo t JOIN usuario u ON u.id = t.usuario_id WHERE u.correo = ?",
				cliente.correo())).isZero();
		consultar(RUTA_PLAN_ACTUAL, cliente).andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("bandera_roja_activa"));
	}

	@Test
	void unTextoSinBanderasEncolaLaTranscripcionUnaVezPorClave() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		when(vision.banderas(anyString())).thenReturn(List.of());

		String trabajo = cuerpoDe(mvc.perform(post(TEXTO).header("Authorization", cliente.cabecera())
				.header("Idempotency-Key", "clave-0001").contentType(MediaType.APPLICATION_JSON)
				.content(json.writeValueAsString(cuerpoTexto("La rodilla me molesta al bajar"))))
				.andExpect(status().isAccepted())).get("trabajo").asString();
		String otra = cuerpoDe(mvc.perform(post(TEXTO).header("Authorization", cliente.cabecera())
				.header("Idempotency-Key", "clave-0001").contentType(MediaType.APPLICATION_JSON)
				.content(json.writeValueAsString(cuerpoTexto("La rodilla me molesta al bajar"))))
				.andExpect(status().isAccepted())).get("trabajo").asString();

		assertThat(otra).isEqualTo(trabajo);
		consultar("/api/v1/trabajos/" + trabajo, cliente).andExpect(jsonPath("$.estado").value("pendiente"));
	}

	@Test
	void conElConsentimientoDelTextoAnteriorNoSeAceptaTextoLibre() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		jdbc.sql("UPDATE consentimiento c JOIN usuario u ON u.id = c.usuario_id SET c.version_texto = 'v2' "
				+ "WHERE u.correo = ? AND c.tipo = 'limitaciones'").param(cliente.correo()).update();

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("La rodilla me molesta")).andExpect(status().isForbidden());

		verifyNoInteractions(vision);
	}

	@Test
	void sinServicioElTextoLibreEs503YSinConsentimiento403() throws Exception {
		Cliente cliente = clienteConLimitaciones();
		when(vision.banderas(anyString())).thenThrow(NO_DISPONIBLE);

		enviarAutenticado(TEXTO, cliente, cuerpoTexto("algo")).andExpect(status().isServiceUnavailable());
		enviarAutenticado(TEXTO, con(), cuerpoTexto("algo")).andExpect(status().isForbidden());
		enviarAutenticado(TEXTO, cliente, cuerpoTexto("x".repeat(2001))).andExpect(status().isBadRequest());
		enviarAutenticado(TEXTO, cliente, cuerpoTexto(" ")).andExpect(status().isBadRequest());
	}
}
