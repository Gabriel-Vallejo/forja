import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { CrearRutina, SIN_SERVIDOR } from './CrearRutina';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const VISTA = {
  estado: 'OPTIMO',
  dias: [{ dia: 1, segundos: 3300, ejercicios: [{ idExterno: 'press', nombre: 'Press de banca', series: 3 }] }],
  notas: ['Una nota del generador.'],
  holguras: [{ mensaje: 'Faltan 2 series de espalda.' }],
  descartes: [{ idExterno: 'dips', nombre: 'Fondos', tipo: 'restriccion', motivo: 'Lo has marcado como limitado.' }],
};
const conVista = (cambios = {}) => apiFalsa({ vistaPreviaPlan: jest.fn().mockResolvedValue(VISTA), ...cambios });

test('enseña la vista previa sin guardar nada y aplica con los mismos ajustes', async () => {
  const api = conVista();
  await renderizar(<CrearRutina />, api);
  await fireEvent.press(await screen.findByRole('radio', { name: '4' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Generar rutina' }));

  expect(await screen.findByText('Press de banca')).toBeOnTheScreen();
  expect(screen.getByText('Día 1 · 55 min')).toBeOnTheScreen();
  expect(screen.getByText('3 series')).toBeOnTheScreen();
  expect(screen.getByText('Una nota del generador.')).toBeOnTheScreen();
  expect(screen.getByText('Faltan 2 series de espalda.')).toBeOnTheScreen();
  expect(screen.getByText('Fondos')).toBeOnTheScreen();
  expect(api.generarPlan).not.toHaveBeenCalled();
  expect(api.guardarPerfilEntreno).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Aplicar plan' }));
  const ajustes = expect.objectContaining({ diasPorSemana: 4, minutosPorSesion: 60 });
  await waitFor(() => expect(api.generarPlan).toHaveBeenCalledWith(ajustes));
  expect(api.guardarPerfilEntreno).toHaveBeenCalledWith(ajustes);
  await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
});

test('cambiar un ajuste descarta la vista previa', async () => {
  await renderizar(<CrearRutina />, conVista());
  await fireEvent.press(await screen.findByRole('button', { name: 'Generar rutina' }));
  await screen.findByText('Press de banca');
  await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
  await fireEvent.press(await screen.findByRole('radio', { name: '2' }));
  expect(screen.queryByText('Press de banca')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Aplicar plan' })).toBeNull();
});

test('si el servidor todavía no tiene la vista previa, lo dice', async () => {
  const vistaPreviaPlan = jest.fn().mockRejectedValue(new ErrorApi(404, 'No encontrado'));
  await renderizar(<CrearRutina />, conVista({ vistaPreviaPlan }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Generar rutina' }));
  expect(await screen.findByText(SIN_SERVIDOR)).toBeOnTheScreen();
});

test('los músculos prioritarios van en la vista previa y al generar, como mucho dos, y no en el perfil', async () => {
  const api = conVista();
  await renderizar(<CrearRutina />, api);
  for (const nombre of ['Pecho', 'Glúteos', 'Bíceps']) await fireEvent.press(await screen.findByRole('checkbox', { name: nombre }));
  expect(screen.getByRole('checkbox', { name: 'Bíceps' })).not.toBeChecked();

  await fireEvent.press(screen.getByRole('button', { name: 'Generar rutina' }));
  const conPrioritarios = expect.objectContaining({ prioritarios: ['pecho', 'gluteos'] });
  await waitFor(() => expect(api.vistaPreviaPlan).toHaveBeenCalledWith(conPrioritarios));

  await fireEvent.press(await screen.findByRole('button', { name: 'Aplicar plan' }));
  await waitFor(() => expect(api.generarPlan).toHaveBeenCalledWith(conPrioritarios));
  expect(api.guardarPerfilEntreno).toHaveBeenCalledWith(expect.not.objectContaining({ prioritarios: expect.anything() }));
});

test('las tres formas de crearla: plantillas aquí mismo y «Desde cero» abre el plan a mano', async () => {
  await renderizar(<CrearRutina />, conVista());

  await fireEvent.press(screen.getByRole('tab', { name: 'Plantillas' }));
  expect(await screen.findByText('Se adaptan a tu material')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Generar rutina' })).toBeNull();

  await fireEvent.press(screen.getByRole('tab', { name: 'Desde cero' }));
  expect(mockRouter.push).toHaveBeenCalledWith('/plan-manual');
});

const TIPOS = [
  { codigo: 'AUTO', nombre: 'Lo decide Forja', descripcion: 'Según tus días.', cabe: true, motivo: null, reparto: [] },
  { codigo: 'TORSO_PIERNA', nombre: 'Torso y pierna', descripcion: 'Alterna.', cabe: true, motivo: null, reparto: ['Torso', 'Pierna'] },
  { codigo: 'FULL_BODY', nombre: 'Cuerpo entero', descripcion: 'Todo cada día.', cabe: false, motivo: 'No cabe con 6 días.', reparto: [] },
];

test('deja elegir el tipo de rutina y lo manda; el que no cabe dice por qué', async () => {
  const api = conVista({ tiposRutina: jest.fn().mockResolvedValue(TIPOS) });
  await renderizar(<CrearRutina />, api);
  await fireEvent.press(await screen.findByRole('radio', { name: 'Torso y pierna' }));
  expect(screen.getByRole('radio', { name: 'Cuerpo entero' })).toBeDisabled();
  expect(screen.getByText('No cabe con 6 días.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Generar rutina' }));
  await waitFor(() => expect(api.vistaPreviaPlan).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'TORSO_PIERNA' })));
});

test('parte del tipo del plan actual, y volver a «Lo decide Forja» manda AUTO', async () => {
  const api = conVista({ tiposRutina: jest.fn().mockResolvedValue(TIPOS), planActual: jest.fn().mockResolvedValue({ tipo: 'TORSO_PIERNA', dias: [] }) });
  await renderizar(<CrearRutina />, api);
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Torso y pierna' })).toBeSelected());
  await fireEvent.press(screen.getByRole('radio', { name: 'Lo decide Forja' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Generar rutina' }));
  await waitFor(() => expect(api.vistaPreviaPlan).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'AUTO' })));
});
