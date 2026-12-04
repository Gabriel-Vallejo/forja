package es.forja.comun.seguridad;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import es.forja.cuenta.servicio.LimitadorIntentos;
import tools.jackson.databind.json.JsonMapper;

/** Token del worker (ADR 0010 §5.3): sin configurar o con otro, 401; fuera de sus rutas, no autentica nada. */
class FiltroWorkerTest {

	private static final String TOKEN = "token-sintetico-del-worker";
	private static final String RUTA = "/api/v1/worker/trabajos/reclamar";

	@AfterEach
	void limpiar() {
		SecurityContextHolder.clearContext();
	}

	private static MockHttpServletResponse pasar(String token, String ruta, String cabecera) throws Exception {
		MockHttpServletRequest peticion = new MockHttpServletRequest("POST", ruta);
		if (cabecera != null) {
			peticion.addHeader("Authorization", cabecera);
		}
		MockHttpServletResponse respuesta = new MockHttpServletResponse();
		new FiltroWorker(token, new LimitadorIntentos(), JsonMapper.builder().build()).doFilter(peticion, respuesta,
				new MockFilterChain());
		return respuesta;
	}

	@Test
	void conElTokenAutenticaComoWorker() throws Exception {
		assertThat(pasar(TOKEN, RUTA, "Bearer " + TOKEN).getStatus()).isEqualTo(200);
		assertThat(SecurityContextHolder.getContext().getAuthentication().getAuthorities())
				.anySatisfy(a -> assertThat(a.getAuthority()).isEqualTo("ROLE_WORKER"));
	}

	@Test
	void sinTokenConfiguradoSiempre401() throws Exception {
		assertThat(pasar("", RUTA, "Bearer ").getStatus()).isEqualTo(401);
		assertThat(pasar(null, RUTA, "Bearer cualquiera").getStatus()).isEqualTo(401);
	}

	@Test
	void otroTokenOSinCabeceraEs401() throws Exception {
		assertThat(pasar(TOKEN, RUTA, "Bearer " + TOKEN + "x").getStatus()).isEqualTo(401);
		assertThat(pasar(TOKEN, RUTA, null).getStatus()).isEqualTo(401);
		assertThat(pasar(TOKEN, RUTA, TOKEN).getStatus()).isEqualTo(401);
		assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
	}

	@Test
	void pasadoElLimiteEs429ConRetryAfter() throws Exception {
		FiltroWorker filtro = new FiltroWorker(TOKEN, new LimitadorIntentos(), JsonMapper.builder().build());
		MockHttpServletResponse respuesta = null;
		for (int i = 0; i <= FiltroWorker.PETICIONES_POR_MINUTO; i++) {
			MockHttpServletRequest peticion = new MockHttpServletRequest("POST", RUTA);
			peticion.addHeader("Authorization", "Bearer " + TOKEN);
			respuesta = new MockHttpServletResponse();
			filtro.doFilter(peticion, respuesta, new MockFilterChain());
		}

		assertThat(respuesta.getStatus()).isEqualTo(429);
		assertThat(Long.parseLong(respuesta.getHeader("Retry-After"))).isPositive();
	}

	@Test
	void fueraDeSusRutasNoAutenticaAunqueLleveElToken() throws Exception {
		assertThat(pasar(TOKEN, "/api/v1/planes/actual", "Bearer " + TOKEN).getStatus()).isEqualTo(200);
		assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
	}
}
