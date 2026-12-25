import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { AjustesApp } from './pantallas/AjustesApp';
import { SesionEntreno } from './pantallas/SesionEntreno';
import { apiFalsa, planDePrueba } from './pruebas/dobles';
import { renderizar } from './pruebas/renderizar';
import { crearAlmacenMemoria } from './registro/almacenMemoria';
import { aUnidad, deUnidad, fijarUnidad, formatoPeso } from './unidades';
import { escribir } from './pruebas/cifras';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
afterEach(() => act(() => fijarUnidad('kg')));

test('convierte solo en los bordes: 135 lb se guardan como 61,23 kg y se vuelven a ver como 135', () => {
  fijarUnidad('lb');
  expect(deUnidad(135)).toBe(61.23);
  expect(aUnidad(61.23)).toBe(135);
  expect(formatoPeso(61.23)).toBe('135 lb');
});

test('en libras, la serie sin tocar guarda los mismos kg y la escrita se convierte', async () => {
  fijarUnidad('lb');
  const almacen = crearAlmacenMemoria();
  await renderizar(<SesionEntreno />, apiFalsa({ planActual: jest.fn().mockResolvedValue(planDePrueba()), ajustesApp: jest.fn().mockResolvedValue({ diasPreferidos: [], tema: 'sistema', unidad: 'lb' }) }), almacen);
  expect((await screen.findByLabelText('Peso, Press de banca, serie 1')).props.accessibilityValue.text).toBe('176,4');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar serie, Press de banca, serie 1' }));
  await screen.findByLabelText(/hecha: 176,4 lb × 10 · RIR 2$/);
  await escribir('Peso, Press de banca, serie 2', '185');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar serie, Press de banca, serie 2' }));
  await screen.findByLabelText(/hecha: 185 lb × 10 · RIR 2$/);
  const [sesion] = await almacen.listarSesiones();
  expect((await almacen.listarSeries(sesion!.uuid)).map((s) => s.pesoKg)).toEqual([80, 83.91]);
});

test('la unidad se elige en Ajustes', async () => {
  const api = apiFalsa();
  await renderizar(<AjustesApp />, api);
  await fireEvent.press(await screen.findByRole('button', { name: /^Unidades:/ }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Libras (lb)' }));
  await waitFor(() => expect(api.guardarAjustesApp).toHaveBeenCalledWith(expect.objectContaining({ unidad: 'lb' })));
});
