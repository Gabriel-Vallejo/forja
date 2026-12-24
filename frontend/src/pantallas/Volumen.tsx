import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ErrorApi } from '../api/errores';
import type { SemanaDeVolumen } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { anchoDeNombres } from '../componentes/anchoPalabra';
import { useLetraGrande } from '../componentes/letraGrande';
import { Aviso } from '../componentes/Aviso';
import { ConConsulta } from '../componentes/ConConsulta';
import { FiguraSesion } from '../componentes/FiguraSesion';
import { FigurasDeMusculos } from '../componentes/FigurasDeMusculos';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { aTexto } from '../componentes/Contador';
import { EncabezadoAtras } from '../componentes/EncabezadoAtras';
import { Pantalla } from '../componentes/Pantalla';
import { Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { fechaCorta } from '../plan/plan';
import { musculosDeVolumen } from '../plan/volumenCuerpo';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no cuenta el volumen: llegará cuando se actualice.';
const ANCHO_FIGURA = 110;
export const LEYENDA_FIGURA = 'En rojo fuerte, lo que más series llevó esa semana (la mitad del máximo o más); en claro, el resto.';
export const SIN_SERIES = 'No hay series registradas esa semana.';

const SEMANAS_EN_GRAFICO = 8;
const ALTO_GRAFICO = 96;

/** Series ponderadas de cada semana, para ver la tendencia de un vistazo. */
function PorSemana({ semanas, elegida }: { semanas: readonly SemanaDeVolumen[]; elegida: string | undefined }) {
  const estilos = crearEstilos(useTheme());
  const barras = semanas.slice(-SEMANAS_EN_GRAFICO).map((s) => ({ lunes: s.lunes, total: s.musculos.reduce((t, m) => t + m.ponderadas, 0) }));
  const tope = Math.max(1, ...barras.map((b) => b.total));
  // Con la letra grande no caben ocho rótulos en columnas: cada semana va en una fila, con la barra tumbada.
  const tumbado = useLetraGrande();
  return (
    <View style={estilos.fila}>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Series por semana</Texto>
      <View style={tumbado ? estilos.graficoTumbado : estilos.grafico}>
        {barras.map((b) => (
          <View key={b.lunes} accessible accessibilityLabel={`Semana del ${fechaCorta(b.lunes)}: ${aTexto(b.total)} series ponderadas`} style={tumbado ? estilos.filaSemana : estilos.columna}>
            {tumbado ? (
              <>
                <Texto estilo="micro" tono="secundario">{fechaCorta(b.lunes)}</Texto>
                <View style={estilos.hueco}>
                  <View style={[estilos.barra, { width: `${(b.total / tope) * 100}%` }, b.lunes !== elegida && estilos.apagado]} />
                </View>
                <Texto estilo="micro" tono="secundario">{aTexto(b.total)}</Texto>
              </>
            ) : (
              <>
                <Texto estilo="micro" tono="secundario">{aTexto(b.total)}</Texto>
                <View style={[estilos.pilar, { height: (b.total / tope) * ALTO_GRAFICO }, b.lunes !== elegida && estilos.apagado]} />
                <Texto estilo="micro" tono="secundario">{fechaCorta(b.lunes)}</Texto>
              </>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const ANCHO_MINIATURA = 52;
// Márgenes de pantalla, relleno y borde de la tarjeta, miniatura y hueco.
const MARCO_FILA = 58 + ANCHO_MINIATURA + 12;

/** La figura con ese músculo encendido; si no está en ella, nada. */
function Miniatura({ musculo }: { musculo: string }) {
  const musculos = musculosDeVolumen([{ musculo, ponderadas: 1 }]);
  return musculos.length > 0 ? <FiguraSesion musculos={musculos} ancho={ANCHO_MINIATURA} /> : null;
}

function Semanas({ semanas }: { semanas: readonly SemanaDeVolumen[] }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { width, fontScale } = useWindowDimensions();
  const ordenadas = [...semanas].sort((a, b) => a.lunes.localeCompare(b.lunes));
  const [elegida, setElegida] = useState<string>();
  const semana = ordenadas.find((s) => s.lunes === elegida) ?? ordenadas.at(-1);
  const musculos = [...(semana?.musculos ?? [])].sort((a, b) => b.ponderadas - a.ponderadas);
  const tope = Math.max(1, ...musculos.map((m) => m.ponderadas));
  // Si una palabra no cabe junto a la figura, la figura va encima y el nombre tiene todo el ancho.
  const apilar = anchoDeNombres(musculos.map((m) => m.nombre), tema.type.body.size * fontScale) > width - MARCO_FILA;
  return (
    <>
      <Seleccion
        etiqueta="Semana que empieza el"
        opciones={ordenadas.map((s) => ({ valor: s.lunes, etiqueta: fechaCorta(s.lunes) }))}
        valor={semana?.lunes}
        alCambiar={(v) => v && setElegida(v)}
      />
      {ordenadas.length > 1 ? <PorSemana semanas={ordenadas} elegida={semana?.lunes} /> : null}
      {musculos.length === 0 ? <Texto>{SIN_SERIES}</Texto> : null}
      {musculos.length > 0 ? (
        <View style={estilos.figura}>
          <FigurasDeMusculos musculos={musculosDeVolumen(musculos)} ancho={ANCHO_FIGURA} />
          <Texto estilo="mini" tono="secundario" centrado>{LEYENDA_FIGURA}</Texto>
        </View>
      ) : null}
      {musculos.map((m) => (
        <View
          key={m.musculo}
          accessible
          accessibilityLabel={`${m.nombre}: ${m.directas} series directas, ${m.indirectas} indirectas, ${aTexto(m.ponderadas)} ponderadas`}
          style={[estilos.musculo, apilar && estilos.musculoApilado]}
        >
          <Miniatura musculo={m.musculo} />
          <View style={apilar ? estilos.datosApilados : estilos.datos}>
            <View style={estilos.cabecera}>
              <Texto estiloExtra={enFila.crece} peso="700">{m.nombre}</Texto>
              <Texto estiloExtra={enFila.alFinal} estilo="dataMedio">{aTexto(m.ponderadas)}</Texto>
            </View>
            <View style={estilos.carril}>
              <View style={[estilos.barra, { width: `${(m.ponderadas / tope) * 100}%` }]} />
            </View>
            <Texto estilo="mini" tono="secundario">{`${m.directas} directas · ${m.indirectas} indirectas`}</Texto>
          </View>
        </View>
      ))}
      <Texto estilo="mini" tono="secundario">
        Ponderadas: cada serie directa cuenta 1 y cada indirecta, media. Es una convención para sumarlas, no una medida.
      </Texto>
    </>
  );
}

export function Volumen() {
  const { api } = useSesion();
  const consulta = useQuery({ queryKey: ['progreso', 'volumen'], queryFn: () => api.volumen() });
  return (
    <Pantalla hueco="s4">
      <EncabezadoAtras titulo="Volumen" />
      {consulta.error instanceof ErrorApi && consulta.error.estado === 404 ? (
        <Aviso tipo="info" mensaje={SIN_SERVIDOR} />
      ) : (
        <ConConsulta consulta={consulta} cargando="Contando tus series…">
          {(semanas) => <Semanas semanas={semanas} />}
        </ConConsulta>
      )}
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    musculo: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, padding: tema.space.s3 },
    datos: { flex: 1, gap: tema.space.s1 },
    musculoApilado: { flexDirection: 'column' },
    datosApilados: { alignSelf: 'stretch', gap: tema.space.s1 },
    figura: { alignItems: 'center', gap: tema.space.s2 },
    fila: { ...estiloTarjeta(tema), gap: tema.space.s1, padding: tema.space.s35 },
    grafico: { flexDirection: 'row', alignItems: 'flex-end', gap: tema.space.s2 },
    columna: { flex: 1, alignItems: 'center', gap: tema.space.s1 },
    graficoTumbado: { gap: tema.space.s2 },
    filaSemana: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    hueco: { flex: 1 },
    pilar: { alignSelf: 'stretch', borderRadius: tema.radius.xs, backgroundColor: tema.color.primary },
    apagado: { opacity: tema.opacity.deshabilitado },
    cabecera: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: tema.space.s3 },
    carril: { height: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.surfaceVariant },
    barra: { height: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.primary },
  });
}
