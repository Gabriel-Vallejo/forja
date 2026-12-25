// Esquemas Zod de las respuestas que usa la app. El `satisfies` ata cada uno a los tipos generados desde el
// OpenAPI (esquema.d.ts): si el backend cambia o quita un campo que la app lee, `tsc` falla aquí.
import { z } from 'zod';

import {
  codigos,
  ESTADOS,
  LADOS,
  ORIGENES,
  PATRONES,
  REGIONES,
  TIPOS,
  type CodigoEstado,
  type CodigoLado,
  type CodigoOrigen,
  type CodigoPatron,
  type CodigoRegion,
  type CodigoTipo,
} from '../limitaciones/catalogo';
import type { components } from './esquema';

type Esquemas = components['schemas'];

/**
 * Lo que la app lee de una respuesta: un subconjunto de sus campos, con sus tipos. Lo que el backend puede mandar a
 * `null` puede leerse como `undefined` (ver `opcional`).
 *
 * shortcut: no comprueba la otra dirección (un campo que el backend puede mandar a `null` y aquí no lo admite);
 * eso lo cazan los tests de cada pantalla. Si se cuela alguno, comprobarlo con un tipo condicional por esquema.
 */
type Lectura<T> = T extends readonly (infer U)[]
  ? Lectura<U>[]
  : T extends object
    ? { [K in keyof T]?: Lectura<NonNullable<T[K]>> | (null extends T[K] ? null | undefined : never) }
    : T;

export const esquemaMensaje = z.object({ mensaje: z.string() }) satisfies z.ZodType<Lectura<Esquemas['Mensaje']>>;

export const esquemaDatosSesion = z.object({
  tokenAcceso: z.string().min(1),
  tokenRefresco: z.string().min(1),
  expiraEn: z.iso.datetime(),
  dispositivoId: z.uuid(),
}) satisfies z.ZodType<Lectura<Esquemas['DatosSesion']>>;
export type DatosSesion = z.infer<typeof esquemaDatosSesion>;

const opcional = <T extends z.ZodType>(esquema: T) =>
  esquema
    .nullish()
    .transform((v) => v ?? undefined)
    .optional();

const esquemaMusculo = z.object({
  grupo: z.enum([
    'pecho', 'hombros', 'brazos', 'triceps', 'antebrazos', 'abdomen', 'cuadriceps',
    'aductores', 'gemelos', 'trapecio', 'dorsal', 'lumbar', 'gluteos', 'isquios',
  ]),
  rol: z.enum(['primario', 'secundario']),
});
/** `detras` no viene del servidor: lo pone `plan/cabezas` cuando el hombro es solo el deltoides posterior. */
export type Musculo = z.infer<typeof esquemaMusculo> & { detras?: boolean };

const esquemaObjetivoEjercicio = z.object({
  idExterno: z.string(),
  nombre: z.string(),
  orden: z.number().int(),
  series: z.number().int().positive(),
  repeticionesMin: z.number().int().nonnegative(),
  repeticionesMax: z.number().int().nonnegative(),
  rirObjetivo: z.number().int().nonnegative(),
  // Nula hasta que entrenas el ejercicio por primera vez.
  cargaKg: z
    .number()
    .nullable()
    .transform((carga) => carga ?? undefined),
  incrementoKg: z.number(),
  estado: z.enum(['acumulando', 'subir_carga', 'estancado', 'deload']),
  motivo: z.string(),
  musculos: z.array(esquemaMusculo),
  primeraSesion: z.boolean(),
}) satisfies z.ZodType<Lectura<Esquemas['ObjetivoEjercicio']>>;
export type ObjetivoEjercicio = z.infer<typeof esquemaObjetivoEjercicio>;

export const esquemaPlanActual = z.object({
  uuid: z.uuid(),
  creadoEn: z.iso.datetime(),
  estado: z.string(),
  /** Cuántos planes lleva la cuenta; los servidores anteriores no lo mandan. */
  version: z.number().int().optional(),
  /** Tipo de rutina con el que se armó; los servidores anteriores no lo mandan. */
  tipo: z.enum(['AUTO', 'TORSO_PIERNA', 'ANTERIOR_POSTERIOR', 'EMPUJE_TIRON_PIERNA', 'FULL_BODY']).optional(),
  diaDeHoy: z.number().int().positive(),
  dias: z.array(
    z.object({
      dia: z.number().int().positive(),
      nombre: z.string(),
      /** Duración estimada por el solver; falta, o llega nula, en planes antiguos y en días con algún ejercicio retirado. */
      segundos: opcional(z.number().int()),
      ejercicios: z.array(esquemaObjetivoEjercicio),
    }),
  ),
  /** Nombres de los ejercicios que las limitaciones actuales dejan fuera; los planes guardados antes no lo traen. */
  retirados: z.array(z.string()).optional(),
  /**
   * Lo que el generador avisó y cambió al hacer este plan; null en planes a mano, antiguos o tras tocar una
   * limitación. Puede hablar de limitaciones: no se guarda en el móvil.
   */
  notas: z
    .object({
      avisos: z.array(z.string()),
      cambios: z.array(z.object({ idExterno: z.string(), nombre: z.string(), tipo: z.string(), motivo: z.string() })),
    })
    .nullable()
    .optional(),
}) satisfies z.ZodType<Lectura<Esquemas['PlanActual']>>;
export type PlanActual = z.infer<typeof esquemaPlanActual>;

