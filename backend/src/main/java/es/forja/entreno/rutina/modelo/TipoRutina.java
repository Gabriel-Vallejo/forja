package es.forja.entreno.rutina.modelo;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import es.forja.restricciones.modelo.Patron;

/**
 * Cómo se reparte la semana. Con {@link #AUTO} decide Forja; con el resto, cada día solo admite los ejercicios de su
 * bloque (la zona media entra cualquier día) y los bloques se turnan en orden. Ningún tipo es mejor que otro: son
 * repartos habituales de gimnasio, y las limitaciones, los topes y el material mandan igual.
 */
public enum TipoRutina {

	AUTO("Que elija Forja", "Reparte según tus días, tu tiempo y tu material.", List.of()),
	TORSO_PIERNA("Torso y pierna", "Alterna un día de torso y uno de pierna.",
			List.of(Bloque.TORSO, Bloque.PIERNA)),
	ANTERIOR_POSTERIOR("Anterior y posterior",
			"Alterna cuádriceps, pecho, hombro y tríceps con isquios, glúteo, espalda y bíceps.",
			List.of(Bloque.ANTERIOR, Bloque.POSTERIOR)),
	EMPUJE_TIRON_PIERNA("Empuje, tirón y pierna", "Un día de empuje, uno de tirón y uno de pierna, y vuelta a empezar.",
			List.of(Bloque.EMPUJE, Bloque.TIRON, Bloque.PIERNA)),
	FULL_BODY("Full body", "Torso y pierna en todas las sesiones.", List.of(Bloque.FULL_BODY));

	/** Menos candidatos de un bloque no dan para una sesión. */
	static final int CANDIDATOS_MINIMOS_POR_BLOQUE = 3;

	private static final Set<Patron> PIERNAS = Set.of(Patron.SENTADILLA, Patron.BISAGRA, Patron.ZANCADA,
			Patron.AISLAMIENTO_PIERNA);
	private static final Set<Patron> EMPUJES = Set.of(Patron.EMPUJE_HORIZONTAL, Patron.EMPUJE_VERTICAL);
	private static final Set<String> BRAZO_Y_HOMBRO_DE_EMPUJE = Set.of("triceps", "deltoides_anterior",
			"deltoides_lateral", "pecho");
	private static final Set<String> BRAZO_Y_HOMBRO_DE_TIRON = Set.of("biceps", "antebrazos", "deltoides_posterior",
			"trapecio", "dorsales", "espalda_media");
	private static final Set<String> PIERNA_ANTERIOR = Set.of("cuadriceps", "aductores");

	/** Lo que se entrena en un día. {@code nombre} es como se llama ese día en el plan. */
	public enum Bloque {

		TORSO("TORSO", "torso"), PIERNA("PIERNA", "pierna"), ANTERIOR("ANTERIOR", "la parte anterior"),
		POSTERIOR("POSTERIOR", "la parte posterior"), EMPUJE("EMPUJE", "empuje"), TIRON("TIRÓN", "tirón"),
		FULL_BODY("FULL BODY", "full body");

		private final String nombre;
		private final String enFrase;

		Bloque(String nombre, String enFrase) {
			this.nombre = nombre;
			this.enFrase = enFrase;
		}

		public String nombre() {
			return nombre;
		}

		/** Si el ejercicio es de este bloque, sin contar la zona media ni lo demás que entra cualquier día. */
		public boolean propio(EjercicioRutina e) {
			Patron p = e.patron();
			return switch (this) {
				case TORSO -> EMPUJES.contains(p) || Patron.TRACCIONES.contains(p) || p == Patron.AISLAMIENTO_BRAZO;
				case PIERNA -> PIERNAS.contains(p);
				case EMPUJE -> EMPUJES.contains(p) || aislado(e, Patron.AISLAMIENTO_BRAZO, BRAZO_Y_HOMBRO_DE_EMPUJE);
				case TIRON -> Patron.TRACCIONES.contains(p)
						|| aislado(e, Patron.AISLAMIENTO_BRAZO, BRAZO_Y_HOMBRO_DE_TIRON);
				case ANTERIOR -> p == Patron.SENTADILLA || p == Patron.ZANCADA || EMPUJE.propio(e)
						|| aislado(e, Patron.AISLAMIENTO_PIERNA, PIERNA_ANTERIOR);
				case POSTERIOR -> p == Patron.BISAGRA || TIRON.propio(e)
						|| p == Patron.AISLAMIENTO_PIERNA && !aislado(e, p, PIERNA_ANTERIOR);
				case FULL_BODY -> PIERNAS.contains(p) || TORSO.propio(e);
			};
		}

		private static boolean aislado(EjercicioRutina e, Patron patron, Set<String> musculos) {
			return e.patron() == patron
					&& musculos.stream().anyMatch(m -> e.pesoDoble(m) == EjercicioRutina.PESO_PRIMARIO);
		}
	}

	private final String nombre;
	private final String descripcion;
	private final List<Bloque> ciclo;

	TipoRutina(String nombre, String descripcion, List<Bloque> ciclo) {
		this.nombre = nombre;
		this.descripcion = descripcion;
		this.ciclo = ciclo;
	}

	public String nombre() {
		return nombre;
	}

	public String descripcion() {
		return descripcion;
	}

	/** El bloque de cada día de la semana, en orden; vacío con {@link #AUTO}. */
	public List<Bloque> reparto(int dias) {
		return ciclo.isEmpty() ? List.of()
				: java.util.stream.IntStream.range(0, dias).mapToObj(d -> ciclo.get(d % ciclo.size())).toList();
	}

	/** Si el ejercicio puede ir el día {@code dia} (el primero es 0). */
	public boolean admite(EjercicioRutina e, int dia) {
		return ciclo.isEmpty() || !Bloque.FULL_BODY.propio(e) || ciclo.get(dia % ciclo.size()).propio(e);
	}

	/** Por qué no se puede hacer con esos días y esos candidatos; vacío si cabe. */
	public Optional<String> porQueNoCabe(int dias, List<EjercicioRutina> candidatos) {
		if (dias < ciclo.size()) {
			return Optional.of("%s necesita al menos %d días por semana.".formatted(nombre, ciclo.size()));
		}
		return ciclo.stream()
				.filter(b -> candidatos.stream().filter(b::propio).count() < CANDIDATOS_MINIMOS_POR_BLOQUE
						|| candidatos.stream().noneMatch(e -> e.compuesto() && b.propio(e)))
				.findFirst()
				.map(b -> "Con tu material, tus exclusiones y tus limitaciones no quedan ejercicios suficientes de %s."
						.formatted(b.enFrase));
	}
}
