package es.forja.entreno.movilidad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.sql.Connection;

import javax.sql.DataSource;

import org.flywaydb.core.api.migration.Context;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.entreno.movilidad.migracion.V16__cifrar_tramos_movilidad;
import es.forja.sesiones.api.SoporteSesiones;

/** V16: los tramos que ya estaban en claro quedan cifrados y la app los sigue leyendo. */
class MigracionTramosTest extends SoporteSesiones {

	@Autowired
	private DataSource base;

	@Autowired
	private V16__cifrar_tramos_movilidad migracion;

	@Test
	void unTramoEnClaroSeCifraYSeSigueLeyendo() throws Exception {
		Cliente cliente = cuentaConSesion("Pixel");
		darConsentimiento(cliente, "medidas_salud");
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", cliente.correo());
		// La tabla como la dejó V7; la migración la devuelve a su forma actual.
		jdbc.sql("DROP TABLE test_movilidad").update();
		jdbc.sql("""
				CREATE TABLE test_movilidad (
				    usuario_id BIGINT NOT NULL,
				    tipo ENUM ('tobillo', 'cadera', 'hombro') NOT NULL,
				    tramo ENUM ('limitado', 'medio', 'bueno') NOT NULL,
				    hecho_en DATETIME(6) NOT NULL,
				    PRIMARY KEY (usuario_id, tipo),
				    CONSTRAINT fk_test_movilidad_usuario FOREIGN KEY (usuario_id)
				        REFERENCES usuario (id) ON DELETE CASCADE
				) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4""").update();
		jdbc.sql("INSERT INTO test_movilidad VALUES (:u, 'tobillo', 'limitado', NOW(6))").param("u", usuario).update();

		// Como si se hubiera cortado a medias, con la columna nueva ya añadida.
		jdbc.sql("ALTER TABLE test_movilidad ADD COLUMN datos VARBINARY(512) NULL AFTER tipo").update();

		try (Connection conexion = base.getConnection()) {
			Context contexto = mock(Context.class);
			when(contexto.getConnection()).thenReturn(conexion);
			migracion.migrate(contexto);
			// Repetirla entera no hace nada.
			migracion.migrate(contexto);
		}

		assertThat(contar("SELECT COUNT(*) FROM test_movilidad WHERE datos LIKE '%limitado%'")).isZero();
		consultar("/api/v1/movilidad", cliente)
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.jsonPath("$.tobillo.tramo").value("limitado"));
	}
}
