import { invoke, isTauri } from '@tauri-apps/api/core';

import { almacenTokens, MENSAJE_NO_DISPONIBLE } from './almacenTokens.web';

jest.mock('@tauri-apps/api/core', () => ({ invoke: jest.fn(), isTauri: jest.fn() }));
jest.mock('./usuarioToken', () => ({ usuarioDeToken: () => 'u-1' }));

const llavero = new Map<string, string>();

beforeEach(() => {
  llavero.clear();
  jest.mocked(invoke).mockClear();
  jest.mocked(isTauri).mockReturnValue(true);
  jest.mocked(invoke).mockImplementation(async (orden, args) => {
    const { user, password } = args as { user: string; password?: string };
    if (orden === 'plugin:keyring|set_password') llavero.set(user, password as string);
    if (orden === 'plugin:keyring|delete_password') llavero.delete(user);
    return llavero.get(user) ?? null;
  });
});

describe('almacén de tokens en PC', () => {
  test('guarda el refresco en el llavero y deja el acceso solo en memoria', async () => {
    await almacenTokens.guardar({ tokenAcceso: 'a', tokenRefresco: 'r', dispositivoId: 'd' });

    expect(almacenTokens.leerAcceso()).toBe('a');
    await expect(almacenTokens.leerRefresco()).resolves.toBe('r');
    await expect(almacenTokens.leerUsuario()).resolves.toBe('u-1');
    expect([...llavero.values()]).not.toContain('a');
  });

  test('al cerrar sesión olvida refresco y usuario pero conserva el dispositivo, aunque se repita', async () => {
    await almacenTokens.guardar({ tokenAcceso: 'a', tokenRefresco: 'r', dispositivoId: 'd' });

    await almacenTokens.borrar();
    await almacenTokens.borrar();

    expect(almacenTokens.leerAcceso()).toBeNull();
    await expect(almacenTokens.leerRefresco()).resolves.toBeNull();
    await expect(almacenTokens.leerDispositivo()).resolves.toBe('d');
  });

  test('en un navegador sin Tauri no guarda nada y lo dice', async () => {
    jest.mocked(isTauri).mockReturnValue(false);

    await expect(almacenTokens.leerRefresco()).rejects.toThrow(MENSAJE_NO_DISPONIBLE);
    expect(invoke).not.toHaveBeenCalled();
  });
});
