package es.forja.dieta.modelo;

/** Objetivos diarios: energía en kilocalorías y proteína en gramos. Son estimaciones, no una pauta médica. */
public record ObjetivosDieta(int kcalReposo, int kcalDiarias, int proteinaGramos, double proteinaPorKilo) {
}
