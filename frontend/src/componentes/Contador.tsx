import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { texto, type Theme, useTheme } from '../theme';
import { Icono } from './Icono';
import { Texto } from './Texto';

/** «82,5» o «82.5» → 82.5; vacío o no numérico → NaN. */
export const aNumero = (t: string) => (t.trim() === '' ? NaN : Number(t.trim().replace(',', '.')));
/** 82.5 → «82,5». */
export const aTexto = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Ancho de un carácter de la fuente mono, en partes del tamaño de letra (0,6 más un margen). */
const AVANCE_MONO = 0.62;
/** Sitio para el cursor del campo en Android. */
const HOLGURA_CIFRA = 8;

/** Tamaño y ancho de la cifra grande para que se vea entera: encoge solo si no cabe («102,5» salía «.02,5»). */
export function ajusteDeCifra(caracteres: number, disponible: number, escala: number, maximo: number) {
  const porPunto = Math.max(1, caracteres) * AVANCE_MONO * escala;
  const tamano = disponible > 0 ? Math.max(1, Math.min(maximo, Math.floor((disponible - HOLGURA_CIFRA) / porPunto))) : maximo;
  const necesario = Math.ceil(porPunto * tamano) + HOLGURA_CIFRA;
  return { tamano, ancho: disponible > 0 ? Math.min(disponible, necesario) : necesario };
}

interface PropsContador {
  etiqueta: string;
  /** Para el lector de pantalla: «Press de banca, serie 2». */
  contexto: string;
  valor: string;
  alCambiar: (valor: string) => void;
  paso: number;
  min: number;
  max: number;
  unidad?: string;
  /** Pista bajo la etiqueta: «objetivo 6-10». */
  pista?: string;
  decimales?: boolean;
  /** Texto del campo vacío («elige»): un hueco, no un valor objetivo. */
  sugerencia?: string;
  /** El valor arriba y −/+ debajo: dos campos caben en una fila a partir de 360 px. */
  compacto?: boolean;
  /** El de la sesión: −/+ redondos a los lados y la cifra en grande, sin rótulo encima. */
  grande?: boolean;
}

/** Campo numérico con −/+ de 48 dp (docs/design-system.md §5.3): se usa con una mano y también se puede teclear. */
export function Contador({ etiqueta, contexto, valor, alCambiar, paso, min, max, unidad, pista, decimales = false, sugerencia, compacto = false, grande = false }: PropsContador) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const actual = aNumero(valor);
  const { fontScale } = useWindowDimensions();
  const [hueco, setHueco] = useState(0);
  // Lo que queda para la cifra, quitando su unidad y la separación.
  const rotulo = unidad ?? 'reps';
  const reserva = Math.ceil(rotulo.length * AVANCE_MONO * tema.type.dataMini.size * fontScale) + tema.space.s1;
  const cifra = ajusteDeCifra((valor || sugerencia || '').length, Math.max(0, hueco - reserva), fontScale, tema.type.cifra.size);
  const mover = (signo: 1 | -1) => {
    const base = Number.isNaN(actual) ? min : actual;
    alCambiar(aTexto(Math.min(max, Math.max(min, base + signo * paso))));
  };
  const boton = (signo: 1 | -1) => {
    const tope = signo === 1 ? actual >= max : actual <= min;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${signo === 1 ? 'Subir' : 'Bajar'} ${etiqueta.toLowerCase()}, ${contexto}`}
        accessibilityState={{ disabled: tope }}
        disabled={tope}
        onPress={() => mover(signo)}
        style={({ pressed }) => [estilos.paso, compacto && estilos.pasoCompacto, grande && estilos.pasoGrande, pressed && estilos.pulsado, tope && estilos.tope]}
      >
        <Icono nombre={signo === 1 ? 'mas' : 'menos'} />
      </Pressable>
    );
  };

  const campo = (
    <TextInput
      accessibilityLabel={`${etiqueta}, ${contexto}`}
      value={valor}
      onChangeText={alCambiar}
      keyboardType={decimales ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      placeholder={sugerencia}
      placeholderTextColor={tema.color.onSurfaceVariant}
      selectionColor={tema.color.primary}
      style={[
        estilos.campo,
        compacto && estilos.campoCompacto,
        grande && estilos.campoGrande,
        grande && { width: cifra.ancho, fontSize: cifra.tamano, lineHeight: Math.round((cifra.tamano * tema.type.cifra.line) / tema.type.cifra.size) },
      ]}
    />
  );

  if (grande) {
    return (
      <View style={estilos.contenedorGrande}>
        <View style={estilos.fila}>
          {boton(-1)}
          <View style={estilos.cifra} onLayout={(e) => setHueco(e.nativeEvent.layout.width)}>
            {campo}
            <Texto estilo="dataMini" tono="secundario">{rotulo}</Texto>
          </View>
          {boton(1)}
        </View>
        {pista ? <Texto estilo="mini" tono="secundario" centrado>{pista}</Texto> : null}
      </View>
    );
  }

  return (
    <View style={[estilos.contenedor, compacto && estilos.contenedorCompacto]}>
      <View style={estilos.cabecera}>
        <Texto estilo="etiquetaEstrecha" tono="secundario">{unidad ? `${etiqueta} (${unidad})` : etiqueta}</Texto>
        {pista ? <Texto estilo="mini" tono="secundario">{pista}</Texto> : null}
      </View>
      {compacto ? (
        <>
          {campo}
          <View style={estilos.fila}>
            {boton(-1)}
            {boton(1)}
          </View>
        </>
      ) : (
        <View style={estilos.fila}>
          {boton(-1)}
          {campo}
          {boton(1)}
        </View>
      )}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    // Lo mínimo para que −, el campo y + no se monten: con menos sitio, el de al lado baja de línea.
    contenedor: { gap: tema.space.s1, flex: 1, minWidth: tema.hit.min * 3 + tema.space.s1 * 2 },
    contenedorCompacto: { minWidth: tema.hit.icono * 2 + tema.space.s1, justifyContent: 'flex-end' },
    pasoCompacto: { width: undefined, flex: 1 },
    campoCompacto: { flex: 0, alignSelf: 'stretch' },
    cabecera: { gap: tema.space.s05 },
    contenedorGrande: { gap: tema.space.s1 },
    cifra: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: tema.space.s1 },
    pasoGrande: { width: tema.hit.cta, minHeight: tema.hit.cta, borderRadius: tema.hit.cta / 2, borderWidth: 0, backgroundColor: tema.color.surfaceHighest },
    // Sin relleno propio: el ancho se calcula para el texto, y el de Android se lo comía.
    campoGrande: { ...texto(tema, 'cifra'), flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minWidth: 0, minHeight: tema.hit.cta, paddingHorizontal: 0, backgroundColor: 'transparent', textAlign: 'right' },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    paso: {
      width: tema.hit.min,
      minHeight: tema.hit.min,
      borderRadius: tema.radius.sm,
      borderWidth: tema.border.control,
      borderColor: tema.color.onSurfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pulsado: { backgroundColor: tema.color.surfaceHigh },
    tope: { opacity: tema.opacity.deshabilitado },
    campo: {
      ...texto(tema, 'cifraPequena'),
      flex: 1,
      minWidth: tema.hit.min,
      minHeight: tema.hit.min,
      textAlign: 'center',
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceVariant,
      color: tema.color.onBackground,
    },
  });
}
