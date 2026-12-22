package es.forja.restricciones.servicio;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.vision.ClienteVision;
import es.forja.comun.vision.ContratoVision.BanderaTexto;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.cuenta.servicio.LimitadorIntentos;
import es.forja.restricciones.banderas.BanderaRoja;
import es.forja.restricciones.banderas.BanderasRojas;
import es.forja.restricciones.banderas.RespuestasGuiadas;
import es.forja.restricciones.bloqueo.NivelBloqueo;
import es.forja.restricciones.bloqueo.OrigenBloqueo;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.trabajos.modelo.Cargas.CargaTranscripcion;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.servicio.ServicioTrabajos;

/**
 * Limitaciones contadas en texto libre (ADR 0010 §4): primero las diez señales de alarma contestadas con botones ({@link BanderasRojas}), después las
 * banderas rojas del texto, por reglas, en {@code vision-service}.
 * Con alguna, se guarda el bloqueo (origen {@code texto}) y no se encola nada. Sin ninguna, se levanta el bloqueo de
 * texto anterior (cada origen gestiona el suyo, como los cuestionarios) y se encola la transcripción para el LLM, que
 * solo propone: el usuario confirma. Sin {@code vision-service}, 503 (falla cerrado). El texto no va al log.
 * <p>
 * Desactivado por defecto ({@code forja.texto-libre.activo}), aunque haya {@code vision-service}: hasta que las
 * banderas mejoren, superen el lote ciego y las revise un profesional sanitario (decisión de Gabriel, 2026-12-22).
 */
@Service
public class ServicioTextoLibre {

	public static final int TEXTOS_POR_VENTANA = 20;
	public static final Duration VENTANA = Duration.ofHours(1);
	static final String ACCION = "limitaciones_texto";
	static final String PREFIJO_CLAVE = "texto:";

	/** @param trabajo el de la transcripción; nulo si hubo banderas */
	public record Resultado(List<BanderaTexto> banderas, @Nullable UUID trabajo) {

		public Resultado {
			banderas = List.copyOf(banderas);
		}
	}

	private final ServicioConsentimientos consentimientos;
	private final LimitadorIntentos limitador;
	private final ClienteVision vision;
	private final ServicioBloqueo bloqueo;
	private final ServicioTrabajos trabajos;
	private final boolean activo;
	private final BanderasRojas reglas = new BanderasRojas();

	public ServicioTextoLibre(ServicioConsentimientos consentimientos, LimitadorIntentos limitador,
			ClienteVision vision, ServicioBloqueo bloqueo, ServicioTrabajos trabajos,
			@Value("${forja.texto-libre.activo:false}") boolean activo) {
		this.activo = activo;
		this.consentimientos = consentimientos;
		this.limitador = limitador;
		this.vision = vision;
		this.bloqueo = bloqueo;
		this.trabajos = trabajos;
	}

	/** @param clave de idempotencia que manda la app, o nula */
	public Resultado evaluar(UUID usuario, String texto, RespuestasGuiadas senales, @Nullable String clave) {
		long usuarioId = consentimientos.exigirVigente(usuario, TipoConsentimiento.LIMITACIONES);
		limitador.exigirPorClave(ACCION, usuario.toString(), TEXTOS_POR_VENTANA, VENTANA);
		if (!activo) {
			throw ErrorNegocio.noDisponible("«Cuéntame» está desactivado.", "vision_no_disponible");
		}
		// Primero los botones: con una señal, el texto no sale del backend (INV-26).
		List<BanderaRoja> marcadas = reglas.evaluar(senales);
		if (!marcadas.isEmpty()) {
			return bloquear(usuarioId, OrigenBloqueo.BANDERAS, comoTexto(marcadas));
		}
		// El texto solo puede añadir un bloqueo: no encontrar nada en él no significa nada.
		List<BanderaTexto> banderas = vision.banderas(texto);
		if (!banderas.isEmpty()) {
			return bloquear(usuarioId, OrigenBloqueo.TEXTO, banderas);
		}
		UUID trabajo = trabajos.crear(usuarioId, TipoTrabajo.TRANSCRIBIR_LIMITACIONES, new CargaTranscripcion(texto),
				clave == null ? null : claveDe(clave, texto));
		// Los bloqueos anteriores se levantan solo con el texto nuevo ya encolado: un 429 no puede quitarlos.
		bloqueo.registrar(usuarioId, OrigenBloqueo.BANDERAS, null);
		bloqueo.registrar(usuarioId, OrigenBloqueo.TEXTO, null);
		return new Resultado(List.of(), trabajo);
	}

	/** Guarda el bloqueo y borra las transcripciones anteriores, para que no queden propuestas viejas a mano. */
	private Resultado bloquear(long usuarioId, OrigenBloqueo origen, List<BanderaTexto> banderas) {
		bloqueo.registrar(usuarioId, origen,
				banderas.stream().map(ServicioTextoLibre::nivel).max(Enum::compareTo).orElseThrow());
		trabajos.borrarTranscripciones(usuarioId);
		return new Resultado(banderas, null);
	}

	private static List<BanderaTexto> comoTexto(List<BanderaRoja> banderas) {
		return java.util.stream.IntStream.range(0, banderas.size())
				.mapToObj(i -> new BanderaTexto("senales_" + i,
						banderas.get(i).nivel().name().toLowerCase(java.util.Locale.ROOT), banderas.get(i).motivo()))
				.toList();
	}

	/** Con la clave sola, reutilizarla con otro texto devolvía la transcripción del viejo; el hash lo separa. */
	static String claveDe(String clave, String texto) {
		try {
			byte[] hash = java.security.MessageDigest.getInstance("SHA-256")
					.digest((clave + "\0" + texto).getBytes(java.nio.charset.StandardCharsets.UTF_8));
			return PREFIJO_CLAVE + java.util.HexFormat.of().formatHex(hash);
		} catch (java.security.NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 siempre existe en la JVM", e);
		}
	}

	private static NivelBloqueo nivel(BanderaTexto b) {
		return BanderaTexto.URGENCIAS_HOY.equals(b.nivel()) ? NivelBloqueo.URGENCIAS_HOY
				: NivelBloqueo.PROFESIONAL_EN_DIAS;
	}
}