/** Niveles de una regla (ADR 0007): A-D, evidencia de la fuente; H, heurística de entrenadores; P, propuesta propia. */
export const NIVELES = ['A', 'B', 'C', 'D', 'H', 'P'] as const;
export type Nivel = (typeof NIVELES)[number];

export const esquemaPorQue = z.object({
  idExterno: z.string(),
  dia: z.number().int().positive(),
  porQue: z.array(z.object({ codigo: z.string(), texto: z.string(), fuente: z.string(), nivel: z.enum(NIVELES) })),
  /** Lo que se descartó frente a este ejercicio; solo en planes nuevos. */
  alternativas: z
    .array(z.object({ elegido: z.string(), alternativa: z.string(), nombreAlternativa: z.string(), diferencia: z.number().nullable(), mensaje: z.string() }))
    .optional(),
}) satisfies z.ZodType<Lectura<Esquemas['PorQueEjercicio']>>;
export type Razon = z.infer<typeof esquemaPorQue>['porQue'][number];
export type PorQue = Pick<z.infer<typeof esquemaPorQue>, 'porQue' | 'alternativas'>;

// El plan se vuelve a leer de /planes/actual; de generar solo se usan los descartes y las notas, que no se guardan.
export const esquemaPlanGenerado = z.object({
  uuid: z.uuid(),
  descartes: z.array(z.object({ idExterno: z.string(), nombre: z.string(), tipo: z.string(), motivo: z.string() })).optional(),
  notas: z.array(z.string()).optional(),
}) satisfies z.ZodType<Lectura<Esquemas['PlanGenerado']>>;
export type PlanGenerado = z.infer<typeof esquemaPlanGenerado>;

/** El plan que saldría con unos ajustes, sin guardarlo (`PlanRutina`): solo lo que se enseña antes de aplicar. */
export const esquemaVistaPreviaPlan = z.object({
  dias: z.array(
    z.object({
      dia: z.number().int(),
      segundos: z.number().int(),
      ejercicios: z.array(z.object({ idExterno: z.string(), nombre: z.string(), series: z.number().int() })),
    }),
  ),
  notas: z.array(z.string()),
  holguras: z.array(z.object({ mensaje: z.string() })),
  descartes: z.array(z.object({ idExterno: z.string(), nombre: z.string(), tipo: z.string(), motivo: z.string() })),
});
export type VistaPreviaPlan = z.infer<typeof esquemaVistaPreviaPlan>;

/** Lo que admite `POST /planes/manual`. */
export interface EjercicioManual {
  idExterno: string;
  series: number;
  repeticionesMin: number;
  repeticionesMax: number;
  rirObjetivo: number;
}
export interface PlanAMano {
  dias: { dia: number; ejercicios: EjercicioManual[] }[];
}
export const esquemaPlanGuardado = z.object({ uuid: z.string(), avisos: z.array(z.string()) });
export type PlanGuardado = z.infer<typeof esquemaPlanGuardado>;

/** Ajustes de la app. `loose`: al guardar se devuelve entero, también lo que esta versión aún no usa. */
export const esquemaAjustesApp = z.looseObject({
  diasPreferidos: z.array(z.number().int()),
  tema: z.string(),
  unidad: z.string(),
  descansoSegundos: z.number().int().nullish(),
});
export type AjustesDeApp = z.infer<typeof esquemaAjustesApp>;

/** Series hechas por músculo en cada semana. */
export const esquemaVolumen = z.array(
  z.object({
    lunes: z.string(),
    musculos: z.array(
      z.object({ musculo: z.string(), nombre: z.string(), directas: z.number().int(), indirectas: z.number().int(), ponderadas: z.number() }),
    ),
  }),
);
export type SemanaDeVolumen = z.infer<typeof esquemaVolumen>[number];

/** Plantillas ya adaptadas a tu material y tus limitaciones. */
export const esquemaPlantillas = z.array(
  z.object({
    codigo: z.string(),
    nombre: z.string(),
    descripcion: z.string(),
    dias: z.array(
      z.object({
        dia: z.number().int(),
        nombre: z.string(),
        segundos: z.number().int(),
        ejercicios: z.array(
          z.object({
            idExterno: z.string(),
            nombre: z.string(),
            series: z.number().int(),
            repeticionesMin: z.number().int(),
            repeticionesMax: z.number().int(),
            rirObjetivo: z.number().int(),
          }),
        ),
      }),
    ),
  }),
);
export type Plantilla = z.infer<typeof esquemaPlantillas>[number];

