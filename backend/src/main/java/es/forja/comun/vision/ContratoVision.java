package es.forja.comun.vision;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

import org.jspecify.annotations.Nullable;

/**
 * Respuestas de {@code vision-service} (ADR 0010 §5.1). El backend no se fía de ellas: cada una se valida (códigos de
 * la lista cerrada y longitudes) antes de llegar a la app; si algo no cuadra, la ruta responde 503.
 */
public final class ContratoVision {

	static final int LARGO_VERSION = 100;
	static final int LARGO_TEXTO = 200;
	static final int LARGO_AVISO = 500;
	static final int LARGO_URL = 500;
	static final int LARGO_MOTIVO = 300;
	static final int MAXIMO_HALLAZGOS = 50;
	static final int MAXIMO_FUENTES = 20;
	static final int MAXIMO_BANDERAS = 20;
	private static final Pattern CODIGO = Pattern.compile("[a-z][a-z0-9_]{0,59}");

	private ContratoVision() {
	}

	/** Respuesta de {@code POST /v1/pose/analizar}: un tramo por proporción, nunca con confianza alta. */
	public record AnalisisPose(String versionModelo, List<ProporcionMedida> proporciones) {

		boolean valido() {
			return texto(versionModelo, LARGO_VERSION) && proporciones != null && proporciones.size() <= 2
					&& proporciones.stream().allMatch(p -> p != null && p.valida())
					&& proporciones.stream().map(ProporcionMedida::nombre).distinct().count() == proporciones.size();
		}
	}

	/** @param tramo {@code corto}, {@code medio}, {@code largo} o {@code indeterminado} (este no se guarda) */
	public record ProporcionMedida(String nombre, String tramo, String confianza) {

		public static final String INDETERMINADO = "indeterminado";

		boolean valida() {
			return Set.of("femur_torso", "humero_antebrazo").contains(nombre)
					&& Set.of("corto", "medio", "largo", INDETERMINADO).contains(tramo)
					&& Set.of("media", "baja").contains(confianza);
		}
	}

	/** Respuesta de {@code POST /v1/suplementos/escanear}. Riesgo por ingredientes declarados, nunca otra cosa. */
	public record EscaneoSuplemento(String veredicto, boolean lecturaIncompleta, double confianzaOcr,
			String versionOcr, String versionLista, boolean listaCaducada, CoberturaAlertas coberturaAlertas, List<Hallazgo> hallazgos,
			List<String> sellos, String aviso) {

		boolean valido() {
			return Set.of("PROHIBIDO", "ALERTA_SANITARIA", "PRECAUCION", "NO_LEGIBLE", "SIN_HALLAZGOS_EN_LISTA")
					.contains(veredicto) && confianzaOcr >= 0 && confianzaOcr <= 1
					&& texto(versionOcr, LARGO_VERSION) && texto(versionLista, LARGO_VERSION)
					&& coberturaAlertas != null && coberturaAlertas.valida() && hallazgos != null
					&& hallazgos.size() <= MAXIMO_HALLAZGOS && hallazgos.stream().allMatch(h -> h != null && h.valido())
					&& sellos != null && Set.of("informed_sport", "nsf_sport").containsAll(sellos)
					&& sellos.stream().distinct().count() == sellos.size()
					&& texto(aviso, LARGO_AVISO) && !aviso.toLowerCase(Locale.ROOT).contains("libre de dopaje")
					// La incertidumbre nunca borra un hallazgo: con hallazgos no sale «sin hallazgos» ni «no legible».
					&& !(Set.of("SIN_HALLAZGOS_EN_LISTA", "NO_LEGIBLE").contains(veredicto) && !hallazgos.isEmpty());
		}
	}

	public record CoberturaAlertas(List<String> fuentes, int alertas, String fechaCorte, boolean completa) {

		boolean valida() {
			return fuentes != null && fuentes.size() <= MAXIMO_FUENTES
					&& fuentes.stream().allMatch(f -> texto(f, LARGO_TEXTO)) && alertas >= 0 && fecha(fechaCorte);
		}
	}

	public record Hallazgo(String sustancia, String categoria, String ambito, String coincidencia, String textoLeido,
			@Nullable String url) {

		boolean valido() {
			return texto(sustancia, LARGO_TEXTO) && texto(categoria, LARGO_TEXTO)
					&& Set.of("siempre", "en_competicion", "ciertos_deportes", "alerta", "vigilancia").contains(ambito)
					&& Set.of("exacta", "aproximada").contains(coincidencia) && texto(textoLeido, LARGO_TEXTO)
					&& (url == null || url.length() <= LARGO_URL && url.startsWith("https://"));
		}
	}

	/** Una bandera roja de texto libre, decidida por reglas. */
	public record BanderaTexto(String codigo, String nivel, String motivo) {

		public static final String URGENCIAS_HOY = "urgencias_hoy";

		boolean valida() {
			return codigo != null && CODIGO.matcher(codigo).matches()
					&& Set.of(URGENCIAS_HOY, "profesional_en_dias").contains(nivel) && texto(motivo, LARGO_MOTIVO);
		}
	}

	record RespuestaBanderasVision(List<BanderaTexto> banderas) {

		boolean valida() {
			return banderas != null && banderas.size() <= MAXIMO_BANDERAS
					&& banderas.stream().allMatch(b -> b != null && b.valida());
		}
	}

	record CuerpoError(String codigo) {
	}

	private static boolean texto(String valor, int largo) {
		return valor != null && !valor.isBlank() && valor.length() <= largo;
	}

	private static boolean fecha(String valor) {
		try {
			return valor != null && LocalDate.parse(valor) != null;
		} catch (DateTimeParseException e) {
			return false;
		}
	}
}
