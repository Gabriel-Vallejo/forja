import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, type ReactNode, type RefObject, useMemo, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { texto, type Theme, useTheme } from '../theme';

type Hueco = keyof Theme['space'];

interface PropsPantalla {
  titulo?: string;
  /** Separación entre bloques (por defecto `s6`, la de Crimson Ink). */
  hueco?: Hueco;
  /** Sin desplazamiento: para pantallas que caben enteras y llevan un botón abajo del todo. */
  fija?: boolean;
  /** El contenido ocupa al menos toda la pantalla, para que un bloque se quede con lo que sobre. */
  llena?: boolean;
  /** Las pestañas ya dejan su hueco abajo: sus pantallas solo piden el de arriba. */
  bordes?: readonly Edge[];
  fondo?: string;
  pie?: ReactNode;
  /** La barra de pestañas en una pantalla que no cuelga de ellas: va debajo del pie, a todo el ancho. */
  barra?: ReactNode;
  /** Baja al final cada vez que crece el contenido: para una confirmación que se abre abajo del todo. */
  seguirFinal?: boolean;
  /** Para quien necesite desplazar la pantalla. */
  refDesplazable?: RefObject<ComponentRef<typeof ScrollView> | null>;
  children: ReactNode;
}

const TODOS: readonly Edge[] = ['top', 'bottom', 'left', 'right'];

/** Pantalla con zona segura, fondo del tema y desplazamiento para textos grandes. */
export function Pantalla({ titulo, hueco = 's6', fija = false, llena = false, bordes = TODOS, fondo, pie, barra, seguirFinal = false, refDesplazable, children }: PropsPantalla) {
  const propio = useRef<ComponentRef<typeof ScrollView>>(null);
  const desplazable = refDesplazable ?? propio;
  const tema = useTheme();
  const estilos = useMemo(() => crearEstilos(tema), [tema]);
  const separacion = { gap: tema.space[hueco] };
  const cabecera = titulo ? (
    <Text accessibilityRole="header" style={estilos.titulo}>
      {titulo}
    </Text>
  ) : null;

  return (
    <SafeAreaView edges={bordes} style={[estilos.zonaSegura, fondo ? { backgroundColor: fondo } : null]}>
      <StatusBar style={tema.mode === 'dark' ? 'light' : 'dark'} />
      {/* Android con la pantalla de borde a borde ya no encoge la ventana solo: el teclado taparía el campo. */}
      <KeyboardAvoidingView behavior="padding" style={estilos.teclado}>
        {fija ? (
          <View style={[estilos.contenido, estilos.fija, separacion]}>
            {cabecera}
            {children}
          </View>
        ) : (
          <ScrollView
            ref={desplazable}
            testID="pantalla-desplazable"
            contentContainerStyle={[estilos.contenido, llena && estilos.llena, separacion]}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={seguirFinal ? () => desplazable.current?.scrollToEnd({ animated: true }) : undefined}
          >
            {cabecera}
            {children}
          </ScrollView>
        )}
        {pie ? <View style={estilos.pie}>{pie}</View> : null}
        {barra}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    zonaSegura: { flex: 1, backgroundColor: tema.color.background },
    teclado: { flex: 1 },
    contenido: { padding: tema.space.s4 },
    fija: { flex: 1 },
    llena: { flexGrow: 1 },
    pie: { paddingHorizontal: tema.space.s4, paddingBottom: tema.space.s4, gap: tema.space.s2 },
    titulo: { ...texto(tema, 'title'), color: tema.color.onBackground },
  });
}
