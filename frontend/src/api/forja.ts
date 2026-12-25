import type { TablaEstandar } from '../rango/estandares';
import type { Marca } from '../rango/rangos';
import type { AlmacenTokens } from '../sesion/almacenTokens';
import type { ClienteApi } from './cliente';
import { ErrorApi, RESPUESTA_INESPERADA } from './errores';
import {
  type Consentimiento,
  type DatosRestriccion,
  type DispositivoCuenta,
  type DolorRepetido,
  esquemaDolorRepetido,
  type ResumenProgreso,
  esquemaEstandares,
  esquemaEscaneo,
  type Escaneo,
  esquemaCesta,
  esquemaObjetivosDieta,
  esquemaProducto,
  esquemaProductos,
  type Cesta,
  type DatosObjetivos,
  type LimitesCesta,
  type NuevoProducto,
  type ObjetivosDieta,
  type Producto,
  type EntradaProporcion,
  esquemaProporciones,
  esquemaTextoLibre,
  esquemaTrabajo,
  esquemaTrabajoEncolado,
  type TextoLibre,
  type Trabajo,
  type AnalisisPose,
  esquemaAnalisisPose,
  type Proporcion,
  esquemaMarcas,
  esquemaBiblioteca,
  esquemaTiposRutina,
  esquemaVistaPreviaPlan,
  type VistaPreviaPlan,
  esquemaPlanGuardado,
  esquemaAjustesApp,
  esquemaVolumen,
  type SemanaDeVolumen,
  type AjustesDeApp,
  esquemaPlantillas,
  type PlanAMano,
  type PlanGuardado,
  type Plantilla,
  esquemaSustitutos,
  type EjercicioBiblioteca,
  type Sustituto,
  esquemaPaginaSesiones,
  type PaginaSesiones,
  esquemaResumenProgreso,
  type EfectoEjercicio,
  type EstadoBloqueo,
  esquemaConsentimientos,
  esquemaDatosSesion,
  esquemaDispositivos,
  esquemaEfecto,
  esquemaEstadoBloqueo,
  esquemaMensaje,
  esquemaPlanActual,
  esquemaPorQue,
  esquemaPlanGenerado,
  esquemaCuestionarioCribado,
  esquemaResultadoBanderas,
  esquemaResultadoCribado,
  esquemaRestriccion,
  esquemaRestricciones,
  type PlanActual,
  type PorQue,
  type Plataforma,
  type CuestionarioCribado,
  type ResultadoBanderas,
  type ResultadoCribado,
  type Restriccion,
  type SolicitudBanderas,
  type SolicitudCribado,
  type SolicitudRegistro,
  type AjustesDePlan,
  type OpcionTipo,
  type AjustesEntreno,
  type Material,
  type PerfilEntreno,
  type PlanGenerado,
  esquemaMateriales,
  esquemaPerfilEntreno,
  esquemaSesionGuardada,
  type SesionEntrada,
  type TipoConsentimiento,
  esquemaMovilidad,
  type Movilidad,
  esquemaDatosPerfil,
  type DatosPerfil,
  type CuerpoDatosPerfil,
  esquemaMedidas,
  type Medidas,
  type CuerpoMedidas,
  type TramosMovilidad,
  type Ajuste,
  type PreferenciasGuardadas,
  type PreferenciasPlan,
  type VistaPrevia,
  esquemaPreferencias,
  esquemaVistaPrevia,
  type DatosExportados,
  esquemaDatosExportados,
} from './esquemas';

const NO_ENCONTRADO = 404;
const TIPO_LIMITACIONES = 'limitaciones';
const TIPO_MEDIDAS = 'medidas_salud';
const TIPO_FOTOS = 'fotos_cuerpo';
const TIPO_SUPLEMENTOS = 'suplementos';
const RUTA_PROPORCIONES = '/api/v1/perfil/proporciones';
const RUTA_PRODUCTOS = '/api/v1/dieta/productos';

export interface Dispositivo {
  nombre: string;
  plataforma: Plataforma;
}

export interface Credenciales {
  correo: string;
  contrasena: string;
}

