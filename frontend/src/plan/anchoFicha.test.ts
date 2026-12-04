import { cabeJuntoAlCuerpo } from './anchoFicha';

describe('nombre del ejercicio junto a la figura', () => {
  test('en 320 dp «SENTADILLA» no cabe al lado: la figura baja', () => {
    expect(cabeJuntoAlCuerpo('SENTADILLA CON BARRA', 320, 196, 26, 1)).toBe(false);
  });

  test('en un móvil ancho cabe', () => {
    expect(cabeJuntoAlCuerpo('SENTADILLA CON BARRA', 411, 196, 26, 1)).toBe(true);
  });

  test('manda la palabra más larga, no el nombre entero, y la letra agrandada cuenta', () => {
    expect(cabeJuntoAlCuerpo('CURL DE PIE CON UNA MANO', 320, 196, 26, 1)).toBe(true);
    expect(cabeJuntoAlCuerpo('SENTADILLA CON BARRA', 411, 196, 26, 1.5)).toBe(false);
  });
});
