import { ErrorApi, RESPUESTA_INESPERADA } from './errores';
import { almacenEnMemoria, consentimiento, datosExportados, datosSesion, dispositivoCuenta, respuesta } from '../pruebas/dobles';
import { crearCliente } from './cliente';
import { crearApiForja } from './forja';

const URL_BASE = 'https://api.forja.test';
const DISPOSITIVO = { nombre: 'Pixel de prueba', plataforma: 'movil' as const };

function montar(fetchFalso: jest.Mock) {
  const almacen = almacenEnMemoria(datosSesion(1));
  return { almacen, api: crearApiForja(crearCliente({ urlBase: URL_BASE, almacen, fetch: fetchFalso }), almacen, DISPOSITIVO) };
}

const llamada = (fetchFalso: jest.Mock, n = 0) => fetchFalso.mock.calls[n] as unknown as [string, RequestInit];

describe('API de privacidad', () => {
  test('lista los consentimientos con su fecha', async () => {
    const fetchFalso = jest.fn(async () => respuesta(200, [consentimiento('limitaciones')]));

    const lista = await montar(fetchFalso).api.consentimientos();

    expect(lista).toEqual([consentimiento('limitaciones')]);
    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/consentimientos`);
  });

  test('una fecha que no es ISO se rechaza como respuesta inesperada', async () => {
    const fetchFalso = jest.fn(async () => respuesta(200, [consentimiento('limitaciones', { dadoEn: 'ayer' })]));

    await expect(montar(fetchFalso).api.consentimientos()).rejects.toBeInstanceOf(ErrorApi);
  });

  test('retirar un consentimiento es un DELETE a su tipo', async () => {
    const fetchFalso = jest.fn(async () => respuesta(204));

    await montar(fetchFalso).api.retirarConsentimiento('suplementos');

    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/consentimientos/suplementos`);
    expect(llamada(fetchFalso)[1].method).toBe('DELETE');
  });

  test('lista los dispositivos y pasa los nulos a undefined', async () => {
    const fetchFalso = jest.fn(async () => respuesta(200, [dispositivoCuenta(), { ...dispositivoCuenta({ id: '0193a3c4-7b2e-7c1d-9f00-5a1b2c3d4e60', actual: false }), ultimaActividad: null }]));

    const lista = await montar(fetchFalso).api.dispositivos();

    expect(lista[0]).toEqual(dispositivoCuenta());
    expect(lista[1]?.ultimaActividad).toBeUndefined();
    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/dispositivos`);
  });

  test('cerrar un dispositivo es un DELETE a su id', async () => {
    const fetchFalso = jest.fn(async () => respuesta(204));

    await montar(fetchFalso).api.cerrarDispositivo('0193a3c4-7b2e-7c1d-9f00-5a1b2c3d4e60');

    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/dispositivos/0193a3c4-7b2e-7c1d-9f00-5a1b2c3d4e60`);
    expect(llamada(fetchFalso)[1].method).toBe('DELETE');
  });

  test('borrar la cuenta manda la contraseña y, si va bien, olvida la sesión local', async () => {
    const fetchFalso = jest.fn(async () => respuesta(204));
    const { api, almacen } = montar(fetchFalso);

    await api.borrarCuenta('doce-caracteres');

    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/cuenta`);
    expect(llamada(fetchFalso)[1].method).toBe('DELETE');
    expect(JSON.parse(llamada(fetchFalso)[1].body as string)).toEqual({ contrasena: 'doce-caracteres' });
    expect(await api.haySesionGuardada()).toBe(false);
    expect(almacen.estado.tokenAcceso).toBeUndefined();
  });

  test('con la contraseña mal, el mensaje del backend sale tal cual y la sesión sigue', async () => {
    const fetchFalso = jest.fn(async () => respuesta(403, { detail: 'La contraseña no es correcta.' }));
    const { api } = montar(fetchFalso);

    await expect(api.borrarCuenta('mala')).rejects.toMatchObject({ estado: 403, message: 'La contraseña no es correcta.' });

    expect(await api.haySesionGuardada()).toBe(true);
  });

  test('exportar los datos es un GET a /cuenta/datos y no quita nada de lo que llega', async () => {
    const sesiones = [{ uuid: 's1', series: [{ uuid: 'x', dolor: 3, anulada: true }] }];
    const fetchFalso = jest.fn(async () => respuesta(200, { ...datosExportados({ sesiones }), seccionFutura: { a: 1 } }));

    const datos = await montar(fetchFalso).api.exportarDatos();

    expect(llamada(fetchFalso)[0]).toBe(`${URL_BASE}/api/v1/cuenta/datos`);
    expect(llamada(fetchFalso)[1].method).toBe('GET');
    expect(datos.sesiones).toEqual(sesiones);
    expect(datos).toMatchObject({ formato: 1, seccionFutura: { a: 1 } });
  });

  test('un formato que la app no conoce o sin secciones se rechaza como respuesta inesperada', async () => {
    const formatoNuevo = jest.fn(async () => respuesta(200, datosExportados({ formato: 2 as 1 })));
    const sinSesiones = jest.fn(async () => {
      const { sesiones: _, ...resto } = datosExportados();
      return respuesta(200, resto);
    });

    await expect(montar(formatoNuevo).api.exportarDatos()).rejects.toMatchObject({ message: RESPUESTA_INESPERADA });
    await expect(montar(sinSesiones).api.exportarDatos()).rejects.toMatchObject({ message: RESPUESTA_INESPERADA });
  });

  test('un servidor anterior a los ajustes de la app no manda esa sección y la exportación sigue valiendo', async () => {
    const fetchFalso = jest.fn(async () => {
      const { ajustesApp: _, ...resto } = datosExportados();
      return respuesta(200, resto);
    });

    await expect(montar(fetchFalso).api.exportarDatos()).resolves.toMatchObject({ formato: 1 });
  });

  test('pasado el límite, el 429 llega con su estado y su código', async () => {
    const fetchFalso = jest.fn(async () =>
      respuesta(429, { detail: 'Demasiados intentos. Espera un poco y vuelve a probar.', codigo: 'demasiadas_peticiones' }),
    );

    await expect(montar(fetchFalso).api.exportarDatos()).rejects.toMatchObject({ estado: 429, codigo: 'demasiadas_peticiones' });
  });
});
