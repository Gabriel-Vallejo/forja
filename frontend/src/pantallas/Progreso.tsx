import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { enFila } from '../componentes/filaQueEnvuelve';
import { anchoDePalabraMasLarga, anchoDeNombres } from '../componentes/anchoPalabra';
import { useLetraGrande } from '../componentes/letraGrande';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { Cuerpo } from '../componentes/Cuerpo';
import { GRUPOS, type Grupo } from '../componentes/cuerpoTrazados';
import { Emblema, NOMBRE_RANGO } from '../componentes/Emblema';
import type { ColoresCuerpo } from '../componentes/FiguraCuerpo';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { FilaRango } from '../componentes/FilaRango';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { Tarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { Tinta } from '../componentes/Tinta';
import { aTexto } from '../componentes/Contador';
import { fechaCorta } from '../plan/plan';
import { FuerzaEstimada } from '../progreso/FuerzaEstimada';
import { useSesion } from '../sesion/sesion';
import { NIVELES_DE_ARRIBA_ABAJO, ZONAS } from '../datos/ejemplo';
import { useResumenProgreso } from '../progreso/resumen';
import { useRangos } from '../rango/consultas';
import { NOTA_ESTIMADO } from '../rango/relaciones';
import { nombreRango, nombreRangoMayusculas, tipoEmblema } from '../rango/rango';
import type { Rangos } from '../rango/rangos';
import { type Theme, useTheme } from '../theme';

const ANCHO_CUERPO = 140;
const EMBLEMA_GLOBAL = 56;
const EMBLEMA_PANEL = 52;
const EMBLEMA_FILA = 36;
const MUESTRA = 10;
const LEYENDA = [...NIVELES_DE_ARRIBA_ABAJO].reverse();

const VISTAS = ['Resumen', 'Músculos', 'Marcas'] as const;
/** Alto de la barra más alta del volumen. */
const OTRAS_VISTAS = [
  { etiqueta: 'Calculadora de rango', detalle: 'Estima tu rango con una serie', icono: 'diana', ruta: '/calculadora' },
  { etiqueta: 'Historial de sesiones', detalle: 'Lo que has registrado', icono: 'calendario', ruta: '/historial' },
  { etiqueta: 'Volumen por músculo', detalle: 'Series de cada semana', icono: 'progreso', ruta: '/volumen' },
] as const;

function Panel({ grupo, musculos }: { grupo: Grupo; musculos: Rangos['musculos'] }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const mus = musculos[grupo];
  const paleta = tema.rango[mus.tipo];
  const sinTop = mus.ejercicios.length === 0 ? 'Sin datos todavía' : 'Sin ejercicio con estándar';
  const top = mus.top === null ? sinTop : 'Estimado por tu mejor levantamiento';
  const nota = mus.ejercicios.length === 0
    ? 'Aún no has registrado ejercicios de este músculo. Tienen estándar la sentadilla, la banca y el peso muerto con barra (OpenPowerlifting), y las dominadas y los fondos (OpenStreetlifting).'
    : 'El rango del músculo sale de su mejor ejercicio con estándar: sentadilla, banca y peso muerto con barra, dominadas y fondos (con su lastre). Son estándares de quien compite: el listón es alto. El resto suma volumen, no rango.';

  return (
    <View accessibilityLiveRegion="polite" accessibilityLabel={`Rango de ${mus.nombre}`} style={estilos.panel}>
      <View style={estilos.asa} />
      <View style={estilos.panelCabecera}>
        {mus.tipo === 'sin' ? null : <Emblema tipo={tipoEmblema(mus.tipo)} grado={mus.grado} tam={EMBLEMA_PANEL} />}
        <View style={estilos.flex}>
          <Texto estilo="subtitulo" encabezado>{mus.nombre}</Texto>
          <Texto estilo="body" peso="700" color={paleta.texto}>{nombreRangoMayusculas(mus.tipo, mus.grado)}</Texto>
          <Texto estilo="dataMini" tono="secundario">{top}</Texto>
        </View>
      </View>
      <View style={estilos.entre}>
        <Texto estiloExtra={enFila.crece} estilo="etiquetaEstrecha" tono="secundario">Tus ejercicios</Texto>
        <Texto estiloExtra={enFila.alFinal} estilo="dataMini" tono="secundario">mejor serie</Texto>
      </View>
      <View accessibilityRole="list">
        {mus.ejercicios.map((e, i) => (
          <View key={e.nombre} style={[estilos.ejercicio, i > 0 && estilos.separado]}>
            {e.tipo === 'sin' ? null : <Emblema tipo={tipoEmblema(e.tipo)} grado={e.grado} tam={EMBLEMA_FILA} />}
            <View style={estilos.flex}>
              <Texto estilo="texto" peso="700">{e.nombre}</Texto>
              <Texto estilo="dataMini" tono="secundario">{e.serie}</Texto>
              {e.estimado ? <Texto estilo="mini" tono="secundario">{NOTA_ESTIMADO}</Texto> : null}
            </View>
            <Texto estilo="nota" peso="700" color={tema.rango[e.tipo].texto}>{e.estimado ?? nombreRango(e.tipo, e.grado)}</Texto>
          </View>
        ))}
      </View>
      <Texto estilo="mini" tono="secundario">{nota}</Texto>
      <Boton variante="secundario" etiqueta="Calcular con otro ejercicio" onPress={() => router.push('/calculadora')} />
    </View>
  );
}

const MUSCULOS_EN_RESUMEN = 6;
// Lo que la tarjeta quita al ancho: márgenes de pantalla, relleno y borde; y en cada fila, la cifra y dos huecos.
const MARCO_VOLUMEN = 62;
const CIFRA_Y_HUECOS = 48;

/** Las series de la última semana registrada, los músculos que más llevan. Sin datos no sale nada. */
function VolumenSemana() {
  const { api } = useSesion();
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { width, fontScale } = useWindowDimensions();
  const grande = useLetraGrande();
  const consulta = useQuery({ queryKey: ['progreso', 'volumen'], queryFn: () => api.volumen() });
  const semana = [...(consulta.data ?? [])].sort((a, b) => a.lunes.localeCompare(b.lunes)).at(-1);
  const musculos = [...(semana?.musculos ?? [])].sort((a, b) => b.ponderadas - a.ponderadas).slice(0, MUSCULOS_EN_RESUMEN);
  if (!semana || musculos.length === 0) return null;
  const tope = Math.max(1, ...musculos.map((m) => m.ponderadas));
  // El nombre comparte la fila con la barra; si una palabra no cabe en su mitad, va en su propia línea.
  const columna = (width - MARCO_VOLUMEN - CIFRA_Y_HUECOS) / 2;
  const apilar = anchoDeNombres(musculos.map((m) => m.nombre), tema.type.mini.size * fontScale) > columna;
  return (
    <Tarjeta>
      <View style={estilos.entre}>
        <Texto estilo="etiquetaEstrecha" tono="secundario" estiloExtra={grande ? estilos.nombreEntero : estilos.rotuloVolumen}>{`Volumen · semana del ${fechaCorta(semana.lunes)}`}</Texto>
        <Pressable accessibilityRole="link" accessibilityLabel="Ver todo el volumen" onPress={() => router.push('/volumen')} style={estilos.enlace}>
          <Texto estilo="nota" tono="secundario">Ver todo ›</Texto>
        </Pressable>
      </View>
      {/* Barras tumbadas: en columnas, seis nombres de músculo no se podían leer. */}
      <View style={estilos.grafica}>
        {musculos.map((m) => (
          <View key={m.musculo} accessible accessibilityLabel={`${m.nombre}: ${aTexto(m.ponderadas)} series ponderadas`} style={[estilos.columna, apilar && estilos.columnaApilada]}>
            <Texto estilo="mini" tono="secundario" estiloExtra={apilar ? estilos.nombreEntero : estilos.flex}>{m.nombre}</Texto>
            <View style={estilos.flex}>
              <View style={[estilos.barra, { width: `${(m.ponderadas / tope) * 100}%` }]} />
            </View>
            <Texto estilo="dataMini" estiloExtra={estilos.cuanto}>{aTexto(m.ponderadas)}</Texto>
          </View>
        ))}
      </View>
    </Tarjeta>
  );
}

const PASOS_DE_RANGO = [
  ['Registra una marca', 'Sentadilla, banca o peso muerto con barra, dominadas o fondos.'],
  ['Completa tu perfil', 'Necesitamos sexo y peso corporal para comparar.'],
  ['Calcula tu rango', 'La estimación usa tablas públicas y el 1RM estimado.'],
] as const;

function SinRango() {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  return (
    <>
      <View style={estilos.vacio}>
        <Texto estilo="seccion" encabezado>Cómo conseguir tu rango</Texto>
        {PASOS_DE_RANGO.map(([titulo, detalle], i) => (
          <View key={titulo} style={estilos.paso}>
            <Texto estilo="dataMini" tono="secundario">{`0${i + 1}`}</Texto>
            <View style={estilos.flex}>
              <Texto estilo="texto" peso="700">{titulo}</Texto>
              <Texto estilo="mini" tono="secundario">{detalle}</Texto>
            </View>
          </View>
        ))}
      </View>
      <Boton grande etiqueta="Calcular mi rango" onPress={() => router.push('/calculadora')} />
      <Boton variante="secundario" etiqueta="Completar mi perfil" onPress={() => router.push('/perfil-datos')} />
      <View style={estilos.aviso}>
        <Texto estilo="nota" peso="700">Una estimación no es una predicción de tu progreso.</Texto>
        <Texto estilo="mini" tono="secundario">Es una comparación con tablas de competición.</Texto>
      </View>
    </>
  );
}

export function Progreso() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [sel, setSel] = useState<Grupo>('pecho');
  const [vista, setVista] = useState<'Resumen' | 'Músculos'>('Resumen');
  const elegirVista = (v: (typeof VISTAS)[number]) => (v === 'Marcas' ? router.push('/marcas') : setVista(v));
  const { global, musculos, faltaPerfil, cargando } = useRangos();
  const colores = useMemo(() => Object.fromEntries(GRUPOS.map((g) => [g, tema.mapaMuscular[musculos[g].tipo]])) as ColoresCuerpo, [tema, musculos]);
  const zonas = useMemo(
    () =>
      ZONAS.map((z) => {
        const mus = musculos[z.clave];
        return {
          ...z,
          rango: nombreRangoMayusculas(mus.tipo, mus.grado),
          paleta: tema.rango[mus.tipo],
          emblema: mus.tipo === 'sin' ? undefined : { tipo: tipoEmblema(mus.tipo), grado: mus.grado },
          avance: mus.top === null ? 0 : 100 - mus.top,
        };
      }),
    [tema, musculos],
  );
  const elegirZona = useCallback((grupo: Grupo) => {
    setSel(grupo);
    setVista('Músculos');
  }, []);
  const sinRango = faltaPerfil
    ? 'Completa tu sexo y tu peso en el perfil para compararte'
    : 'Registra sentadilla, banca, peso muerto, dominadas o fondos, o usa la calculadora';

  // Sin ninguna marca comparable: antes del mapa se explica cómo conseguir el primer rango.
  // El emblema baja de línea antes de que el nombre del rango se parta.
  const { width, fontScale } = useWindowDimensions();
  const nombre = global ? nombreRangoMayusculas(global.tipo, global.grado) : 'SIN RANGO';
  const anchoDelRango = Math.min(width - MARCO_VOLUMEN, anchoDePalabraMasLarga(nombre, tema.type.rangoMedio.size * fontScale));
  const sinMarcas = !cargando && !global && GRUPOS.every((g) => musculos[g].ejercicios.length === 0);

  return (
    <Pantalla bordes={['top']} hueco="s35">
      <Tinta>
        <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
        <Texto estilo="pantalla" encabezado>Progreso</Texto>
      </Tinta>
      <Segmentado etiqueta="Vista" opciones={VISTAS} valor={vista} alElegir={elegirVista} />
      {vista === 'Resumen' ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={global ? `Tu rango Forja: ${nombreRango(global.tipo, global.grado)}. Ver la escala` : `Aún sin rango Forja. ${sinRango}. Ver la escala`}
            onPress={() => router.push('/escala')}
            style={estilos.global}
          >
            <View style={[estilos.globalTextos, { minWidth: anchoDelRango }]}>
              <Texto estilo="etiquetaEstrecha" tono="secundario">Rango Forja · ver escala ›</Texto>
              <Texto estilo="rangoMedio" color={tema.color.onBackground}>{nombre}</Texto>
              <Texto estilo="mini" color={global ? tema.color.onSurfaceVariant : tema.color.onBackground}>
                {global ? 'Índice Forja: media de tus levantamientos · estimado' : sinRango}
              </Texto>
            </View>
            {global ? <Emblema tipo={global.tipo} grado={global.grado} tam={EMBLEMA_GLOBAL} /> : null}
          </Pressable>
          {sinMarcas ? <SinRango /> : null}
          <FuerzaEstimada />
          <VolumenSemana />
          <View style={estilos.entre}>
            <Texto estiloExtra={enFila.crece} estilo="seccion" encabezado>Tu rango por músculo</Texto>
            <Pressable accessibilityRole="link" onPress={() => router.push('/escala')} style={estilos.enlace}>
              <Texto estilo="nota" tono="secundario">Escala ›</Texto>
            </Pressable>
          </View>
          <View accessibilityRole="list" style={estilos.zonas}>
            {zonas.map((z) => (
              <FilaRango key={z.nombre} nombre={z.nombre} rango={z.rango} emblema={z.emblema} avance={z.avance} colores={z.paleta} clave={z.clave} alElegir={elegirZona} />
            ))}
          </View>
          {OTRAS_VISTAS.map((o) => (
            <FilaEnlace key={o.ruta} etiqueta={o.etiqueta} detalle={o.detalle} icono={o.icono} alPulsar={() => router.push(o.ruta)} />
          ))}
        </>
      ) : (
        <>
          <View style={estilos.mapa}>
            <Texto estilo="nota" tono="secundario">Toca un músculo · arrastra para girar</Texto>
            <Cuerpo ancho={ANCHO_CUERPO} seleccion={sel} alTocar={setSel} colores={colores} etiqueta="Mapa de rangos por músculo" />
            <View accessibilityRole="list" accessibilityLabel="Escala de colores" style={estilos.leyenda}>
              {LEYENDA.map((n) => (
                <View key={n} style={estilos.muestraFila}>
                  <View style={[estilos.muestra, { backgroundColor: tema.mapaMuscular[n] }]} />
                  <Texto estilo="mini" tono="secundario">{NOMBRE_RANGO[n]}</Texto>
                </View>
              ))}
            </View>
          </View>
          <Panel grupo={sel} musculos={musculos} />
        </>
      )}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    vacio: { gap: tema.space.s2, padding: tema.space.s4, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.surfaceVariant, backgroundColor: tema.color.surface },
    paso: { flexDirection: 'row', gap: tema.space.s3 },
    aviso: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
    flex: { flex: 1, gap: tema.space.s075 },
    global: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: tema.space.s25,
      paddingHorizontal: tema.space.s35,
      borderRadius: tema.radius.md,
      backgroundColor: tema.color.primaryContainer,
      borderWidth: tema.border.fino,
      borderColor: tema.color.primary,
    },
    globalTextos: { flex: 1, gap: tema.space.s1 },
    mapa: { alignItems: 'center', gap: tema.space.s25 },
    leyenda: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch', rowGap: tema.space.s25 },
    // Cuatro por fila, como en la referencia.
    muestraFila: { width: '25%', flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    muestra: { width: MUESTRA, height: MUESTRA, borderRadius: tema.radius.xs / 2 },
    panel: {
      gap: tema.space.s25,
      paddingTop: tema.space.s25,
      paddingHorizontal: tema.space.s4,
      paddingBottom: tema.space.s35,
      borderRadius: tema.radius.hoja,
      borderWidth: tema.border.fino,
      borderColor: tema.color.surfaceVariant,
      backgroundColor: tema.color.surface,
    },
    asa: { alignSelf: 'center', width: tema.hit.icono, height: tema.space.s1, borderRadius: tema.radius.xs, backgroundColor: tema.color.outline },
    panelCabecera: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s35 },
    // «Escala ›» y «Ver todo ›» bajan de línea si no caben.
    entre: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: tema.space.s2 },
    enlace: { minHeight: tema.hit.icono, justifyContent: 'center' },
    ejercicio: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, paddingVertical: tema.space.s25 },
    separado: { borderTopWidth: tema.border.fino, borderTopColor: tema.color.surfaceVariant },
    zonas: { gap: tema.space.s15 },
    // Ocupa su línea entera antes que partir «VOLUMEN»; «Ver todo» baja.
    rotuloVolumen: { flexGrow: 1, flexShrink: 1 },
    grafica: { gap: tema.space.s2 },
    columna: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    columnaApilada: { flexWrap: 'wrap', rowGap: tema.space.s1 },
    nombreEntero: { width: '100%' },
    barra: { height: tema.space.s2, borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
    cuanto: { minWidth: tema.space.s6, textAlign: 'right' },
  });
}
