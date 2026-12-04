package es.forja.comun.api;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Set;

import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

/**
 * Tope al cuerpo de cualquier petición: 413 si el cliente declara más de {@value #MAXIMO_BYTES} bytes y, si no los
 * declara (chunked), corta la lectura al pasarse, con lo que la petición acaba en 400. Vale para todas las rutas; la
 * sesión es el cuerpo JSON más grande de la API. Solo las dos rutas exactas de imagen (ADR 0010 §4.4), con POST,
 * admiten hasta {@value #MAXIMO_BYTES_IMAGEN}: cualquier otra variante del camino se queda en el tope general.
 */
@Component
public class LimiteCuerpoFiltro extends OncePerRequestFilter {

	public static final int MAXIMO_BYTES = 256 * 1024;
	public static final int MAXIMO_BYTES_IMAGEN = 8 * 1024 * 1024;
	public static final Set<String> RUTAS_IMAGEN = Set.of("/api/v1/perfil/proporciones/foto",
			"/api/v1/suplementos/escaneo");

	private final JsonMapper json;

	public LimiteCuerpoFiltro(JsonMapper json) {
		this.json = json;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest peticion) {
		String metodo = peticion.getMethod();
		return HttpMethod.GET.matches(metodo) || HttpMethod.HEAD.matches(metodo) || HttpMethod.OPTIONS.matches(metodo);
	}

	@Override
	protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
			throws ServletException, IOException {
		long maximo = maximo(peticion);
		if (peticion.getContentLengthLong() > maximo) {
			respuesta.setStatus(HttpStatus.CONTENT_TOO_LARGE.value());
			respuesta.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
			respuesta.setCharacterEncoding("UTF-8");
			respuesta.getWriter().write(json.writeValueAsString(ProblemDetail.forStatusAndDetail(
					HttpStatus.CONTENT_TOO_LARGE, "La petición es demasiado grande.")));
			return;
		}
		cadena.doFilter(new CuerpoAcotado(peticion, maximo), respuesta);
	}

	/** El tope de esta petición: el de imagen solo con POST a una de las rutas exactas, sin contexto ni variantes. */
	static long maximo(HttpServletRequest peticion) {
		String ruta = peticion.getRequestURI().substring(peticion.getContextPath().length());
		return HttpMethod.POST.matches(peticion.getMethod()) && RUTAS_IMAGEN.contains(ruta) ? MAXIMO_BYTES_IMAGEN
				: MAXIMO_BYTES;
	}

	/** Lee como mucho {@code maximo} bytes; el siguiente lanza {@code IOException}. */
	private static final class CuerpoAcotado extends HttpServletRequestWrapper {

		private final long maximo;

		CuerpoAcotado(HttpServletRequest peticion, long maximo) {
			super(peticion);
			this.maximo = maximo;
		}

		/** Sin esto, el contenedor leería el cuerpo original y se saltaría el tope. */
		@Override
		public BufferedReader getReader() throws IOException {
			String codificacion = getCharacterEncoding();
			return new BufferedReader(new InputStreamReader(getInputStream(),
					codificacion == null ? StandardCharsets.ISO_8859_1.name() : codificacion));
		}

		@Override
		public ServletInputStream getInputStream() throws IOException {
			ServletInputStream origen = super.getInputStream();
			return new ServletInputStream() {
				private long leidos;

				@Override
				public int read() throws IOException {
					int byteLeido = origen.read();
					contar(byteLeido < 0 ? 0 : 1);
					return byteLeido;
				}

				@Override
				public int read(byte[] destino, int desde, int largo) throws IOException {
					int n = origen.read(destino, desde, largo);
					contar(Math.max(n, 0));
					return n;
				}

				private void contar(int n) throws IOException {
					leidos += n;
					if (leidos > maximo) {
						throw new IOException("Cuerpo demasiado grande.");
					}
				}

				@Override
				public boolean isFinished() {
					return origen.isFinished();
				}

				@Override
				public boolean isReady() {
					return origen.isReady();
				}

				@Override
				public void setReadListener(ReadListener oyente) {
					origen.setReadListener(oyente);
				}
			};
		}
	}
}