// El backend manda `null` (o nada) en lo que no aplica; en la app es `undefined`.
/** Los cinco tipos de consentimiento del backend (`TipoConsentimiento`); el código es el de la tabla. */
export const TIPOS_CONSENTIMIENTO = ['fotos_cuerpo', 'medidas_salud', 'lesiones', 'limitaciones', 'suplementos'] as const;
export type TipoConsentimiento = (typeof TIPOS_CONSENTIMIENTO)[number];

// `tipo` queda como texto: un tipo nuevo del backend no debe romper la lista (la pantalla solo enseña los conocidos).
export const esquemaConsentimientos = z.array(
  z.object({ tipo: z.string(), versionTexto: z.string(), dadoEn: z.iso.datetime() }),
) satisfies z.ZodType<Lectura<Esquemas['RespuestaConsentimiento'][]>>;
export type Consentimiento = z.infer<typeof esquemaConsentimientos>[number];

/** Percentiles de fuerza de OpenPowerlifting (`GET /estandares`): datos públicos, el percentil se calcula aquí. */
export const esquemaEstandares = z.array(
  z.object({
    levantamiento: z.enum(['sentadilla', 'banca', 'peso_muerto', 'dominada_lastre', 'fondo_lastre']),
    metrica: z.enum(['kg_1rm', 'kg_lastre']),
    sexo: z.enum(['hombre', 'mujer']),
    pesoDesdeKg: z.number(),
    pesoHastaKg: z.number().nullable(),
    muestra: z.number().int(),
    kg: z.array(z.number()).length(99),
  }),
) satisfies z.ZodType<Lectura<Esquemas['TablaEstandar'][]>>;

/** La mejor serie de cada ejercicio hecho (`GET /progreso/marcas`): de ahí salen el rango global y el mapa. */
export const esquemaMarcas = z.array(
  z.object({
    idExterno: z.string(),
    nombre: z.string(),
    grupos: z.array(z.string()),
    pesoKg: z.number(),
    repeticiones: z.number().int(),
    e1rmKg: z.number(),
    levantamiento: z.enum(['sentadilla', 'banca', 'peso_muerto', 'dominada_lastre', 'fondo_lastre']).nullable(),
  }),
) satisfies z.ZodType<Lectura<Esquemas['MarcaEjercicio'][]>>;

/** Racha semanal y cifras del perfil (`GET /progreso/resumen`). */
export const esquemaResumenProgreso = z.object({
  sesiones: z.number().int(),
  kgMovidos: z.number(),
  diasEntrenados: z.number().int(),
  objetivoSemanal: z.number().int(),
  hechosEstaSemana: z.number().int(),
  semanasDeRacha: z.number().int(),
  mejorRacha: z.number().int(),
  porcentajeCumplido: z.number().int(),
  ultimasSemanas: z.array(z.object({ lunes: z.iso.date(), dias: z.array(z.boolean()) })),
}) satisfies z.ZodType<Lectura<Esquemas['ResumenProgreso']>>;
export type ResumenProgreso = z.infer<typeof esquemaResumenProgreso>;

/** Una página de sesiones enviadas (`GET /sesiones`), de la más antigua a la más reciente. */
export const esquemaPaginaSesiones = z.object({
  total: z.number().int(),
  pagina: z.number().int(),
  tamano: z.number().int().positive(),
  sesiones: z.array(
    z.object({
      uuid: z.uuid(),
      diaPlan: z.number().int().nullable(),
      planVersion: z.uuid().nullable(),
      realizadaEn: z.iso.datetime(),
      series: z.array(
        z.object({
          uuid: z.uuid(),
          ejercicio: z.string(),
          orden: z.number().int(),
          pesoKg: z.number(),
          repeticiones: z.number().int(),
          rir: z.number().int().nullable(),
          calentamiento: z.boolean(),
          corrigeA: z.uuid().nullable(),
          anulada: z.boolean(),
        }),
      ),
    }),
  ),
}) satisfies z.ZodType<Lectura<Esquemas['PaginaSesiones']>>;
export type PaginaSesiones = z.infer<typeof esquemaPaginaSesiones>;

/** El catálogo completo (`GET /catalogo/ejercicios`): solo lo que la biblioteca enseña. */
export const esquemaBiblioteca = z.array(
  z.object({
    idExterno: z.string(),
    nombre: z.string(),
    /** El nombre en inglés de la fuente; un servidor anterior no lo manda. */
    nombreOriginal: z.string().nullish(),
    /** Pasos propios de Forja; vacío si no hay y ausente en un servidor anterior. */
    instrucciones: z.array(z.string()).optional(),
    patron: z.string(),
    nivel: z.string(),
    material: z.array(z.string()),
    musculosPrimarios: z.array(z.string()),
    musculosSecundarios: z.array(z.string()),
    planificable: z.boolean(),
    fuente: z.string(),
    licencia: z.string(),
    autor: z.string().nullable(),
  }),
);
export type EjercicioBiblioteca = z.infer<typeof esquemaBiblioteca>[number];

