package es.forja.entreno.plan.modelo;

import java.util.List;

/**
 * Las plantillas que ofrece Forja. Cada hueco lleva sus ejercicios revisados por orden de preferencia; se coge el
 * primero que encaje con el material y las limitaciones. Sin planchas: van por tiempo y aquí todo va por repeticiones.
 * Todo es heurística de entrenadores.
 */
public final class CatalogoPlantillas {

	/** @param opcional se quita si falta un ejercicio que encaje o si el día no cabe en los minutos */
	public record Hueco(List<String> candidatos, int series, int repeticionesMin, int repeticionesMax,
			int rirObjetivo, boolean opcional) {
	}

	public record DiaBase(String nombre, List<Hueco> huecos) {
	}

	/** @param frecuencias días por semana que admite; la primera es la de por defecto */
	public record Base(String codigo, String nombre, String descripcion, List<Integer> frecuencias,
			List<DiaBase> dias) {
	}

	private static final List<String> SENTADILLA = List.of("Barbell_Squat", "Hack_Squat", "Leg_Press",
			"Goblet_Squat");
	private static final List<String> BISAGRA = List.of("Romanian_Deadlift", "Stiff-Legged_Dumbbell_Deadlift",
			"Barbell_Hip_Thrust", "Single_Leg_Glute_Bridge");
	private static final List<String> PESO_MUERTO = List.of("Barbell_Deadlift", "Trap_Bar_Deadlift",
			"Barbell_Hip_Thrust", "Romanian_Deadlift", "Stiff-Legged_Dumbbell_Deadlift");
	private static final List<String> ZANCADA = List.of("Dumbbell_Lunges", "forja_sentadilla_bulgara",
			"Split_Squat_with_Dumbbells", "Barbell_Lunge");
	private static final List<String> PRESS_PLANO = List.of("Barbell_Bench_Press_-_Medium_Grip",
			"Dumbbell_Bench_Press", "Machine_Bench_Press", "Pushups");
	private static final List<String> PRESS_INCLINADO = List.of("Incline_Dumbbell_Press",
			"Barbell_Incline_Bench_Press_-_Medium_Grip", "Dips_-_Chest_Version", "Pushups");
	private static final List<String> PRESS_HOMBRO = List.of("Standing_Military_Press", "Dumbbell_Shoulder_Press",
			"Seated_Dumbbell_Press", "Leverage_Shoulder_Press");
	private static final List<String> REMO = List.of("Bent_Over_Barbell_Row", "Seated_Cable_Rows",
			"One-Arm_Dumbbell_Row", "Leverage_Iso_Row");
	private static final List<String> TIRON_VERTICAL = List.of("Wide-Grip_Lat_Pulldown", "Pullups", "Chin-Up",
			"Underhand_Cable_Pulldowns");
	private static final List<String> BICEPS = List.of("Barbell_Curl", "Incline_Dumbbell_Curl", "Hammer_Curls");
	private static final List<String> TRICEPS = List.of("Triceps_Pushdown", "Standing_Dumbbell_Triceps_Extension",
			"Machine_Triceps_Extension", "EZ-Bar_Skullcrusher");
	private static final List<String> ELEVACION = List.of("Side_Lateral_Raise", "Cable_Seated_Lateral_Raise");
	private static final List<String> HOMBRO_POSTERIOR = List.of("Face_Pull", "Reverse_Flyes",
			"Reverse_Machine_Flyes");
	private static final List<String> CUADRICEPS = List.of("Leg_Extensions", "Single-Leg_Leg_Extension");
	private static final List<String> ISQUIOS = List.of("Seated_Leg_Curl", "Lying_Leg_Curls", "Glute_Ham_Raise");
	private static final List<String> GEMELO = List.of("Standing_Calf_Raises", "Seated_Calf_Raise",
			"Standing_Dumbbell_Calf_Raise");
	private static final List<String> CORE = List.of("Cable_Crunch", "Hanging_Leg_Raise", "Ab_Roller");

	public static final List<Base> TODAS = List.of(cuerpoCompleto(), torsoPierna(), empujeTraccionPierna(),
			fuerzaHipertrofia());

	private CatalogoPlantillas() {
	}

