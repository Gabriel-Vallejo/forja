package es.forja.comun.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import tools.jackson.databind.json.JsonMapper;

class LimiteCuerpoFiltroTest {

	private final LimiteCuerpoFiltro filtro = new LimiteCuerpoFiltro(JsonMapper.builder().build());

	@Test
	void el413SaleEnUtf8() throws Exception {
		MockHttpServletRequest peticion = new MockHttpServletRequest("POST", "/api/v1/sesiones");
		peticion.setContent(new byte[LimiteCuerpoFiltro.MAXIMO_BYTES + 1]);
		MockHttpServletResponse respuesta = new MockHttpServletResponse();

		filtro.doFilter(peticion, respuesta, new MockFilterChain());

		assertThat(respuesta.getStatus()).isEqualTo(413);
		assertThat(new String(respuesta.getContentAsByteArray(), StandardCharsets.UTF_8)).contains("La petición");
	}

	@Test
	void sinLongitudDeclaradaElTopeValeTambienLeyendoPorGetReader() throws Exception {
		MockHttpServletRequest peticion = new MockHttpServletRequest("POST", "/api/v1/sesiones") {
			@Override
			public long getContentLengthLong() {
				return -1;
			}
		};
		peticion.setContent(new byte[LimiteCuerpoFiltro.MAXIMO_BYTES + 1]);
		MockFilterChain cadena = new MockFilterChain();

		filtro.doFilter(peticion, new MockHttpServletResponse(), cadena);

		assertThatThrownBy(() -> cadena.getRequest().getReader().transferTo(Writer.nullWriter()))
				.isInstanceOf(IOException.class);
	}
}
