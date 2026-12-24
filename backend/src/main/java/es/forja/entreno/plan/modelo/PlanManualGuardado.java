package es.forja.entreno.plan.modelo;

import java.util.List;
import java.util.UUID;

/** La versión guardada y lo que conviene revisar de ella. Los avisos no impiden usar el plan. */
public record PlanManualGuardado(UUID uuid, List<String> avisos) {
}
