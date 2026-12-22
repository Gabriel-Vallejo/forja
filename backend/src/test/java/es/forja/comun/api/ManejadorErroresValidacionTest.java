package es.forja.comun.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.context.request.ServletWebRequest;

class ManejadorErroresValidacionTest {

	/**
	 * Bean Validation devuelve los fallos en un conjunto sin orden: la misma petición daba respuestas distintas, y
	 * ZAP lo tomó por una inyección SQL booleana en {@code /perfil/datos}.
	 */
	@Test
	void losErroresSalenSiempreEnElMismoOrden() throws Exception {
		var resultado = new BeanPropertyBindingResult(new Object(), "cuerpo");
		for (String[] f : new String[][] { { "sexo", "b" }, { "objetivo", "a" }, { "sexo", "a" } }) {
			resultado.addError(new FieldError("cuerpo", f[0], f[1]));
		}
		var parametro = new MethodParameter(Object.class.getMethod("equals", Object.class), 0);

		var respuesta = new ManejadorErroresValidacion().handleMethodArgumentNotValid(
				new MethodArgumentNotValidException(parametro, resultado), new HttpHeaders(), HttpStatus.BAD_REQUEST,
				new ServletWebRequest(new MockHttpServletRequest()));

		assertThat(((ProblemDetail) respuesta.getBody()).getProperties().get("errores"))
				.isEqualTo(List.of(new ManejadorErroresValidacion.ErrorDeCampo("objetivo", "a"),
						new ManejadorErroresValidacion.ErrorDeCampo("sexo", "a"),
						new ManejadorErroresValidacion.ErrorDeCampo("sexo", "b")));
	}
}