export const esquemaSustitutos = z.array(z.object({ idExterno: z.string(), nombre: z.string() }));
export type Sustituto = z.infer<typeof esquemaSustitutos>[number];

/** RF-27: un ejercicio que ha dolido en varias de sus últimas sesiones. Es dato de salud: solo en memoria. */
export const esquemaDolorRepetido = z.array(
  z.object({ idExterno: z.string(), sesionesConDolor: z.number().int(), sesionesMiradas: z.number().int() }),
) satisfies z.ZodType<Lectura<Esquemas['DolorRepetido'][]>>;
export type DolorRepetido = z.infer<typeof esquemaDolorRepetido>[number];

export const esquemaDispositivos = z.array(
  z.object({
    id: z.uuid(),
    nombre: z.string(),
    plataforma: z.enum(['movil', 'pc']),
    ultimaActividad: opcional(z.iso.datetime()),
    actual: z.boolean(),
  }),
) satisfies z.ZodType<Lectura<Esquemas['DatosDispositivo'][]>>;
/** Un dispositivo de la cuenta tal como lo lista el backend (distinto de `Dispositivo`, que es el de este móvil al entrar). */
export type DispositivoCuenta = z.infer<typeof esquemaDispositivos>[number];

/** Versión del JSON de «Descargar mis datos» que entiende la app; el backend la sube si cambia de forma. */
export const FORMATO_EXPORTACION = 1;

// Solo se comprueba el primer nivel: el contenido se guarda tal cual para el usuario (`looseObject` no quita nada).
// El `satisfies` obliga a nombrar aquí cada sección del OpenAPI: si el backend añade una, `tsc` falla.
const seccionesExportadas = {
  formato: z.literal(FORMATO_EXPORTACION),
  generadoEn: z.iso.datetime(),
  cuenta: z.looseObject({ correo: z.string() }),
  dispositivos: z.array(z.unknown()),
  consentimientos: z.array(z.unknown()),
  perfilDatos: z.looseObject({}),
  medidas: z.looseObject({}).nullable(),
  perfilEntreno: z.looseObject({}),
  movilidad: z.looseObject({}).nullable(),
  proporciones: z.looseObject({}).nullable(),
  limitaciones: z.array(z.unknown()),
  bloqueos: z.array(z.unknown()),
  preferenciasPlan: z.looseObject({}),
  planes: z.array(z.unknown()),
  sesiones: z.array(z.unknown()),
  productosDieta: z.array(z.unknown()),
  // Producción puede ir por detrás de la app: sin desplegar el PR 39 no manda esta sección.
  ajustesApp: z.looseObject({}).optional(),
} satisfies Record<keyof Esquemas['DatosExportados'], z.ZodType>;
export const esquemaDatosExportados = z.looseObject(seccionesExportadas);
export type DatosExportados = z.infer<typeof esquemaDatosExportados>;

export const esquemaRestriccion = z.object({
  uuid: z.uuid(),
  region: opcional(z.enum(codigos(REGIONES))),
  lado: z.enum(codigos(LADOS)),
  patron: opcional(z.enum(codigos(PATRONES))),
  tipo: z.enum(codigos(TIPOS)),
  parametro: opcional(z.string()),
  estado: z.enum(codigos(ESTADOS)),
  origen: z.enum(codigos(ORIGENES)),
  textoOriginal: opcional(z.string()),
}) satisfies z.ZodType<Lectura<Esquemas['RespuestaRestriccion']>>;
export type Restriccion = z.infer<typeof esquemaRestriccion>;
export const esquemaRestricciones = z.array(esquemaRestriccion);

/** Lo que el usuario declara (cuerpo de POST y PUT de `/restricciones`); el `uuid` lo pone el servidor. */
export interface DatosRestriccion {
  region?: CodigoRegion;
  lado: CodigoLado;
  patron?: CodigoPatron;
  tipo: CodigoTipo;
  parametro?: string;
  estado: CodigoEstado;
  origen: CodigoOrigen;
  textoOriginal?: string;
}

const esquemaPreguntaCribado = z.object({ codigo: z.string(), texto: z.string(), admiteReciente: z.boolean() }) satisfies z.ZodType<
  Lectura<Esquemas['RespuestaPregunta']>
>;
export type PreguntaCribado = z.infer<typeof esquemaPreguntaCribado>;

