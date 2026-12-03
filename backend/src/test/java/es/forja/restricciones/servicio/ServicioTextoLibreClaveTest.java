package es.forja.restricciones.servicio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** La clave de idempotencia del texto libre incluye el texto: la misma clave con otro texto no devuelve el viejo. */
class ServicioTextoLibreClaveTest {

	private static final int COLUMNA = 100;

	@Test
	void mismaClaveYMismoTextoDanLaMismaClave() {
		assertThat(ServicioTextoLibre.claveDe("k1", "me duele la rodilla"))
				.isEqualTo(ServicioTextoLibre.claveDe("k1", "me duele la rodilla"));
	}

	@Test
	void mismaClaveConOtroTextoDaOtraClave() {
		assertThat(ServicioTextoLibre.claveDe("k1", "me duele la rodilla"))
				.isNotEqualTo(ServicioTextoLibre.claveDe("k1", "me duele el hombro"));
	}

	@Test
	void laClaveEmpiezaPorElPrefijoYCabeEnLaColumna() {
		String clave = ServicioTextoLibre.claveDe("k".repeat(500), "texto");

		assertThat(clave).startsWith(ServicioTextoLibre.PREFIJO_CLAVE).hasSizeLessThanOrEqualTo(COLUMNA);
	}
}
