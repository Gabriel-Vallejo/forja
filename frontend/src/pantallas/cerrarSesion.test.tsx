import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '../api/errores';
import { apiFalsa, USUARIO_ID } from '../pruebas/dobles';
import { renderizar } from '../pruebas/renderizar';
import { baseSqliteEnMemoria } from '../pruebas/sqliteNode';
import type { AlmacenRegistro } from '../registro/almacen';
import { crearAlmacenMemoria } from '../registro/almacenMemoria';
import { crearAlmacenSqlite } from '../registro/almacenSqlite';
import { crearOutbox } from '../registro/outbox';
import { Perfil } from './Perfil';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn() }) }));

const OTRA_CUENTA = '0193a3c4-7b2e-7c1d-9f00-0000000000ff';

/** Un entreno con dolor anotado, cerrado o a medias, de `usuario`. */
async function entreno(almacen: AlmacenRegistro, { usuario = USUARIO_ID, cerrado = true, ejercicio = 'press_banca' } = {}) {
  const outbox = crearOutbox({ almacen, usuarioActual: async () => usuario });
  const { uuid } = await outbox.empezarSesion();
  await outbox.registrarSerie(uuid, { ejercicio, orden: 1, pesoKg: 80, repeticiones: 10, dolor: 6 });
  if (cerrado) await outbox.cerrarSesion(uuid);
  return uuid;
}

/** El servidor no está: nada de lo pendiente se puede enviar antes de cerrar sesión. */
const apiSinRed = () =>
  apiFalsa({ tieneConsentimientoLimitaciones: jest.fn().mockResolvedValue(true), guardarSesion: jest.fn().mockRejectedValue(new ErrorApi(0, 'sin red')) });

async function pulsarCerrarSesion(api: ReturnType<typeof apiFalsa>, almacen: AlmacenRegistro) {
  await renderizar(<Perfil />, api, almacen);
  await waitFor(() => expect(api.guardarSesion).toHaveBeenCalled());
  await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar sesión' }));
}

const pulsar = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

describe('cerrar sesión con entrenos sin enviar', () => {
  test('avisa de cuántos hay y de que pueden llevar dolor, y no cierra todavía', async () => {
    const almacen = crearAlmacenMemoria();
    await entreno(almacen);
    await entreno(almacen, { cerrado: false });
    const api = apiSinRed();

    await pulsarCerrarSesion(api, almacen);

    expect(await screen.findByText(/^Tienes 2 entrenos sin enviar en este móvil\. .*dolor/)).toBeOnTheScreen();
    expect(api.cerrarSesion).not.toHaveBeenCalled();
  });

  test('cancelar deja la sesión abierta y los entrenos como estaban', async () => {
    const almacen = crearAlmacenMemoria();
    const uuid = await entreno(almacen);
    const api = apiSinRed();
    await pulsarCerrarSesion(api, almacen);

    await pulsar('Cancelar');

    expect(await screen.findByRole('button', { name: 'Cerrar sesión' })).toBeOnTheScreen();
    expect(screen.queryByText(/sin enviar/)).toBeNull();
    expect(api.cerrarSesion).not.toHaveBeenCalled();
    expect((await almacen.listarSeries(uuid))[0]!.dolor).toBe(6);
  });

  test('conservar cierra la sesión y deja los entrenos para esa cuenta', async () => {
    const almacen = crearAlmacenMemoria();
    const uuid = await entreno(almacen);
    const api = apiSinRed();
    await pulsarCerrarSesion(api, almacen);

    await pulsar('Conservar y cerrar sesión');

    await waitFor(() => expect(api.cerrarSesion).toHaveBeenCalledTimes(1));
    expect(await almacen.leerSesion(uuid)).toMatchObject({ usuario: USUARIO_ID, estado: 'pendiente' });
    const deOtra = crearOutbox({ almacen, usuarioActual: async () => OTRA_CUENTA });
    expect(await deOtra.porRevisar()).toEqual([]);
  });

  test('borrar los quita del móvil, de SQLite, del WAL y de la cola, sin tocar los de otra cuenta', async () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'forja-'));
    const ruta = join(carpeta, 'registro.db');
    const enDisco = () => [ruta, `${ruta}-wal`].filter((r) => existsSync(r)).map((r) => readFileSync(r).toString('latin1')).join('');
    try {
      const almacen = await crearAlmacenSqlite(baseSqliteEnMemoria(ruta));
      const mia = await entreno(almacen, { ejercicio: 'ejercicio-secreto' });
      const aMedias = await entreno(almacen, { ejercicio: 'ejercicio-secreto', cerrado: false });
      const ajena = await entreno(almacen, { usuario: OTRA_CUENTA, ejercicio: 'ejercicio-ajeno' });
      const api = apiSinRed();
      await pulsarCerrarSesion(api, almacen);
      expect(enDisco()).toContain('ejercicio-secreto');

      await pulsar('Borrar y cerrar sesión');

      await waitFor(() => expect(api.cerrarSesion).toHaveBeenCalledTimes(1));
      const disco = enDisco();
      for (const rastro of ['ejercicio-secreto', mia, aMedias, USUARIO_ID]) expect(disco).not.toContain(rastro);
      expect((await almacen.listarSesiones()).map((s) => s.uuid)).toEqual([ajena]);
      expect(api.guardarSesion).toHaveBeenCalledTimes(1);
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  test('si no se pueden borrar, lo dice y no cierra la sesión', async () => {
    const almacen = crearAlmacenMemoria();
    await entreno(almacen);
    const api = apiSinRed();
    await pulsarCerrarSesion(api, almacen);
    jest.spyOn(almacen, 'borrarSesion').mockRejectedValue(new Error('disco'));

    await pulsar('Borrar y cerrar sesión');

    expect(await screen.findByText('No se han podido borrar los entrenos. La sesión sigue abierta.')).toBeOnTheScreen();
    expect(api.cerrarSesion).not.toHaveBeenCalled();
  });

  test('si no se puede mirar qué hay sin enviar, avisa igual y deja elegir', async () => {
    const almacen = crearAlmacenMemoria();
    const api = apiFalsa();
    await renderizar(<Perfil />, api, almacen);
    jest.spyOn(almacen, 'listarSesiones').mockRejectedValue(new Error('disco'));

    await pulsar('Cerrar sesión');

    expect(await screen.findByText(/^No se ha podido comprobar si te quedan entrenos sin enviar/)).toBeOnTheScreen();
    expect(api.cerrarSesion).not.toHaveBeenCalled();
  });
});