export interface ApiForja {
  haySesionGuardada(): Promise<boolean>;
  registrar(datos: SolicitudRegistro): Promise<string>;
  /** Pide el enlace para cambiar la contraseña. La respuesta es la misma exista o no la cuenta. */
  recuperar(correo: string): Promise<string>;
  entrar(credenciales: Credenciales): Promise<void>;
  cerrarSesion(): Promise<void>;
  planActual(): Promise<PlanActual | null>;
  /** «Por qué este ejercicio» en ese día del plan actual; no se guarda en el móvil (puede citar limitaciones). */
  porQue(dia: number, idExterno: string): Promise<PorQue>;
  /** Ejercicios que han dolido en 2 de sus 3 últimas sesiones (RF-27); vacío sin consentimiento de limitaciones. */
  dolorRepetido(): Promise<DolorRepetido[]>;
  /** Racha y cifras del perfil, con los días en la zona horaria de este móvil. */
  resumenProgreso(): Promise<ResumenProgreso>;
  /** Tablas de percentiles de OpenPowerlifting: públicas, el percentil se calcula en el móvil. */
  estandares(): Promise<TablaEstandar[]>;
  /** La mejor serie de cada ejercicio hecho; vacía en una cuenta nueva. */
  marcas(): Promise<Marca[]>;
  biblioteca(): Promise<EjercicioBiblioteca[]>;
  sustitutos(idExterno: string): Promise<Sustituto[]>;
  sesiones(pagina: number): Promise<PaginaSesiones>;
  /** Sin ajustes, usa los guardados del perfil (o los de por defecto del backend). */
  generarPlan(ajustes?: AjustesDePlan): Promise<PlanGenerado>;
  /** El plan que saldría con estos ajustes; no guarda nada. */
  vistaPreviaPlan(ajustes: AjustesDePlan): Promise<VistaPreviaPlan>;
  /** Repartos de la semana que puedes elegir con esos días y ese material. */
  tiposRutina(dias: number, material: readonly string[]): Promise<OpcionTipo[]>;
  plantillas(ajustes: AjustesEntreno): Promise<Plantilla[]>;
  /** Sustituye el plan por uno armado a mano; devuelve avisos de volumen, material y duración. */
  guardarPlanManual(plan: PlanAMano): Promise<PlanGuardado>;
  volumen(): Promise<SemanaDeVolumen[]>;
  ajustesApp(): Promise<AjustesDeApp>;
  guardarAjustesApp(ajustes: AjustesDeApp): Promise<AjustesDeApp>;
  /** Días, minutos y material del plan; sin guardar, los de por defecto con `porDefecto: true`. */
  perfilEntreno(): Promise<PerfilEntreno>;
  guardarPerfilEntreno(ajustes: AjustesEntreno): Promise<PerfilEntreno>;
  materiales(): Promise<Material[]>;
  // Ajustes del plan (PRD v0.1). Resolver tarda segundos: cada vista previa y cada aplicar gastan un intento.
  /** El plan con el ajuste y lo que cambia; no guarda nada. */
  vistaPrevia(ajuste: Ajuste): Promise<VistaPrevia>;
  /** Guarda el ajuste y el plan nuevo; `version` es la de la vista previa (409 si el plan ya cambió). */
  aplicarAjuste(ajuste: Ajuste & { version: string }): Promise<void>;
  preferencias(): Promise<PreferenciasGuardadas>;
  /** Reemplaza las preferencias guardadas; no cambia el plan hasta regenerar. */
  guardarPreferencias(preferencias: PreferenciasPlan): Promise<PreferenciasGuardadas>;
  // Limitaciones (ADR 0007). Datos de salud: ninguna de estas respuestas se guarda fuera de la memoria.
  /** Los consentimientos vivos (los retirados no salen). */
  consentimientos(): Promise<Consentimiento[]>;
  /** Borra también lo que dependía de él (RF-46); hoy, solo `limitaciones` guarda algo. */
  retirarConsentimiento(tipo: TipoConsentimiento): Promise<void>;
  tieneConsentimientoLimitaciones(): Promise<boolean>;
  darConsentimientoLimitaciones(versionTexto: string): Promise<void>;
  /** Borra también todas las limitaciones guardadas (lo hace el backend). */
  retirarConsentimientoLimitaciones(): Promise<void>;
  preguntasCribado(): Promise<CuestionarioCribado>;
  cribar(solicitud: SolicitudCribado): Promise<ResultadoCribado>;
  evaluarBanderas(solicitud: SolicitudBanderas): Promise<ResultadoBanderas>;
  /** Si el backend recuerda una bandera roja o un cribado urgente (solo el nivel, nunca las respuestas). */
  estadoBloqueo(): Promise<EstadoBloqueo>;
  restricciones(): Promise<Restriccion[]>;
  /** «Cuéntame»: la misma `clave` con el mismo texto no encola dos trabajos. */
  contarLimitaciones(texto: string, senales: SolicitudBanderas, clave: string): Promise<TextoLibre>;
  trabajo(uuid: string): Promise<Trabajo>;
  /** Encola la explicación de un ejercicio del plan y devuelve el trabajo. */
  pedirExplicacion(dia: number, idExterno: string): Promise<string>;
  crearRestriccion(datos: DatosRestriccion): Promise<Restriccion>;
  actualizarRestriccion(uuid: string, datos: DatosRestriccion): Promise<Restriccion>;
  borrarRestriccion(uuid: string): Promise<void>;
  efectoRestricciones(): Promise<EfectoEjercicio[]>;
  /** Dispositivos con sesión viva; `actual` marca el que hace la petición. */
  dispositivos(): Promise<DispositivoCuenta[]>;
  /** Cierra la sesión de otro dispositivo de la cuenta (RF-43). */
  cerrarDispositivo(id: string): Promise<void>;
  /** Pide la contraseña, borra la cuenta en el backend (en cascada) y la sesión local (RF-47). */
  borrarCuenta(contrasena: string): Promise<void>;
  /** Todo lo que el backend guarda del usuario (RGPD, arts. 15 y 20), descifrado. 429 pasado el límite por hora. */
  exportarDatos(): Promise<DatosExportados>;
  // Tests de movilidad (RF-08), con el consentimiento de medidas de salud (ADR 0004). Igual: solo en memoria.
  tieneConsentimientoMedidas(): Promise<boolean>;
  darConsentimientoMedidas(versionTexto: string): Promise<void>;
  tieneConsentimientoFotos(): Promise<boolean>;
  darConsentimientoFotos(versionTexto: string): Promise<void>;
  /** Borra también los tramos guardados (lo hace el backend). */
  retirarConsentimientoFotos(): Promise<void>;
  proporciones(): Promise<Proporcion[]>;
  /** Reemplaza todos los tramos; la lista no puede ir vacía (para eso, `borrarProporciones`). */
  guardarProporciones(entradas: EntradaProporcion[]): Promise<Proporcion[]>;
  borrarProporciones(): Promise<void>;
  /** La foto se analiza y se descarta; el backend guarda solo los tramos determinados. */
  analizarFoto(jpeg: Uint8Array<ArrayBuffer>): Promise<AnalisisPose>;
  /** Borra también los tests de movilidad guardados (lo hace el backend). */
  retirarConsentimientoMedidas(): Promise<void>;
  movilidad(): Promise<Movilidad>;
  guardarMovilidad(tramos: TramosMovilidad): Promise<Movilidad>;
  /** Sexo, experiencia y objetivo: preferencias, sin consentimiento. */
  perfilDatos(): Promise<DatosPerfil>;
  guardarPerfilDatos(datos: CuerpoDatosPerfil): Promise<DatosPerfil>;
  /** Altura, peso y circunferencias con el % de grasa estimado: piden el consentimiento de medidas (403 sin él). */
  medidas(): Promise<Medidas>;
  guardarMedidas(medidas: CuerpoMedidas): Promise<Medidas>;
  /** Upsert idempotente de una sesión del outbox (ADR 0008 §2): reenviar lo mismo no duplica nada. */
  guardarSesion(uuid: string, sesion: SesionEntrada): Promise<void>;
  /** `sub` del token guardado: de quién son las sesiones que se envían. Null sin sesión iniciada. */
  usuarioActual(): Promise<string | null>;
  // Suplementos (ADR 0010): la foto se analiza y se descarta.
  tieneConsentimientoSuplementos(): Promise<boolean>;
  darConsentimientoSuplementos(versionTexto: string): Promise<void>;
  retirarConsentimientoSuplementos(): Promise<void>;
  escanearSuplemento(jpeg: Uint8Array<ArrayBuffer>): Promise<Escaneo>;
  // Dieta (ADR 0011). Los datos de `objetivosDieta` se calculan y no se guardan.
  objetivosDieta(datos: DatosObjetivos): Promise<ObjetivosDieta>;
  productos(): Promise<Producto[]>;
  crearProducto(producto: NuevoProducto): Promise<Producto>;
  borrarProducto(id: number): Promise<void>;
  /** La cesta semanal más barata con los productos guardados. */
  cestaMasBarata(limites: LimitesCesta): Promise<Cesta>;
  alCaducar(oyente: () => void): () => void;
  /** La cuenta se borró desde otro dispositivo (410 al refrescar): se avisa con su usuario antes de cerrar la sesión. */
  alBorrarseLaCuenta(oyente: (usuario: string | null) => Promise<void>): () => void;
}

