package es.forja.trabajos.servicio;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import es.forja.restricciones.modelo.Estado;
import es.forja.restricciones.modelo.Lado;
import es.forja.restricciones.modelo.Origen;
import es.forja.restricciones.modelo.Patron;
import es.forja.restricciones.modelo.Region;
import es.forja.restricciones.modelo.TipoRestriccion;
import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.trabajos.modelo.Cargas.Referencia;
import es.forja.trabajos.modelo.ResultadoExplicacion;
import es.forja.trabajos.modelo.ResultadoTranscripcion;
import es.forja.trabajos.modelo.ResultadoTranscripcion.Ambiguedad;
import es.forja.trabajos.modelo.ResultadoTranscripcion.RestriccionPropuesta;
import tools.jackson.databind.JsonNode;

/**
 * El backend no se fía del worker (ADR 0010 §5.2 y §5.3): cada resultado se comprueba contra su esquema cerrado antes
 * de guardarlo. Función pura; vacío si no vale. Lo que sí se queda en el worker (Python) es comprobar que la zona y el
 * patrón los apoya el léxico de la cita: duplicar ese léxico en Java haría que divergieran.
 */
public final class ValidadorResultados {

	public static final int MAXIMO_RESTRICCIONES = 10;
	public static final int MAXIMO_AMBIGUEDADES = 10;
	public static final int LARGO_CITA = 500;
	public static final int LARGO_EXPLICACION = 900;

	static final Set<String> MOTIVOS_AMBIGUEDAD = Set.of("sin_zona", "zona_no_confirmada", "patron_no_confirmado",
			"sin_tipo", "origen_no_confirmado");
	private static final Set<String> CAMPOS_TRANSCRIPCION = Set.of("restricciones", "ambiguedades",
			"requiereRevision");
	private static final Set<String> CAMPOS_RESTRICCION = Set.of("region", "lado", "patron", "tipo", "estado",
			"origen", "cita");
	private static final Set<String> CAMPOS_AMBIGUEDAD = Set.of("cita", "motivo");
	private static final Set<String> CAMPOS_EXPLICACION = Set.of("texto", "referencias");
	/** Términos prohibidos (CLAUDE.md §4 y ADR 0010 §5.2), sobre el texto normalizado sin tildes. */
	private static final Pattern PROHIBIDOS = Pattern.compile("\\b(rehabilit\\w*|alivi\\w*|corrig\\w*|correg\\w*|correccion\\w*"
			+ "|previen\\w*|prevenir\\w*|prevencion\\w*|cura|curar\\w*|cura[ns]|trata|tratar\\w*|tratamiento\\w*"
			+ "|diagnostic\\w*|detecta\\w*|detectar\\w*)\\b|seguro para (tu|tus)\\b|libre de dopaje"
			+ "|\\bevit\\w*\\s+(la\\s+|las\\s+)?lesion\\w*");
	private static final Pattern DOI_O_URL = Pattern.compile("(?i)\\b10\\.\\d{4,9}/|https?://|www\\.|\\bdoi\\b");
	private static final Pattern CIFRA = Pattern.compile("\\d+(?:[.,]\\d+)?");
	/** Un id de referencia escrito en el texto («r1») no es una cifra. */
	private static final Pattern ID_REFERENCIA = Pattern.compile("\\br\\d{1,2}\\b");
	private static final Pattern MARCAS = Pattern.compile("\\p{M}+");
	private static final Pattern ESPACIOS = Pattern.compile("\\s+");

	private ValidadorResultados() {
	}

	/** {@code transcribir_limitaciones}: códigos, longitudes, citas literales y {@code requiereRevision} coherente. */
	public static Optional<ResultadoTranscripcion> transcripcion(JsonNode r, String texto) {
		if (!objetoCon(r, CAMPOS_TRANSCRIPCION) || !r.get("restricciones").isArray()
				|| !r.get("ambiguedades").isArray() || !r.get("requiereRevision").isBoolean()
				|| r.get("restricciones").size() > MAXIMO_RESTRICCIONES
				|| r.get("ambiguedades").size() > MAXIMO_AMBIGUEDADES) {
			return Optional.empty();
		}
		String fuente = compacto(texto);
		List<RestriccionPropuesta> restricciones = new ArrayList<>();
		for (JsonNode n : r.get("restricciones")) {
			Optional<RestriccionPropuesta> p = restriccion(n, fuente);
			if (p.isEmpty()) {
				return Optional.empty();
			}
			restricciones.add(p.get());
		}
		List<Ambiguedad> ambiguedades = new ArrayList<>();
		for (JsonNode n : r.get("ambiguedades")) {
			if (!objetoCon(n, CAMPOS_AMBIGUEDAD) || !cita(n.get("cita"), fuente)
					|| !MOTIVOS_AMBIGUEDAD.contains(textoDe(n.get("motivo")))) {
				return Optional.empty();
			}
			ambiguedades.add(new Ambiguedad(n.get("cita").asString(), n.get("motivo").asString()));
		}
		boolean revisar = r.get("requiereRevision").asBoolean();
		if (!revisar && (!ambiguedades.isEmpty() || restricciones.isEmpty())) {
			return Optional.empty();
		}
		return Optional.of(new ResultadoTranscripcion(restricciones, ambiguedades, revisar));
	}

