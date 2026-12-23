package es.forja.cuenta.repositorio;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import es.forja.comun.repositorio.Conversiones;
import es.forja.cuenta.modelo.AjustesApp;

/** Acceso a {@code ajustes_app} y sus días preferidos. */
@Repository
public class AjustesAppRepositorio {

	private final JdbcClient jdbc;

	public AjustesAppRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public Optional<AjustesApp> buscar(long usuarioId) {
		List<Integer> dias = jdbc.sql("SELECT dia FROM ajustes_app_dia WHERE usuario_id = :u ORDER BY dia")
				.param("u", usuarioId).query(Integer.class).list();
		return jdbc.sql("""
				SELECT unidad, tema, descanso_segundos, aviso_entreno, hora_aviso_entreno, aviso_descanso,
				    aviso_sincronizacion
				FROM ajustes_app WHERE usuario_id = :u""").param("u", usuarioId)
				.query((rs, n) -> new AjustesApp(rs.getString("unidad"), rs.getString("tema"),
						rs.getObject("descanso_segundos", Integer.class), dias, rs.getBoolean("aviso_entreno"),
						rs.getString("hora_aviso_entreno"), rs.getBoolean("aviso_descanso"),
						rs.getBoolean("aviso_sincronizacion")))
				.optional();
	}

	public void guardar(long usuarioId, AjustesApp a, Instant ahora) {
		jdbc.sql("""
				INSERT INTO ajustes_app (usuario_id, unidad, tema, descanso_segundos, aviso_entreno,
				    hora_aviso_entreno, aviso_descanso, aviso_sincronizacion, actualizado_en)
				VALUES (:u, :unidad, :tema, :descanso, :entreno, :hora, :pausa, :sincronizacion, :ahora)
				ON DUPLICATE KEY UPDATE unidad = VALUES(unidad), tema = VALUES(tema),
				    descanso_segundos = VALUES(descanso_segundos), aviso_entreno = VALUES(aviso_entreno),
				    hora_aviso_entreno = VALUES(hora_aviso_entreno), aviso_descanso = VALUES(aviso_descanso),
				    aviso_sincronizacion = VALUES(aviso_sincronizacion), actualizado_en = VALUES(actualizado_en)""")
				.param("u", usuarioId).param("unidad", a.unidad()).param("tema", a.tema())
				.param("descanso", a.descansoSegundos()).param("entreno", a.avisoEntreno())
				.param("hora", a.horaAvisoEntreno()).param("pausa", a.avisoDescanso())
				.param("sincronizacion", a.avisoSincronizacion()).param("ahora", Conversiones.aSql(ahora)).update();
		jdbc.sql("DELETE FROM ajustes_app_dia WHERE usuario_id = :u").param("u", usuarioId).update();
		for (Integer dia : a.diasPreferidos()) {
			jdbc.sql("INSERT INTO ajustes_app_dia (usuario_id, dia) VALUES (:u, :dia)").param("u", usuarioId)
					.param("dia", dia).update();
		}
	}
}
