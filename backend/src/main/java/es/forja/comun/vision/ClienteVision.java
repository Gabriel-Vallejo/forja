package es.forja.comun.vision;

import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.api.LimiteCuerpoFiltro;
import es.forja.comun.vision.ContratoVision.AnalisisPose;
import es.forja.comun.vision.ContratoVision.BanderaTexto;
import es.forja.comun.vision.ContratoVision.CuerpoError;
import es.forja.comun.vision.ContratoVision.EscaneoSuplemento;
import es.forja.comun.vision.ContratoVision.RespuestaBanderasVision;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Cliente de {@code vision-service} (ADR 0010 §4 y §5.1) con el {@code HttpClient} del JDK: conexión 2 s, respuesta
 * 30 s, sin seguir redirecciones. Caído, lento, sin configurar o con una respuesta que no cumple el contrato, la ruta
 * responde 503 {@code vision_no_disponible}. Los 422 de pose pasan con su código de la lista cerrada y un mensaje
 * propio: nunca se reenvía el cuerpo que llegó. Ni las imágenes ni el texto ni las respuestas se escriben en el log.
 *
 * <p>Quien lo llama no puede tener una transacción de base de datos abierta: la llamada puede tardar 30 s.
 */
@Component
@EnableConfigurationProperties(PropiedadesVision.class)
public class ClienteVision {

	public static final String NO_DISPONIBLE = "vision_no_disponible";
	public static final String IMAGEN_NO_VALIDA = "imagen_no_valida";
	public static final String IMAGEN_DEMASIADO_GRANDE = "imagen_demasiado_grande";
	/** Espera máxima por un hueco para reenviar una imagen; después, 503. */
	static final long SEGUNDOS_ESPERA_HUECO = 2;
	/** Ninguna respuesta legítima de vision-service se acerca a esto. */
	static final int MAXIMO_RESPUESTA = 1024 * 1024;

	/** Rechazos previos de la foto (ADR 0010 §4.3), cada uno con un mensaje que dice qué hacer. */
	static final Map<String, String> RECHAZOS_POSE = Map.of(
			"imagen_borrosa", "La foto ha salido movida: apoya el móvil y repítela.",
			"iluminacion_baja", "Hay poca luz: busca un sitio más iluminado.",
			"iluminacion_alta", "Hay demasiada luz o un contraluz: ponte de espaldas a la ventana.",
			"contraste_bajo", "No se distingue bien el cuerpo del fondo: ponte delante de una pared lisa.",
			"pose_no_detectada", "No te encontramos en la foto: sal entero y de frente.",
			"persona_multiple", "Sale más de una persona: haz la foto con solo una.",
			"cuerpo_incompleto", "Tienen que verse de la cabeza a los tobillos, sin pegarte al borde.",
			"postura_no_neutra", "Ponte recto, con las piernas estiradas y los hombros a la misma altura.",
			"perspectiva_alta", "La cámara está torcida: ponla a la altura de la cadera y de frente.");

	private static final Logger LOG = LoggerFactory.getLogger(ClienteVision.class);
	private static final String MENSAJE_NO_DISPONIBLE = "El análisis no está disponible ahora mismo. Prueba más tarde.";

	private final PropiedadesVision propiedades;
	private final RestClient cliente;
	private final Semaphore huecos;
	private final JsonMapper json;

	public ClienteVision(PropiedadesVision propiedades, JsonMapper json) {
		this.propiedades = propiedades;
		this.json = json;
		this.huecos = new Semaphore(propiedades.concurrencia());
		HttpClient http = HttpClient.newBuilder().connectTimeout(propiedades.conexion())
				.followRedirects(HttpClient.Redirect.NEVER).build();
		JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(http);
		fabrica.setReadTimeout(propiedades.respuesta());
		this.cliente = RestClient.builder().requestFactory(fabrica).build();
	}

	/** Pose y calidad de la foto. 422 con el código del rechazo; 400, 413 o 503 como el resto. */
	public AnalisisPose analizarPose(InputStream imagen) {
		return conHueco(() -> enviar("/v1/pose/analizar", MediaType.APPLICATION_OCTET_STREAM, leer(imagen),
				AnalisisPose.class, AnalisisPose::valido, RECHAZOS_POSE));
	}

	/** OCR y emparejamiento de la etiqueta de un suplemento, sin LLM. */
	public EscaneoSuplemento escanearSuplemento(InputStream imagen) {
		return conHueco(() -> enviar("/v1/suplementos/escanear", MediaType.APPLICATION_OCTET_STREAM, leer(imagen),
				EscaneoSuplemento.class, EscaneoSuplemento::valido, Map.of()));
	}

	/** Banderas rojas de un texto libre, por reglas. Sin servicio no hay texto libre (falla cerrado). */
	public List<BanderaTexto> banderas(String texto) {
		comprobarConfigurado();
		byte[] cuerpo = json.writeValueAsBytes(Map.of("texto", texto));
		return enviar("/v1/limitaciones/banderas", MediaType.APPLICATION_JSON, cuerpo, RespuestaBanderasVision.class,
				RespuestaBanderasVision::valida, Map.of()).banderas();
	}