	private static Optional<RestriccionPropuesta> restriccion(JsonNode n, String fuente) {
		if (!objetoCon(n, CAMPOS_RESTRICCION) || !cita(n.get("cita"), fuente)) {
			return Optional.empty();
		}
		String region = nuloOTexto(n.get("region"));
		String patron = nuloOTexto(n.get("patron"));
		boolean valida = (region != null || patron != null)
				&& (region == null || codigos(Region.values()).contains(region))
				&& (patron == null || codigos(Patron.values()).contains(patron))
				&& codigos(Lado.values()).contains(textoDe(n.get("lado")))
				&& codigos(TipoRestriccion.values()).contains(textoDe(n.get("tipo")))
				&& codigos(Estado.values()).contains(textoDe(n.get("estado")))
				&& codigos(Origen.values()).contains(textoDe(n.get("origen")));
		return valida ? Optional.of(new RestriccionPropuesta(region, n.get("lado").asString(), patron,
				n.get("tipo").asString(), n.get("estado").asString(), n.get("origen").asString(),
				n.get("cita").asString())) : Optional.empty();
	}

	/**
	 * {@code explicar_ejercicio}: texto de 1 a 900 caracteres, solo ids de referencia dados y sin repetir, sin términos
	 * prohibidos, sin DOI ni URL, y sin cifras que no estuvieran en el ejercicio, los hechos o las citas dadas.
	 */
	public static Optional<ResultadoExplicacion> explicacion(JsonNode r, CargaExplicacion carga) {
		if (!objetoCon(r, CAMPOS_EXPLICACION) || !r.get("texto").isString() || !r.get("referencias").isArray()) {
			return Optional.empty();
		}
		String texto = r.get("texto").asString();
		Set<String> dados = carga.referencias().stream().map(Referencia::id).collect(Collectors.toSet());
		List<String> citadas = new ArrayList<>();
		for (JsonNode id : r.get("referencias")) {
			if (!id.isString() || !dados.contains(id.asString()) || citadas.contains(id.asString())) {
				return Optional.empty();
			}
			citadas.add(id.asString());
		}
		String normal = normalizar(texto);
		boolean valida = !texto.isBlank() && texto.length() <= LARGO_EXPLICACION && !PROHIBIDOS.matcher(normal).find()
				&& !DOI_O_URL.matcher(texto).find() && cifrasConocidas(texto, carga);
		return valida ? Optional.of(new ResultadoExplicacion(texto, citadas)) : Optional.empty();
	}

	private static boolean cifrasConocidas(String texto, CargaExplicacion carga) {
		Set<String> conocidas = new HashSet<>();
		Stream.of(Stream.of(carga.ejercicio()), carga.hechos().stream(), carga.referencias().stream().map(Referencia::cita))
				.flatMap(t -> t).forEach(t -> cifras(t, conocidas));
		Set<String> usadas = new HashSet<>();
		cifras(ID_REFERENCIA.matcher(texto).replaceAll(""), usadas);
		return conocidas.containsAll(usadas);
	}

	private static void cifras(String texto, Set<String> destino) {
		Matcher m = CIFRA.matcher(texto);
		while (m.find()) {
			destino.add(m.group().replace(',', '.'));
		}
	}

	/** Sin tildes ni diacríticos y en minúsculas. */
	static String normalizar(String texto) {
		return MARCAS.matcher(Normalizer.normalize(texto, Normalizer.Form.NFKD)).replaceAll("")
				.toLowerCase(Locale.ROOT);
	}

	/** Normalizado y sin espacios: así se compara una cita con el texto. */
	static String compacto(String texto) {
		return ESPACIOS.matcher(normalizar(texto)).replaceAll("");
	}

	private static boolean cita(JsonNode n, String fuente) {
		if (n == null || !n.isString() || n.asString().isBlank() || n.asString().length() > LARGO_CITA) {
			return false;
		}
		String cita = compacto(n.asString());
		return !cita.isEmpty() && fuente.contains(cita);
	}

	/** Un objeto con exactamente esos campos ({@code additionalProperties: false} y todos obligatorios). */
	private static boolean objetoCon(JsonNode n, Set<String> campos) {
		if (n == null || !n.isObject() || n.size() != campos.size()) {
			return false;
		}
		return campos.stream().allMatch(n::has);
	}

	private static String textoDe(JsonNode n) {
		return n != null && n.isString() ? n.asString() : null;
	}

	private static String nuloOTexto(JsonNode n) {
		return n == null || n.isNull() ? null : textoDe(n) == null ? "\0" : n.asString();
	}

	private static Set<String> codigos(Enum<?>[] valores) {
		return Stream.of(valores).map(v -> v.name().toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
	}
}
