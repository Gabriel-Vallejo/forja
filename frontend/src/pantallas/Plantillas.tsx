import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { Musculo, PerfilEntreno, Plantilla } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { ConConsulta } from '../componentes/ConConsulta';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { FigurasDeMusculos } from '../componentes/FigurasDeMusculos';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion } from '../componentes/Seleccion';
import { FotoEjercicio } from '../componentes/FotoEjercicio';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { useMateriales, usePerfilEntreno } from '../plan/ajustes';
import { AvisosGuardado } from '../plan/AvisosGuardado';
import { useGuardarPlanManual } from '../plan/manual';
import { useMusculosDeCatalogo } from '../plan/musculosCatalogo';
import { FOTOS } from '../recursos';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no tiene plantillas: llegarán cuando se actualice.';
export const SIN_PLANTILLAS = 'Ninguna plantilla se puede hacer entera con tu material y tus limitaciones.';
/** Cinco vistas como mucho: a este ancho caben en dos filas en un móvil estrecho. */
const ANCHO_FIGURA = 56;

function Detalle({ plantilla }: { plantilla: Plantilla }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const guardar = useGuardarPlanManual();
  const musculosDe = useMusculosDeCatalogo();
  const usar = () =>
    guardar.mutate(
      {
        dias: plantilla.dias.map((d) => ({
          dia: d.dia,
          ejercicios: d.ejercicios.map(({ idExterno, series, repeticionesMin, repeticionesMax, rirObjetivo }) => ({
            idExterno,
            series,
            repeticionesMin,
            repeticionesMax,
            rirObjetivo,
          })),
        })),
      },
      { onSuccess: ({ avisos }) => avisos.length === 0 && router.back() },
    );
  return (
    <>
      {plantilla.dias.map((d) => (
        <View key={d.dia} style={estilos.bloque}>
          <Texto estilo="seccion" encabezado>{`${d.nombre} · ${Math.round(d.segundos / 60)} min`}</Texto>
          {d.ejercicios.map((e) => {
            const musculos = musculosDe(e.idExterno);
            return (
              <View key={e.idExterno} style={estilos.ejercicio}>
                {FOTOS[e.idExterno] || musculos.length > 0 ? <FotoEjercicio id={e.idExterno} musculos={musculos} /> : null}
                <View style={estilos.textos}>
                  <Texto peso="700">{e.nombre}</Texto>
                  <Texto estilo="nota" tono="secundario">{`${e.series} × ${e.repeticionesMin}-${e.repeticionesMax} · RIR ${e.rirObjetivo}`}</Texto>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
      {guardar.data ? (
        <AvisosGuardado avisos={guardar.data.avisos} alCerrar={() => router.back()} />
      ) : (
        <>
          <Texto estilo="nota" tono="secundario">Al usarla, sustituye al plan que tengas.</Texto>
          <Boton etiqueta="Usar esta plantilla" etiquetaCargando="Guardando…" cargando={guardar.isPending} onPress={usar} />
        </>
      )}
    </>
  );
}

/** Lo que trabaja la plantilla entera, en figuras: se ve sin desplegarla. */
function MusculosDePlantilla({ plantilla }: { plantilla: Plantilla }) {
  const estilos = crearEstilos(useTheme());
  const musculosDe = useMusculosDeCatalogo();
  // El hombro por delante y por detrás son figuras distintas: no se pisan.
  const porGrupo = new Map<string, Musculo>();
  for (const e of plantilla.dias.flatMap((d) => d.ejercicios)) {
    for (const m of musculosDe(e.idExterno)) {
      const clave = `${m.grupo}${m.detras ? ' detrás' : ''}`;
      if (m.rol === 'primario' || !porGrupo.has(clave)) porGrupo.set(clave, m);
    }
  }
  if (porGrupo.size === 0) return null;
  return (
    <View style={estilos.figuras}>
      <FigurasDeMusculos musculos={[...porGrupo.values()]} ancho={ANCHO_FIGURA} />
    </View>
  );
}

type Sitio = 'En el gimnasio' | 'En casa' | 'Peso corporal';
const SITIOS: readonly Sitio[] = ['En el gimnasio', 'En casa', 'Peso corporal'];
const EN_CASA = ['mancuerna', 'banda', 'kettlebell', 'peso_corporal'];

/** El sitio que mejor describe tu material guardado. */
const sitioDe = (material: readonly string[]): Sitio =>
  material.every((m) => m === 'peso_corporal') ? 'Peso corporal' : material.some((m) => m === 'barra' || m === 'maquina') ? 'En el gimnasio' : 'En casa';

/** Las plantillas, con tu material o con el de otro sitio. */
export function ListaPlantillas({ perfil, conTitulo = true }: { perfil: PerfilEntreno; conTitulo?: boolean }) {
  const { api } = useSesion();
  const estilos = crearEstilos(useTheme());
  const materiales = useMateriales();
  const tuyo = sitioDe(perfil.material);
  const [sitio, setSitio] = useState<Sitio>(tuyo);
  const todos = materiales.data?.map((m) => m.codigo) ?? [];
  const delSitio = { 'En el gimnasio': todos, 'En casa': todos.filter((m) => EN_CASA.includes(m)), 'Peso corporal': ['peso_corporal'] } as const;
  // El tuyo es lo que tienes guardado; los demás, el material típico de ese sitio.
  const material = sitio === tuyo ? perfil.material : [...delSitio[sitio]];
  const { diasPorSemana, minutosPorSesion } = perfil;
  const consulta = useQuery({
    queryKey: ['plan', 'plantillas', diasPorSemana, minutosPorSesion, material],
    queryFn: () => api.plantillas({ diasPorSemana, minutosPorSesion, material }),
    enabled: material.length > 0,
  });
  const [elegida, setElegida] = useState<string>();
  if (consulta.error instanceof ErrorApi && consulta.error.estado === 404) return <Aviso tipo="info" mensaje={SIN_SERVIDOR} />;
  return (
    <View style={estilos.lista}>
      <View style={estilos.titulo}>
        {conTitulo ? <Texto estiloExtra={enFila.crece} estilo="seccion" encabezado>Plantillas</Texto> : null}
        <Texto estiloExtra={enFila.alFinal} estilo="mini" tono="secundario">Se adaptan a tu material</Texto>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Dónde entrenas" style={estilos.sitios}>
        {SITIOS.map((x) => (
          <FichaOpcion key={x} etiqueta={x} rol="radio" marcada={sitio === x} compacta alPulsar={() => setSitio(x)} />
        ))}
      </View>
      <ConConsulta consulta={consulta} cargando="Cargando plantillas…">
        {(plantillas) => (
          <>
            {plantillas.length === 0 ? <Texto>{SIN_PLANTILLAS}</Texto> : null}
            {plantillas.map((p) => {
              const minutos = Math.round(p.dias.reduce((t, d) => t + d.segundos, 0) / Math.max(1, p.dias.length) / 60);
              const abierta = elegida === p.codigo;
              return (
                <View key={p.codigo} style={estilos.plantilla}>
                  <Pressable accessibilityRole="button" accessibilityLabel={p.nombre} accessibilityHint={p.descripcion} accessibilityState={{ expanded: abierta }} onPress={() => setElegida(abierta ? undefined : p.codigo)} style={estilos.fila}>
                    <View style={estilos.dias}>
                      <Texto estilo="cifraPequena">{p.dias.length}</Texto>
                      <Texto estilo="micro" tono="secundario">{p.dias.length === 1 ? 'día' : 'días'}</Texto>
                    </View>
                    <View style={estilos.textos}>
                      <Texto estilo="body" peso="700">{p.nombre}</Texto>
                      <Texto estilo="dataMini" tono="secundario">{`${minutos} min · ${p.descripcion}`}</Texto>
                    </View>
                    <Texto estilo="texto" tono="secundario">›</Texto>
                  </Pressable>
                  <MusculosDePlantilla plantilla={p} />
                  {abierta ? <Detalle plantilla={p} /> : null}
                </View>
              );
            })}
          </>
        )}
      </ConConsulta>
      <Texto estilo="mini" tono="secundario">El reparto y las series son heurísticas de entrenadores, no ciencia.</Texto>
    </View>
  );
}

export function Plantillas() {
  const perfil = usePerfilEntreno();
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Plantillas" />
      <ConConsulta consulta={perfil} cargando="Cargando tus ajustes…">
        {(datos) => <ListaPlantillas perfil={datos} conTitulo={false} />}
      </ConConsulta>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s35, marginTop: tema.space.s2 },
    ejercicio: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3 },
    lista: { gap: tema.space.s2 },
    titulo: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: tema.space.s2 },
    sitios: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
    plantilla: { ...estiloTarjeta(tema), paddingHorizontal: tema.space.s3, paddingVertical: tema.space.s15 },
    figuras: { paddingBottom: tema.space.s2 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.cta, paddingVertical: tema.space.s15 },
    dias: { width: tema.hit.cta, height: tema.hit.cta, borderRadius: tema.radius.mini, backgroundColor: tema.color.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
    textos: { flex: 1, gap: tema.space.s05 },
  });
}
