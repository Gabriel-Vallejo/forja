import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { Explicacion } from '../plan/Explicacion';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';

const RAZONES = [
  { codigo: 'a', texto: 'Cubre el patrón.', fuente: 'Pelland 2026', nivel: 'A' as const },
  { codigo: 'b', texto: 'Sin repetir.', fuente: 'Pelland 2026', nivel: 'A' as const },
  { codigo: 'c', texto: 'Posición estirada.', fuente: 'Maeo 2023', nivel: 'B' as const },
];
const hecho = (resultado: unknown, estado = 'hecho') => ({ uuid: 'u', tipo: 'explicar_ejercicio', estado: estado as 'hecho', resultado });
const montar = async (api = apiFalsa()) => {
  await renderizar(<Explicacion dia={1} idExterno="Barbell_Squat" razones={RAZONES} />, api);
  await fireEvent.press(screen.getByRole('button', { name: 'Explícamelo' }));
  return api;
};

describe('Explicación de un ejercicio', () => {
  test('la pide una vez y enseña texto, sus fuentes y quién lo redacta', async () => {
    const api = await montar(apiFalsa({ trabajo: jest.fn().mockResolvedValue(hecho({ texto: 'Va bien para empezar el día.', referencias: ['r2'] })) }));

    expect(await screen.findByText('Va bien para empezar el día.')).toBeOnTheScreen();
    expect(screen.getByText('Fuente: Maeo 2023')).toBeOnTheScreen();
    expect(screen.queryByText('Fuente: Pelland 2026')).toBeNull();
    expect(screen.getByText('Lo redacta un modelo a partir de las reglas de arriba.')).toBeOnTheScreen();
    expect(api.pedirExplicacion).toHaveBeenCalledTimes(1);
    expect(api.pedirExplicacion).toHaveBeenCalledWith(1, 'Barbell_Squat');
  });

  test.each([
    ['fallido', hecho(null, 'fallido')],
    ['expirado', hecho(null, 'expirado')],
    ['con otra forma', hecho({ otra: 1 })],
  ])('un trabajo %s lo dice sin quedarse esperando', async (_, trabajo) => {
    await montar(apiFalsa({ trabajo: jest.fn().mockResolvedValue(trabajo) }));

    expect(await screen.findByText(/No ha salido la explicación/)).toBeOnTheScreen();
  });

  test('si no sale, se puede volver a pedir', async () => {
    const api = await montar(apiFalsa({ trabajo: jest.fn().mockResolvedValue(hecho(null, 'fallido')) }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Pedirla otra vez' }));

    expect(await screen.findByRole('button', { name: 'Explícamelo' })).toBeOnTheScreen();
    expect(api.pedirExplicacion).toHaveBeenCalledTimes(1);
  });

  test('a los 60 s avisa de que puede tardar', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    await montar();
    await waitFor(() => expect(screen.getByText('Redactando…')).toBeOnTheScreen());

    await act(() => jest.advanceTimersByTimeAsync(61_000));

    expect(screen.getByText(/Puede tardar/)).toBeOnTheScreen();
    jest.useRealTimers();
  });

  test('un error al pedirla enseña el mensaje y deja reintentar', async () => {
    await montar(apiFalsa({ pedirExplicacion: jest.fn().mockRejectedValue(new ErrorApi(429, 'Demasiadas peticiones.')) }));

    expect(await screen.findByText('Demasiadas peticiones.')).toBeOnTheScreen();
    expect(await screen.findByRole('button', { name: 'Explícamelo' })).toBeOnTheScreen();
  });
});
