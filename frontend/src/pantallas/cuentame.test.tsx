import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Cuentame } from './Cuentame';

const mockRouter = { replace: jest.fn(), push: jest.fn(), back: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
let mockClaves = 0;
jest.mock('../registro/uuidv7', () => ({ uuidv7: () => `clave-${++mockClaves}` }));

beforeEach(() => {
  jest.clearAllMocks();
  mockClaves = 0;
});

const UUID = '0193a3c4-7b2e-7c1d-9f00-00000000beef';
const PROPUESTA = { region: 'rodilla', lado: 'izquierdo', tipo: 'evitar', estado: 'actual', origen: 'usuario', cita: 'me duele la rodilla izquierda' };
const hecho = (resultado: unknown, estado = 'hecho') => ({ uuid: UUID, tipo: 'transcribir_limitaciones', estado, resultado });

const con = (cambios: Parameters<typeof apiFalsa>[0] = {}) => apiFalsa({ tieneConsentimientoLimitaciones: jest.fn().mockResolvedValue(true), ...cambios });
const conResultado = (restricciones: unknown[], ambiguedades: unknown[] = [], extra: Parameters<typeof apiFalsa>[0] = {}) =>
  con({ trabajo: jest.fn().mockResolvedValue(hecho({ restricciones, ambiguedades, requiereRevision: false })), ...extra });

async function contar(api: ReturnType<typeof apiFalsa>, texto = 'me duele la rodilla izquierda') {
  await renderizar(<Cuentame />, api);
  await fireEvent.changeText(await screen.findByLabelText('Cuéntame qué te limita'), texto);
  await contestarPreguntas();
  await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
}

async function contestarPreguntas() {
  for (const no of screen.getAllByRole('radio', { name: /No/ })) await fireEvent.press(no);
}

test('dice que responde una IA', async () => {
  await renderizar(<Cuentame />, con());

  expect(await screen.findByText(/Te responde una IA/)).toBeOnTheScreen();
});

describe('Cuéntame', () => {
  test('no deja enviar hasta contestar las diez preguntas, y ninguna viene marcada', async () => {
    await renderizar(<Cuentame />, con());
    await fireEvent.changeText(await screen.findByLabelText('Cuéntame qué te limita'), 'me duele la rodilla');
    const noes = screen.getAllByRole('radio', { name: /No/ });
    expect(noes).toHaveLength(10);
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);

    for (const no of noes.slice(0, 9)) await fireEvent.press(no);
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    await fireEvent.press(noes[9]!);

    expect(screen.getByRole('button', { name: 'Enviar' })).toBeEnabled();
  });

  test('manda las respuestas junto al texto', async () => {
    const api = con();

    await contar(api, 'me duele la rodilla');

    await waitFor(() => expect(api.contarLimitaciones).toHaveBeenCalledTimes(1));
    expect(api.contarLimitaciones.mock.calls[0]?.[1]).toMatchObject({ dolorPorZona: {}, dolorToracico: false, mareoODesmayo: false });
  });

  test('con bandera roja enseña el motivo y no consulta ningún trabajo', async () => {
    const api = con({ contarLimitaciones: jest.fn().mockResolvedValue({ banderas: [{ codigo: 'dolor_toracico', nivel: 'urgencias_hoy', motivo: 'Notas dolor en el pecho: acude hoy a urgencias.' }] }) });

    await contar(api);

    expect(await screen.findByText('Notas dolor en el pecho: acude hoy a urgencias.')).toBeOnTheScreen();
    expect(api.trabajo).not.toHaveBeenCalled();
  });

  test('sin banderas espera, y a los 60 s avisa de que puede tardar', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    await contar(con());

    expect(await screen.findByText('Leyendo lo que has escrito…')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTimeAsync(61_000));

    expect(screen.getByText(/Puede tardar/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Usar el formulario' })).toBeOnTheScreen();
    jest.useRealTimers();
  });

  test('reenviar el mismo texto repite la clave; cambiarlo estrena otra', async () => {
    const api = con({ contarLimitaciones: jest.fn().mockRejectedValue(new ErrorApi(0, 'Sin conexión.')) });
    await contar(api, 'uno');
    await screen.findByText('Sin conexión.');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    await fireEvent.changeText(screen.getByLabelText('Cuéntame qué te limita'), 'dos');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));

    await waitFor(() => expect(api.contarLimitaciones).toHaveBeenCalledTimes(3));
    expect(api.contarLimitaciones.mock.calls.map(([, , clave]) => clave)).toEqual(['clave-1', 'clave-1', 'clave-2']);
  });

  test('sin visión (503) ofrece el formulario guiado', async () => {
    const api = con({ contarLimitaciones: jest.fn().mockRejectedValue(new ErrorApi(503, 'El análisis no está disponible ahora mismo.')) });

    await contar(api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Usar el formulario' }));

    expect(mockRouter.push).toHaveBeenCalledWith('/limitacion');
  });

  test('cada propuesta enseña su cita y nada se guarda hasta confirmar', async () => {
    const api = conResultado([PROPUESTA]);

    await contar(api);

    expect(await screen.findByText('«me duele la rodilla izquierda»')).toBeOnTheScreen();
    expect(api.crearRestriccion).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(api.crearRestriccion).toHaveBeenCalledWith(expect.objectContaining({ region: 'rodilla', tipo: 'evitar', textoOriginal: PROPUESTA.cita })));
    expect(await screen.findByText('Guardada.')).toBeOnTheScreen();
  });

  test('descartar no llama a la API', async () => {
    const api = conResultado([PROPUESTA]);

    await contar(api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Descartar' }));

    expect(screen.queryByText('«me duele la rodilla izquierda»')).toBeNull();
    expect(api.crearRestriccion).not.toHaveBeenCalled();
  });

  test('si una no se puede guardar, las demás siguen ahí', async () => {
    const api = conResultado([PROPUESTA, { ...PROPUESTA, region: 'codo', cita: 'y el codo' }], [], {
      crearRestriccion: jest.fn().mockRejectedValue(new ErrorApi(409, 'Máximo 30 limitaciones.')),
    });

    await contar(api);
    await fireEvent.press((await screen.findAllByRole('button', { name: 'Confirmar' }))[0]!);

    expect(await screen.findByText('Máximo 30 limitaciones.')).toBeOnTheScreen();
    expect(screen.getByText('«y el codo»')).toBeOnTheScreen();
  });

  test('una ambigüedad se completa en el formulario, con ambos lados y estado actual', async () => {
    const api = conResultado([], [{ cita: 'algo en la pierna', motivo: 'sin_zona' }]);

    await contar(api);
    await fireEvent.press(await screen.findByRole('button', { name: 'Completar' }));

    expect(screen.getByRole('radio', { name: 'Ambos', checked: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeOnTheScreen();
    expect(api.crearRestriccion).not.toHaveBeenCalled();
  });

  test('dos motivos sobre la misma frase salen en una sola tarjeta', async () => {
    const api = conResultado([], [{ cita: 'Me molesta la pierna', motivo: 'sin_zona' }, { cita: 'Me molesta la pierna', motivo: 'zona_no_confirmada' }]);

    await contar(api);

    expect(await screen.findAllByRole('button', { name: 'Completar' })).toHaveLength(1);
  });

  test.each([
    ['vacío', hecho({ restricciones: [], ambiguedades: [], requiereRevision: true })],
    ['fallido', hecho(null, 'fallido')],
    ['expirado', hecho(null, 'expirado')],
    ['con otra forma', hecho({ otra: 1 })],
  ])('un resultado %s lleva al formulario guiado', async (_, trabajo) => {
    await contar(con({ trabajo: jest.fn().mockResolvedValue(trabajo) }));

    expect(await screen.findByRole('button', { name: 'Usar el formulario' })).toBeOnTheScreen();
    expect(screen.queryByText('Leyendo lo que has escrito…')).toBeNull();
  });

  test('un 403 (consentimiento retirado) deja de consultar', async () => {
    await contar(con({ trabajo: jest.fn().mockRejectedValue(new ErrorApi(403, 'Falta el consentimiento.')) }));

    expect(await screen.findByRole('button', { name: 'Usar el formulario' })).toBeOnTheScreen();
  });

  test('un trabajo que ya no existe (404) no deja la pantalla cargando', async () => {
    await contar(con({ trabajo: jest.fn().mockRejectedValue(new ErrorApi(404, 'No existe.')) }));

    expect(await screen.findByRole('button', { name: 'Usar el formulario' })).toBeOnTheScreen();
  });
});
