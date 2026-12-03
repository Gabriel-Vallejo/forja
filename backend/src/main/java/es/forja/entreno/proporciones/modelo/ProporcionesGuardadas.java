package es.forja.entreno.proporciones.modelo;

import java.util.List;

/**
 * Los tramos guardados del usuario (ADR 0010 §5.4), uno por proporción como mucho. Es lo que devuelven {@code GET} y
 * {@code PUT /api/v1/perfil/proporciones} y lo que se exporta.
 */
public record ProporcionesGuardadas(List<ProporcionGuardada> proporciones) {

	public static final ProporcionesGuardadas NINGUNA = new ProporcionesGuardadas(List.of());

	public ProporcionesGuardadas {
		proporciones = List.copyOf(proporciones);
	}

	/**
	 * @param nombre {@code femur_torso}, {@code humero_antebrazo} o {@code envergadura_altura}
	 * @param tramo {@code corto}, {@code medio} o {@code largo}
	 * @param origen {@code foto} o {@code manual}
	 */
	public record ProporcionGuardada(String nombre, String tramo, String origen) {

		public static final String FOTO = "foto";
		public static final String MANUAL = "manual";
	}
}
