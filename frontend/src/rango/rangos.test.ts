import type { TablaEstandar } from './estandares';
import { calcularRangos, type Marca } from './rangos';

const cortes = Array.from({ length: 99 }, (_, i) => 50 + i);
const tabla = (levantamiento: TablaEstandar['levantamiento']): TablaEstandar => ({
  levantamiento, metrica: 'kg_1rm', sexo: 'hombre', pesoDesdeKg: 80, pesoHastaKg: 90, muestra: 1000, kg: cortes,
});
const TABLAS = [tabla('banca'), tabla('sentadilla'), tabla('peso_muerto')];
const marca = (cambios: Partial<Marca>): Marca => ({
  idExterno: 'x', nombre: 'Ejercicio', grupos: ['pecho'], pesoKg: 80, repeticiones: 8, e1rmKg: 102, levantamiento: null,
  ...cambios,
});

describe('calcularRangos', () => {
  test('una cuenta nueva no tiene rango global ni rango ni ejercicios en ningún músculo', () => {
    const r = calcularRangos([], TABLAS, 'hombre', 85);

    expect(r.global).toBeNull();
    expect(r.faltaPerfil).toBe(false);
    expect(Object.values(r.musculos).every((m) => m.tipo === 'sin' && m.ejercicios.length === 0 && m.top === null)).toBe(true);
  });

  test('la banca da rango al pecho y al global; un aislamiento sale sin estándar', () => {
    const r = calcularRangos(
      [marca({ nombre: 'Press de banca', levantamiento: 'banca', e1rmKg: 102 }), marca({ nombre: 'Aperturas', e1rmKg: 40 })],
      TABLAS, 'hombre', 85,
    );

    // 102 kg → 53 cortes por debajo → top 47 % → Plata III.
    expect(r.global).toEqual({ tipo: 'plata', grado: 3, top: 47 });
    expect(r.musculos.pecho).toMatchObject({ tipo: 'plata', grado: 3, top: 47 });
    expect(r.musculos.pecho.ejercicios.map((e) => [e.nombre, e.serie, e.tipo])).toEqual([
      ['Press de banca', '80,0 kg × 8', 'plata'],
      ['Aperturas', '80,0 kg × 8', 'sin'],
    ]);
    expect(r.musculos.cuadriceps.tipo).toBe('sin');
  });

  test('el global es la media del top de cada levantamiento', () => {
    const r = calcularRangos(
      [marca({ levantamiento: 'banca', e1rmKg: 102 }), marca({ levantamiento: 'sentadilla', grupos: ['cuadriceps'], e1rmKg: 132 })],
      TABLAS, 'hombre', 85,
    );

    // banca top 47, sentadilla 148 cortes… 132 → 83 → top 17: media 32 → Acero I (30 ≥ 32? no) → Oro III (35).
    expect(r.global?.top).toBe(32);
    expect(r.global).toMatchObject({ tipo: 'oro', grado: 3 });
  });

  test('sin sexo o sin peso no hay rango, y lo dice si hay marcas con estándar', () => {
    const marcas = [marca({ levantamiento: 'banca' })];

    expect(calcularRangos(marcas, TABLAS, 'no_indica', 85)).toMatchObject({ global: null, faltaPerfil: true });
    expect(calcularRangos(marcas, TABLAS, 'hombre', null)).toMatchObject({ global: null, faltaPerfil: true });
    expect(calcularRangos([marca({})], TABLAS, undefined, null).faltaPerfil).toBe(false);
  });

  test('en dominadas y fondos la serie dice el lastre, o el peso corporal si no hay', () => {
    const tablas = [{ ...TABLAS[0]!, levantamiento: 'dominada_lastre' as const, metrica: 'kg_lastre' as const }];
    const r = calcularRangos(
      [
        marca({ nombre: 'Dominadas', grupos: ['dorsal'], levantamiento: 'dominada_lastre', pesoKg: 20, repeticiones: 5, e1rmKg: 80 }),
        marca({ nombre: 'Fondos', grupos: ['triceps'], levantamiento: 'fondo_lastre', pesoKg: 0, repeticiones: 12, e1rmKg: 32 }),
      ],
      tablas, 'hombre', 85,
    );

    expect(r.musculos.dorsal.ejercicios[0]?.serie).toBe('+20,0 kg × 5');
    expect(r.musculos.dorsal.tipo).not.toBe('sin');
    expect(r.musculos.triceps.ejercicios[0]?.serie).toBe('peso corporal × 12');
    // Sin tabla de fondos para su peso: sale sin rango.
    expect(r.musculos.triceps.tipo).toBe('sin');
  });

  describe('sentadilla frontal, estimada desde la sentadilla (Ray 2017)', () => {
    const frontal = (e1rmKg: number) =>
      marca({ idExterno: 'Front_Barbell_Squat', nombre: 'Sentadilla frontal con barra', grupos: ['cuadriceps'], e1rmKg });

    test('en hombres da una franja y no cuenta para el rango del músculo ni el global', () => {
      const r = calcularRangos([frontal(84)], TABLAS, 'hombre', 85);

      // 84/0,90 = 93,3 kg de sentadilla → top 56 % (Plata I); 84/0,78 = 107,7 kg → top 42 % (Oro I).
      expect(r.musculos.cuadriceps.ejercicios).toEqual([
        expect.objectContaining({ tipo: 'sin', estimado: 'Entre Plata I y Oro I' }),
      ]);
      expect(r.musculos.cuadriceps).toMatchObject({ tipo: 'sin', top: null });
      expect(r.global).toBeNull();
      expect(r.faltaPerfil).toBe(false);
    });

    test('si los dos extremos caen en el mismo escalón lo dice una vez', () => {
      const r = calcularRangos([frontal(300)], TABLAS, 'hombre', 85);

      expect(r.musculos.cuadriceps.ejercicios[0]?.estimado).toBe('Forjado, estimado');
    });

    test('en mujeres no hay datos y sale sin estándar', () => {
      const tablas = TABLAS.map((t) => ({ ...t, sexo: 'mujer' as const }));
      const r = calcularRangos([frontal(84)], tablas, 'mujer', 85);

      expect(r.musculos.cuadriceps.ejercicios[0]).toMatchObject({ tipo: 'sin' });
      expect(r.musculos.cuadriceps.ejercicios[0]?.estimado).toBeUndefined();
    });
  });
});
