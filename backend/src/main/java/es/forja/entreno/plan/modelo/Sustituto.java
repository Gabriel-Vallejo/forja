package es.forja.entreno.plan.modelo;

/** Un ejercicio por el que se puede cambiar otro. {@code mismoPatron}: repite además el patrón de movimiento. */
public record Sustituto(String idExterno, String nombre, String patron, String material, boolean mismoPatron) {
}