/** Las preguntas y cuántas semanas cuenta un síntoma como reciente: las dos cosas las pone el backend. */
export const esquemaCuestionarioCribado = z.object({
  semanasReciente: z.number().int(),
  preguntas: z.array(esquemaPreguntaCribado),
}) satisfies z.ZodType<Lectura<Esquemas['RespuestaPreguntas']>>;
export type CuestionarioCribado = z.infer<typeof esquemaCuestionarioCribado>;

export const esquemaResultadoCribado = z.object({
  nivel: z.enum(['seguir', 'consultar_profesional', 'parar_urgencias']),
  motivos: z.array(z.string()),
}) satisfies z.ZodType<Lectura<Esquemas['RespuestaCribado']>>;
export type ResultadoCribado = z.infer<typeof esquemaResultadoCribado>;

/** Las siete respuestas por código de pregunta y, aparte, cuáles de los síntomas fueron recientes. */
export interface SolicitudCribado {
  respuestas: Record<string, boolean>;
  recientes: string[];
}

export const esquemaResultadoBanderas = z.object({
  bloquea: z.boolean(),
  banderas: z.array(
    z.object({ nivel: z.enum(['urgencias_hoy', 'profesional_en_dias']), motivo: z.string(), guia: z.string() }),
  ),
}) satisfies z.ZodType<Lectura<Esquemas['RespuestaBanderas']>>;
export type ResultadoBanderas = z.infer<typeof esquemaResultadoBanderas>;

/** Qué nivel de bloqueo recuerda el backend tras un cribado urgente o una bandera roja (`GET /banderas/estado`). */
export const esquemaEstadoBloqueo = z.object({
  bloquea: z.boolean(),
  nivel: z.enum(['urgencias_hoy', 'profesional_en_dias', 'parar_urgencias']).nullish(),
}) satisfies z.ZodType<Lectura<Esquemas['EstadoBloqueo']>>;
export type EstadoBloqueo = z.infer<typeof esquemaEstadoBloqueo>;
export type NivelBloqueo = NonNullable<EstadoBloqueo['nivel']>;

/** Dolor de 0 a 10 por código de región (solo las marcadas) y las diez señales, todas obligatorias. */
export type SolicitudBanderas = Required<Esquemas['SolicitudBanderas']>;

export const esquemaEfecto = z.array(
  z.object({
    idExterno: z.string(),
    nombre: z.string(),
    decision: z.enum(['excluido', 'sustituido', 'con_anotaciones']),
    motivo: opcional(z.string()),
    sustituto: opcional(z.object({ idExterno: z.string(), nombre: z.string() })),
    anotaciones: z.array(z.string()),
  }),
) satisfies z.ZodType<Lectura<Esquemas['RespuestaEfecto'][]>>;
export type EfectoEjercicio = z.infer<typeof esquemaEfecto>[number];

/** Cuerpo de error RFC 9457 del backend, con la lista `errores` de los fallos de validación. */
export const esquemaProblema = z.object({
  status: z.number().optional(),
  title: z.string().optional(),
  detail: z.string().optional(),
  /** Código estable de algunos errores de negocio (p. ej. `bandera_roja_activa`). */
  codigo: z.string().optional(),
  errores: z.array(z.object({ campo: z.string(), mensaje: z.string() })).optional(),
});

/** Ajustes del plan: lo que se guarda con `PUT /perfil/entreno` y lo que usa «Generar mi plan». */
export type AjustesEntreno = Required<Esquemas['AjustesEntreno']>;
/** Los ajustes con los músculos a priorizar, que valen para este plan y no se guardan en el perfil. */
export type TipoRutina = Esquemas['OpcionTipo']['codigo'];
export type AjustesDePlan = AjustesEntreno & { prioritarios?: string[]; tipo?: TipoRutina };

export const esquemaTiposRutina = z.array(
  z.object({
    codigo: z.enum(['AUTO', 'TORSO_PIERNA', 'ANTERIOR_POSTERIOR', 'EMPUJE_TIRON_PIERNA', 'FULL_BODY']),
    nombre: z.string(),
    descripcion: z.string(),
    cabe: z.boolean(),
    motivo: z.string().nullish(),
    reparto: z.array(z.string()),
  }),
);
export type OpcionTipo = z.infer<typeof esquemaTiposRutina>[number];

export const esquemaPerfilEntreno = z.object({
  diasPorSemana: z.number().int(),
  minutosPorSesion: z.number().int(),
  material: z.array(z.string()),
  // True mientras el usuario no ha guardado los suyos: son los valores por defecto del backend.
  porDefecto: z.boolean(),
}) satisfies z.ZodType<Lectura<Esquemas['PerfilEntreno']>>;
export type PerfilEntreno = z.infer<typeof esquemaPerfilEntreno>;

/** Material que el backend deja elegir (`GET /catalogo/materiales`). */
export const esquemaMateriales = z.array(z.object({ codigo: z.string(), nombre: z.string() })) satisfies z.ZodType<
  Lectura<Esquemas['Opcion'][]>
