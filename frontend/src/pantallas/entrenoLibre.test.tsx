import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { crearAlmacenMemoria } from '../registro/almacenMemoria';
import { crearOutbox } from '../registro/outbox';
import { apiFalsa, planDePrueba, USUARIO_ID } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { EntrenoLibre, HAY_SESION_DEL_PLAN } from './EntrenoLibre';
import { HAY_ENTRENO_LIBRE, SesionEntreno } from './SesionEntreno';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const BANCA = {
  idExterno: 'press_banca', nombre: 'Press de banca', patron: 'empuje_horizontal', nivel: 'principiante', material: ['barra'],
  musculosPrimarios: ['pecho'], musculosSecundarios: [], planificable: true, fuente: 'free-exercise-db', licencia: 'Unlicense', autor: null,
};
const api = () => apiFalsa({ biblioteca: jest.fn().mockResolvedValue([BANCA]), planActual: jest.fn().mockResolvedValue(planDePrueba()) });
const outboxDe = (almacen: ReturnType<typeof crearAlmacenMemoria>) => crearOutbox({ almacen, usuarioActual: async () => USUARIO_ID });

test('no crea la sesión hasta guardar la primera serie, sin día de plan', async () => {
  const almacen = crearAlmacenMemoria();
  await renderizar(<EntrenoLibre />, api(), almacen);
  await fireEvent.changeText(await screen.findByLabelText('Añadir ejercicio'), 'banca');
  await fireEvent.press(screen.getByRole('button', { name: 'Añadir Press de banca' }));
  expect(await almacen.listarSesiones()).toEqual([]);

  await fireEvent.press(screen.getByRole('button', { name: /Serie 1 de Press de banca/ }));
  await fireEvent.changeText(screen.getByLabelText('Peso, Press de banca, serie 1'), '60');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar serie, Press de banca, serie 1' }));

  expect(await screen.findByLabelText(/hecha: 60 kg × 10 · RIR 2$/)).toBeOnTheScreen();
  const [sesion] = await almacen.listarSesiones();
  expect(sesion).toMatchObject({ diaPlan: null, planVersion: null, estado: 'en_curso' });

  await fireEvent.press(screen.getByRole('button', { name: 'Terminar entreno' }));
  await waitFor(async () => expect((await almacen.listarSesiones())[0]).not.toMatchObject({ estado: 'en_curso' }));
  expect(await screen.findByText('Entreno terminado')).toBeOnTheScreen();
});

test('con una sesión del plan a medias no mezcla las dos', async () => {
  const almacen = crearAlmacenMemoria();
  await outboxDe(almacen).empezarSesion({ diaPlan: 1, planVersion: planDePrueba().uuid });
  await renderizar(<EntrenoLibre />, api(), almacen);
  expect(await screen.findByText(HAY_SESION_DEL_PLAN)).toBeOnTheScreen();
});

test('la sesión del plan no retoma un entreno libre como si fuera el día de hoy', async () => {
  const almacen = crearAlmacenMemoria();
  await outboxDe(almacen).empezarSesion();
  await renderizar(<SesionEntreno />, api(), almacen);
  expect(await screen.findByText(HAY_ENTRENO_LIBRE)).toBeOnTheScreen();
});

test('la exprés de 30 minutos propone ejercicios con tus días y tu material', async () => {
  const vistaPreviaPlan = jest.fn().mockResolvedValue({
    dias: [{ dia: 1, segundos: 1700, ejercicios: [{ idExterno: 'press_banca', nombre: 'Press de banca', series: 3 }] }],
    notas: [], holguras: [], descartes: [],
  });
  await renderizar(<EntrenoLibre />, apiFalsa({ biblioteca: jest.fn().mockResolvedValue([BANCA]), vistaPreviaPlan }), crearAlmacenMemoria());
  const pedir = await screen.findByRole('button', { name: 'Proponme una exprés de 30 min' });
  await waitFor(() => expect(pedir).toBeEnabled());
  await fireEvent.press(pedir);
  await fireEvent.press(await screen.findByRole('button', { name: 'Usar el día 1: Press de banca' }));
  expect(vistaPreviaPlan).toHaveBeenCalledWith(expect.objectContaining({ minutosPorSesion: 30, diasPorSemana: 3 }));
  expect(screen.getByRole('button', { name: /Serie 1 de Press de banca/ })).toBeOnTheScreen();
});

test('al buscar se apartan los bloques para que los resultados queden arriba, y lo tecleado no se pierde', async () => {
  await renderizar(<EntrenoLibre />, api(), crearAlmacenMemoria());
  const buscador = await screen.findByLabelText('Añadir ejercicio');
  await fireEvent.changeText(buscador, 'banca');
  await fireEvent.press(screen.getByRole('button', { name: 'Añadir Press de banca' }));
  await fireEvent.press(screen.getByRole('button', { name: /Serie 1 de Press de banca/ }));
  await fireEvent.changeText(screen.getByLabelText('Peso, Press de banca, serie 1'), '60');

  await fireEvent.changeText(screen.getByLabelText('Añadir ejercicio'), 'pre');
  expect(screen.queryByLabelText('Peso, Press de banca, serie 1')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Proponme una exprés de 30 min' })).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Añadir ejercicio'), '');
  expect(screen.getByLabelText('Peso, Press de banca, serie 1').props.value).toBe('60');
});

test('descartar el entreno borra las series: no se guarda ni se envía nada', async () => {
  const almacen = crearAlmacenMemoria();
  await renderizar(<EntrenoLibre />, api(), almacen);
  await fireEvent.changeText(await screen.findByLabelText('Añadir ejercicio'), 'banca');
  await fireEvent.press(screen.getByRole('button', { name: 'Añadir Press de banca' }));
  await fireEvent.press(screen.getByRole('button', { name: /Serie 1 de Press de banca/ }));
  await fireEvent.changeText(screen.getByLabelText('Peso, Press de banca, serie 1'), '60');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar serie, Press de banca, serie 1' }));
  await screen.findByLabelText(/hecha: 60 kg × 10 · RIR 2$/);

  await fireEvent.press(screen.getByRole('button', { name: 'Descartar entreno' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Sí, descartar' }));

  await waitFor(async () => expect(await almacen.listarSesiones()).toEqual([]));
  expect(mockRouter.dismissTo).toHaveBeenCalledWith('/hoy');
});
