package es.forja.entreno.plan.modelo;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import es.forja.entreno.rutina.modelo.SolicitudRutina;

/** El APK 0.1.7 sigue mandando «hombros», que ya no existe en el catálogo. */
class AliasHombrosTest {

	@Test
	void lasPreferenciasConHombrosPasanADeltoidesLateral() {
		PreferenciasPlan p = new PreferenciasPlan(List.of(), List.of("hombros", "pecho"), Map.of(), false);

		assertThat(p.prioritarios()).containsExactly("deltoides_lateral", "pecho");
	}

	/** El APK antiguo recibe «deltoides_lateral», no lo reconoce y al tocar «Hombros» manda los dos. */
	@Test
	void elAliasNoDejaElMusculoRepetido() {
		PreferenciasPlan p = new PreferenciasPlan(List.of(), List.of("deltoides_lateral", "hombros"), Map.of(), false);

		assertThat(p.prioritarios()).containsExactly("deltoides_lateral");
	}

	@Test
	void laSolicitudConHombrosPasaADeltoidesLateralYSinPrioritariosSigueIgual() {
		assertThat(new SolicitudRutina(3, 60, List.of("barra"), null, List.of("hombros"), null).prioritarios())
				.containsExactly("deltoides_lateral");
		assertThat(new SolicitudRutina(3, 60, List.of("barra"), null, null, null).prioritarios()).isNull();
	}
}