>;
export type Material = z.infer<typeof esquemaMateriales>[number];

export type SolicitudRegistro = Required<Esquemas['Registro']>;
export type SolicitudRutina = Esquemas['SolicitudRutina'];
export type Plataforma = NonNullable<Esquemas['Login']['plataforma']>;

/** Cuerpo de `PUT /sesiones/{uuid}`: la sesión entera, con todas sus series (correcciones y anulaciones incluidas). */
export type SesionEntrada = Esquemas['SesionEntrada'];
export type SerieEntrada = Esquemas['SerieEntrada'];

/** De la respuesta solo hace falta saber que el servidor guardó esa sesión: lo demás ya está en el móvil. */
export const esquemaSesionGuardada = z.object({ uuid: z.uuid() }) satisfies z.ZodType<Lectura<Esquemas['SesionVista']>>;

/** Los tres tests de movilidad (RF-08) y sus tramos, con los mismos códigos que el backend. */
export const TESTS_MOVILIDAD = ['tobillo', 'cadera', 'hombro'] as const;
export type TestMovilidad = (typeof TESTS_MOVILIDAD)[number];
export const TRAMOS = ['limitado', 'medio', 'bueno'] as const;
export type Tramo = (typeof TRAMOS)[number];

const esquemaResultadoMovilidad = z.object({ tramo: z.enum(TRAMOS), hechoEn: z.iso.datetime() }) satisfies z.ZodType<
  Lectura<Esquemas['ResultadoMovilidad']>
>;

/** `GET` y `PUT /movilidad`: un resultado por test; sin hacer, `undefined`. */
export const esquemaMovilidad = z.object({
  tobillo: opcional(esquemaResultadoMovilidad),
  cadera: opcional(esquemaResultadoMovilidad),
  hombro: opcional(esquemaResultadoMovilidad),
}) satisfies z.ZodType<Lectura<Esquemas['Movilidad']>>;
export type Movilidad = z.infer<typeof esquemaMovilidad>;

/** Cuerpo de `PUT /movilidad`: reemplaza los tres; `null` deja ese test sin hacer. */
export type TramosMovilidad = Record<TestMovilidad, Tramo | null>;

/** Perfil manual: sexo, experiencia y objetivo (preferencias) con los mismos códigos que el backend. */
export const SEXOS = ['hombre', 'mujer', 'no_indica'] as const;
export type Sexo = (typeof SEXOS)[number];
export const EXPERIENCIAS = ['principiante', 'intermedio', 'avanzado'] as const;
export type Experiencia = (typeof EXPERIENCIAS)[number];
export const OBJETIVOS = ['fuerza', 'hipertrofia', 'fuerza_hipertrofia'] as const;
export type ObjetivoPerfil = (typeof OBJETIVOS)[number];

/** `GET` y `PUT /perfil/datos`: sin definir, experiencia y objetivo son `undefined`. */
export const esquemaDatosPerfil = z.object({
  sexo: z.enum(SEXOS),
  experiencia: opcional(z.enum(EXPERIENCIAS)),
  objetivo: opcional(z.enum(OBJETIVOS)),
}) satisfies z.ZodType<Lectura<Esquemas['DatosPerfil']>>;
export type DatosPerfil = z.infer<typeof esquemaDatosPerfil>;

/** Cuerpo de `PUT /perfil/datos`: `null` deja experiencia u objetivo sin definir. */
export interface CuerpoDatosPerfil {
  sexo: Sexo;
  experiencia: Experiencia | null;
  objetivo: ObjetivoPerfil | null;
}

/** % de grasa estimado con la fórmula de la US Navy, con su margen de error en puntos porcentuales. */
const esquemaGrasaEstimada = z.object({ porcentaje: z.number(), margen: z.number() }) satisfies z.ZodType<
  Lectura<Esquemas['GrasaEstimada']>
>;

/** `GET` y `PUT /perfil/medidas` (cm y kg): lo que falta es `undefined`. La estimación la calcula el backend. */
export const esquemaMedidas = z.object({
  alturaCm: opcional(z.number()),
  pesoKg: opcional(z.number()),
  cuelloCm: opcional(z.number()),
  cinturaCm: opcional(z.number()),
  caderaCm: opcional(z.number()),
  grasaEstimada: opcional(esquemaGrasaEstimada),
}) satisfies z.ZodType<Lectura<Esquemas['MedidasPerfil']>>;
export type Medidas = z.infer<typeof esquemaMedidas>;

export const CAMPOS_MEDIDAS = ['alturaCm', 'pesoKg', 'cuelloCm', 'cinturaCm', 'caderaCm'] as const;
export type CampoMedida = (typeof CAMPOS_MEDIDAS)[number];
/** Cuerpo de `PUT /perfil/medidas`: reemplaza las cinco; `null` borra esa medida. */
export type CuerpoMedidas = Record<CampoMedida, number | null>;

