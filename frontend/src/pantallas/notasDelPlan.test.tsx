import { screen } from '@testing-library/react-native';

import { crearAlmacenMemoria } from '../registro/almacenMemoria';
import { crearOutbox } from '../registro/outbox';
import { apiFalsa, planDePrueba, USUARIO_ID } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { MiPlan } from './MiPlan';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: jest.fn() }));

const NOTAS = {
  avisos: ['Enfoque en pecho: 14 series por semana (sin enfocar, 10).'],
  cambios: [
    { idExterno: 'dips', nombre: 'Fondos', tipo: 'restriccion', motivo: 'Lo has marcado como limitado.' },
    { idExterno: 'x', nombre: 'Máquina que no tienes', tipo: 'material', motivo: 'Sin material.' },
  ],
};
const conNotas = () => ({ ...planDePrueba(), notas: NOTAS });

test('Mi plan enseña las notas guardadas en el servidor, aunque la app se haya reiniciado', async () => {
  await renderizar(<MiPlan />, apiFalsa({ planActual: jest.fn().mockResolvedValue(conNotas()) }));
  expect(await screen.findByText(NOTAS.avisos[0]!)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Ver 1 ejercicio retirado o cambiado' })).toBeOnTheScreen();
});

test('las notas no se guardan en el móvil: pueden hablar de tus limitaciones', async () => {
  const almacen = crearAlmacenMemoria();
  const outbox = crearOutbox({ almacen, usuarioActual: async () => USUARIO_ID });
  await outbox.guardarPlan(conNotas());
  // Lo escrito en el disco, no lo que devuelve la lectura: el esquema podría ocultarlo.
  const escrito = (await almacen.leerPlan(USUARIO_ID))?.json;
  expect(escrito).toContain(planDePrueba().uuid);
  expect(escrito).not.toContain('limitado');
});
