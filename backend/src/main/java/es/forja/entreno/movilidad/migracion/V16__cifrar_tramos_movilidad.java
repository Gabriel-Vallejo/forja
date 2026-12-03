package es.forja.entreno.movilidad.migracion;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.stereotype.Component;

import es.forja.comun.cifrado.Cifrador;
import es.forja.comun.repositorio.Conversiones;
import es.forja.entreno.movilidad.repositorio.MovilidadRepositorio;

/**
 * Cifra los tramos de movilidad que ya había (ADR 0004 §5: dato de salud). Es de Java porque la clave solo la tiene la
 * aplicación. Bloquea la tabla mientras dura: una revisión anterior que aún esté sirviendo espera y luego da error, en
 * vez de escribir un tramo que se perdería. MySQL no deshace el DDL, así que cada paso se puede repetir.
 */
@Component
public class V16__cifrar_tramos_movilidad extends BaseJavaMigration {

	private final Cifrador cifrador;

	public V16__cifrar_tramos_movilidad(Cifrador cifrador) {
		this.cifrador = cifrador;
	}

	@Override
	public void migrate(Context contexto) throws SQLException {
		try (Statement sql = contexto.getConnection().createStatement()) {
			sql.execute("LOCK TABLES test_movilidad WRITE, usuario READ");
			try {
				if (!existe(sql, "tramo")) {
					return;
				}
				if (!existe(sql, "datos")) {
					// 512: la versión, el kid (hasta 255 bytes), el nonce, el tramo y el tag.
					sql.execute("ALTER TABLE test_movilidad ADD COLUMN datos VARBINARY(512) NULL AFTER tipo");
				}
				cifrarFilas(contexto.getConnection(), sql);
				sql.execute("ALTER TABLE test_movilidad DROP COLUMN tramo, MODIFY datos VARBINARY(512) NOT NULL");
			} finally {
				sql.execute("UNLOCK TABLES");
			}
		}
	}

	private static boolean existe(Statement sql, String columna) throws SQLException {
		try (ResultSet r = sql.executeQuery("SHOW COLUMNS FROM test_movilidad LIKE '" + columna + "'")) {
			return r.next();
		}
	}

	private void cifrarFilas(Connection conexion, Statement sql) throws SQLException {
		try (PreparedStatement guardar = conexion
				.prepareStatement("UPDATE test_movilidad SET datos = ? WHERE usuario_id = ? AND tipo = ?");
				ResultSet filas = sql.executeQuery("SELECT test_movilidad.usuario_id, test_movilidad.tipo, "
						+ "test_movilidad.tramo, usuario.uuid FROM test_movilidad "
						+ "JOIN usuario ON usuario.id = test_movilidad.usuario_id")) {
			while (filas.next()) {
				String tipo = filas.getString("tipo");
				guardar.setBytes(1, cifrador.cifrar(MovilidadRepositorio.TABLA, MovilidadRepositorio.columna(tipo),
						Conversiones.aUuid(filas.getBytes("uuid")),
						filas.getString("tramo").getBytes(StandardCharsets.UTF_8)));
				guardar.setLong(2, filas.getLong("usuario_id"));
				guardar.setString(3, tipo);
				guardar.executeUpdate();
			}
		}
	}
}