// Ajustes del plan (PRD v0.1). Preferencias de entreno, no datos de salud.
/** Un ajuste: `mas`, `menos`, `no_recomendar` y `reemplazar` llevan `idExterno`; `enfocar`, `musculos` (0 a 2). */
export type Ajuste = Esquemas['Ajuste'];
/** Preferencias con códigos: el cuerpo que reemplaza las guardadas (para quitar una se manda el resto). */
export type PreferenciasPlan = Required<Esquemas['PreferenciasPlan']>;

const esquemaPreferenciasPlan = z.object({
  exclusiones: z.array(z.string()),
  prioritarios: z.array(z.string()),
  series: z.record(z.string(), z.number().int()),
  variedad: z.boolean(),
}) satisfies z.ZodType<PreferenciasPlan>;

// Del plan propuesto solo se enseñan los días con sus ejercicios y las notas; el resto de la traza se descarta.
export const esquemaVistaPrevia = z.object({
  version: z.uuid(),
  plan: z.object({
    resumen: z.string(),
    notas: z.array(z.string()),
    dias: z.array(
      z.object({
        dia: z.number().int(),
        segundos: z.number().int(),
        ejercicios: z.array(z.object({ idExterno: z.string(), nombre: z.string(), series: z.number().int() })),
      }),
    ),
  }),
  ejercicios: z.array(z.object({ idExterno: z.string(), nombre: z.string(), antes: z.number().int(), despues: z.number().int() })),
  musculos: z.array(z.object({ musculo: z.string(), nombre: z.string(), antes: z.number(), despues: z.number() })),
  preferencias: esquemaPreferenciasPlan,
}) satisfies z.ZodType<Lectura<Esquemas['VistaPrevia']>>;
export type VistaPrevia = z.infer<typeof esquemaVistaPrevia>;

const esquemaElemento = z.object({ codigo: z.string(), nombre: z.string() });
export const esquemaPreferencias = z.object({
  exclusiones: z.array(esquemaElemento),
  prioritarios: z.array(esquemaElemento),
  series: z.array(z.object({ idExterno: z.string(), nombre: z.string(), series: z.number().int() })),
  variedad: z.boolean(),
}) satisfies z.ZodType<Lectura<Esquemas['PreferenciasGuardadas']>>;
export type PreferenciasGuardadas = z.infer<typeof esquemaPreferencias>;

/** Proporciones en tramos (`/perfil/proporciones`, ADR 0010 §5.4). Nunca un ratio. */
export const PROPORCIONES = ['femur_torso', 'humero_antebrazo', 'envergadura_altura'] as const;
export type NombreProporcion = (typeof PROPORCIONES)[number];
export const TRAMOS_PROPORCION = ['corto', 'medio', 'largo'] as const;
export type TramoProporcion = (typeof TRAMOS_PROPORCION)[number];

export const esquemaProporciones = z.object({
  proporciones: z.array(z.object({ nombre: z.enum(PROPORCIONES), tramo: z.enum(TRAMOS_PROPORCION), origen: z.string() })),
}) satisfies z.ZodType<Lectura<Esquemas['ProporcionesGuardadas']>>;
export type Proporcion = z.infer<typeof esquemaProporciones>['proporciones'][number];
export type EntradaProporcion = Pick<Proporcion, 'nombre' | 'tramo'>;

/** Respuesta de la foto: `indeterminado` no se guarda; una foto nunca da confianza alta (ADR 0010 §4.3). */
export const esquemaAnalisisPose = z.object({
  versionModelo: z.string(),
  proporciones: z.array(z.object({ nombre: z.enum(PROPORCIONES), tramo: z.enum([...TRAMOS_PROPORCION, 'indeterminado']), confianza: z.string() })),
}) satisfies z.ZodType<Lectura<Esquemas['AnalisisPose']>>;
export type AnalisisPose = z.infer<typeof esquemaAnalisisPose>;

/** «Cuéntame» (`POST /limitaciones/texto`): con banderas no hay trabajo; sin ellas, el de la transcripción. */
export const esquemaTextoLibre = z.object({
  banderas: z.array(z.object({ codigo: z.string(), nivel: z.enum(['urgencias_hoy', 'profesional_en_dias']), motivo: z.string() })),
  trabajo: opcional(z.uuid()),
}) satisfies z.ZodType<Lectura<Esquemas['RespuestaTextoLibre']>>;
export type TextoLibre = z.infer<typeof esquemaTextoLibre>;

/** Un trabajo de la cola; `resultado` depende del tipo y se valida donde se usa. */
export const esquemaTrabajo = z.object({
  uuid: z.uuid(),
  tipo: z.string(),
  estado: z.enum(['pendiente', 'en_curso', 'hecho', 'fallido', 'expirado']),
  resultado: z.unknown(),
});
export type Trabajo = z.infer<typeof esquemaTrabajo>;