	private interface Llamada<T> {
		T hacer();
	}

	/** Como mucho {@code concurrencia} imágenes a la vez en memoria; el hueco se coge antes de leer el cuerpo. */
	private <T> T conHueco(Llamada<T> llamada) {
		comprobarConfigurado();
		boolean cogido;
		try {
			cogido = huecos.tryAcquire(SEGUNDOS_ESPERA_HUECO, TimeUnit.SECONDS);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			throw noDisponible();
		}
		if (!cogido) {
			throw noDisponible();
		}
		try {
			return llamada.hacer();
		} finally {
			huecos.release();
		}
	}

	private void comprobarConfigurado() {
		if (!propiedades.configurado()) {
			throw noDisponible();
		}
	}

	/** Lee como mucho el tope de imagen; el filtro de tamaño ya corta antes, esto es la segunda barrera. */
	private static byte[] leer(InputStream imagen) {
		byte[] bytes;
		try {
			bytes = imagen.readNBytes(LimiteCuerpoFiltro.MAXIMO_BYTES_IMAGEN + 1);
		} catch (IOException e) {
			throw demasiadoGrande();
		}
		if (bytes.length > LimiteCuerpoFiltro.MAXIMO_BYTES_IMAGEN) {
			throw demasiadoGrande();
		}
		if (bytes.length == 0) {
			throw ErrorNegocio.conCodigo(HttpStatus.BAD_REQUEST, "Falta la imagen.", IMAGEN_NO_VALIDA);
		}
		return bytes;
	}

	private <T> T enviar(String ruta, MediaType tipo, byte[] cuerpo, Class<T> clase, Predicate<T> valida,
			Map<String, String> rechazos) {
		Respuesta respuesta;
		try {
			respuesta = cliente.post().uri(propiedades.url() + ruta)
					.header(HttpHeaders.AUTHORIZATION, "Bearer " + propiedades.token()).contentType(tipo)
					.accept(MediaType.APPLICATION_JSON).body(cuerpo)
					.exchange((peticion, r) -> new Respuesta(r.getStatusCode().value(),
							r.getBody().readNBytes(MAXIMO_RESPUESTA + 1)), true);
		} catch (RestClientException e) {
			LOG.warn("vision-service no responde ({}): {}", ruta, e.getClass().getSimpleName());
			throw noDisponible();
		}
		return interpretar(ruta, respuesta, clase, valida, rechazos);
	}

	private record Respuesta(int estado, byte[] cuerpo) {
	}

	private <T> T interpretar(String ruta, Respuesta r, Class<T> clase, Predicate<T> valida,
			Map<String, String> rechazos) {
		if (r.cuerpo().length > MAXIMO_RESPUESTA) {
			throw contratoRoto(ruta, r.estado());
		}
		HttpStatus estado = HttpStatus.resolve(r.estado());
		if (estado == HttpStatus.OK) {
			return leerJson(r.cuerpo(), clase).filter(valida).orElseThrow(() -> contratoRoto(ruta, r.estado()));
		}
		if (estado == HttpStatus.UNPROCESSABLE_CONTENT) {
			String codigo = leerJson(r.cuerpo(), CuerpoError.class).map(CuerpoError::codigo).orElse(null);
			if (codigo != null && rechazos.containsKey(codigo)) {
				throw ErrorNegocio.conCodigo(HttpStatus.UNPROCESSABLE_CONTENT, rechazos.get(codigo), codigo);
			}
		}
		if (estado == HttpStatus.BAD_REQUEST) {
			throw ErrorNegocio.conCodigo(HttpStatus.BAD_REQUEST, "No se puede leer la imagen: manda una foto en JPEG o PNG.",
					IMAGEN_NO_VALIDA);
		}
		if (estado == HttpStatus.CONTENT_TOO_LARGE) {
			throw demasiadoGrande();
		}
		throw contratoRoto(ruta, r.estado());
	}

	private <T> Optional<T> leerJson(byte[] cuerpo, Class<T> clase) {
		try {
			return Optional.ofNullable(json.readValue(cuerpo, clase));
		} catch (JacksonException e) {
			return Optional.empty();
		}
	}

	private static ErrorNegocio contratoRoto(String ruta, int estado) {
		// Solo la ruta y el estado: el cuerpo puede llevar datos de salud.
		LOG.warn("vision-service respondió fuera de contrato ({}): estado {}", ruta, estado);
		return noDisponible();
	}

	private static ErrorNegocio noDisponible() {
		return ErrorNegocio.noDisponible(MENSAJE_NO_DISPONIBLE, NO_DISPONIBLE);
	}

	private static ErrorNegocio demasiadoGrande() {
		return ErrorNegocio.conCodigo(HttpStatus.CONTENT_TOO_LARGE, "La imagen pasa de 8 MiB: hazla con menos resolución.",
				IMAGEN_DEMASIADO_GRANDE);
	}
}
