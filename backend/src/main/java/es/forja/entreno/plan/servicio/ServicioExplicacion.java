package es.forja.entreno.plan.servicio;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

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

	public ServicioExplicacion(ServicioPorQue porQue, ServicioBloqueo bloqueo, ServicioTrabajos trabajos,
			PlanRepositorio planes, UsuarioRepositorio usuarios, LimitadorIntentos limitador) {
		this.porQue = porQue;
		this.bloqueo = bloqueo;
		this.trabajos = trabajos;
		this.planes = planes;
		this.usuarios = usuarios;
		this.limitador = limitador;
	}

	/**
	 * Encola la explicación de un ejercicio del último plan en ese día; 404 si no está, 409 con bloqueo. Pedirla otra
	 * vez para el mismo plan, día y ejercicio devuelve el mismo trabajo mientras siga vivo o hecho.
	 */
	public UUID pedir(UUID usuario, int dia, String idExterno) {
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		PorQueEjercicio razones = porQue.calcular(usuario, dia, idExterno);
		limitador.exigirPorClave(ACCION, usuario.toString(), EXPLICACIONES_POR_VENTANA, VENTANA);
		CabeceraPlan cabecera = planes.ultimo(usuarioId).orElseThrow();
		String nombre = planes.ejercicios(cabecera.id()).stream().filter(f -> f.idExterno().equals(idExterno))
				.findFirst().map(PlanRepositorio.FilaLeida::nombre).orElse(idExterno);
		String clave = "explicar:" + cabecera.uuid() + ":" + dia + ":" + idExterno;
		return trabajos.crear(usuarioId, TipoTrabajo.EXPLICAR_EJERCICIO, carga(nombre, razones.porQue()), clave);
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
