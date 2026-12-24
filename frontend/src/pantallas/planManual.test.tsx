import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Hoy } from './Hoy';
import { PlanManual } from './PlanManual';
import { Plantillas, SIN_SERVIDOR } from './Plantillas';

const mockRouter = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: () => undefined }));
beforeEach(() => mockRouter.back.mockClear());

const ejercicio = (idExterno: string, nombre: string, planificable = true) => ({
  idExterno, nombre, patron: 'empuje_horizontal', nivel: 'principiante', material: ['barra'], musculosPrimarios: ['pecho'],
  musculosSecundarios: [], planificable, fuente: 'free-exercise-db', licencia: 'Unlicense', autor: null,
});
const biblioteca = () => jest.fn().mockResolvedValue([ejercicio('press', 'Press de banca'), ejercicio('raro', 'Press raro', false)]);

describe('plan desde cero', () => {
  test('añade ejercicios planificables y guarda el plan', async () => {
    const api = apiFalsa({ biblioteca: biblioteca() });
    await renderizar(<PlanManual />, api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir ejercicio desde biblioteca' }));
    await fireEvent.changeText(screen.getByLabelText('Añadir ejercicio'), 'press');
    expect(screen.queryByRole('button', { name: 'Añadir Press raro' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Press de banca' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Subir series, Press de banca' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar plan' }));

    await waitFor(() =>
      expect(api.guardarPlanManual).toHaveBeenCalledWith({
        dias: [{ dia: 1, ejercicios: [{ idExterno: 'press', series: 4, repeticionesMin: 8, repeticionesMax: 12, rirObjetivo: 2 }] }],
      }),
    );
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
  });

  test('no guarda un día vacío y enseña los avisos antes de salir', async () => {
    const guardarPlanManual = jest.fn().mockResolvedValue({ uuid: 'u', avisos: ['Pecho: 3 series a la semana, por debajo de 10.'] });
    await renderizar(<PlanManual />, apiFalsa({ biblioteca: biblioteca(), guardarPlanManual }));
    expect(await screen.findByRole('button', { name: 'Guardar plan' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir ejercicio desde biblioteca' }));
    await fireEvent.changeText(screen.getByLabelText('Añadir ejercicio'), 'banca');
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Press de banca' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar plan' }));
    expect(await screen.findByText(/por debajo de 10/)).toBeOnTheScreen();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});

describe('plantillas', () => {
  const PLANTILLA = {
    codigo: 'full_body', nombre: 'Cuerpo entero', descripcion: 'Todo el cuerpo cada día.',
    dias: [{ dia: 1, nombre: 'Día A', segundos: 2700, ejercicios: [{ idExterno: 'press', nombre: 'Press de banca', series: 3, repeticionesMin: 6, repeticionesMax: 10, rirObjetivo: 2 }] }],
  };

  test('enseña la plantilla y la guarda como plan', async () => {
    const api = apiFalsa({ plantillas: jest.fn().mockResolvedValue([PLANTILLA]) });
    await renderizar(<Plantillas />, api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Cuerpo entero' }));
    expect(screen.getByText('Día A · 45 min')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Usar esta plantilla' }));
    await waitFor(() =>
      expect(api.guardarPlanManual).toHaveBeenCalledWith({
        dias: [{ dia: 1, ejercicios: [{ idExterno: 'press', series: 3, repeticionesMin: 6, repeticionesMax: 10, rirObjetivo: 2 }] }],
      }),
    );
  });

  test('cada plantilla enseña sus músculos sin desplegarla', async () => {
    await renderizar(<Plantillas />, apiFalsa({ plantillas: jest.fn().mockResolvedValue([PLANTILLA]), biblioteca: biblioteca() }));
    expect(await screen.findByTestId('figura-torso-frente', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('Día A · 45 min')).toBeNull();
  });

  test('sin el servidor actualizado lo dice', async () => {
    const plantillas = jest.fn().mockRejectedValue(new ErrorApi(404, 'No'));
    await renderizar(<Plantillas />, apiFalsa({ plantillas }));
    expect(await screen.findByText(SIN_SERVIDOR)).toBeOnTheScreen();
  });
});

test('Hoy lleva a las otras formas de entrenar', async () => {
  await renderizar(<Hoy />, apiFalsa());
  await fireEvent.press(await screen.findByRole('button', { name: /^Plantillas\./ }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/plantillas');
  await fireEvent.press(screen.getByRole('button', { name: /^Sesión exprés de 30 min\./ }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/entreno-libre');
  await fireEvent.press(screen.getByRole('button', { name: /^Entreno libre\./ }));
  expect(mockRouter.push).toHaveBeenLastCalledWith('/entreno-libre');
});
