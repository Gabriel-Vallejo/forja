import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import type { Proporcion } from '../api/esquemas';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Proporciones } from './Proporciones';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

beforeEach(() => jest.clearAllMocks());

const conFotos = (guardadas: Proporcion[] = [], cambios: Parameters<typeof apiFalsa>[0] = {}) =>
  apiFalsa({ tieneConsentimientoFotos: jest.fn().mockResolvedValue(true), proporciones: jest.fn().mockResolvedValue(guardadas), ...cambios });

const FEMUR = 'Fémur frente a torso';
const elegir = (grupo: string, opcion: RegExp) => fireEvent.press(within(screen.getByLabelText(grupo)).getByRole('radio', { name: opcion }));

describe('Proporciones', () => {
  test('sin consentimiento enseña el texto y no pide los tramos', async () => {
    const api = apiFalsa();
    await renderizar(<Proporciones />, api);

    expect(await screen.findByText('Tus proporciones, solo si tú quieres')).toBeOnTheScreen();
    expect(api.proporciones).not.toHaveBeenCalled();
  });

  test('dar el consentimiento manda la v1 y abre el formulario', async () => {
    const api = apiFalsa();
    await renderizar(<Proporciones />, api);

    await fireEvent.press(await screen.findByRole('button', { name: 'Acepto' }));

    expect(api.darConsentimientoFotos).toHaveBeenCalledWith('v1');
    expect(await screen.findByLabelText(FEMUR)).toBeOnTheScreen();
  });

  test('elegir un tramo y guardar manda solo ese', async () => {
    const api = conFotos();
    await renderizar(<Proporciones />, api);
    await screen.findByLabelText(FEMUR);

    await elegir(FEMUR, /^Largo/);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(api.guardarProporciones).toHaveBeenCalledWith([{ nombre: 'femur_torso', tramo: 'largo' }]));
  });

  test('quitar todos los tramos y guardar los borra', async () => {
    const api = conFotos([{ nombre: 'femur_torso', tramo: 'largo', origen: 'manual' }]);
    await renderizar(<Proporciones />, api);
    await screen.findByLabelText(FEMUR);

    await elegir(FEMUR, /^Largo/);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(api.borrarProporciones).toHaveBeenCalled());
    expect(api.guardarProporciones).not.toHaveBeenCalled();
  });

  test('un 403 (menor de edad) enseña el mensaje del backend', async () => {
    const api = conFotos([], { proporciones: jest.fn().mockRejectedValue(new ErrorApi(403, 'Las funciones del cuerpo son solo para mayores de edad.')) });
    await renderizar(<Proporciones />, api);

    expect(await screen.findByText('Las funciones del cuerpo son solo para mayores de edad.')).toBeOnTheScreen();
  });

  test('retirar el consentimiento pide confirmar y lo retira', async () => {
    const api = conFotos([{ nombre: 'femur_torso', tramo: 'largo', origen: 'foto' }]);
    await renderizar(<Proporciones />, api);

    await fireEvent.press(await screen.findByRole('button', { name: 'Retirar mi consentimiento' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sí, retirar y borrar' }));

    await waitFor(() => expect(api.retirarConsentimientoFotos).toHaveBeenCalled());
    expect(await screen.findByText('Tus proporciones, solo si tú quieres')).toBeOnTheScreen();
  });
});
