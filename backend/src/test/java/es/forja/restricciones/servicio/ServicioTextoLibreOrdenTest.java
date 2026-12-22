package es.forja.restricciones.servicio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.vision.ClienteVision;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.cuenta.servicio.LimitadorIntentos;
import es.forja.restricciones.banderas.RespuestasGuiadas;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.trabajos.servicio.ServicioTrabajos;

/** Un texto que no llega a encolarse no puede levantar el bloqueo que puso el anterior. */
class ServicioTextoLibreOrdenTest {

	private static final RespuestasGuiadas SIN_SENALES = new RespuestasGuiadas(Map.of(), false, false, false, false,
			false, false, false, false, false, false);

	@Test
	void siNoSePuedeEncolarElBloqueoNoSeToca() {
		ClienteVision vision = mock(ClienteVision.class);
		ServicioBloqueo bloqueo = mock(ServicioBloqueo.class);
		ServicioTrabajos trabajos = mock(ServicioTrabajos.class);
		when(vision.banderas(any())).thenReturn(List.of());
		when(trabajos.crear(org.mockito.ArgumentMatchers.anyLong(), any(), any(), any()))
				.thenThrow(new IllegalStateException("cola llena"));
		ServicioTextoLibre servicio = new ServicioTextoLibre(mock(ServicioConsentimientos.class),
				mock(LimitadorIntentos.class), vision, bloqueo, trabajos, true);

		assertThatThrownBy(() -> servicio.evaluar(UUID.randomUUID(), "molestia leve", SIN_SENALES, null))
				.isInstanceOf(IllegalStateException.class);
		verifyNoInteractions(bloqueo);
	}

	@Test
	void desactivadoNoMandaElTextoANingunSitioAunqueHayaVision() {
		ClienteVision vision = mock(ClienteVision.class);
		ServicioBloqueo bloqueo = mock(ServicioBloqueo.class);
		ServicioTrabajos trabajos = mock(ServicioTrabajos.class);
		ServicioTextoLibre servicio = new ServicioTextoLibre(mock(ServicioConsentimientos.class),
				mock(LimitadorIntentos.class), vision, bloqueo, trabajos, false);

		assertThatThrownBy(() -> servicio.evaluar(UUID.randomUUID(), "molestia leve", SIN_SENALES, null))
				.isInstanceOfSatisfying(ErrorNegocio.class,
						e -> assertThat(e.codigo()).isEqualTo("vision_no_disponible"));
		verifyNoInteractions(vision, bloqueo, trabajos);
	}
}
