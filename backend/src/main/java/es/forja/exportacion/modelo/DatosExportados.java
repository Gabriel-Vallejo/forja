package es.forja.exportacion.modelo;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.jspecify.annotations.Nullable;
import es.forja.cuenta.modelo.AjustesApp;
import es.forja.cuenta.servicio.ServicioCuenta.DatosCuenta;
import es.forja.dieta.modelo.ProductoGuardado;
import es.forja.entreno.movilidad.modelo.Movilidad;
import es.forja.entreno.perfil.modelo.DatosPerfil;
import es.forja.entreno.perfil.modelo.MedidasPerfil;
import es.forja.entreno.perfil.modelo.PerfilEntreno;
import es.forja.entreno.plan.modelo.PreferenciasGuardadas;
import es.forja.entreno.plan.modelo.VersionPlan;
import es.forja.entreno.proporciones.modelo.ProporcionesGuardadas;
import es.forja.restricciones.api.RestriccionesControlador.RespuestaRestriccion;
import es.forja.restricciones.bloqueo.ServicioBloqueo.BloqueoActivo;
import es.forja.sesiones.modelo.SesionVista;

/**
 * Todo lo que Forja guarda del usuario (RGPD, arts. 15 y 20), descifrado y solo con identificadores públicos. Sin los
 * hashes de la contraseña ni de los tokens. Los datos de salud salen si siguen guardados: retirar el consentimiento ya
 * los borró, así que entonces {@code medidas} y {@code movilidad} son nulos y las listas van vacías.
 *
 * @param formato versión de esta estructura; sube si cambia de forma incompatible
 * @param perfilDatos y {@code perfilEntreno}: con {@code porDefecto} o los valores por defecto si nunca los guardó
 * @param planes todas las versiones, de la más antigua a la actual
 * @param sesiones con todas sus series, también las corregidas, las correcciones y las anulaciones
 * @param proporciones tramos de proporción guardados; nulo sin el consentimiento de fotos del cuerpo. Los trabajos del
 *            LLM no se exportan: caducan a las 24 h y se borran a las 48 h como mucho, su carga es el texto que el usuario
 *            acaba de escribir o razones ya exportables del plan, y lo que confirma de ellos queda en
 *            {@code limitaciones}
 */
public record DatosExportados(int formato, Instant generadoEn, DatosCuenta cuenta,
		List<DispositivoExportado> dispositivos, List<ConsentimientoExportado> consentimientos, DatosPerfil perfilDatos,
		@Nullable MedidasPerfil medidas, PerfilEntreno perfilEntreno, @Nullable Movilidad movilidad,
		List<RespuestaRestriccion> limitaciones, List<BloqueoActivo> bloqueos, PreferenciasGuardadas preferenciasPlan,
		List<VersionPlan> planes, List<SesionVista> sesiones, @Nullable ProporcionesGuardadas proporciones,
		List<ProductoExportado> productosDieta, AjustesApp ajustesApp) {

	public DatosExportados {
		dispositivos = List.copyOf(dispositivos);
		consentimientos = List.copyOf(consentimientos);
		limitaciones = List.copyOf(limitaciones);
		bloqueos = List.copyOf(bloqueos);
		planes = List.copyOf(planes);
		sesiones = List.copyOf(sesiones);
		productosDieta = List.copyOf(productosDieta);
	}

	/** Un producto de la cesta, sin su número interno. */
	public record ProductoExportado(String nombre, @Nullable String codigoBarras, int gramosEnvase,
			double proteinaPor100g, double carbohidratosPor100g, double kcalPor100g, int maximoEnvases,
			List<ProductoGuardado.Precio> precios) {

		public static ProductoExportado de(ProductoGuardado p) {
			return new ProductoExportado(p.nombre(), p.codigoBarras(), p.gramosEnvase(), p.proteinaPor100g(),
					p.carbohidratosPor100g(), p.kcalPor100g(), p.maximoEnvases(), p.precios());
		}
	}

	/** @param revocadoEn nulo si la sesión del dispositivo sigue abierta */
	public record DispositivoExportado(UUID uuid, String nombre, String plataforma, Instant ultimaActividad,
			@Nullable Instant revocadoEn) {
	}

	/** @param revocadoEn nulo si el consentimiento sigue dado */
	public record ConsentimientoExportado(String tipo, String versionTexto, Instant dadoEn,
			@Nullable Instant revocadoEn) {
	}
}
