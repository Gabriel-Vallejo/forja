package es.forja.comun.vision;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.api.LimiteCuerpoFiltro;
import tools.jackson.databind.json.JsonMapper;

/** Cliente de vision-service contra un servidor HTTP falso: falla cerrado y no reenvía nada que no sea del contrato. */
class ClienteVisionTest {

	private static final String TOKEN = "token-de-vision-de-prueba";
	private static final String POSE = """
			{"versionModelo":"pose-1","proporciones":[{"nombre":"femur_torso","tramo":"largo","confianza":"media"},
			{"nombre":"humero_antebrazo","tramo":"indeterminado","confianza":"baja"}]}""";
	private static final JsonMapper JSON = JsonMapper.builder().build();

	private HttpServer servidor;
	private final AtomicReference<String> autorizacion = new AtomicReference<>();
	private volatile int estado;
	private volatile String cuerpo;
	private volatile long esperaMs;
	private volatile CountDownLatch dentro = new CountDownLatch(0);
	private volatile CountDownLatch soltar = new CountDownLatch(0);

	@BeforeEach
	void arrancar() throws IOException {
		servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
		servidor.setExecutor(java.util.concurrent.Executors.newCachedThreadPool());
		servidor.createContext("/", this::responder);
		servidor.start();
		estado = 200;
		cuerpo = POSE;
	}

	@AfterEach
	void parar() {
		soltar.countDown();
		servidor.stop(0);
	}

	private void responder(HttpExchange intercambio) throws IOException {
		autorizacion.set(intercambio.getRequestHeaders().getFirst("Authorization"));
		intercambio.getRequestBody().readAllBytes();
		dentro.countDown();
		try {
			soltar.await(5, TimeUnit.SECONDS);
			Thread.sleep(esperaMs);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		}
		byte[] bytes = cuerpo.getBytes(StandardCharsets.UTF_8);
		if (estado == 302) {
			intercambio.getResponseHeaders().add("Location", "http://127.0.0.1:1/otro");
		}
		intercambio.sendResponseHeaders(estado, bytes.length == 0 ? -1 : bytes.length);
		intercambio.getResponseBody().write(bytes);
		intercambio.close();
	}

	private ClienteVision cliente(String url, int concurrencia, Duration respuesta) {
		return new ClienteVision(new PropiedadesVision(url, TOKEN, concurrencia, Duration.ofSeconds(2), respuesta),
				JSON);
	}

	private ClienteVision cliente() {
		return cliente("http://127.0.0.1:" + servidor.getAddress().getPort(), 2, Duration.ofSeconds(5));
	}

	private static InputStream imagen() {
		return new ByteArrayInputStream(new byte[] { 1, 2, 3 });
	}

	private static void falla(Runnable llamada, HttpStatus estadoEsperado, String codigo) {
		assertThatThrownBy(llamada::run).isInstanceOfSatisfying(ErrorNegocio.class, e -> {
			assertThat(e.estado()).isEqualTo(estadoEsperado);
			assertThat(e.codigo()).isEqualTo(codigo);
		});
	}

	@Test
	void devuelveLaPoseValidadaYMandaElToken() {
		var pose = cliente().analizarPose(imagen());

		assertThat(pose.proporciones()).hasSize(2);
		assertThat(autorizacion.get()).isEqualTo("Bearer " + TOKEN);
	}

