import * as sistema from 'expo-notifications';

import { cancelarTodo, programarDescanso, programarEntrenos } from './avisos.native';

const permiso = (granted: boolean) => jest.mocked(sistema.getPermissionsAsync).mockResolvedValue({ granted } as never);

beforeEach(() => jest.clearAllMocks());

test('un recordatorio semanal por día elegido, con el domingo como 1 para el sistema', async () => {
  permiso(true);
  await programarEntrenos([1, 7], '19:30');
  const pedidos = jest.mocked(sistema.scheduleNotificationAsync).mock.calls.map(([p]) => [p.identifier, p.trigger]);
  expect(pedidos).toEqual([
    ['entreno-1', expect.objectContaining({ weekday: 2, hour: 19, minute: 30 })],
    ['entreno-7', expect.objectContaining({ weekday: 1 })],
  ]);
  expect(sistema.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(7);
});

test('sin permiso no programa nada', async () => {
  permiso(false);
  await programarEntrenos([1], '07:00');
  await programarDescanso(Date.now() + 60_000);
  expect(sistema.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('el aviso de descanso sale a la hora de fin y al cerrar sesión se quita todo', async () => {
  permiso(true);
  await programarDescanso(Date.now() + 90_000);
  expect(sistema.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: 'descanso', trigger: expect.objectContaining({ seconds: 90 }) }));
  await cancelarTodo();
  expect(sistema.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
});
