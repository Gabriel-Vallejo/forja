package es.forja.entreno.plan.modelo;

import java.util.List;
import java.util.stream.Stream;

import org.jspecify.annotations.Nullable;

import com.fasterxml.jackson.annotation.JsonInclude;

import es.forja.entreno.rutina.modelo.PlanRutina;
import es.forja.entreno.rutina.modelo.PlanRutina.Alternativa;
import es.forja.entreno.rutina.modelo.PlanRutina.Descarte;

/**
 * Lo que se contó al generar y conviene seguir viendo: avisos generales, lo que no cabe y los ejercicios que las
 * limitaciones quitaron o cambiaron. Puede citar limitaciones: solo se guarda cifrado.
 *
 * @param alternativas lo que el solver comparó y descartó; solo se enseña en el «por qué» de cada ejercicio
 */
public record NotasPlan(List<String> avisos, List<Descarte> cambios,
		@JsonInclude(JsonInclude.Include.NON_EMPTY) List<Alternativa> alternativas) {

	private static final List<String> TIPOS_DE_CAMBIO = List.of("restriccion", "sustitucion");

	public NotasPlan {
		avisos = List.copyOf(avisos);
		cambios = List.copyOf(cambios);
		// Las notas guardadas antes no las traen.
		alternativas = alternativas == null ? List.of() : List.copyOf(alternativas);
	}

	/** Lo que acompaña al plan: sin las alternativas, y nulo si no queda nada que contar. */
	public @Nullable NotasPlan delPlan() {
		return avisos.isEmpty() && cambios.isEmpty() ? null : new NotasPlan(avisos, cambios, List.of());
	}

	/** Nulo si no hay nada que contar. */
	public static @Nullable NotasPlan de(PlanRutina plan) {
		List<String> avisos = Stream.concat(plan.notas().stream(),
				plan.holguras().stream().map(PlanRutina.Holgura::mensaje)).toList();
		List<Descarte> cambios = plan.descartes().stream().filter(d -> TIPOS_DE_CAMBIO.contains(d.tipo())).toList();
		return avisos.isEmpty() && cambios.isEmpty() && plan.alternativas().isEmpty() ? null
				: new NotasPlan(avisos, cambios, plan.alternativas());
	}
}
