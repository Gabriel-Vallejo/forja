import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { Cuerpo } from '../componentes/Cuerpo';
import { GRUPOS, type Grupo } from '../componentes/cuerpoTrazados';
import { Emblema, NOMBRE_RANGO } from '../componentes/Emblema';
import type { ColoresCuerpo } from '../componentes/FiguraCuerpo';
import { FilaRango } from '../componentes/FilaRango';
import { Pantalla } from '../componentes/Pantalla';
import { Segmentado } from '../componentes/Segmentado';
import { Tarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { TituloPantalla } from '../componentes/TituloPantalla';
import { aTexto } from '../componentes/Contador';
import { fechaCorta } from '../plan/plan';
import { useSesion } from '../sesion/sesion';
import { NIVELES_DE_ARRIBA_ABAJO, ZONAS } from '../datos/ejemplo';
import { useResumenProgreso } from '../progreso/resumen';
import { useRangos } from '../rango/consultas';
import { NOTA_ESTIMADO } from '../rango/relaciones';
import { nombreRango, nombreRangoMayusculas, tipoEmblema } from '../rango/rango';
import type { Rangos } from '../rango/rangos';
import { type Theme, useTheme } from '../theme';

const ANCHO_CUERPO = 200;
const EMBLEMA_GLOBAL = 72;
const EMBLEMA_PANEL = 64;
const EMBLEMA_FILA = 36;
const MUESTRA = 10;
const LEYENDA = [...NIVELES_DE_ARRIBA_ABAJO].reverse();

const VISTAS = ['Rangos', 'Calculadora', 'Marcas', 'Historial', 'Volumen'] as const;
const RUTA_VISTA = { Calculadora: '/calculadora', Marcas: '/marcas', Historial: '/historial', Volumen: '/volumen' } as const;

function Pestanas() {
  const router = useRouter();
  return (
    <Segmentado etiqueta="Vista" opciones={VISTAS} valor="Rangos" alElegir={(v) => v !== 'Rangos' && router.push(RUTA_VISTA[v])} />
  );
}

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
    <View accessibilityLiveRegion="polite" accessibilityLabel={`Rango de ${mus.nombre}`} style={[estilos.panel, { borderTopColor: paleta.base }]}>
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
        <Texto estilo="etiquetaEstrecha" tono="secundario">Tus ejercicios</Texto>
        <Texto estilo="dataMini" tono="secundario">mejor serie</Texto>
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

const MUSCULOS_EN_RESUMEN = 5;

/** Las series de la última semana registrada, los músculos que más llevan. Sin datos no sale nada. */
function VolumenSemana() {
  const { api } = useSesion();
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const consulta = useQuery({ queryKey: ['progreso', 'volumen'], queryFn: () => api.volumen() });
  const semana = [...(consulta.data ?? [])].sort((a, b) => a.lunes.localeCompare(b.lunes)).at(-1);
  const musculos = [...(semana?.musculos ?? [])].sort((a, b) => b.ponderadas - a.ponderadas).slice(0, MUSCULOS_EN_RESUMEN);
  if (!semana || musculos.length === 0) return null;
  const tope = Math.max(1, ...musculos.map((m) => m.ponderadas));
  return (
    <Tarjeta>
      <View style={estilos.entre}>
        <Texto estilo="etiquetaEstrecha" tono="secundario">{`Volumen · semana del ${fechaCorta(semana.lunes)}`}</Texto>
        <Pressable accessibilityRole="link" accessibilityLabel="Ver todo el volumen" onPress={() => router.push('/volumen')} style={estilos.enlace}>
          <Texto estilo="nota" tono="secundario">Ver todo ›</Texto>
        </Pressable>
      </View>
      {musculos.map((m) => (
        <View key={m.musculo} accessible accessibilityLabel={`${m.nombre}: ${aTexto(m.ponderadas)} series ponderadas`} style={estilos.volumen}>
          <Texto estilo="mini" estiloExtra={estilos.volumenNombre}>{m.nombre}</Texto>
          <View style={estilos.carril}>
            <View style={[estilos.barra, { width: `${(m.ponderadas / tope) * 100}%` }]} />
          </View>
          <Texto estilo="dataMini" estiloExtra={estilos.volumenCifra}>{aTexto(m.ponderadas)}</Texto>
        </View>
      ))}
    </Tarjeta>
  );
}

export function Progreso() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [sel, setSel] = useState<Grupo>('pecho');
  const { global, musculos, faltaPerfil } = useRangos();
  const colores = useMemo(() => Object.fromEntries(GRUPOS.map((g) => [g, tema.rango[musculos[g].tipo].base])) as ColoresCuerpo, [tema, musculos]);
  const zonas = useMemo(
    () =>
      ZONAS.map((z) => {
        const mus = musculos[z.clave];
        const paleta = tema.rango[mus.tipo];
        // Sin rango, la paleta es gris como el resto del cuerpo: se aclara para que se vea qué zona es.
        const resalte = mus.tipo === 'sin' ? tema.color.onSurfaceVariant : paleta.base;
        const pintados = Object.fromEntries(
          GRUPOS.map((g) => [g, z.partes.includes(g) ? resalte : tema.cuerpo.neutro]),
        ) as ColoresCuerpo;
        return { ...z, rango: nombreRangoMayusculas(mus.tipo, mus.grado), paleta, pintados };
      }),
    [tema, musculos],
  );
  // La lista queda por debajo del panel: al elegir una fila se sube hasta él, o parece que no responde.
  const desplazable = useRef<ComponentRef<typeof ScrollView>>(null);
  const alturaPanel = useRef(0);
  const elegirZona = useCallback((grupo: Grupo) => {
    setSel(grupo);
    desplazable.current?.scrollTo({ y: alturaPanel.current, animated: true });
  }, []);
  const sinRango = faltaPerfil
    ? 'Completa tu sexo y tu peso en el perfil para compararte'
    : 'Registra sentadilla, banca, peso muerto, dominadas o fondos, o usa la calculadora';

  return (
    <Pantalla bordes={['top']} hueco="s35" refDesplazable={desplazable}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <TituloPantalla titulo="Progreso" kanji="力" />
      <Pestanas />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={global ? `Tu rango Forja: ${nombreRango(global.tipo, global.grado)}. Ver la escala` : `Aún sin rango Forja. ${sinRango}. Ver la escala`}
        onPress={() => router.push('/escala')}
        style={estilos.global}
      >
        <View style={estilos.globalTextos}>
          <Texto estilo="etiquetaEstrecha" tono="secundario">Rango Forja · ver escala ›</Texto>
          <Texto estilo="rangoMedio" color={tema.destaque.titulo}>{global ? nombreRangoMayusculas(global.tipo, global.grado) : 'SIN RANGO'}</Texto>
          <Texto estilo="nota" color={global ? tema.rango[global.tipo].texto : tema.color.onSurfaceVariant}>
            {global ? 'Índice Forja: media de tus levantamientos · estimado' : sinRango}
          </Texto>
        </View>
        {global ? <Emblema tipo={global.tipo} grado={global.grado} tam={EMBLEMA_GLOBAL} /> : null}
      </Pressable>
      <VolumenSemana />
      <View style={estilos.mapa}>
        <Texto estilo="nota" tono="secundario">Toca un músculo · arrastra para girar</Texto>
        <Cuerpo ancho={ANCHO_CUERPO} seleccion={sel} alTocar={setSel} colores={colores} etiqueta="Mapa de rangos por músculo" />
        <View accessibilityRole="list" accessibilityLabel="Escala de colores" style={estilos.leyenda}>
          {LEYENDA.map((n) => (
            <View key={n} style={estilos.muestraFila}>
              <View style={[estilos.muestra, { backgroundColor: tema.rango[n].base }]} />
              <Texto estilo="mini" tono="secundario">{NOMBRE_RANGO[n]}</Texto>
            </View>
          ))}
        </View>
      </View>
      <View onLayout={(e) => (alturaPanel.current = e.nativeEvent.layout.y)}>
        <Panel grupo={sel} musculos={musculos} />
      </View>
      <View style={estilos.entre}>
        <Texto estilo="seccion" encabezado>Por zona</Texto>
        <Pressable accessibilityRole="link" onPress={() => router.push('/escala')} style={estilos.enlace}>
          <Texto estilo="nota" tono="secundario">Escala completa ›</Texto>
        </Pressable>
      </View>
      <View accessibilityRole="list" style={estilos.zonas}>
        {zonas.map((z) => (
          <FilaRango
            key={z.nombre}
            nombre={z.nombre}
            rango={z.rango}
            colores={z.paleta}
            musculos={z.pintados}
            desplazamiento={z.desplazamiento}
            cara={z.cara}
            clave={z.clave}
            alElegir={elegirZona}
          />
        ))}
      </View>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    flex: { flex: 1, gap: tema.space.s075 },
    global: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: tema.space.s35,
      paddingHorizontal: tema.space.s4,
      borderRadius: tema.radius.md,
      backgroundColor: tema.destaque.fondo,
      borderWidth: tema.border.fino,
      borderColor: tema.color.primary,
    },
    globalTextos: { flex: 1, gap: tema.space.s1 },
    mapa: { alignItems: 'center', gap: tema.space.s25 },
    leyenda: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: tema.space.s25 },
    muestraFila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    muestra: { width: MUESTRA, height: MUESTRA, borderRadius: tema.radius.xs / 2 },
    panel: {
      gap: tema.space.s25,
      paddingTop: tema.space.s25,
      paddingHorizontal: tema.space.s4,
      paddingBottom: tema.space.s35,
      borderTopLeftRadius: tema.radius.hoja,
      borderTopRightRadius: tema.radius.hoja,
      borderBottomLeftRadius: tema.radius.md,
      borderBottomRightRadius: tema.radius.md,
      borderTopWidth: tema.border.fino,
      backgroundColor: tema.color.surface,
    },
    asa: { alignSelf: 'center', width: tema.hit.icono, height: tema.space.s1, borderRadius: tema.radius.xs, backgroundColor: tema.color.outline },
    panelCabecera: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s35 },
    entre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    enlace: { minHeight: tema.hit.icono, justifyContent: 'center' },
    ejercicio: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, paddingVertical: tema.space.s25 },
    separado: { borderTopWidth: tema.border.fino, borderTopColor: tema.color.surfaceVariant },
    zonas: { gap: tema.space.s2 },
    volumen: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    volumenNombre: { flexBasis: '30%' },
    volumenCifra: { minWidth: tema.space.s6, textAlign: 'right' },
    carril: { flex: 1, height: tema.space.s2, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant },
    barra: { height: tema.space.s2, borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
  });
}
