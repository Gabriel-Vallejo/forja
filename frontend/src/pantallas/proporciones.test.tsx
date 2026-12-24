import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import type { Proporcion } from '../api/esquemas';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Proporciones } from './Proporciones';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockPermiso = { granted: true, status: 'granted' };
const mockPedirPermiso = jest.fn();
jest.mock('expo-camera', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  return {
    useCameraPermissions: () => [mockPermiso, mockPedirPermiso],
    CameraView: forwardRef(function Camara(_: unknown, ref) {
      useImperativeHandle(ref, () => ({ takePictureAsync: async () => ({ uri: 'file:///cache/c.jpg', width: 100, height: 200 }) }));
      return null;
    }),
  };
});
const mockElegir = jest.fn();
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: () => mockElegir() }));
jest.mock('../proporciones/disponible', () => ({ FOTO_PROPORCIONES_DISPONIBLE: true }));
jest.mock('../proporciones/foto', () => ({ prepararFoto: (_: unknown, usar: (b: Uint8Array) => unknown) => usar(new Uint8Array([1])) }));

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mockPermiso, { granted: true, status: 'granted' });
  mockElegir.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///cache/g.jpg', width: 100, height: 200 }] });
});

const conFotos = (guardadas: Proporcion[] = [], cambios: Parameters<typeof apiFalsa>[0] = {}) =>
  apiFalsa({ tieneConsentimientoFotos: jest.fn().mockResolvedValue(true), proporciones: jest.fn().mockResolvedValue(guardadas), ...cambios });

const BRAZO = 'Brazo frente a antebrazo';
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
    expect(await screen.findByLabelText(BRAZO)).toBeOnTheScreen();
  });

  test('elegir un tramo y guardar manda solo ese', async () => {
    const api = conFotos();
    await renderizar(<Proporciones />, api);
    await screen.findByLabelText(BRAZO);

    await elegir(BRAZO, /^Largo/);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(api.guardarProporciones).toHaveBeenCalledWith([{ nombre: 'humero_antebrazo', tramo: 'largo' }]));
  });

  test('tras guardar se sigue viendo la confirmación', async () => {
    await renderizar(<Proporciones />, conFotos());
    await screen.findByLabelText(BRAZO);

    await elegir(BRAZO, /^Largo/);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(/Guardado\. Cuenta la próxima vez/)).toBeOnTheScreen();
  });

  test('no pregunta por el fémur ni lo manda: el servidor conserva el que hubiera', async () => {
    const api = conFotos([{ nombre: 'femur_torso', tramo: 'largo', origen: 'manual' }]);
    await renderizar(<Proporciones />, api);
    await screen.findByLabelText(BRAZO);
    expect(screen.queryByLabelText(/Fémur/)).toBeNull();

    await elegir(BRAZO, /^Largo/);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(api.guardarProporciones).toHaveBeenCalledWith([{ nombre: 'humero_antebrazo', tramo: 'largo' }]),
    );
  });

  test('quitar todos los tramos y guardar los borra', async () => {
    const api = conFotos([{ nombre: 'humero_antebrazo', tramo: 'largo', origen: 'manual' }]);
    await renderizar(<Proporciones />, api);
    await screen.findByLabelText(BRAZO);

    await elegir(BRAZO, /^Largo/);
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
    const api = conFotos([{ nombre: 'humero_antebrazo', tramo: 'largo', origen: 'foto' }]);
    await renderizar(<Proporciones />, api);

    await fireEvent.press(await screen.findByRole('button', { name: 'Retirar mi consentimiento' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sí, retirar y borrar' }));

    await waitFor(() => expect(api.retirarConsentimientoFotos).toHaveBeenCalled());
    expect(await screen.findByText('Tus proporciones, solo si tú quieres')).toBeOnTheScreen();
  });
});

const analisis = (tramo: string) => ({ versionModelo: 'doble', proporciones: [{ nombre: 'humero_antebrazo', tramo, confianza: 'media' }] });
const subir = async (api: ReturnType<typeof apiFalsa>) => {
  await renderizar(<Proporciones />, api);
  await fireEvent.press(await screen.findByRole('button', { name: 'Subir foto' }));
};

describe('Foto de proporciones', () => {
  test('un tramo determinado se enseña con su confianza', async () => {
    const api = conFotos([], { analizarFoto: jest.fn().mockResolvedValue(analisis('largo')) });

    await subir(api);

    expect(await screen.findByText('Brazo frente a antebrazo: largo (confianza media)')).toBeOnTheScreen();
  });

  test('uno indeterminado lo dice y deja ponerlo a mano', async () => {
    const api = conFotos([], { analizarFoto: jest.fn().mockResolvedValue(analisis('indeterminado')) });

    await subir(api);

    expect(await screen.findByText('Brazo frente a antebrazo: no se ve claro. Repite la foto o ponlo a mano abajo.')).toBeOnTheScreen();
  });

  test.each([
    [422, 'La foto ha salido movida: apoya el móvil y repítela.'],
    [503, 'El análisis no está disponible ahora mismo. Prueba más tarde.'],
  ])('un %i enseña el mensaje del backend y la entrada a mano sigue ahí', async (estado, mensaje) => {
    const api = conFotos([], { analizarFoto: jest.fn().mockRejectedValue(new ErrorApi(estado, mensaje)) });

    await subir(api);

    expect(await screen.findByText(mensaje)).toBeOnTheScreen();
    expect(screen.getByLabelText(BRAZO)).toBeOnTheScreen();
  });

  test('cancelar la galería no manda nada', async () => {
    mockElegir.mockResolvedValue({ canceled: true, assets: null });
    const api = conFotos();

    await subir(api);

    expect(api.analizarFoto).not.toHaveBeenCalled();
  });

  test('sin permiso de cámara se pide, y subir foto sigue disponible', async () => {
    Object.assign(mockPermiso, { granted: false, status: 'undetermined' });
    await renderizar(<Proporciones />, conFotos());
    await screen.findByRole('button', { name: 'Hacer la foto' });
    expect(screen.queryByText(/Sin permiso de cámara/)).toBeNull();

    await fireEvent.press(await screen.findByRole('button', { name: 'Hacer la foto' }));

    expect(mockPedirPermiso).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Subir foto' })).toBeOnTheScreen();
  });

  test('con permiso, la cámara dispara tras la cuenta de 10 segundos', async () => {
    const api = conFotos([], { analizarFoto: jest.fn().mockResolvedValue(analisis('corto')) });
    await renderizar(<Proporciones />, api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Hacer la foto' }));
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    await fireEvent.press(screen.getByRole('button', { name: 'Disparar en 10 s' }));

    expect(api.analizarFoto).not.toHaveBeenCalled();
    for (let i = 0; i < 10; i++) {
      await act(() => jest.advanceTimersByTimeAsync(1000));
    }
    jest.useRealTimers();

    await waitFor(() => expect(api.analizarFoto).toHaveBeenCalled());
  });
});