/** Lo que propone el modelo (ADR 0010 §5.2): nada de esto se guarda sin que la persona lo confirme. */
export const esquemaTranscripcion = z.object({
  restricciones: z.array(
    z.object({
      region: opcional(z.enum(codigos(REGIONES))),
      lado: z.enum(codigos(LADOS)),
      patron: opcional(z.enum(codigos(PATRONES))),
      tipo: z.enum(codigos(TIPOS)),
      estado: z.enum(codigos(ESTADOS)),
      origen: z.enum(codigos(ORIGENES)),
      cita: z.string(),
    }),
  ),
  ambiguedades: z.array(z.object({ cita: z.string(), motivo: z.string() })),
}) satisfies z.ZodType<Lectura<Omit<Esquemas['ResultadoTranscripcion'], 'requiereRevision'>>>;
export type Transcripcion = z.infer<typeof esquemaTranscripcion>;
export type RestriccionPropuesta = Transcripcion['restricciones'][number];
export type Ambiguedad = Transcripcion['ambiguedades'][number];

/** La explicación redactada por el modelo; `referencias` son ids `r1`, `r2`… de las fuentes enviadas. */
export const esquemaExplicacion = z.object({ texto: z.string(), referencias: z.array(z.string()) }) satisfies z.ZodType<
  Lectura<Esquemas['ResultadoExplicacion']>
>;

export const esquemaTrabajoEncolado = z.object({ trabajo: z.uuid() }) satisfies z.ZodType<Lectura<Esquemas['TrabajoEncolado']>>;

// Dieta (fase 3, ADR 0011). Los objetivos se calculan y no se guardan; los productos son del usuario.
export const esquemaObjetivosDieta = z.object({
  kcalReposo: z.number().int(),
  kcalDiarias: z.number().int(),
  kcalMinimas: z.number().int(),
  kcalMaximas: z.number().int(),
  proteinaGramos: z.number().int(),
  proteinaPorKilo: z.number(),
}) satisfies z.ZodType<Lectura<Esquemas['ObjetivosDieta']>>;
export type ObjetivosDieta = z.infer<typeof esquemaObjetivosDieta>;
export type DatosObjetivos = Esquemas['DatosObjetivos'];

export const esquemaProducto = z.object({
  id: z.number().int(),
  nombre: z.string(),
  codigoBarras: opcional(z.string()),
  gramosEnvase: z.number().int(),
  proteinaPor100g: z.number(),
  carbohidratosPor100g: z.number(),
  kcalPor100g: z.number(),
  maximoEnvases: z.number().int(),
  precios: z.array(z.object({ centimos: z.number().int(), cadena: opcional(z.string()), fuente: z.string(), fecha: z.iso.datetime() })),
}) satisfies z.ZodType<Lectura<Esquemas['ProductoGuardado']>>;
export const esquemaProductos = z.array(esquemaProducto);
export type Producto = z.infer<typeof esquemaProducto>;
export type NuevoProducto = Esquemas['NuevoProducto'];

export const esquemaCesta = z.object({
  posible: z.boolean(),
  lineas: z.array(z.object({ id: z.string(), nombre: z.string(), envases: z.number().int(), costeCentimos: z.number().int() })),
  costeCentimos: z.number().int(),
  proteinaPorDia: z.number(),
  carbohidratosPorDia: z.number(),
  kcalPorDia: z.number(),
  motivo: opcional(z.string()),
}) satisfies z.ZodType<Lectura<Esquemas['Cesta']>>;
export type Cesta = z.infer<typeof esquemaCesta>;
export type LimitesCesta = Esquemas['LimitesCesta'];

// Escáner de suplementos (ADR 0010 §4): riesgo por ingredientes declarados. No se guarda nada.
export const VEREDICTOS = ['PROHIBIDO', 'ALERTA_SANITARIA', 'PRECAUCION', 'NO_LEGIBLE', 'SIN_HALLAZGOS_EN_LISTA'] as const;
export const esquemaEscaneo = z.object({
  veredicto: z.enum(VEREDICTOS),
  lecturaIncompleta: z.boolean(),
  confianzaOcr: z.number(),
  versionOcr: z.string(),
  versionLista: z.string(),
  listaCaducada: z.boolean(),
  coberturaAlertas: z.object({ fuentes: z.array(z.string()), alertas: z.number().int(), fechaCorte: z.string(), completa: z.boolean() }),
  hallazgos: z.array(
    z.object({ sustancia: z.string(), categoria: z.string(), ambito: z.string(), coincidencia: z.string(), textoLeido: z.string(), url: opcional(z.string()) }),
  ),
  sellos: z.array(z.string()),
  aviso: z.string(),
});
export type Escaneo = z.infer<typeof esquemaEscaneo>;
