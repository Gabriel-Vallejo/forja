import { etiquetaMusculo, gruposPrincipales, musculosDelDia } from './musculos';
import { objetivo, planDePrueba } from '../pruebas/dobles';

const [torso, pierna] = planDePrueba().dias;

describe('músculos del plan', () => {
  test('los grupos principales del día son los primarios con más series', () => {
    expect(gruposPrincipales(torso!)).toEqual(['Pecho', 'Dorsal']);
    expect(gruposPrincipales(pierna!)).toEqual(['Cuádriceps']);
  });

  test('los músculos del día no se repiten y el primario gana al secundario', () => {
    const dia = { dia: 1, nombre: 'TORSO', ejercicios: [
      objetivo({ musculos: [{ grupo: 'triceps', rol: 'secundario' }] }),
      objetivo({ musculos: [{ grupo: 'triceps', rol: 'primario' }] }),
    ] };

    expect(musculosDelDia(dia)).toEqual([{ grupo: 'triceps', rol: 'primario' }]);
  });

  test('los secundarios llevan «½» en la etiqueta', () => {
    expect(etiquetaMusculo({ grupo: 'pecho', rol: 'primario' })).toBe('Pecho');
    expect(etiquetaMusculo({ grupo: 'triceps', rol: 'secundario' })).toBe('Tríceps ½');
  });
});
