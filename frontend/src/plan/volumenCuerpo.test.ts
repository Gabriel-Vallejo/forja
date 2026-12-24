import { musculosDeVolumen } from './volumenCuerpo';

test('suma los músculos de un grupo y separa los que llegan a la mitad del que más', () => {
  const v = [
    { musculo: 'dorsales', ponderadas: 6 },
    { musculo: 'espalda_media', ponderadas: 4 },
    { musculo: 'pecho', ponderadas: 5 },
    { musculo: 'biceps', ponderadas: 2 },
    { musculo: 'desconocido', ponderadas: 50 },
    { musculo: 'gemelos', ponderadas: 0 },
  ];
  expect(musculosDeVolumen(v)).toEqual([
    { grupo: 'dorsal', rol: 'primario' },
    { grupo: 'pecho', rol: 'primario' },
    { grupo: 'brazos', rol: 'secundario' },
  ]);
});
