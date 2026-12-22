package es.forja.trabajos.repositorio;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import es.forja.comun.repositorio.Conversiones;
import es.forja.trabajos.modelo.EstadoTrabajo;
import es.forja.trabajos.modelo.TipoTrabajo;

/**
 * Acceso a {@code trabajo}. Solo ve bytes cifrados en {@code carga} y {@code resultado}. Entrega, latido y fallo son un
 * único {@code UPDATE} condicionado al {@code lease_token}: si otro worker ya lo reclamó, no cambia nada.
 */
@Repository
public class TrabajoRepositorio {

	public static final String TABLA = "trabajo";
	public static final String COLUMNA_CARGA = "carga";
	public static final String COLUMNA_RESULTADO = "resultado";
	/** min(5 · 2^(n−1), 300) segundos tras el intento n (ADR 0010 §5.3). */
	private static final String ESPERA = "DATE_ADD(:ahora, INTERVAL LEAST(5 * POW(2, GREATEST(intentos, 1) - 1), 300) SECOND)";
	private static final String AGOTADO = "intentos >= max_intentos";

	/** Lo que ve el dueño del trabajo. */
	public record FilaTrabajo(long id, UUID uuid, TipoTrabajo tipo, EstadoTrabajo estado, byte[] resultado,
			String codigoFallo) {
	}

	/** Lo que se le da al worker al reclamar. */
	public record FilaReclamada(long id, UUID uuid, TipoTrabajo tipo, byte[] carga) {
	}

	private final JdbcClient jdbc;

	public TrabajoRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	/**
	 * Cuenta los vivos del usuario después de bloquear su fila: dos altas a la vez se turnan y no se pasan del tope.
	 * Bloquear solo el rango del índice no sirve: las dos cogen el bloqueo de hueco, las dos insertan y MySQL aborta
	 * una por deadlock.
	 */
	public int vivosBloqueando(long usuarioId) {
		jdbc.sql("SELECT id FROM usuario WHERE id = :u FOR UPDATE").param("u", usuarioId).query(Long.class).optional();
		return jdbc.sql("SELECT COUNT(*) FROM trabajo WHERE usuario_id = :u AND estado IN ('pendiente', 'en_curso')")
				.param("u", usuarioId).query(Integer.class).single();
	}

	public Optional<FilaTrabajo> porClave(long usuarioId, String clave) {
		return jdbc.sql(SELECT_FILA + " WHERE usuario_id = :u AND clave_idempotencia = :clave FOR UPDATE")
				.param("u", usuarioId).param("clave", clave).query((rs, n) -> fila(rs)).optional();
	}

	public void borrar(long id) {
		jdbc.sql("DELETE FROM trabajo WHERE id = :id").param("id", id).update();
	}

	public void insertar(UUID uuid, long usuarioId, TipoTrabajo tipo, byte[] carga, String clave, int maxIntentos,
			Instant ahora, Instant caduca) {
		jdbc.sql("""
				INSERT INTO trabajo (uuid, usuario_id, tipo, estado, carga, max_intentos, disponible_en, clave_idempotencia,
				                     creado_en, actualizado_en, caduca_en)
				VALUES (:uuid, :u, :tipo, 'pendiente', :carga, :max, :ahora, :clave, :ahora, :ahora, :caduca)""")
				.param("uuid", Conversiones.aBytes(uuid)).param("u", usuarioId).param("tipo", tipo.codigo())
				.param("carga", carga).param("max", maxIntentos).param("ahora", Conversiones.aSql(ahora))
				.param("clave", clave).param("caduca", Conversiones.aSql(caduca)).update();
	}

	public Optional<FilaTrabajo> deUsuario(long usuarioId, UUID uuid) {
		return jdbc.sql(SELECT_FILA + " WHERE usuario_id = :u AND uuid = :uuid").param("u", usuarioId)
				.param("uuid", Conversiones.aBytes(uuid)).query((rs, n) -> fila(rs)).optional();
	}

	/** El pendiente disponible más antiguo de esos tipos, bloqueado; los que tiene otro worker se saltan. */
	public Optional<Long> siguientePendiente(Collection<TipoTrabajo> tipos, Instant ahora) {
		return jdbc.sql("""
				SELECT id FROM trabajo
				WHERE estado = 'pendiente' AND tipo IN (:tipos) AND disponible_en <= :ahora AND caduca_en > :ahora
				ORDER BY disponible_en, id LIMIT 1 FOR UPDATE SKIP LOCKED""")
				.param("tipos", tipos.stream().map(TipoTrabajo::codigo).toList())
				.param("ahora", Conversiones.aSql(ahora)).query(Long.class).optional();
	}

	public FilaReclamada marcarEnCurso(long id, UUID token, String workerId, Instant ahora, Instant leaseHasta) {
		jdbc.sql("""
				UPDATE trabajo SET estado = 'en_curso', intentos = intentos + 1, lease_token = :token,
				       lease_hasta = :hasta, worker_id = :worker, actualizado_en = :ahora
				WHERE id = :id AND estado = 'pendiente'""").param("token", Conversiones.aBytes(token))
				.param("hasta", Conversiones.aSql(leaseHasta)).param("worker", workerId)
				.param("ahora", Conversiones.aSql(ahora)).param("id", id).update();
		return jdbc.sql("SELECT id, uuid, tipo, carga FROM trabajo WHERE id = :id").param("id", id)
				.query((rs, n) -> new FilaReclamada(rs.getLong("id"), Conversiones.uuid(rs, "uuid"),
						tipo(rs.getString("tipo")), rs.getBytes("carga"))).single();
	}

