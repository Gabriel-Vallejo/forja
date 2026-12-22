package es.forja.dieta.modelo;

/** Objetivos diarios: energía en kilocalorías y proteína en gramos. Son estimaciones, no una pauta médica.
 *
 * @param kcalMinimas margen de ±1 error típico de la ecuación de NASEM alrededor de {@code kcalDiarias}
 */
public record ObjetivosDieta(int kcalReposo, int kcalDiarias, int kcalMinimas, int kcalMaximas, int proteinaGramos, double proteinaPorKilo) {
}
