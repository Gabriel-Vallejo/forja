package es.forja.entreno.movilidad.repositorio;

import java.time.Instant;
import java.util.EnumMap;
import java.util.Map;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import es.forja.comun.repositorio.Conversiones;
import es.forja.entreno.movilidad.modelo.TestMovilidad;

/** Acceso a {@code test_movilidad}: una fila por usuario y test. Solo ve el tramo cifrado. */
@Repository
public class MovilidadRepositorio {

	public static final String TABLA = "test_movilidad";

	/** Dato asociado del cifrado: lleva el test, para que un tramo no se pueda copiar a otra fila del mismo usuario. */
	public static String columna(String tipo) {
		return "datos:" + tipo;
	}

	/** El tramo cifrado de un test y cuándo se hizo. */
	public record FilaCifrada(byte[] datos, Instant hechoEn) {
	}

	private final JdbcClient jdbc;

	public MovilidadRepositorio(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	public Map<TestMovilidad, FilaCifrada> deUsuario(long usuarioId) {
		Map<TestMovilidad, FilaCifrada> filas = new EnumMap<>(TestMovilidad.class);
		jdbc.sql("SELECT tipo, datos, hecho_en FROM test_movilidad WHERE usuario_id = :u").param("u", usuarioId)
				.query(rs -> {
					filas.put(TestMovilidad.desdeCodigo(rs.getString("tipo")),
							new FilaCifrada(rs.getBytes("datos"), Conversiones.instante(rs, "hecho_en")));
				});
		return filas;
	}

	public void guardar(long usuarioId, TestMovilidad test, byte[] datos, Instant hechoEn) {
		jdbc.sql("""
				INSERT INTO test_movilidad (usuario_id, tipo, datos, hecho_en) VALUES (:u, :tipo, :datos, :hecho)
				ON DUPLICATE KEY UPDATE datos = VALUES(datos), hecho_en = VALUES(hecho_en)""")
				.param("u", usuarioId).param("tipo", test.codigo()).param("datos", datos)
				.param("hecho", Conversiones.aSql(hechoEn)).update();
	}

	public void borrar(long usuarioId, TestMovilidad test) {
		jdbc.sql("DELETE FROM test_movilidad WHERE usuario_id = :u AND tipo = :tipo").param("u", usuarioId)
				.param("tipo", test.codigo()).update();
	}

	public void borrarTodos(long usuarioId) {
		jdbc.sql("DELETE FROM test_movilidad WHERE usuario_id = :u").param("u", usuarioId).update();
	}
}
