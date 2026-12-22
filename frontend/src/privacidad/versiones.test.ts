import { consentimiento } from '../pruebas/dobles';
import { porRenovar } from './versiones';

describe('porRenovar', () => {
  test('pide de nuevo los que se dieron con un texto anterior y deja los vigentes', () => {
    const lista = [
      consentimiento('limitaciones', { versionTexto: 'v4' }),
      consentimiento('medidas_salud', { versionTexto: 'v2' }),
    ];

    expect(porRenovar(lista)).toEqual(['medidas_salud']);
  });

  test('limitaciones va por la v4: los de la v2 y la v3 se piden de nuevo', () => {
    expect(porRenovar([consentimiento('limitaciones', { versionTexto: 'v2' })])).toEqual(['limitaciones']);
    expect(porRenovar([consentimiento('limitaciones', { versionTexto: 'v3' })])).toEqual(['limitaciones']);
  });

  test('los tipos sin texto propio en la app (lesiones) no se piden', () => {
    expect(porRenovar([consentimiento('lesiones', { versionTexto: 'v0' })])).toEqual([]);
  });

  test('uno dado con un texto posterior (otra app más nueva) no se pide', () => {
    expect(porRenovar([consentimiento('limitaciones', { versionTexto: 'v5' })])).toEqual([]);
  });

  test('sin consentimientos no hay nada que renovar', () => {
    expect(porRenovar([])).toEqual([]);
  });
});
