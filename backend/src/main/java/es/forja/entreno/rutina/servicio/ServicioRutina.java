package es.forja.entreno.rutina.servicio;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.cuenta.servicio.LimitadorIntentos;
import es.forja.entreno.movilidad.servicio.ServicioMovilidad;
import es.forja.entreno.proporciones.servicio.ServicioProporciones;
import es.forja.entreno.rutina.modelo.CatalogoRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.modelo.OpcionTipo;
import es.forja.entreno.rutina.modelo.TipoRutina;
import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.Preferencias;
import es.forja.entreno.rutina.modelo.SolicitudRutina;
import es.forja.entreno.rutina.repositorio.CatalogoRutinaRepositorio;
import es.forja.entreno.rutina.repositorio.CatalogoRutinaRepositorio.FichaCurado;
import es.forja.entreno.rutina.solver.GeneradorRutina;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.servicio.ServicioEfecto;
import es.forja.restricciones.servicio.ServicioRestricciones;

/**
 * Genera la rutina del usuario autenticado. No guarda nada: de guardarla como versión se encarga {@code ServicioPlan} (ADR 0008). Las restricciones
 * solo entran si el usuario tiene el consentimiento de limitaciones, y los tests de movilidad si tiene el de medidas de
 * salud (ADR 0004); las proporciones, si tiene el de fotos del cuerpo (ADR 0010 §2).
 */
@Service
public class ServicioRutina {

	static final String ACCION_GENERAR = "generar_rutina";

	private final ServicioEfecto efecto;
	private final ServicioRestricciones restricciones;
	private final CatalogoRutinaRepositorio repositorio;
	private final LimitadorIntentos limitador;
	private final GeneradorRutina generador;
	private final ServicioBloqueo bloqueo;
	private final ServicioMovilidad movilidad;
	private final ServicioProporciones proporciones;

	// shortcut: como el catálogo de ServicioEfecto, solo cambia al arrancar (Flyway); si se edita en caliente, invalidar aquí.
	private volatile CatalogoRutina catalogo;
	private volatile Set<String> materiales;

	public ServicioRutina(ServicioEfecto efecto, ServicioRestricciones restricciones,
			CatalogoRutinaRepositorio repositorio, LimitadorIntentos limitador, GeneradorRutina generador,
			ServicioBloqueo bloqueo, ServicioMovilidad movilidad, ServicioProporciones proporciones) {
		this.efecto = efecto;
		this.restricciones = restricciones;
		this.repositorio = repositorio;
		this.limitador = limitador;
		this.generador = generador;
		this.bloqueo = bloqueo;
		this.movilidad = movilidad;
		this.proporciones = proporciones;
	}

	/**
	 * Con bandera roja o cribado urgente activos no se genera (409, sin gastar intento); si no, resolver cuesta CPU y
	 * gasta uno. Las preferencias de los ajustes del plan van aparte porque las guarda {@code ServicioAjustes}.
	 */
	public PlanRutina generar(UUID usuario, SolicitudRutina solicitud, Preferencias preferencias) {
		bloqueo.exigirSinBloqueo(usuario);
		limitador.exigirPorClave(ACCION_GENERAR, usuario.toString());
		CatalogoRutina cargado = catalogo();
		validarCodigos(solicitud, cargado);
		List<Restriccion> suyas = restricciones.paraLaRutina(usuario);
		return generador.generar(cargado, solicitud.aEntrada(suyas, movilidad.paraLaRutina(usuario),
				preferencias).conProporciones(proporciones.paraLaRutina(usuario)),
				solicitud.tipo() == null ? preferencias.tipoAnterior() : TipoRutina.AUTO);
	}

	/** Los tipos de rutina y si cada uno cabe con esos días, ese material y tus limitaciones. No gasta intento. */
	public List<OpcionTipo> tipos(UUID usuario, int dias, int minutos, List<String> material,
			Preferencias preferencias) {
		bloqueo.exigirSinBloqueo(usuario);
		SolicitudRutina solicitud = new SolicitudRutina(dias, minutos, material, List.of(),
				List.of(), null);
		CatalogoRutina cargado = catalogo();
		validarCodigos(solicitud, cargado);
		EntradaRutina entrada = solicitud.aEntrada(restricciones.paraLaRutina(usuario),
				movilidad.paraLaRutina(usuario), preferencias);
		return Arrays.stream(TipoRutina.values()).map(t -> OpcionTipo.de(t, dias,
				generador.porQueNoCabe(cargado, entrada.conTipo(t)).orElse(null))).toList();
	}

	/** Los curados del catálogo, con lo que mira el filtro y lo que necesita el modelo. */
	public CatalogoRutina catalogo() {
		CatalogoRutina cargado = catalogo;
		if (cargado == null) {
			Map<String, FichaCurado> fichas = repositorio.curados();
			List<EjercicioRutina> ejercicios = efecto.catalogo().stream()
					.filter(c -> fichas.containsKey(c.idExterno())).map(c -> {
						FichaCurado f = fichas.get(c.idExterno());
						return new EjercicioRutina(c, f.aptoFuerza(), f.compuesto(), f.posicionEstirada(),
								f.nombreMaterial(), f.musculos(), f.unilateral());
					}).toList();
			cargado = new CatalogoRutina(ejercicios, repositorio.nombresMusculo());
			catalogo = cargado;
		}
		return cargado;
	}

	private void validarCodigos(SolicitudRutina solicitud, CatalogoRutina cargado) {
		Set<String> conocidos = materiales;
		if (conocidos == null) {
			conocidos = repositorio.codigosMaterial();
			materiales = conocidos;
		}
		if (!conocidos.containsAll(solicitud.material())) {
			throw ErrorNegocio.datosNoValidos("Hay material que no existe.");
		}
		if (solicitud.prioritarios() != null
				&& !cargado.nombresMusculo().keySet().containsAll(solicitud.prioritarios())) {
			throw ErrorNegocio.datosNoValidos("Hay músculos prioritarios que no existen.");
		}
	}
}