	private static Hueco basico(List<String> candidatos) {
		return new Hueco(candidatos, 3, 6, 10, 2, false);
	}

	private static Hueco pesado(List<String> candidatos) {
		return new Hueco(candidatos, 4, 4, 6, 2, false);
	}

	private static Hueco accesorio(List<String> candidatos) {
		return new Hueco(candidatos, 3, 10, 15, 1, true);
	}

	private static Base cuerpoCompleto() {
		return new Base("cuerpo_completo", "Cuerpo completo", "Todo el cuerpo en cada sesión, de 2 a 3 días.",
				List.of(3, 2), List.of(
						new DiaBase("Cuerpo completo A", List.of(basico(SENTADILLA), basico(PRESS_PLANO), basico(REMO),
								accesorio(ELEVACION), accesorio(CORE))),
						new DiaBase("Cuerpo completo B", List.of(basico(BISAGRA), basico(PRESS_HOMBRO),
								basico(TIRON_VERTICAL), accesorio(BICEPS), accesorio(TRICEPS))),
						new DiaBase("Cuerpo completo C", List.of(basico(ZANCADA), basico(PRESS_INCLINADO), basico(REMO),
								accesorio(ISQUIOS), accesorio(GEMELO)))));
	}

	private static Base torsoPierna() {
		return new Base("torso_pierna", "Torso y pierna", "Dos días de torso y dos de pierna.", List.of(4), List.of(
				new DiaBase("Torso A", List.of(basico(PRESS_PLANO), basico(REMO), basico(PRESS_HOMBRO),
						basico(TIRON_VERTICAL), accesorio(BICEPS), accesorio(TRICEPS))),
				new DiaBase("Pierna A", List.of(basico(SENTADILLA), basico(BISAGRA), accesorio(CUADRICEPS),
						accesorio(GEMELO), accesorio(CORE))),
				new DiaBase("Torso B", List.of(basico(PRESS_INCLINADO), basico(TIRON_VERTICAL), basico(REMO),
						accesorio(ELEVACION), accesorio(HOMBRO_POSTERIOR))),
				new DiaBase("Pierna B", List.of(basico(PESO_MUERTO), basico(ZANCADA), accesorio(ISQUIOS),
						accesorio(GEMELO), accesorio(CORE)))));
	}

	private static Base empujeTraccionPierna() {
		return new Base("empuje_traccion_pierna", "Empuje, tracción y pierna",
				"Un día por patrón, 3 días, o la vuelta dos veces, 6.", List.of(3, 6), List.of(
						new DiaBase("Empuje", List.of(basico(PRESS_PLANO), basico(PRESS_HOMBRO),
								basico(PRESS_INCLINADO), accesorio(ELEVACION), accesorio(TRICEPS))),
						new DiaBase("Tracción", List.of(basico(TIRON_VERTICAL), basico(REMO),
								accesorio(HOMBRO_POSTERIOR), accesorio(BICEPS))),
						new DiaBase("Pierna", List.of(basico(SENTADILLA), basico(BISAGRA), basico(ZANCADA),
								accesorio(ISQUIOS), accesorio(GEMELO)))));
	}

	private static Base fuerzaHipertrofia() {
		return new Base("fuerza_hipertrofia", "Fuerza e hipertrofia",
				"Dos días pesados y dos de más repeticiones.", List.of(4), List.of(
						new DiaBase("Torso, fuerza", List.of(pesado(PRESS_PLANO), pesado(REMO), basico(PRESS_HOMBRO),
								basico(TIRON_VERTICAL))),
						new DiaBase("Pierna, fuerza", List.of(pesado(SENTADILLA), pesado(PESO_MUERTO),
								accesorio(GEMELO), accesorio(CORE))),
						new DiaBase("Torso, volumen", List.of(basico(PRESS_INCLINADO), basico(TIRON_VERTICAL),
								basico(REMO), accesorio(ELEVACION), accesorio(BICEPS), accesorio(TRICEPS))),
						new DiaBase("Pierna, volumen", List.of(basico(ZANCADA), basico(BISAGRA), accesorio(CUADRICEPS),
								accesorio(ISQUIOS), accesorio(GEMELO)))));
	}
}
