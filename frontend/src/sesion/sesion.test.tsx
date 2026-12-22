import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { borrarJsonExportado } from '../privacidad/archivo';
import { apiFalsa } from '../pruebas/dobles';
import { ProveedorSesion, useSesion } from './sesion';

jest.mock('../privacidad/archivo', () => ({ borrarJsonExportado: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

async function montar(api = apiFalsa()) {
  const consultas = new QueryClient();
  const envoltura = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={consultas}>
      <ProveedorSesion api={api}>{children}</ProveedorSesion>
    </QueryClientProvider>
  );
  return renderHook(() => useSesion(), { wrapper: envoltura });
}

// «Descargar mis datos» deja en la caché del móvil un JSON con datos de salud: no puede sobrevivir a la sesión.
test.each(['salir', 'borrarCuenta'] as const)('«%s» borra la exportación guardada', async (accion) => {
  const { result } = await montar();

  await act(() => (accion === 'salir' ? result.current.salir() : result.current.borrarCuenta('x')));

  expect(borrarJsonExportado).toHaveBeenCalled();
});

test('si la sesión caduca, también se borra', async () => {
  let caducar = () => {};
  await montar(apiFalsa({ alCaducar: jest.fn((f: () => void) => ((caducar = f), () => {})) }));

  await act(async () => caducar());

  expect(borrarJsonExportado).toHaveBeenCalled();
});

test('al salir limpia lo local con el usuario que sale, aunque falle la red', async () => {
  const { result } = await montar(apiFalsa({ usuarioActual: jest.fn().mockResolvedValue('u1'), cerrarSesion: jest.fn().mockRejectedValue(new Error('sin red')) }));
  const limpiar = jest.fn().mockResolvedValue(undefined);

  await act(() => result.current.salir(limpiar).catch(() => undefined));

  expect(limpiar).toHaveBeenCalledWith('u1');
  expect(result.current.estado).toBe('fuera');
});
