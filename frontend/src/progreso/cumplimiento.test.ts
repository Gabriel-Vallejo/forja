import { cumplimiento } from './cumplimiento';

const semana = (dias: number) => ({ lunes: '2026-11-02', dias: Array.from({ length: 7 }, (_, i) => i < dias) });
const resumen = (dias: number[], objetivoSemanal = 3, diasEntrenados = dias.reduce((a, b) => a + b, 0)) => ({
  ultimasSemanas: dias.map(semana),
  objetivoSemanal,
  diasEntrenados,
});

describe('cumplimiento: días hechos frente a previstos en las semanas completas (INV-24)', () => {
  test('una semana sin sesiones cuenta como prevista y no hecha; la semana en curso no cuenta', () => {
    expect(cumplimiento(resumen([3, 0, 2, 1]))).toEqual({ hechos: 5, previstos: 9, semanas: 3 });
  });

  test('una sesión de más no compensa otra semana', () => {
    expect(cumplimiento(resumen([5, 2, 0]))).toEqual({ hechos: 5, previstos: 6, semanas: 2 });
  });

  test('al cambiar de plan se mide todo con los días de ahora', () => {
    expect(cumplimiento(resumen([3, 3, 1], 4))).toEqual({ hechos: 6, previstos: 8, semanas: 2 });
  });

  test('las semanas anteriores a la primera sesión no cuentan', () => {
    expect(cumplimiento(resumen([0, 0, 3, 1]))).toEqual({ hechos: 3, previstos: 3, semanas: 1 });
  });

  test('si ya entrenaba antes del mapa, sus semanas vacías sí cuentan', () => {
    expect(cumplimiento(resumen([0, 3, 1], 3, 40))).toEqual({ hechos: 3, previstos: 6, semanas: 2 });
  });

  test('sin ninguna semana completa no hay cifra', () => {
    expect(cumplimiento(resumen([2]))).toBeUndefined();
    expect(cumplimiento(resumen([0, 0, 1]))).toBeUndefined();
  });
});
