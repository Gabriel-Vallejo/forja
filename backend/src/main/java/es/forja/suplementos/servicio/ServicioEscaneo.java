package es.forja.suplementos.servicio;

import java.io.InputStream;
import java.time.Duration;
import java.util.UUID;

import org.springframework.stereotype.Service;

import es.forja.comun.vision.ClienteVision;
import es.forja.comun.vision.ContratoVision.EscaneoSuplemento;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.cuenta.servicio.LimitadorIntentos;

/**
 * Escáner de la etiqueta de un suplemento (ADR 0010 §4.1 y §4.2): riesgo por ingredientes declarados, nunca «libre de
 * dopaje». Exige el consentimiento de {@code suplementos}. No guarda nada: ni la foto ni el veredicto.
 */
@Service
public class ServicioEscaneo {

	public static final int ESCANEOS_POR_VENTANA = 20;
	public static final Duration VENTANA = Duration.ofHours(1);
	static final String ACCION = "escaneo_suplemento";

	private final ServicioConsentimientos consentimientos;
	private final LimitadorIntentos limitador;
	private final ClienteVision vision;

	public ServicioEscaneo(ServicioConsentimientos consentimientos, LimitadorIntentos limitador, ClienteVision vision) {
		this.consentimientos = consentimientos;
		this.limitador = limitador;
		this.vision = vision;
	}

	public EscaneoSuplemento escanear(UUID usuario, InputStream imagen) {
		consentimientos.exigir(usuario, TipoConsentimiento.SUPLEMENTOS);
		limitador.exigirPorClave(ACCION, usuario.toString(), ESCANEOS_POR_VENTANA, VENTANA);
		return vision.escanearSuplemento(imagen);
	}
}
