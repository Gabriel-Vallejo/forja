package es.forja.comun.seguridad;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import es.forja.cuenta.servicio.ErrorCuenta;
import es.forja.cuenta.servicio.LimitadorIntentos;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

/**
 * Autentica al worker GPU en {@value #PREFIJO_RUTAS} con {@code Authorization: Bearer ${FORJA_WORKER_TOKEN}} (ADR 0010
 * §5.3). Compara en tiempo constante (los hashes, para no filtrar la longitud). Sin token configurado, o con otro
 * token (también un JWT de usuario), 401. Fuera de esas rutas no hace nada: el token del worker no abre nada más.
 */
public class FiltroWorker extends OncePerRequestFilter {

	public static final String PREFIJO_RUTAS = "/api/v1/worker/";
	public static final String ROL = "WORKER";
	/** Holgado para un solo worker que reclama cada segundo y late cada 30 s. */
	static final int PETICIONES_POR_MINUTO = 300;
	private static final String BEARER = "Bearer ";

	private final byte[] esperado;
	private final LimitadorIntentos limitador;
	private final JsonMapper json;

	public FiltroWorker(String token, LimitadorIntentos limitador, JsonMapper json) {
		this.esperado = token == null || token.isBlank() ? null : resumen(token.strip());
		this.limitador = limitador;
		this.json = json;
	}

	/** Si la ruta es del worker; la usa también el filtro JWT para no actuar en ellas. */
	public static boolean esRutaDelWorker(HttpServletRequest peticion) {
		return peticion.getRequestURI().substring(peticion.getContextPath().length()).startsWith(PREFIJO_RUTAS);
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest peticion) {
		return !esRutaDelWorker(peticion);
	}

	@Override
	protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
			throws ServletException, IOException {
		if (!valido(peticion.getHeader(HttpHeaders.AUTHORIZATION))) {
			escribir(respuesta, HttpStatus.UNAUTHORIZED, "Hace falta el token del worker.");
			return;
		}
		try {
			limitador.exigirPorClave("worker", "worker", PETICIONES_POR_MINUTO, Duration.ofMinutes(1));
		} catch (ErrorCuenta e) {
			respuesta.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(e.segundosDeEspera()));
			escribir(respuesta, HttpStatus.TOO_MANY_REQUESTS, "Demasiadas peticiones del worker.");
			return;
		}
		SecurityContextHolder.getContext().setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
				ROL.toLowerCase(java.util.Locale.ROOT), null, List.of(new SimpleGrantedAuthority("ROLE_" + ROL))));
		cadena.doFilter(peticion, respuesta);
	}

	private boolean valido(String cabecera) {
		if (esperado == null || cabecera == null || !cabecera.startsWith(BEARER)) {
			return false;
		}
		return MessageDigest.isEqual(esperado, resumen(cabecera.substring(BEARER.length()).strip()));
	}

	private void escribir(HttpServletResponse respuesta, HttpStatus estado, String detalle) throws IOException {
		respuesta.setStatus(estado.value());
		respuesta.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		respuesta.setCharacterEncoding("UTF-8");
		respuesta.getWriter().write(json.writeValueAsString(ProblemDetail.forStatusAndDetail(estado, detalle)));
	}

	private static byte[] resumen(String token) {
		try {
			return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("Falta SHA-256 en el JDK.", e);
		}
	}
}
