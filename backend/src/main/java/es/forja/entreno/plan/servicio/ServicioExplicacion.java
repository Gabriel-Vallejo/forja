package es.forja.entreno.plan.servicio;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.cuenta.servicio.LimitadorIntentos;
import es.forja.entreno.plan.modelo.PorQueEjercicio;
import es.forja.entreno.plan.repositorio.PlanRepositorio;
import es.forja.entreno.plan.repositorio.PlanRepositorio.CabeceraPlan;
import es.forja.entreno.rutina.solver.ReglasExplicadas.Razon;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.trabajos.modelo.Cargas.Referencia;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.servicio.ServicioTrabajos;

/**
 * Explicación redactada del «por qué este ejercicio» (ADR 0010 §5.2 y §5.4). El LLM no decide nada: recibe como
 * hechos las razones que ya calcularon las reglas, con sus fuentes, y solo las redacta. Lo encola para el worker GPU;
 * la app consulta el trabajo y, sin worker, sigue con los motivos deterministas.
 *
 * <p>Desactivada por defecto ({@code forja.explicacion.activa}) hasta cerrar la evaluación de impacto
 * (docs/legal/eipd.md): las razones pueden nombrar limitaciones y no se guarda ningún trabajo con ellas.
 */
@Service
public class ServicioExplicacion {

	public static final int EXPLICACIONES_POR_VENTANA = 30;
	public static final Duration VENTANA = Duration.ofHours(1);
	static final String ACCION = "explicar_ejercicio";

	private final ServicioPorQue porQue;
	private final ServicioBloqueo bloqueo;
	private final ServicioTrabajos trabajos;
	private final PlanRepositorio planes;
	private final UsuarioRepositorio usuarios;
	private final LimitadorIntentos limitador;
	private final boolean activa;

	public ServicioExplicacion(ServicioPorQue porQue, ServicioBloqueo bloqueo, ServicioTrabajos trabajos,
			PlanRepositorio planes, UsuarioRepositorio usuarios, LimitadorIntentos limitador,
			@Value("${forja.explicacion.activa:false}") boolean activa) {
		this.activa = activa;
		this.porQue = porQue;
		this.bloqueo = bloqueo;
		this.trabajos = trabajos;
		this.planes = planes;
		this.usuarios = usuarios;
		this.limitador = limitador;
	}

	/**
	 * Encola la explicación de un ejercicio del último plan en ese día; 404 si no está, 409 con bloqueo. Pedirla otra
	 * vez para el mismo plan, día y ejercicio devuelve el mismo trabajo mientras siga vivo o hecho y las razones sean las mismas.
	 */
	public UUID pedir(UUID usuario, int dia, String idExterno) {
		if (!activa) {
			throw ErrorNegocio.noDisponible("«Explícamelo» está desactivado.", "vision_no_disponible");
		}
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		PorQueEjercicio razones = porQue.calcular(usuario, dia, idExterno);
		limitador.exigirPorClave(ACCION, usuario.toString(), EXPLICACIONES_POR_VENTANA, VENTANA);
		CabeceraPlan cabecera = planes.ultimo(usuarioId).orElseThrow();
		String nombre = planes.ejercicios(cabecera.id()).stream().filter(f -> f.idExterno().equals(idExterno))
				.findFirst().map(PlanRepositorio.FilaLeida::nombre).orElse(idExterno);
		CargaExplicacion carga = carga(nombre, razones.porQue());
		return trabajos.crear(usuarioId, TipoTrabajo.EXPLICAR_EJERCICIO, carga, clave(cabecera.uuid(), dia, idExterno, carga));
	}

	/**
	 * Lleva las razones: si cambian (otra limitación, otras proporciones), el texto viejo y sus {@code r1}, {@code r2}…
	 * ya no valen. En hash, porque la columna admite 100 caracteres.
	 */
	public static String clave(UUID plan, int dia, String idExterno, CargaExplicacion carga) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256")
					.digest((plan + "\0" + dia + "\0" + idExterno + "\0" + carga).getBytes(StandardCharsets.UTF_8));
			return ACCION + ":" + HexFormat.of().formatHex(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 siempre existe en la JVM", e);
		}
	}

	/** Los hechos son los textos de las razones; cada fuente distinta, una referencia {@code r1}, {@code r2}… */
	static CargaExplicacion carga(String ejercicio, List<Razon> razones) {
		Map<String, Referencia> fuentes = new LinkedHashMap<>();
		List<String> hechos = new ArrayList<>();
		for (Razon r : razones) {
			hechos.add(r.texto());
			fuentes.computeIfAbsent(r.fuente(), f -> new Referencia("r" + (fuentes.size() + 1), f, null));
		}
		return new CargaExplicacion(ejercicio, hechos, List.copyOf(fuentes.values()));
	}
}