export function crearApiForja(cliente: ClienteApi, almacen: AlmacenTokens, dispositivo: Dispositivo): ApiForja {
  const leerPerfilEntreno = () => cliente.pedir({ ruta: '/api/v1/perfil/entreno', esquema: esquemaPerfilEntreno });
  const tieneConsentimiento = async (tipo: string) => {
    const consentimientos = await cliente.pedir({ ruta: '/api/v1/consentimientos', esquema: esquemaConsentimientos });
    return consentimientos.some((c) => c.tipo === tipo);
  };
  const darConsentimiento = async (tipo: string, versionTexto: string) => {
    await cliente.pedir({ metodo: 'POST', ruta: '/api/v1/consentimientos', cuerpo: { tipo, versionTexto } });
  };
  const retirarConsentimiento = async (tipo: TipoConsentimiento) => {
    await cliente.pedir({ metodo: 'DELETE', ruta: `/api/v1/consentimientos/${tipo}` });
  };
  return {
    async haySesionGuardada() {
      return (await almacen.leerRefresco()) !== null;
    },
    async registrar(datos) {
      const { mensaje } = await cliente.pedir({
        metodo: 'POST',
        ruta: '/api/v1/auth/registro',
        cuerpo: datos,
        esquema: esquemaMensaje,
        autenticada: false,
      });
      return mensaje;
    },
    async recuperar(correo) {
      const { mensaje } = await cliente.pedir({
        metodo: 'POST',
        ruta: '/api/v1/auth/recuperar',
        cuerpo: { correo },
        esquema: esquemaMensaje,
        autenticada: false,
      });
      return mensaje;
    },
    async entrar({ correo, contrasena }) {
      // Se reutiliza el `sid` del último inicio de sesión para no crear un dispositivo nuevo cada vez.
      const dispositivoId = await almacen.leerDispositivo();
      const sesion = await cliente.pedir({
        metodo: 'POST',
        ruta: '/api/v1/auth/login',
        cuerpo: {
          correo,
          contrasena,
          dispositivoId,
          nombreDispositivo: dispositivo.nombre,
          plataforma: dispositivo.plataforma,
        },
        esquema: esquemaDatosSesion,
        autenticada: false,
      });
      await almacen.guardar(sesion);
    },
    async cerrarSesion() {
      try {
        await cliente.pedir({ metodo: 'POST', ruta: '/api/v1/auth/cerrar-sesion' });
      } finally {
        // Aunque falle la red, la sesión local se cierra.
        await almacen.borrar();
      }
    },
    async planActual() {
      try {
        return await cliente.pedir({ ruta: '/api/v1/planes/actual', esquema: esquemaPlanActual });
      } catch (e) {
        if (e instanceof ErrorApi && e.estado === NO_ENCONTRADO) {
          return null;
        }
        throw e;
      }
    },
    estandares: () => cliente.pedir({ ruta: '/api/v1/estandares', esquema: esquemaEstandares }),
    marcas: () => cliente.pedir({ ruta: '/api/v1/progreso/marcas', esquema: esquemaMarcas }),
    sesiones: (pagina) => cliente.pedir({ ruta: `/api/v1/sesiones?pagina=${pagina}`, esquema: esquemaPaginaSesiones }),
    biblioteca: () => cliente.pedir({ ruta: '/api/v1/catalogo/ejercicios', esquema: esquemaBiblioteca }),
    sustitutos: (idExterno) =>
      cliente.pedir({ ruta: `/api/v1/catalogo/ejercicios/${encodeURIComponent(idExterno)}/sustitutos`, esquema: esquemaSustitutos }),
    dolorRepetido: () => cliente.pedir({ ruta: '/api/v1/sesiones/dolor-repetido', esquema: esquemaDolorRepetido }),
    resumenProgreso: () =>
      cliente.pedir({
        ruta: `/api/v1/progreso/resumen?zona=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`,
        esquema: esquemaResumenProgreso,
      }),
    async porQue(dia, idExterno) {
      const ruta = `/api/v1/planes/actual/ejercicios/${dia}/${encodeURIComponent(idExterno)}/por-que`;
      const { porQue, alternativas } = await cliente.pedir({ ruta, esquema: esquemaPorQue });
      return { porQue, alternativas };
    },
    async generarPlan(ajustes) {
      const { diasPorSemana, minutosPorSesion, material } = ajustes ?? (await leerPerfilEntreno());
      const prioritarios = ajustes?.prioritarios ?? [];
      const tipo = ajustes?.tipo;
      return cliente.pedir({
        metodo: 'POST',
        ruta: '/api/v1/rutinas/generar',
        cuerpo: { diasPorSemana, minutosPorSesion, material, exclusiones: [], prioritarios, tipo },
        esquema: esquemaPlanGenerado,
      });
    },
    tiposRutina(dias, material) {
      const consulta = new URLSearchParams([['dias', String(dias)], ...material.map((m) => ['material', m])]);
      return cliente.pedir({ ruta: `/api/v1/rutinas/tipos?${consulta}`, esquema: esquemaTiposRutina });
    },
    vistaPreviaPlan: ({ diasPorSemana, minutosPorSesion, material, prioritarios = [], tipo }) =>
      cliente.pedir({
        metodo: 'POST',
        ruta: '/api/v1/planes/vista-previa',
        cuerpo: { diasPorSemana, minutosPorSesion, material, exclusiones: [], prioritarios, tipo },
        esquema: esquemaVistaPreviaPlan,
      }),
    plantillas({ diasPorSemana, minutosPorSesion, material }) {
      const consulta = new URLSearchParams([
        ['dias', String(diasPorSemana)],
        ['minutos', String(minutosPorSesion)],
        ...material.map((m) => ['material', m]),
      ]);
      return cliente.pedir({ ruta: `/api/v1/planes/plantillas?${consulta}`, esquema: esquemaPlantillas });
    },
    guardarPlanManual: (plan) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/planes/manual', cuerpo: plan, esquema: esquemaPlanGuardado }),
    volumen: () =>
      cliente.pedir({
        ruta: `/api/v1/progreso/volumen?zona=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`,
        esquema: esquemaVolumen,
      }),
    ajustesApp: () => cliente.pedir({ ruta: '/api/v1/perfil/ajustes-app', esquema: esquemaAjustesApp }),
    guardarAjustesApp: (ajustes) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/perfil/ajustes-app', cuerpo: ajustes, esquema: esquemaAjustesApp }),
    perfilEntreno: leerPerfilEntreno,
    guardarPerfilEntreno: (ajustes) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/perfil/entreno', cuerpo: ajustes, esquema: esquemaPerfilEntreno }),
    materiales: () => cliente.pedir({ ruta: '/api/v1/catalogo/materiales', esquema: esquemaMateriales }),
    vistaPrevia: (ajuste) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/planes/actual/ajustes/vista-previa', cuerpo: ajuste, esquema: esquemaVistaPrevia }),
    async aplicarAjuste(ajuste) {
      await cliente.pedir({ metodo: 'POST', ruta: '/api/v1/planes/actual/ajustes', cuerpo: ajuste, esquema: esquemaPlanGenerado });
    },
    preferencias: () => cliente.pedir({ ruta: '/api/v1/planes/preferencias', esquema: esquemaPreferencias }),
    guardarPreferencias: (preferencias) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/planes/preferencias', cuerpo: preferencias, esquema: esquemaPreferencias }),
    consentimientos: () => cliente.pedir({ ruta: '/api/v1/consentimientos', esquema: esquemaConsentimientos }),
    retirarConsentimiento,
    tieneConsentimientoLimitaciones: () => tieneConsentimiento(TIPO_LIMITACIONES),
    darConsentimientoLimitaciones: (versionTexto) => darConsentimiento(TIPO_LIMITACIONES, versionTexto),
    retirarConsentimientoLimitaciones: () => retirarConsentimiento(TIPO_LIMITACIONES),
    tieneConsentimientoMedidas: () => tieneConsentimiento(TIPO_MEDIDAS),
    darConsentimientoMedidas: (versionTexto) => darConsentimiento(TIPO_MEDIDAS, versionTexto),
    retirarConsentimientoMedidas: () => retirarConsentimiento(TIPO_MEDIDAS),
    tieneConsentimientoFotos: () => tieneConsentimiento(TIPO_FOTOS),
    darConsentimientoFotos: (versionTexto) => darConsentimiento(TIPO_FOTOS, versionTexto),
    retirarConsentimientoFotos: () => retirarConsentimiento(TIPO_FOTOS),
    proporciones: async () => (await cliente.pedir({ ruta: RUTA_PROPORCIONES, esquema: esquemaProporciones })).proporciones,
    guardarProporciones: async (proporciones) =>
      (await cliente.pedir({ metodo: 'PUT', ruta: RUTA_PROPORCIONES, cuerpo: { proporciones }, esquema: esquemaProporciones })).proporciones,
    async borrarProporciones() {
      await cliente.pedir({ metodo: 'DELETE', ruta: RUTA_PROPORCIONES });
    },
    analizarFoto: (binario) => cliente.pedir({ metodo: 'POST', ruta: `${RUTA_PROPORCIONES}/foto`, binario, esquema: esquemaAnalisisPose }),
    movilidad: () => cliente.pedir({ ruta: '/api/v1/movilidad', esquema: esquemaMovilidad }),
    guardarMovilidad: (tramos) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/movilidad', cuerpo: tramos, esquema: esquemaMovilidad }),
    perfilDatos: () => cliente.pedir({ ruta: '/api/v1/perfil/datos', esquema: esquemaDatosPerfil }),
    guardarPerfilDatos: (datos) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/perfil/datos', cuerpo: datos, esquema: esquemaDatosPerfil }),
    medidas: () => cliente.pedir({ ruta: '/api/v1/perfil/medidas', esquema: esquemaMedidas }),
    guardarMedidas: (medidas) =>
      cliente.pedir({ metodo: 'PUT', ruta: '/api/v1/perfil/medidas', cuerpo: medidas, esquema: esquemaMedidas }),
    preguntasCribado: () => cliente.pedir({ ruta: '/api/v1/cribado/preguntas', esquema: esquemaCuestionarioCribado }),
    cribar: (solicitud) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/cribado', cuerpo: solicitud, esquema: esquemaResultadoCribado }),
    evaluarBanderas: (solicitud) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/banderas', cuerpo: solicitud, esquema: esquemaResultadoBanderas }),
    estadoBloqueo: () => cliente.pedir({ ruta: '/api/v1/banderas/estado', esquema: esquemaEstadoBloqueo }),
    tieneConsentimientoSuplementos: () => tieneConsentimiento(TIPO_SUPLEMENTOS),
    darConsentimientoSuplementos: (versionTexto) => darConsentimiento(TIPO_SUPLEMENTOS, versionTexto),
    retirarConsentimientoSuplementos: () => retirarConsentimiento(TIPO_SUPLEMENTOS),
    escanearSuplemento: (binario) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/suplementos/escaneo', binario, esquema: esquemaEscaneo }),
    objetivosDieta: (datos) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/dieta/objetivos', cuerpo: datos, esquema: esquemaObjetivosDieta }),
    productos: () => cliente.pedir({ ruta: RUTA_PRODUCTOS, esquema: esquemaProductos }),
    crearProducto: (producto) => cliente.pedir({ metodo: 'POST', ruta: RUTA_PRODUCTOS, cuerpo: producto, esquema: esquemaProducto }),
    async borrarProducto(id) {
      await cliente.pedir({ metodo: 'DELETE', ruta: `${RUTA_PRODUCTOS}/${id}` });
    },
    cestaMasBarata: (limites) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/dieta/cesta/optimizar', cuerpo: { limites }, esquema: esquemaCesta }),
    contarLimitaciones: (texto, senales, clave) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/limitaciones/texto', cuerpo: { texto, senales }, cabeceras: { 'Idempotency-Key': clave }, esquema: esquemaTextoLibre }),
    trabajo: (uuid) => cliente.pedir({ ruta: `/api/v1/trabajos/${encodeURIComponent(uuid)}`, esquema: esquemaTrabajo }),
    async pedirExplicacion(dia, idExterno) {
      const ruta = `/api/v1/planes/actual/ejercicios/${dia}/${encodeURIComponent(idExterno)}/explicacion`;
      return (await cliente.pedir({ metodo: 'POST', ruta, esquema: esquemaTrabajoEncolado })).trabajo;
    },
    restricciones: () => cliente.pedir({ ruta: '/api/v1/restricciones', esquema: esquemaRestricciones }),
    crearRestriccion: (datos) =>
      cliente.pedir({ metodo: 'POST', ruta: '/api/v1/restricciones', cuerpo: datos, esquema: esquemaRestriccion }),
    actualizarRestriccion: (uuid, datos) =>
      cliente.pedir({ metodo: 'PUT', ruta: `/api/v1/restricciones/${uuid}`, cuerpo: datos, esquema: esquemaRestriccion }),
    async borrarRestriccion(uuid) {
      await cliente.pedir({ metodo: 'DELETE', ruta: `/api/v1/restricciones/${uuid}` });
    },
    efectoRestricciones: () => cliente.pedir({ ruta: '/api/v1/restricciones/efecto', esquema: esquemaEfecto }),
    async guardarSesion(uuid, sesion) {
      const guardada = await cliente.pedir({
        metodo: 'PUT',
        ruta: `/api/v1/sesiones/${encodeURIComponent(uuid)}`,
        cuerpo: sesion,
        esquema: esquemaSesionGuardada,
      });
      if (guardada.uuid !== uuid) {
        throw new ErrorApi(200, RESPUESTA_INESPERADA);
      }
    },
    dispositivos: () => cliente.pedir({ ruta: '/api/v1/dispositivos', esquema: esquemaDispositivos }),
    async cerrarDispositivo(id) {
      await cliente.pedir({ metodo: 'DELETE', ruta: `/api/v1/dispositivos/${encodeURIComponent(id)}` });
    },
    exportarDatos() {
      return cliente.pedir({ ruta: '/api/v1/cuenta/datos', esquema: esquemaDatosExportados });
    },
    async borrarCuenta(contrasena) {
      await cliente.pedir({ metodo: 'DELETE', ruta: '/api/v1/cuenta', cuerpo: { contrasena } });
      // La cuenta ya no existe: no hay a quién cerrarle la sesión, solo olvidarla aquí.
      await almacen.borrar();
    },
    usuarioActual: () => almacen.leerUsuario(),
    alCaducar: (oyente) => cliente.alCaducar(oyente),
    alBorrarseLaCuenta: (oyente) => cliente.alBorrarseLaCuenta(oyente),
  };
}
