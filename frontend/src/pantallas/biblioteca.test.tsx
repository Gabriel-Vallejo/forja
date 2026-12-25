import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { Biblioteca, SIN_RESULTADOS, SIN_SERVIDOR } from './Biblioteca';

const mockRouter = { back: jest.fn(), push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const ejercicio = (idExterno: string, nombre: string, musculo: string, cambios = {}) => ({
  idExterno, nombre, patron: 'empuje_horizontal', mecanica: null, nivel: 'principiante', categoria: 'fuerza',
  lateralidad: 'bilateral', material: ['barra'], musculosPrimarios: [musculo], musculosSecundarios: ['triceps'],
  planificable: true, fuente: 'free-exercise-db', licencia: 'Unlicense', autor: null, ...cambios,
});

const LISTA = [ejercicio('press', 'Press de banca', 'pecho'), ejercicio('remo', 'Remo con barra', 'dorsales'), ejercicio('curl', 'Curl de bíceps', 'biceps', { material: ['mancuerna'] })];
const conLista = (cambios = {}) => apiFalsa({ biblioteca: jest.fn().mockResolvedValue(LISTA), ...cambios });

test('busca sin distinguir tildes y filtra por músculo y material', async () => {
  await renderizar(<Biblioteca />, conLista());
  expect(await screen.findByText('3 ejercicios')).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('Buscar'), 'biceps');
  expect(screen.getByText('1 ejercicio')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Buscar'), '');

  await fireEvent.press(screen.getByRole('radio', { name: 'Pecho' }));
  expect(screen.getByRole('button', { name: 'Press de banca' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Remo con barra' })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Filtrar' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Mancuerna' }));
  expect(screen.getByText(SIN_RESULTADOS)).toBeOnTheScreen();
});

test('la ficha enseña músculos, licencia y, a demanda, los sustitutos', async () => {
  const sustitutos = jest.fn().mockResolvedValue([{ idExterno: 'mancuernas', nombre: 'Press con mancuernas' }]);
  await renderizar(<Biblioteca />, conLista({ sustitutos }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Press de banca' }));

  expect(screen.getByText('Principal: Pecho')).toBeOnTheScreen();
  expect(screen.getByText('Secundarios: Tríceps')).toBeOnTheScreen();
  expect(screen.getByText('free-exercise-db · Unlicense')).toBeOnTheScreen();
  expect(sustitutos).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver sustitutos' }));
  expect(await screen.findByText('Press con mancuernas')).toBeOnTheScreen();
  expect(sustitutos).toHaveBeenCalledWith('press');
});

test('la lista larga se corta y deja ver más', async () => {
  const muchos = Array.from({ length: 45 }, (_, i) => ejercicio(`e${i}`, `Ejercicio ${String(i).padStart(2, '0')}`, 'pecho'));
  await renderizar(<Biblioteca />, apiFalsa({ biblioteca: jest.fn().mockResolvedValue(muchos) }));
  expect(await screen.findByText('45 ejercicios')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Ejercicio 40' })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Ver más' }));
  expect(screen.getByRole('button', { name: 'Ejercicio 40' })).toBeOnTheScreen();
});

test('contra un servidor sin biblioteca lo explica', async () => {
  const biblioteca = jest.fn().mockRejectedValue(new ErrorApi(404, 'No encontrado'));
  await renderizar(<Biblioteca />, apiFalsa({ biblioteca }));
  expect(await screen.findByText(SIN_SERVIDOR)).toBeOnTheScreen();
});

test('el deltoides lateral se llama por su nombre y cuenta como hombro', async () => {
  const lista = [ejercicio('laterales', 'Elevaciones laterales', 'deltoides_lateral'), ejercicio('press', 'Press de banca', 'pecho', { musculosSecundarios: ['deltoides_lateral'] })];
  await renderizar(<Biblioteca />, conLista({ biblioteca: jest.fn().mockResolvedValue(lista) }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Press de banca' }));
  expect(screen.getByText('Secundarios: Deltoides lateral')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Hombro' }));
  expect(screen.getByRole('button', { name: 'Elevaciones laterales' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Press de banca' })).toBeNull();
});

test('la cuenta de resultados crece en su fila, para que Android no se coma «ejercicio»', async () => {
  await renderizar(<Biblioteca />, conLista());
  expect(StyleSheet.flatten((await screen.findByText('3 ejercicios')).props.style).flexGrow).toBe(1);
});
