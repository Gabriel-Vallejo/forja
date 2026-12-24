// Datos inventados para ver las pantallas apagadas. Sin red: cualquier método que no esté aquí falla.
import type { ApiForja } from '../src/api/forja';
import type { AnalisisPose, Cesta, Escaneo, Producto } from '../src/api/esquemas';

const HOY = '2026-12-24T10:00:00Z';

const PRODUCTOS: Producto[] = [
  { id: 1, nombre: 'Proteína de suero (ejemplo)', gramosEnvase: 1000, proteinaPor100g: 75, carbohidratosPor100g: 8, kcalPor100g: 390, maximoEnvases: 2, precios: [{ centimos: 2499, fuente: 'usuario', fecha: HOY }] },
  { id: 2, nombre: 'Yogur alto en proteína (ejemplo)', gramosEnvase: 500, proteinaPor100g: 10, carbohidratosPor100g: 4, kcalPor100g: 60, maximoEnvases: 14, precios: [{ centimos: 145, fuente: 'usuario', fecha: HOY }] },
];

const CESTA: Cesta = {
  posible: true,
  costeCentimos: 3224,
  lineas: [
    { id: '1', nombre: 'Proteína de suero (ejemplo)', envases: 1, costeCentimos: 2499 },
    { id: '2', nombre: 'Yogur alto en proteína (ejemplo)', envases: 5, costeCentimos: 725 },
  ],
  proteinaPorDia: 143,
  carbohidratosPorDia: 25,
  kcalPorDia: 632,
};

export const ESCANEO: Escaneo = {
  veredicto: 'PROHIBIDO',
  lecturaIncompleta: true,
  confianzaOcr: 0.8,
  versionOcr: 'sintetico',
  versionLista: 'de ejemplo',
  listaCaducada: false,
  coberturaAlertas: { fuentes: ['Ejemplo'], alertas: 0, fechaCorte: '2026-01-01', completa: false },
  hallazgos: [{ sustancia: 'Sustancia de ejemplo', categoria: 'S6', ambito: 'en_competicion', coincidencia: 'aproximada', textoLeido: 'sustancia de ejempl' }],
  sellos: [],
  aviso: 'Resultado inventado para revisar el diseño: no es un análisis.',
};

export const MEDIDAS: AnalisisPose['proporciones'] = [
  { nombre: 'humero_antebrazo', tramo: 'largo', confianza: 'media' },
  { nombre: 'envergadura_altura', tramo: 'indeterminado', confianza: 'baja' },
];

export function crearApiSintetica(): ApiForja {
  const consentidos = new Set<string>();
  const dar = (tipo: string) => async () => void consentidos.add(tipo);
  const retirar = (tipo: string) => async () => void consentidos.delete(tipo);
  const dado = (tipo: string) => async () => consentidos.has(tipo);
  const conocidos: Record<string, unknown> = {
    haySesionGuardada: async () => true,
    usuarioActual: async () => null,
    alCaducar: () => () => undefined,
    alBorrarseLaCuenta: () => () => undefined,
    objetivosDieta: async () => ({ kcalReposo: 1700, kcalDiarias: 2600, kcalMinimas: 2350, kcalMaximas: 2850, proteinaGramos: 128, proteinaPorKilo: 1.6 }),
    productos: async () => PRODUCTOS,
    crearProducto: async () => PRODUCTOS[0],
    borrarProducto: async () => undefined,
    cestaMasBarata: async () => CESTA,
    tieneConsentimientoSuplementos: dado('suplementos'),
    darConsentimientoSuplementos: dar('suplementos'),
    retirarConsentimientoSuplementos: retirar('suplementos'),
    escanearSuplemento: async () => ESCANEO,
    tieneConsentimientoFotos: dado('fotos'),
    darConsentimientoFotos: dar('fotos'),
    retirarConsentimientoFotos: retirar('fotos'),
    proporciones: async () => [],
    guardarProporciones: async () => [],
    analizarFoto: async () => ({ versionModelo: 'sintetico', proporciones: MEDIDAS }),
  };
  return new Proxy(conocidos, {
    get: (metodos, nombre: string) => metodos[nombre] ?? (async () => Promise.reject(new Error(`La vista de pruebas no llama a «${nombre}».`))),
  }) as unknown as ApiForja;
}
