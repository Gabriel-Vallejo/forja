package es.forja.entreno.proporciones.servicio;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.cifrado.Cifrador;
import es.forja.comun.vision.ClienteVision;
import es.forja.comun.vision.ContratoVision.AnalisisPose;
import es.forja.comun.vision.ContratoVision.ProporcionMedida;
import es.forja.consentimiento.modelo.ConsentimientoRevocado;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.cuenta.modelo.Usuario;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.cuenta.servicio.LimitadorIntentos;
import es.forja.entreno.proporciones.modelo.Proporcion;
import es.forja.entreno.proporciones.modelo.ProporcionesGuardadas;
import es.forja.entreno.proporciones.modelo.ProporcionesGuardadas.ProporcionGuardada;
import es.forja.entreno.proporciones.modelo.SolicitudProporciones;
import es.forja.entreno.proporciones.modelo.SolicitudProporciones.EntradaProporcion;
import es.forja.entreno.proporciones.modelo.TramoProporcion;
import es.forja.entreno.proporciones.repositorio.ProporcionesRepositorio;
import tools.jackson.databind.json.JsonMapper;

/**
 * Tramos de las proporciones corporales (ADR 0010 §4.3 y §5.4). Datos de salud: exigen el consentimiento de
 * {@code fotos_cuerpo} (y ser mayor de edad, como el resto de funciones de cuerpo), van cifrados en una sola columna y
 * revocarlo los borra. La foto no se guarda: se reenvía a {@code vision-service} y solo quedan los tramos
 * determinados. Sin transacciones: cada escritura es una sola sentencia y la llamada HTTP no puede retener una.
 */
@Service
public class ServicioProporciones {

	public static final int FOTOS_POR_VENTANA = 10;
	public static final Duration VENTANA = Duration.ofHours(1);
	static final String ACCION_FOTO = "proporciones_foto";
	private static final TipoConsentimiento CONSENTIMIENTO = TipoConsentimiento.FOTOS_CUERPO;

	private final ProporcionesRepositorio repositorio;
	private final UsuarioRepositorio usuarios;
	private final ServicioConsentimientos consentimientos;
	private final ClienteVision vision;
	private final LimitadorIntentos limitador;
	private final Cifrador cifrador;
	private final JsonMapper json;
	private final Clock reloj;

	public ServicioProporciones(ProporcionesRepositorio repositorio, UsuarioRepositorio usuarios,
			ServicioConsentimientos consentimientos, ClienteVision vision, LimitadorIntentos limitador,
			Cifrador cifrador, JsonMapper json, Clock reloj) {
		this.repositorio = repositorio;
		this.usuarios = usuarios;
		this.consentimientos = consentimientos;
		this.vision = vision;
		this.limitador = limitador;
		this.cifrador = cifrador;
		this.json = json;
		this.reloj = reloj;
	}

	public ProporcionesGuardadas obtener(UUID usuario) {
		return leer(exigir(usuario), usuario);
	}

	/**
	 * Entrada manual: reemplaza todos los tramos. Nombre y tramo, de la lista cerrada; sin repetir proporción. Fémur/torso
	 * ya no decide nada (INV-13): lo que llegue se ignora y el que hubiera se queda como estaba.
	 */
	public ProporcionesGuardadas guardarManual(UUID usuario, SolicitudProporciones solicitud) {
		long usuarioId = exigir(usuario);
		Map<Proporcion, ProporcionGuardada> nuevas = new EnumMap<>(Proporcion.class);
		for (EntradaProporcion e : solicitud.proporciones()) {
			Proporcion p = Proporcion.desdeCodigo(e.nombre())
					.orElseThrow(() -> ErrorNegocio.datosNoValidos("Hay una proporción que no existe."));
			TramoProporcion t = TramoProporcion.desdeCodigo(e.tramo())
					.orElseThrow(() -> ErrorNegocio.datosNoValidos("El tramo es corto, medio o largo."));
			if (nuevas.put(p, new ProporcionGuardada(p.codigo(), t.codigo(), ProporcionGuardada.MANUAL)) != null) {
				throw ErrorNegocio.datosNoValidos("Hay una proporción repetida.");
			}
		}
		nuevas.remove(Proporcion.FEMUR_TORSO);
		leer(usuarioId, usuario).proporciones().stream()
				.filter(g -> Proporcion.FEMUR_TORSO.codigo().equals(g.nombre()))
				.forEach(g -> nuevas.put(Proporcion.FEMUR_TORSO, g));
		return escribir(usuarioId, usuario, new ProporcionesGuardadas(List.copyOf(nuevas.values())));
	}

	public void borrar(UUID usuario) {
		repositorio.borrar(exigir(usuario));
	}

