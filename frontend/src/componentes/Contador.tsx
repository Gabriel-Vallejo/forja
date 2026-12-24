import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { texto, type Theme, useTheme } from '../theme';
import { Icono } from './Icono';
import { Texto } from './Texto';

/** «82,5» o «82.5» → 82.5; vacío o no numérico → NaN. */
export const aNumero = (t: string) => (t.trim() === '' ? NaN : Number(t.trim().replace(',', '.')));
/** 82.5 → «82,5». */
export const aTexto = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/**
 * La cifra grande tiene ancho fijo (no se mide en ejecución: en Android dejaba el campo en blanco) y letra por
 * longitud: «102,5» cabe a tamaño completo desde 360 dp; más larga, o en pantallas estrechas, baja un escalón.
 */
export function estiloDeCifra(caracteres: number, anchoVentana: number) {
  if (anchoVentana >= VENTANA_ESTRECHA) return caracteres <= 4 ? 'cifraMedia' : 'cifraPequena';
  return caracteres <= 5 ? 'cifraPequena' : 'dataMedio';
}

export const VENTANA_ESTRECHA = 360;
/** Hueco de la cifra entre −/+: con menos, «102,5» no cabe y el otro campo baja de línea. */
const ANCHO_CIFRA = 72;
/**
 * En 320 dp el peso («122,5») necesita más hueco que las repeticiones («100»): así salen con la misma letra y los dos
 * campos siguen lado a lado ((44 + 66 + 44) + (44 + 40 + 44) + 4 = 286 de 288).
 */
const ANCHO_PESO_ESTRECHO = 66;
const ANCHO_REPS_ESTRECHO = 40;
/** La cifra ya es muy grande: con la letra del sistema al máximo no crece hasta salirse. */
const MAXIMO_LETRA_CIFRA = 1.1;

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
  /** El de la sesión: −/+ redondos a los lados y la unidad bajo la cifra, sin rótulo; caben dos por fila. */
  grande?: boolean;
}

/** Campo numérico con −/+ de 48 dp (docs/design-system.md §5.3): se usa con una mano y también se puede teclear. */
export function Contador({ etiqueta, contexto, valor, alCambiar, paso, min, max, unidad, pista, decimales = false, sugerencia, compacto = false, grande = false }: PropsContador) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const actual = aNumero(valor);
  const { width: anchoVentana } = useWindowDimensions();
  const rotulo = unidad ?? 'reps';
  const estrecha = anchoVentana < VENTANA_ESTRECHA;
  const anchoCifra = !estrecha ? ANCHO_CIFRA : decimales ? ANCHO_PESO_ESTRECHO : ANCHO_REPS_ESTRECHO;
  // En estrecho la cifra va justa en su hueco: no crece con la letra del sistema.
  const letraMaxima = estrecha ? 1 : MAXIMO_LETRA_CIFRA;
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const [editando, setEditando] = useState(false);
  // Esconder el teclado con «atrás» no quita el foco en Android, y el campo seguiría quedándose el arrastre.
  useEffect(() => {
    if (!editando) return undefined;
    const escucha = Keyboard.addListener('keyboardDidHide', () => entrada.current?.blur());
    return () => escucha.remove();
  }, [editando]);
  const tamano = tema.type[estiloDeCifra((valor || sugerencia || '').length, anchoVentana)];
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
      ref={entrada}
      autoFocus={grande}
      onBlur={() => setEditando(false)}
      accessibilityLabel={`${etiqueta}, ${contexto}`}
      value={valor}
      onChangeText={alCambiar}
      keyboardType={decimales ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      maxFontSizeMultiplier={grande ? letraMaxima : undefined}
      placeholder={sugerencia}
      placeholderTextColor={tema.color.onSurfaceVariant}
      selectionColor={tema.color.primary}
      style={[
        estilos.campo,
        !grande && !compacto && estilos.campoElastico,
        compacto && estilos.campoCompacto,
        grande && estilos.campoGrande,
        grande && { width: anchoCifra, fontSize: tamano.size, lineHeight: tamano.line },
      ]}
    />
  );

  if (grande) {
    const rotuloDeUnidad = <Texto estilo="dataMini" tono="secundario">{rotulo}</Texto>;
    return (
      <View style={[estilos.contenedorGrande, { flexBasis: tema.hit.icono * 2 + anchoCifra }]}>
        <View style={estilos.filaGrande}>
          {boton(-1)}
          {/*
            Sin campo hasta que se toca: en Android, enfocar por código uno de los dos campos acababa escribiendo en
            el primero (las repeticiones se guardaban en el peso). Además, un arrastre sobre la cifra desplaza.
          */}
          <View style={estilos.cifra}>
            {editando ? (
              // Al escribir, el rótulo va encima: Android solo sube el campo sobre el teclado y lo de debajo se cortaba.
              <>
                {rotuloDeUnidad}
                {campo}
              </>
            ) : (
              // Toda la zona central abre el campo, también «kg» o «reps».
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${etiqueta}, ${contexto}`}
                accessibilityValue={{ text: valor || sugerencia }}
                accessibilityHint="Toca para escribir"
                onPress={() => setEditando(true)}
                style={estilos.cifraPulsable}
              >
                <Texto
                  testID={`cifra-${etiqueta.toLowerCase()}`}
                  estilo={estiloDeCifra((valor || sugerencia || '').length, anchoVentana)}
                  tono={valor ? 'principal' : 'secundario'}
                  letraMaxima={letraMaxima}
                  centrado
                >
                  {valor || sugerencia || ''}
                </Texto>
                {rotuloDeUnidad}
              </Pressable>
            )}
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
    // Solo fuera de la sesión: con `flex` positivo Yoga toma base 0 y, sin crecer, el campo grande medía 0.
    campoElastico: { flex: 1 },
    campoCompacto: { alignSelf: 'stretch' },
    cabecera: { gap: tema.space.s05 },
    contenedorGrande: { flexGrow: 1, gap: tema.space.s1, borderRadius: tema.radius.sm, backgroundColor: tema.color.surface },
    cifra: { flex: 1, alignItems: 'center' },
    cifraPulsable: { alignSelf: 'stretch', minHeight: tema.hit.icono, alignItems: 'center', justifyContent: 'center' },
    pasoGrande: { width: tema.hit.icono, minHeight: tema.hit.icono, borderRadius: tema.radius.sm, borderWidth: 0, backgroundColor: tema.color.surfaceHighest },
    // Sin relleno propio: el de Android se comía la primera cifra.
    campoGrande: { ...texto(tema, 'cifraMedia'), width: ANCHO_CIFRA, minWidth: 0, minHeight: tema.space.s6 + tema.space.s2, paddingHorizontal: 0, paddingVertical: 0, backgroundColor: 'transparent', textAlign: 'center' },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s1 },
    // Sin huecos entre −, la cifra y +: en 360 dp caben los dos campos en una fila.
    filaGrande: { flexDirection: 'row', alignItems: 'center' },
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
      minWidth: tema.hit.min,
      minHeight: tema.hit.min,
      textAlign: 'center',
      borderRadius: tema.radius.sm,
      backgroundColor: tema.color.surfaceVariant,
      color: tema.color.onBackground,
    },
  });
}
