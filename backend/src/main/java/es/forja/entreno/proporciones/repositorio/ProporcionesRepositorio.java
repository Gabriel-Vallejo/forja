package es.forja.entreno.proporciones.repositorio;

import java.time.Instant;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import es.forja.comun.repositorio.Conversiones;

/** Acceso a {@code ratio_corporal}: solo ve bytes cifrados; quien la usa los cifra y descifra. */
@Repository
public class ProporcionesRepositorio {

	public static final String TABLA = "ratio_corporal";
	public static final String COLUMNA_DATOS = "datos";

	private final JdbcClient jdbc;

	public ProporcionesRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public Optional<byte[]> buscar(long usuarioId) {
		return jdbc.sql("SELECT datos FROM ratio_corporal WHERE usuario_id = :u").param("u", usuarioId)
				.query((rs, n) -> rs.getBytes("datos")).optional();
	}

	/**
	 * Solo escribe si el consentimiento de fotos del cuerpo sigue vivo, en la misma sentencia: una revocación durante el
	 * análisis de la foto no deja tramos. Devuelve si escribió.
	 */
	public boolean guardar(long usuarioId, byte[] datos, Instant ahora) {
		return jdbc.sql("""
				INSERT INTO ratio_corporal (usuario_id, datos, actualizado_en)
				SELECT usuario_id, :datos, :ahora FROM consentimiento
				WHERE usuario_id = :u AND tipo = 'fotos_cuerpo' AND revocado_en IS NULL
				ON DUPLICATE KEY UPDATE datos = VALUES(datos), actualizado_en = VALUES(actualizado_en)""")
				.param("u", usuarioId).param("datos", datos).param("ahora", Conversiones.aSql(ahora)).update() > 0;
	}

	public void borrar(long usuarioId) {
		jdbc.sql("DELETE FROM ratio_corporal WHERE usuario_id = :u").param("u", usuarioId).update();
	}
}