	@Test
	void sinUrlCaidoOFueraDeTiempoEs503() {
		falla(() -> cliente("", 2, Duration.ofSeconds(5)).analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
		falla(() -> cliente("http://127.0.0.1:1", 2, Duration.ofSeconds(5)).banderas("hola"),
				HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
		esperaMs = 1500;
		falla(() -> cliente("http://127.0.0.1:" + servidor.getAddress().getPort(), 2, Duration.ofMillis(300))
				.analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
	}

	@Test
	void noSigueRedirecciones() {
		estado = 302;
		cuerpo = "";

		falla(() -> cliente().analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
	}

	@Test
	void un422DeLaListaPasaConMensajePropioYUnoDesconocidoEs503() {
		estado = 422;
		cuerpo = "{\"codigo\":\"imagen_borrosa\",\"detail\":\"texto arbitrario del servicio\"}";

		assertThatThrownBy(() -> cliente().analizarPose(imagen())).isInstanceOfSatisfying(ErrorNegocio.class, e -> {
			assertThat(e.estado()).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
			assertThat(e.codigo()).isEqualTo("imagen_borrosa");
			assertThat(e.getMessage()).doesNotContain("arbitrario");
		});
		cuerpo = "{\"codigo\":\"otra_cosa\"}";
		falla(() -> cliente().analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
		// En el escáner no hay rechazos 422 en el contrato.
		cuerpo = "{\"codigo\":\"imagen_borrosa\"}";
		falla(() -> cliente().escanearSuplemento(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
	}

	@Test
	void cuatrocientosYCuatrocientosTreceTienenSuCodigo() {
		estado = 400;
		cuerpo = "{}";
		falla(() -> cliente().analizarPose(imagen()), HttpStatus.BAD_REQUEST, ClienteVision.IMAGEN_NO_VALIDA);
		estado = 413;
		falla(() -> cliente().analizarPose(imagen()), HttpStatus.CONTENT_TOO_LARGE,
				ClienteVision.IMAGEN_DEMASIADO_GRANDE);
	}

	@Test
	void unaRespuestaFueraDeContratoEs503() {
		cuerpo = "{\"versionModelo\":\"pose-1\",\"proporciones\":[{\"nombre\":\"femur_torso\",\"tramo\":\"largo\","
				+ "\"confianza\":\"alta\"}]}";
		falla(() -> cliente().analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
		cuerpo = "no es json";
		falla(() -> cliente().analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
		cuerpo = "{\"banderas\":[{\"codigo\":\"dolor_toracico\",\"nivel\":\"grave\",\"motivo\":\"x\"}]}";
		falla(() -> cliente().banderas("hola"), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
	}

	@Test
	void unEscaneoSinHallazgosConHallazgosOQueDiceLibreDeDopajeEs503() {
		String base = """
				{"veredicto":"%s","lecturaIncompleta":false,"confianzaOcr":0.9,"versionOcr":"rapidocr-3.10.0",
				"versionLista":"boe-2026","listaCaducada":false,"coberturaAlertas":{"fuentes":["AESAN"],"alertas":3,"fechaCorte":"2026-11-01",
				"completa":false},"hallazgos":[%s],"sellos":[],"aviso":"%s"}""";
		String hallazgo = """
				{"sustancia":"sibutramina","categoria":"S0","ambito":"siempre","coincidencia":"aproximada",
				"textoLeido":"sibutramna","url":null}""";
		cuerpo = base.formatted("PRECAUCION", hallazgo, "Riesgo por ingredientes declarados.");
		assertThat(cliente().escanearSuplemento(imagen()).hallazgos()).hasSize(1);
		cuerpo = base.formatted("SIN_HALLAZGOS_EN_LISTA", hallazgo, "Riesgo por ingredientes declarados.");
		falla(() -> cliente().escanearSuplemento(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
		cuerpo = base.formatted("NO_LEGIBLE", hallazgo, "Riesgo por ingredientes declarados.");
		falla(() -> cliente().escanearSuplemento(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
		cuerpo = base.replace("\"sellos\":[]", "\"sellos\":[\"nsf_sport\",\"nsf_sport\"]").formatted("PRECAUCION",
				hallazgo, "Riesgo por ingredientes declarados.");
		falla(() -> cliente().escanearSuplemento(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
		cuerpo = base.formatted("SIN_HALLAZGOS_EN_LISTA", "", "Libre de dopaje.");
		falla(() -> cliente().escanearSuplemento(imagen()), HttpStatus.SERVICE_UNAVAILABLE,
				ClienteVision.NO_DISPONIBLE);
	}

	@Test
	void unaImagenVaciaODemasiadoGrandeNoSeEnvia() {
		falla(() -> cliente().analizarPose(new ByteArrayInputStream(new byte[0])), HttpStatus.BAD_REQUEST,
				ClienteVision.IMAGEN_NO_VALIDA);
		falla(() -> cliente().analizarPose(new ByteArrayInputStream(new byte[LimiteCuerpoFiltro.MAXIMO_BYTES_IMAGEN
				+ 1])), HttpStatus.CONTENT_TOO_LARGE, ClienteVision.IMAGEN_DEMASIADO_GRANDE);
		assertThat(autorizacion.get()).isNull();
	}

	@Test
	void conTodosLosHuecosOcupadosLaSiguienteImagenEs503() throws Exception {
		dentro = new CountDownLatch(1);
		soltar = new CountDownLatch(1);
		ClienteVision cliente = cliente("http://127.0.0.1:" + servidor.getAddress().getPort(), 1,
				Duration.ofSeconds(10));
		Thread primera = new Thread(() -> cliente.analizarPose(imagen()));
		primera.start();
		assertThat(dentro.await(5, TimeUnit.SECONDS)).isTrue();

		falla(() -> cliente.analizarPose(imagen()), HttpStatus.SERVICE_UNAVAILABLE, ClienteVision.NO_DISPONIBLE);
		soltar.countDown();
		primera.join(5000);
	}

	@Test
	void httpSoloValeEnLocalOEnLaRedDelCompose() {
		assertThatThrownBy(() -> new PropiedadesVision("http://vision.midominio.es:8000", TOKEN, null, null, null))
				.isInstanceOf(IllegalArgumentException.class).hasMessageContaining("https");
		new PropiedadesVision("http://vision:8000", TOKEN, null, null, null);
		new PropiedadesVision("http://127.0.0.1:8090", TOKEN, null, null, null);
		new PropiedadesVision("http://localhost:8090", TOKEN, null, null, null);
		new PropiedadesVision("https://vision.midominio.es", TOKEN, null, null, null);
	}

	@Test
	void conUrlPeroSinTokenNoEstaConfigurado() {
		assertThat(new PropiedadesVision("http://vision:8000", "", null, null, null).configurado()).isFalse();
		assertThat(new PropiedadesVision("http://vision:8000", TOKEN, null, null, null).configurado()).isTrue();
	}

	@Test
	void unaUrlQueNoEsHttpNoArranca() {
		assertThatThrownBy(() -> new PropiedadesVision("file:///etc/passwd", "", null, null, null))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
