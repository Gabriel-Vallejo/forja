package es.forja.trabajos;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import es.forja.trabajos.modelo.Cargas.CargaExplicacion;
import es.forja.trabajos.modelo.Cargas.Referencia;
import es.forja.trabajos.servicio.ValidadorResultados;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** El backend no se fía del worker (ADR 0010 §5.2): cada resultado se valida contra su esquema cerrado. */
class ValidadorResultadosTest {

	private static final JsonMapper JSON = JsonMapper.builder().build();
	private static final String TEXTO = "Me duele la Rodilla izquierda al bajar   en sentadilla profunda.";
	private static final CargaExplicacion CARGA = new CargaExplicacion("Prensa", List.of(
			"Suma 3 series semanales de cuádriceps; el plan te deja en 12 de un objetivo de 14."),
			List.of(new Referencia("r1", "Renaissance Periodization", null)));

	private static JsonNode json(String texto) {
		return JSON.readTree(texto.replace('\'', '"'));
	}

	private static String restriccion(String cita) {
		return "{'region':'rodilla','lado':'izquierdo','patron':'sentadilla','tipo':'limitar_rango',"
				+ "'estado':'actual','origen':'usuario','cita':'" + cita + "'}";
	}

	private static JsonNode transcripcion(String restricciones, String ambiguedades, boolean revisar) {
		return json("{'restricciones':[" + restricciones + "],'ambiguedades':[" + ambiguedades
				+ "],'requiereRevision':" + revisar + "}");
	}

	@Test
	void unaTranscripcionValidaPasaConCitaLiteralSinTildesNiMayusculasNiEspacios() {
		var r = ValidadorResultados.transcripcion(transcripcion(restriccion("rodilla izquierda al bajar en"), "",
				false), TEXTO);

		assertThat(r).isPresent();
		assertThat(r.get().restricciones()).singleElement()
				.satisfies(p -> assertThat(p.region()).isEqualTo("rodilla"));
	}

	@Test
	void unaCitaQueNoEstaEnElTextoSeRechaza() {
		assertThat(ValidadorResultados.transcripcion(transcripcion(restriccion("me duele el hombro"), "", false),
				TEXTO)).isEmpty();
	}

	@ParameterizedTest
	@ValueSource(strings = { "'region':'rodilla'", "'lado':'izquierdo'", "'tipo':'limitar_rango'",
			"'origen':'usuario'", "'estado':'actual'" })
	void unCodigoQueNoExisteSeRechaza(String campo) {
		String mala = restriccion("rodilla").replace(campo, campo.replaceAll(":'[^']+'", ":'inventado'"));

		assertThat(ValidadorResultados.transcripcion(transcripcion(mala, "", false), TEXTO)).isEmpty();
	}

	@Test
	void sinZonaNiPatronOConCamposDeMasSeRechaza() {
		String sinNada = restriccion("rodilla").replace("'rodilla','lado'", "null,'lado'")
				.replace("'sentadilla','tipo'", "null,'tipo'");
		String deMas = restriccion("rodilla").replace("{", "{'extra':1,");

		assertThat(ValidadorResultados.transcripcion(transcripcion(sinNada, "", false), TEXTO)).isEmpty();
		assertThat(ValidadorResultados.transcripcion(transcripcion(deMas, "", false), TEXTO)).isEmpty();
	}

	@Test
	void conAmbiguedadesOSinRestriccionesTieneQuePedirRevision() {
		String ambigua = "{'cita':'al bajar','motivo':'sin_zona'}";

		assertThat(ValidadorResultados.transcripcion(transcripcion("", ambigua, false), TEXTO)).isEmpty();
		assertThat(ValidadorResultados.transcripcion(transcripcion("", "", false), TEXTO)).isEmpty();
		assertThat(ValidadorResultados.transcripcion(transcripcion("", ambigua, true), TEXTO)).isPresent();
		assertThat(ValidadorResultados.transcripcion(transcripcion("", "{'cita':'al bajar','motivo':'otro'}", true),
				TEXTO)).isEmpty();
	}

	@Test
	void masDeDiezRestriccionesSeRechaza() {
		String once = String.join(",", java.util.Collections.nCopies(11, restriccion("rodilla")));

		assertThat(ValidadorResultados.transcripcion(transcripcion(once, "", false), TEXTO)).isEmpty();
	}

	@Test
	void unaExplicacionValidaPasa() {
		var r = ValidadorResultados.explicacion(json("{'texto':'La prensa suma 3 series de cuádriceps y te "
				+ "acerca a 14.','referencias':['r1']}"), CARGA);

		assertThat(r).isPresent();
		assertThat(r.get().referencias()).containsExactly("r1");
	}

	/**
	 * Caso real (emulador, 2026-12-05): el modelo nombra las fuentes dadas («Pelland 2026») o escribe su id suelto.
	 * Esas cifras no son inventadas; antes se rechazaban casi todas las explicaciones.
	 */
	@ParameterizedTest
	@ValueSource(strings = { "Suma series de cuádriceps, como dice Pelland 2026.", "Según r1, suma series.",
			"Va con la ADR 0002 de Forja." })
	void lasCifrasDeLasFuentesDadasYLosIdsSueltosNoSonInventadas(String texto) {
		CargaExplicacion carga = new CargaExplicacion("Prensa", CARGA.hechos(), List.of(
				new Referencia("r1", "Schoenfeld 2019; Pelland 2026", null),
				new Referencia("r2", "Propuesta de Forja (ADR 0002)", null)));

		assertThat(ValidadorResultados.explicacion(json("{'texto':'" + texto + "','referencias':[]}"), carga))
				.isPresent();
	}

	@ParameterizedTest
	@ValueSource(strings = { "Este ejercicio rehabilita la rodilla.", "Alivia el dolor de espalda.",
			"Previene lesiones.", "Es seguro para tu lesión.", "Detecta desequilibrios.", "Lo dice 10.1234/abc.",
			"Corregir tu técnica.", "Una corrección de postura.", "Evita lesiones.", "Es seguro para tu rodilla.",
			"Mira https://ejemplo.es", "Haz 5 series.", "" })
	void unaExplicacionConTerminosProhibidosDoiUrlOCifrasInventadasSeRechaza(String texto) {
		assertThat(ValidadorResultados.explicacion(json("{'texto':'" + texto + "','referencias':[]}"), CARGA))
				.isEmpty();
	}

	@Test
	void unaExplicacionQueCitaUnIdNoDadoOLargaSeRechaza() {
		assertThat(ValidadorResultados.explicacion(json("{'texto':'Bien.','referencias':['r2']}"), CARGA)).isEmpty();
		assertThat(ValidadorResultados.explicacion(json("{'texto':'" + "a".repeat(901) + "','referencias':[]}"),
				CARGA)).isEmpty();
		assertThat(ValidadorResultados.explicacion(json("{'texto':'Bien.','referencias':[],'x':1}"), CARGA))
				.isEmpty();
	}
}
