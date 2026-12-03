package es.forja.comun.vision;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code forja.vision.*}: dónde está {@code vision-service} y con qué token se le llama (ADR 0010 §5.1). Sin URL, las
 * rutas de foto, etiqueta y texto libre responden 503 (falla cerrado).
 *
 * @param concurrencia imágenes que se reenvían a la vez como mucho; las demás, 503 (cada una ocupa hasta 8 MiB)
 */
@ConfigurationProperties("forja.vision")
public record PropiedadesVision(String url, String token, Integer concurrencia, Duration conexion, Duration respuesta) {

	static final int CONCURRENCIA_POR_DEFECTO = 4;
	static final Duration CONEXION_POR_DEFECTO = Duration.ofSeconds(2);
	static final Duration RESPUESTA_POR_DEFECTO = Duration.ofSeconds(30);

	public PropiedadesVision {
		url = url == null ? "" : url.strip();
		token = token == null ? "" : token.strip();
		concurrencia = concurrencia == null || concurrencia < 1 ? CONCURRENCIA_POR_DEFECTO : concurrencia;
		conexion = conexion == null ? CONEXION_POR_DEFECTO : conexion;
		respuesta = respuesta == null ? RESPUESTA_POR_DEFECTO : respuesta;
		if (!url.isEmpty() && !url.startsWith("http://") && !url.startsWith("https://")) {
			throw new IllegalArgumentException("forja.vision.url tiene que empezar por http:// o https://.");
		}
		if (url.startsWith("http://") && !hostLocal(url)) {
			throw new IllegalArgumentException(
					"forja.vision.url: fuera de la máquina o de la red del compose hace falta https://.");
		}
	}

	/** Sin token no se puede llamar: mejor 503 que un «Bearer » vacío que falla mudo. */
	public boolean configurado() {
		return !url.isEmpty() && !token.isEmpty();
	}

	/** Loopback o un nombre simple (el servicio del compose): el tráfico no sale de la máquina. */
	private static boolean hostLocal(String url) {
		String host = java.net.URI.create(url).getHost();
		return host != null && (host.equals("localhost") || host.equals("127.0.0.1") || host.equals("[::1]")
				|| !host.contains("."));
	}
}
