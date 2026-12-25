import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BotonIcono } from '../componentes/BotonIcono';
import { VENTANA_ESTRECHA } from '../componentes/Contador';
import { Emblema, type Grado, NOMBRE_RANGO, ROMANO } from '../componentes/Emblema';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { NIVELES_DE_ARRIBA_ABAJO, type Nivel } from '../datos/ejemplo';
import { useRangos } from '../rango/consultas';
import type { RangoGlobal } from '../rango/rangos';
import { nombreRango, nombreRangoMayusculas, topDe } from '../rango/rango';
import { type Theme, useTheme } from '../theme';

const TAM_GRANDE = 104;
const TAM_GRADO = 56;
const GRADOS: readonly Grado[] = [1, 2, 3];
const NIVELES = [...NIVELES_DE_ARRIBA_ABAJO].reverse();

/** Una tarjeta por rango, como en el catálogo: el emblema grande a la izquierda y sus tres grados. */
function TarjetaRango({ tipo, global }: { tipo: Nivel; global: RangoGlobal | null }) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const mio = global?.tipo === tipo;
  // Sin sitio para los tres grados junto al emblema («Top 100 %» se partía), van debajo, a lo ancho.
  const { width, fontScale } = useWindowDimensions();
  const apilar = width / Math.min(fontScale, MAXIMO_LETRA) < VENTANA_ESTRECHA;
  return (
    <View style={[estilos.tarjeta, mio && estilos.mia]}>
      <Titulo texto={NOMBRE_RANGO[tipo]} />
      <View style={apilar ? estilos.cuerpoApilado : estilos.cuerpo}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Emblema tipo={tipo} grado={tipo === 'hierro' ? 1 : 2} tam={TAM_GRANDE} />
        </View>
        <View style={apilar ? estilos.gradosAbajo : estilos.grados}>
          {GRADOS.map((grado) => {
            const yo = mio && global.grado === grado;
            const top = topDe(tipo, grado);
            return (
              <View key={grado} accessible accessibilityLabel={`${nombreRango(tipo, grado)}, top ${top} %${yo ? ', tu rango' : ''}`}
                style={[estilos.grado, yo && estilos.gradoMio]}>
                <Emblema tipo={tipo} grado={grado} tam={TAM_GRADO} />
                <Texto estilo="micro" letraMaxima={MAXIMO_LETRA}>{`Grado ${ROMANO[grado]}`}</Texto>
                <Texto estilo="micro" tono="secundario" letraMaxima={MAXIMO_LETRA} centrado>{`Top ${top}\u00a0%`}</Texto>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function Titulo({ texto }: { texto: string }) {
  const estilos = crearEstilos(useTheme());
  return (
    <View style={estilos.titulo}>
      <View style={estilos.marca} />
      <Texto estilo="seccion" encabezado>{texto.toUpperCase()}</Texto>
    </View>
  );
}

/** Tres grados en fila junto al emblema grande: con más letra, «Grado III» se parte. */
const MAXIMO_LETRA = 1.3;

export function Escala() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const global = useRangos().global;

  const forjado = global?.tipo === 'forjado';
  const topForjado = topDe('forjado', 3);

  return (
    <Pantalla hueco="s25">
      <View style={estilos.arriba}>
        <Texto estilo="pantalla" encabezado>Rangos de Forja</Texto>
        <BotonIcono icono="cerrar" etiqueta="Cerrar" onPress={() => router.back()} />
      </View>
      <Texto estilo="mini" tono="secundario">
        {'El top compara cada levantamiento con quienes compiten. El rango Forja global es la media de tus levantamientos.'}
      </Texto>
      {global ? (
        <View style={estilos.tuyo}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Emblema tipo={global.tipo} grado={global.grado} tam={TAM_GRADO} />
          </View>
          <View style={estilos.flex}>
            <Texto estilo="mini" tono="secundario">Tu rango</Texto>
            <Texto estilo="pantalla">{nombreRangoMayusculas(global.tipo, global.grado)}</Texto>
          </View>
        </View>
      ) : null}
      {NIVELES.map((tipo) => (
        <TarjetaRango key={tipo} tipo={tipo} global={global} />
      ))}
      <View accessible accessibilityLabel={`Forjado, top ${topForjado} %${forjado ? ', tu rango' : ''}`}
        style={[estilos.tarjeta, forjado && estilos.mia]}>
        <Titulo texto={NOMBRE_RANGO.forjado} />
        <View style={estilos.cuerpo}>
          <Emblema tipo="forjado" tam={TAM_GRANDE} />
          <View style={estilos.flex}>
            <Texto estilo="body" peso="700">Rango final</Texto>
            <Texto estilo="nota" tono="secundario">{`Sin grados · Top ${topForjado} %`}</Texto>
          </View>
        </View>
      </View>
      <Texto estilo="mini" tono="secundario">Los cortes son diseño de Forja; la comparación usa tablas públicas.</Texto>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    arriba: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tema.space.s2 },
    tuyo: { ...estiloTarjeta(tema), flexDirection: 'row', alignItems: 'center', gap: tema.space.s35, padding: tema.space.s35 },
    tarjeta: { ...estiloTarjeta(tema), gap: tema.space.s2, padding: tema.space.s3 },
    mia: { borderColor: tema.color.primary },
    titulo: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    marca: { width: tema.border.marca, height: tema.space.s4, backgroundColor: tema.color.primary },
    cuerpo: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
    grados: { flex: 1, flexDirection: 'row' },
    cuerpoApilado: { alignItems: 'center', gap: tema.space.s2 },
    gradosAbajo: { alignSelf: 'stretch', flexDirection: 'row' },
    grado: { flex: 1, alignItems: 'center', gap: tema.space.s05, paddingVertical: tema.space.s15, borderRadius: tema.radius.sm, borderWidth: tema.border.fino, borderColor: 'transparent' },
    gradoMio: { backgroundColor: tema.destaque.fondo, borderColor: tema.color.primary },
    flex: { flex: 1 },
  });
}
