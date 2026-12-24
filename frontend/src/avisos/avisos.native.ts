// Avisos locales (expo-notifications): se programan en el móvil, sin servidor ni datos de salud en el texto.
import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';

export const HAY_AVISOS = true;
const CANAL = 'entreno';
const DESCANSO = 'descanso';
const DIAS_DE_LA_SEMANA = 7;

const canal = () => setNotificationChannelAsync(CANAL, { name: 'Entreno', importance: AndroidImportance.DEFAULT });

export async function hayPermiso(): Promise<boolean> {
  return (await getPermissionsAsync()).granted;
}

/** Solo se llama al activar un aviso. En Android el canal tiene que existir antes de pedir el permiso. */
export async function pedirPermiso(): Promise<boolean> {
  await canal();
  return (await requestPermissionsAsync()).granted;
}

/** Sustituye los recordatorios semanales. `dias` va de 1 (lunes) a 7; vacío, no queda ninguno. */
export async function programarEntrenos(dias: readonly number[], hora: string): Promise<void> {
  await Promise.all(Array.from({ length: DIAS_DE_LA_SEMANA }, (_, i) => cancelScheduledNotificationAsync(`entreno-${i + 1}`)));
  if (dias.length === 0 || !(await hayPermiso())) return;
  await canal();
  const [hour = 0, minute = 0] = hora.split(':').map(Number);
  await Promise.all(
    dias.map((dia) =>
      scheduleNotificationAsync({
        identifier: `entreno-${dia}`,
        content: { title: 'Forja', body: 'Hoy toca entrenar.' },
        // Para el sistema, la semana empieza el domingo (1).
        trigger: { type: SchedulableTriggerInputTypes.WEEKLY, weekday: (dia % DIAS_DE_LA_SEMANA) + 1, hour, minute, channelId: CANAL },
      }),
    ),
  );
}

export async function programarDescanso(finEn: number): Promise<void> {
  const seconds = Math.ceil((finEn - Date.now()) / 1000);
  if (seconds <= 0 || !(await hayPermiso())) return;
  await canal();
  await scheduleNotificationAsync({
    identifier: DESCANSO,
    content: { title: 'Forja', body: 'Descanso terminado.' },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: CANAL },
  });
}

export const cancelarDescanso = () => cancelScheduledNotificationAsync(DESCANSO);
export const cancelarTodo = () => cancelAllScheduledNotificationsAsync();
