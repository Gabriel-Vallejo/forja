package es.forja.comun.seguridad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import es.forja.comun.repositorio.Conversiones;
import es.forja.cuenta.api.ApiCuentaSoporte;

/** V15 (ADR 0010): clave de idempotencia única por usuario, cascada al borrar el usuario y el origen {@code texto}. */
class MigracionTrabajoTest extends ApiCuentaSoporte {

	private long usuario() throws Exception {
		return contar("SELECT id FROM usuario WHERE correo = ?", crearCuenta());
	}

	private void insertar(long usuario, String clave) {
		jdbc.sql("""
				INSERT INTO trabajo (uuid, usuario_id, tipo, estado, carga, disponible_en, clave_idempotencia, creado_en,
				                     actualizado_en, caduca_en)
				VALUES (:uuid, :u, 'explicar_ejercicio', 'pendiente', X'01', NOW(6), :clave, NOW(6), NOW(6), NOW(6))""")
				.param("uuid", Conversiones.aBytes(UUID.randomUUID())).param("u", usuario).param("clave", clave)
				.update();
	}

	@Test
	void laClaveEsUnicaPorUsuarioYNoGlobal() throws Exception {
		long uno = usuario();
		long otro = usuario();
		insertar(uno, "misma");
		insertar(otro, "misma");
		insertar(uno, null);
		insertar(uno, null);

		assertThatThrownBy(() -> insertar(uno, "misma")).isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void borrarElUsuarioBorraSusTrabajosYSusProporciones() throws Exception {
		long id = usuario();
		insertar(id, "k");
		jdbc.sql("INSERT INTO ratio_corporal (usuario_id, datos, actualizado_en) VALUES (:u, X'01', NOW(6))")
				.param("u", id).update();
		jdbc.sql("INSERT INTO bloqueo_salud (uuid, usuario_id, origen, datos) VALUES (:uuid, :u, 'texto', X'01')")
				.param("uuid", Conversiones.aBytes(UUID.randomUUID())).param("u", id).update();

		jdbc.sql("DELETE FROM usuario WHERE id = :u").param("u", id).update();

		assertThat(contar("SELECT COUNT(*) FROM trabajo WHERE usuario_id = ?", id)).isZero();
		assertThat(contar("SELECT COUNT(*) FROM ratio_corporal WHERE usuario_id = ?", id)).isZero();
		assertThat(contar("SELECT COUNT(*) FROM bloqueo_salud WHERE usuario_id = ?", id)).isZero();
	}

	@Test
	void lasConsultasDeLaColaUsanSusIndices() {
		assertThat(jdbc.sql("SELECT index_name FROM information_schema.statistics WHERE table_schema = DATABASE() "
				+ "AND table_name = 'trabajo'").query(String.class).list()).contains("ix_trabajo_reclamar",
						"ix_trabajo_lease", "ix_trabajo_caduca", "ix_trabajo_terminado", "uk_trabajo_idempotencia");
	}
}