	/**
	 * Analiza la foto y guarda solo los tramos determinados, encima de los que había de esas proporciones. Devuelve la
	 * respuesta de pose ya validada, sin fémur/torso. La imagen solo vive en memoria durante la llamada.
	 */
	public AnalisisPose analizarFoto(UUID usuario, InputStream imagen) {
		long usuarioId = exigir(usuario);
		limitador.exigirPorClave(ACCION_FOTO, usuario.toString(), FOTOS_POR_VENTANA, VENTANA);
		AnalisisPose analisis = vision.analizarPose(imagen);
		Map<Proporcion, ProporcionGuardada> todas = new EnumMap<>(Proporcion.class);
		leer(usuarioId, usuario).proporciones()
				.forEach(g -> Proporcion.desdeCodigo(g.nombre()).ifPresent(p -> todas.put(p, g)));
		// Fémur/torso ya no decide nada (INV-13): ni se guarda ni se devuelve.
		List<ProporcionMedida> utiles = analisis.proporciones().stream()
				.filter(m -> !Proporcion.FEMUR_TORSO.codigo().equals(m.nombre())).toList();
		boolean cambia = false;
		for (ProporcionMedida m : utiles) {
			if (!ProporcionMedida.INDETERMINADO.equals(m.tramo())) {
				Proporcion p = Proporcion.desdeCodigo(m.nombre()).orElseThrow();
				todas.put(p, new ProporcionGuardada(p.codigo(), m.tramo(), ProporcionGuardada.FOTO));
				cambia = true;
			}
		}
		if (cambia) {
			escribir(usuarioId, usuario, new ProporcionesGuardadas(List.copyOf(todas.values())));
		}
		return new AnalisisPose(analisis.versionModelo(), utiles);
	}

	/** Los tramos para el generador; vacío sin el consentimiento (o siendo menor), sin fallar. */
	public Map<Proporcion, TramoProporcion> paraLaRutina(UUID usuario) {
		Usuario u = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida."));
		if (!u.mayorDeEdad() || !consentimientos.tiene(usuario, CONSENTIMIENTO)) {
			return Map.of();
		}
		Map<Proporcion, TramoProporcion> tramos = new EnumMap<>(Proporcion.class);
		leer(u.id(), usuario).proporciones().forEach(g -> Proporcion.desdeCodigo(g.nombre())
				.ifPresent(p -> TramoProporcion.desdeCodigo(g.tramo()).ifPresent(t -> tramos.put(p, t))));
		return Map.copyOf(tramos);
	}

	/** Revocar el consentimiento de fotos del cuerpo borra los tramos, en la misma transacción. */
	@EventListener
	public void alRevocarUnConsentimiento(ConsentimientoRevocado revocado) {
		if (revocado.tipo() == CONSENTIMIENTO) {
			repositorio.borrar(revocado.usuarioId());
		}
	}

	private long exigir(UUID usuario) {
		long usuarioId = consentimientos.exigir(usuario, CONSENTIMIENTO);
		boolean mayor = usuarios.porUuid(usuario).map(Usuario::mayorDeEdad).orElse(false);
		if (!mayor) {
			throw ErrorNegocio.prohibido("Las funciones del cuerpo son solo para mayores de edad.");
		}
		return usuarioId;
	}

	private ProporcionesGuardadas leer(long usuarioId, UUID usuario) {
		return repositorio.buscar(usuarioId).map(cifrado -> {
			byte[] claro = cifrador.descifrar(ProporcionesRepositorio.TABLA, ProporcionesRepositorio.COLUMNA_DATOS,
					usuario, cifrado);
			return json.readValue(new String(claro, StandardCharsets.UTF_8), ProporcionesGuardadas.class);
		}).orElse(ProporcionesGuardadas.NINGUNA);
	}

	private ProporcionesGuardadas escribir(long usuarioId, UUID usuario, ProporcionesGuardadas guardadas) {
		List<ProporcionGuardada> ordenadas = new ArrayList<>(guardadas.proporciones());
		ordenadas.sort(java.util.Comparator.comparing(ProporcionGuardada::nombre));
		ProporcionesGuardadas finales = new ProporcionesGuardadas(ordenadas);
		byte[] claro = json.writeValueAsString(finales).getBytes(StandardCharsets.UTF_8);
		if (!repositorio.guardar(usuarioId, cifrador.cifrar(ProporcionesRepositorio.TABLA,
				ProporcionesRepositorio.COLUMNA_DATOS, usuario, claro), reloj.instant())) {
			throw ErrorNegocio.prohibido("Falta el consentimiento de " + CONSENTIMIENTO.codigo() + ".");
		}
		return finales;
	}
}
