import { screen } from '@testing-library/react-native';

import { apiFalsa, planDePrueba, resumenDePrueba } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Hoy } from './Hoy';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }), useFocusEffect: () => undefined }));

const conEstado = (estado: 'subir_carga' | 'acumulando') => {
  const plan = planDePrueba();
  const [dia] = plan.dias;
  dia!.ejercicios = dia!.ejercicios.map((e, i) => (i === 0 ? { ...e, estado, primeraSesion: false, cargaKg: 82.5, motivo: 'Completaste todas las repeticiones.' } : { ...e, estado: 'acumulando' }));
  return apiFalsa({ planActual: jest.fn().mockResolvedValue(plan), resumenProgreso: jest.fn().mockResolvedValue(resumenDePrueba()) });
};

test('cuenta la racha por semanas y propone el objetivo que el historial respalda', async () => {
  await renderizar(<Hoy />, conEstado('subir_carga'));
  expect(await screen.findByText('Próximo objetivo')).toBeOnTheScreen();
  expect(await screen.findByText('Press de banca · 82,5 kg')).toBeOnTheScreen();
});

test('sin historial que lo respalde no propone nada', async () => {
  await renderizar(<Hoy />, conEstado('acumulando'));
  await screen.findByText('Día 1 de 2');
  expect(screen.queryByText('Próximo objetivo')).toBeNull();
});