	public boolean latido(UUID uuid, UUID token, Instant ahora, Instant leaseHasta) {
		return jdbc.sql("""
				UPDATE trabajo SET lease_hasta = :hasta, actualizado_en = :ahora
				WHERE uuid = :uuid AND lease_token = :token AND estado = 'en_curso'""")
				.param("hasta", Conversiones.aSql(leaseHasta)).param("ahora", Conversiones.aSql(ahora))
				.param("uuid", Conversiones.aBytes(uuid)).param("token", Conversiones.aBytes(token)).update() == 1;
	}

	/** Tipo y carga de un trabajo en curso con ese lease; vacío si el lease no es suyo. */
	public Optional<FilaReclamada> enCurso(UUID uuid, UUID token) {
		return jdbc.sql("SELECT id, uuid, tipo, carga FROM trabajo WHERE uuid = :uuid AND lease_token = :token "
				+ "AND estado = 'en_curso'").param("uuid", Conversiones.aBytes(uuid))
				.param("token", Conversiones.aBytes(token)).query((rs, n) -> new FilaReclamada(rs.getLong("id"),
						Conversiones.uuid(rs, "uuid"), tipo(rs.getString("tipo")), rs.getBytes("carga")))
				.optional();
	}

	public boolean entregar(UUID uuid, UUID token, byte[] resultado, String modelo, Instant ahora) {
		return jdbc.sql("""
				UPDATE trabajo SET estado = 'hecho', resultado = :resultado, modelo_usado = :modelo, lease_hasta = NULL,
				       codigo_fallo = NULL, terminado_en = :ahora, actualizado_en = :ahora
				WHERE uuid = :uuid AND lease_token = :token AND estado = 'en_curso'""").param("resultado", resultado)
				.param("modelo", modelo).param("ahora", Conversiones.aSql(ahora)).param("uuid", Conversiones.aBytes(uuid))
				.param("token", Conversiones.aBytes(token)).update() == 1;
	}

	/** Si el trabajo ya está hecho con ese token: reentregarlo no es un error. */
	public boolean hechoCon(UUID uuid, UUID token) {
		return jdbc.sql("SELECT COUNT(*) FROM trabajo WHERE uuid = :uuid AND lease_token = :token AND estado = 'hecho'")
				.param("uuid", Conversiones.aBytes(uuid)).param("token", Conversiones.aBytes(token))
				.query(Integer.class).single() == 1;
	}

	/** Falla el intento: vuelve a pendiente con espera o, si no quedan intentos, queda fallido. */
	public boolean fallar(UUID uuid, UUID token, String codigo, Instant ahora) {
		return jdbc.sql("UPDATE trabajo SET " + REINTENTO + " WHERE uuid = :uuid AND lease_token = :token AND estado = 'en_curso'")
				.param("codigo", codigo).param("ahora", Conversiones.aSql(ahora)).param("uuid", Conversiones.aBytes(uuid))
				.param("token", Conversiones.aBytes(token)).update() == 1;
	}

	/** Leases vencidos: el worker se cayó o se colgó. Cuentan como un intento fallido. */
	public int liberarVencidos(Instant ahora) {
		return jdbc.sql("UPDATE trabajo SET " + REINTENTO + " WHERE estado = 'en_curso' AND lease_hasta < :ahora")
				.param("codigo", "lease_vencido").param("ahora", Conversiones.aSql(ahora)).update();
	}

	/** Los vivos que pasaron de su caducidad (creado + 24 h). */
	public int expirar(Instant ahora) {
		return jdbc.sql("""
				UPDATE trabajo SET estado = 'expirado', lease_token = NULL, lease_hasta = NULL, terminado_en = :ahora,
				       actualizado_en = :ahora
				WHERE estado IN ('pendiente', 'en_curso') AND caduca_en <= :ahora""")
				.param("ahora", Conversiones.aSql(ahora)).update();
	}

	/** Borra los terminados antes de {@code limite}; con ellos se va su carga y su resultado. */
	public int purgar(Instant limite) {
		return jdbc.sql("DELETE FROM trabajo WHERE terminado_en < :limite").param("limite", Conversiones.aSql(limite))
				.update();
	}

	public void borrarDeUsuario(long usuarioId, List<TipoTrabajo> tipos) {
		jdbc.sql("DELETE FROM trabajo WHERE usuario_id = :u AND tipo IN (:tipos)").param("u", usuarioId)
				.param("tipos", tipos.stream().map(TipoTrabajo::codigo).toList()).update();
	}

	// Las condiciones miran `intentos`, que no cambia aquí: el orden de las asignaciones no importa.
	private static final String REINTENTO = """
			codigo_fallo = :codigo, lease_token = NULL, lease_hasta = NULL, actualizado_en = :ahora,
			disponible_en = IF(%1$s, disponible_en, %2$s), terminado_en = IF(%1$s, :ahora, NULL),
			estado = IF(%1$s, 'fallido', 'pendiente')""".formatted(AGOTADO, ESPERA);

	/** Para las métricas: cuántos hay en un estado. */
	public int contar(EstadoTrabajo estado) {
		return jdbc.sql("SELECT COUNT(*) FROM trabajo WHERE estado = :estado").param("estado", estado.codigo())
				.query(Integer.class).single();
	}

	private static final String SELECT_FILA = "SELECT id, uuid, tipo, estado, resultado, codigo_fallo FROM trabajo";

	private static FilaTrabajo fila(java.sql.ResultSet rs) throws java.sql.SQLException {
		return new FilaTrabajo(rs.getLong("id"), Conversiones.uuid(rs, "uuid"), tipo(rs.getString("tipo")),
				EstadoTrabajo.desdeCodigo(rs.getString("estado")), rs.getBytes("resultado"), rs.getString("codigo_fallo"));
	}

	private static TipoTrabajo tipo(String codigo) {
		return TipoTrabajo.desdeCodigo(codigo).orElseThrow();
	}
}
