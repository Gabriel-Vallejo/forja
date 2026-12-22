package es.forja.trabajos.servicio;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.cifrado.Cifrador;
import es.forja.consentimiento.modelo.ConsentimientoRevocado;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.trabajos.modelo.Cargas.CargaTranscripcion;
import es.forja.trabajos.modelo.EstadoTrabajo;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.repositorio.TrabajoRepositorio;
import es.forja.trabajos.repositorio.TrabajoRepositorio.FilaReclamada;
import es.forja.trabajos.repositorio.TrabajoRepositorio.FilaTrabajo;
import io.micrometer.core.instrument.MeterRegistry;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Cola de trabajos del worker GPU (ADR 0003 y 0010 §5.3). El backend reclama con {@code SELECT … FOR UPDATE SKIP
 * LOCKED} en {@code READ COMMITTED}; el worker solo habla HTTPS. Lease de {@value #LEASE_SEGUNDOS} s con latido,
 * reintento con espera creciente, caducidad a las 24 h y purga de los terminados 24 h después. Carga y resultado van
 * cifrados y nunca se escriben en el log; las métricas no llevan nada del usuario.
 */
@Service
public class ServicioTrabajos {

	public static final int LEASE_SEGUNDOS = 120;
	public static final int MAXIMO_VIVOS = 5;
	public static final int MAXIMO_INTENTOS = 3;
	public static final Duration CADUCIDAD = Duration.ofHours(24);
	public static final Duration PURGA = Duration.ofHours(24);
	public static final String DEMASIADOS = "demasiados_trabajos";
	public static final String RESULTADO_NO_VALIDO = "resultado_no_valido";
	public static final String CARGA_ILEGIBLE = "carga_ilegible";
	public static final String LEASE_NO_VALIDO = "lease_no_valido";
	static final String METRICA = "forja.trabajos";

	/** Lo que ve la app de un trabajo suyo. */
	public record Vista(UUID uuid, TipoTrabajo tipo, EstadoTrabajo estado, Object resultado, String codigoFallo) {
	}

	/** Lo que recibe el worker al reclamar; {@code carga} ya descifrada. */
	public record Reclamado(UUID id, TipoTrabajo tipo, JsonNode carga, UUID leaseToken) {
	}

	private final TrabajoRepositorio trabajos;
	private final UsuarioRepositorio usuarios;
	private final Cifrador cifrador;
	private final JsonMapper json;
	private final Clock reloj;
	private final MeterRegistry metricas;

	public ServicioTrabajos(TrabajoRepositorio trabajos, UsuarioRepositorio usuarios, Cifrador cifrador,
			JsonMapper json, Clock reloj, MeterRegistry metricas) {
		this.trabajos = trabajos;
		this.usuarios = usuarios;
		this.cifrador = cifrador;
		this.json = json;
		this.reloj = reloj;
		this.metricas = metricas;
	}

	/**
	 * Encola un trabajo. Con clave de idempotencia, si ya hay uno vivo o hecho con esa clave se devuelve ese; uno
	 * fallido o expirado se reemplaza. 429 con {@value #DEMASIADOS} si el usuario ya tiene {@value #MAXIMO_VIVOS} vivos.
	 */
	@Transactional
	public UUID crear(long usuarioId, TipoTrabajo tipo, Object carga, String clave) {
		int vivos = trabajos.vivosBloqueando(usuarioId);
		if (clave != null) {
			Optional<FilaTrabajo> previo = trabajos.porClave(usuarioId, clave);
			if (previo.isPresent() && reutilizable(previo.get().estado())) {
				return previo.get().uuid();
			}
			previo.ifPresent(p -> trabajos.borrar(p.id()));
		}
		if (vivos >= MAXIMO_VIVOS) {
			throw ErrorNegocio.conCodigo(HttpStatus.TOO_MANY_REQUESTS,
					"Tienes demasiados análisis en marcha: espera a que acaben.", DEMASIADOS);
		}
		UUID uuid = UUID.randomUUID();
		Instant ahora = reloj.instant();
		byte[] claro = json.writeValueAsString(carga).getBytes(StandardCharsets.UTF_8);
		try {
			trabajos.insertar(uuid, usuarioId, tipo,
					cifrador.cifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_CARGA, uuid, claro), clave,
					MAXIMO_INTENTOS, ahora, ahora.plus(CADUCIDAD));
		} catch (DuplicateKeyException e) {
			// Otra petición con la misma clave llegó a la vez: vale la suya.
			return trabajos.porClave(usuarioId, clave).map(FilaTrabajo::uuid).orElseThrow(() -> e);
		}
		metricas.counter(METRICA + ".creados", "tipo", tipo.codigo()).increment();
		return uuid;
	}

	private static boolean reutilizable(EstadoTrabajo estado) {
		return estado == EstadoTrabajo.PENDIENTE || estado == EstadoTrabajo.EN_CURSO || estado == EstadoTrabajo.HECHO;
	}

	/** Un trabajo del usuario; 404 si no existe o es de otro (no se distingue). */
	public Vista consultar(UUID usuario, UUID uuid) {
		long usuarioId = usuarios.porUuid(usuario)
				.orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida.")).id();
		FilaTrabajo fila = trabajos.deUsuario(usuarioId, uuid)
				.orElseThrow(() -> ErrorNegocio.noEncontrado("No existe ese trabajo."));
		Object resultado = null;
		if (fila.estado() == EstadoTrabajo.HECHO && fila.resultado() != null) {
			byte[] claro = cifrador.descifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_RESULTADO, uuid,
					fila.resultado());
			resultado = json.readValue(new String(claro, StandardCharsets.UTF_8), claseDe(fila.tipo()));
		}
		return new Vista(fila.uuid(), fila.tipo(), fila.estado(), resultado, fila.codigoFallo());
	}

	/** El pendiente más antiguo de esos tipos para este worker; vacío si no hay ninguno. */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public Optional<Reclamado> reclamar(String workerId, List<TipoTrabajo> tipos) {
		Instant ahora = reloj.instant();
		return trabajos.siguientePendiente(tipos, ahora).map(id -> {
			UUID token = UUID.randomUUID();
			FilaReclamada fila = trabajos.marcarEnCurso(id, token, workerId, ahora,
					ahora.plusSeconds(LEASE_SEGUNDOS));
			metricas.counter(METRICA + ".reclamados", "tipo", fila.tipo().codigo()).increment();
			try {
				return new Reclamado(fila.uuid(), fila.tipo(), json.readTree(carga(fila)), token);
			} catch (RuntimeException e) {
				// Una carga que no se descifra (clave rotada, fila corrupta) no puede ser siempre la primera de la cola.
				trabajos.fallar(fila.uuid(), token, CARGA_ILEGIBLE, ahora);
				metricas.counter(METRICA + ".cargas_ilegibles", "tipo", fila.tipo().codigo()).increment();
				return null;
			}
		});
	}

	/** Alarga el lease; 409 si ya no es de este worker. */
	public void latido(UUID uuid, String leaseToken) {
		Instant ahora = reloj.instant();
		if (!trabajos.latido(uuid, token(leaseToken), ahora, ahora.plusSeconds(LEASE_SEGUNDOS))) {
			throw leasePerdido();
		}
	}

	/**
	 * Entrega el resultado. Se valida contra el esquema del tipo; si no vale, el intento cuenta como fallido y la
	 * respuesta es 422. Reentregar un trabajo ya hecho con su token es 204; con un lease ajeno, 409.
	 */
	public void entregar(UUID uuid, String leaseToken, String modeloUsado, JsonNode resultado) {
		UUID token = token(leaseToken);
		Optional<FilaReclamada> enCurso = trabajos.enCurso(uuid, token);
		if (enCurso.isEmpty()) {
			if (trabajos.hechoCon(uuid, token)) {
				return;
			}
			throw leasePerdido();
		}
		FilaReclamada fila = enCurso.get();
		Optional<?> valido = validar(fila, resultado);
		Instant ahora = reloj.instant();
		if (valido.isEmpty()) {
			trabajos.fallar(uuid, token, RESULTADO_NO_VALIDO, ahora);
			metricas.counter(METRICA + ".rechazados", "tipo", fila.tipo().codigo()).increment();
			throw ErrorNegocio.conCodigo(HttpStatus.UNPROCESSABLE_CONTENT,
					"El resultado no cumple el esquema del trabajo.", RESULTADO_NO_VALIDO);
		}
		byte[] claro = json.writeValueAsString(valido.get()).getBytes(StandardCharsets.UTF_8);
		byte[] cifrado = cifrador.cifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_RESULTADO, uuid, claro);
		if (!trabajos.entregar(uuid, token, cifrado, modeloUsado, ahora) && !trabajos.hechoCon(uuid, token)) {
			throw leasePerdido();
		}
		metricas.counter(METRICA + ".terminados", "tipo", fila.tipo().codigo(), "estado", "hecho").increment();
	}

	/** El worker no pudo: reintento con espera o, agotados los intentos, fallido. 409 si el lease no es suyo. */
	public void fallar(UUID uuid, String leaseToken, String codigo) {
		if (!trabajos.fallar(uuid, token(leaseToken), codigo, reloj.instant())) {
			throw leasePerdido();
		}
		metricas.counter(METRICA + ".fallos").increment();
	}

	/** Leases vencidos, caducidad y purga. Lo llama el programador cada pocos segundos. */
	@Transactional
	public void mantenimiento() {
		Instant ahora = reloj.instant();
		metricas.counter(METRICA + ".leases_vencidos").increment(trabajos.liberarVencidos(ahora));
		metricas.counter(METRICA + ".expirados").increment(trabajos.expirar(ahora));
		metricas.counter(METRICA + ".purgados").increment(trabajos.purgar(ahora.minus(PURGA)));
	}

	/**
	 * Retirar el consentimiento de limitaciones borra todos sus trabajos (la transcripción lleva su texto y la
	 * explicación puede citar una limitación); el de medidas o el de fotos del cuerpo, las explicaciones, que pueden
	 * citar la movilidad o las proporciones.
	 */
	/** Tras un bloqueo, las propuestas de textos anteriores dejan de estar disponibles (INV-26). */
	@Transactional
	public void borrarTranscripciones(long usuarioId) {
		trabajos.borrarDeUsuario(usuarioId, List.of(TipoTrabajo.TRANSCRIBIR_LIMITACIONES));
	}

	@EventListener
	public void alRevocarUnConsentimiento(ConsentimientoRevocado revocado) {
		switch (revocado.tipo()) {
			case LIMITACIONES -> trabajos.borrarDeUsuario(revocado.usuarioId(), List.of(TipoTrabajo.values()));
			case MEDIDAS_SALUD, FOTOS_CUERPO -> trabajos.borrarDeUsuario(revocado.usuarioId(),
					List.of(TipoTrabajo.EXPLICAR_EJERCICIO));
			case LESIONES, SUPLEMENTOS -> {
				// Nada que borrar: el escáner no guarda nada y no hay trabajos de lesiones.
			}
		}
	}

	private Optional<?> validar(FilaReclamada fila, JsonNode resultado) {
		String carga = carga(fila);
		return switch (fila.tipo()) {
			case TRANSCRIBIR_LIMITACIONES -> ValidadorResultados.transcripcion(resultado,
					json.readValue(carga, CargaTranscripcion.class).texto());
			case EXPLICAR_EJERCICIO -> ValidadorResultados.explicacion(resultado,
					json.readValue(carga, CargaExplicacion.class));
		};
	}

	private String carga(FilaReclamada fila) {
		return new String(cifrador.descifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_CARGA, fila.uuid(),
				fila.carga()), StandardCharsets.UTF_8);
	}

	private static Class<?> claseDe(TipoTrabajo tipo) {
		return switch (tipo) {
			case TRANSCRIBIR_LIMITACIONES -> es.forja.trabajos.modelo.ResultadoTranscripcion.class;
			case EXPLICAR_EJERCICIO -> es.forja.trabajos.modelo.ResultadoExplicacion.class;
		};
	}

	private static UUID token(String leaseToken) {
		try {
			return UUID.fromString(leaseToken);
		} catch (IllegalArgumentException e) {
			throw leasePerdido();
		}
	}

	private static ErrorNegocio leasePerdido() {
		return ErrorNegocio.conflicto("El lease ya no es de este worker.", LEASE_NO_VALIDO);
	}
}
