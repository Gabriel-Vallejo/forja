import { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Icono, type NombreIcono } from './Icono';

import { letra, texto, type Theme, useTheme } from '../theme';

export type VarianteBoton = 'principal' | 'secundario' | 'texto';

interface PropsBoton {
  etiqueta: string;
  /** Para el lector de pantalla cuando el texto visible es corto y hace falta contexto («Corregir» → «Corregir serie 2 de Remo»). */
  etiquetaAccesible?: string;
  onPress: () => void;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  /** Mientras es verdadero, el botón no responde y dice `etiquetaCargando` (§5: nunca solo un spinner). */
  cargando?: boolean;
  etiquetaCargando?: string;
  /** Icono delante de la etiqueta (p. ej. «play» en «Empezar sesión»). */
  icono?: NombreIcono;
  /** `grande`: la llamada principal a pie de pantalla del boceto (56 dp). */
  grande?: boolean;
  /** El grande en bajo, para dentro de una tarjeta. */
  bajo?: boolean;
}

const ICONO = 18;
const ICONO_GRANDE = 22;

/** Botón de Crimson Ink (docs/design-system.md §5.1). Solo un principal por zona. */
export function Boton({
  etiqueta,
  etiquetaAccesible,
  onPress,
  variante = 'principal',
  deshabilitado = false,
  cargando = false,
  etiquetaCargando = 'Calculando…',
  icono,
  grande = false,
  bajo = false,
}: PropsBoton) {
  const tema = useTheme();
  const estilos = useMemo(() => crearEstilos(tema), [tema]);
  const inactivo = deshabilitado || cargando;
  const visible = cargando ? etiquetaCargando : etiqueta;
  // La llamada principal va en blanco y en letra grande: sobre el rojo solo cumple AA como texto grande.
  const cta = grande && variante === 'principal';
  const colorIcono = cta ? tema.color.onCta : variante === 'principal' ? tema.color.onPrimary : tema.color.onBackground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={cargando ? visible : (etiquetaAccesible ?? visible)}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      disabled={inactivo}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.base,
        estilos[variante],
        grande && estilos.grande,
        bajo && estilos.bajo,
        pressed && estilos[`${variante}Pulsado`],
        pressed && cta && estilos.ctaPulsado,
        deshabilitado && estilos.deshabilitado,
      ]}
    >
      {icono ? <Icono nombre={icono} tam={cta ? ICONO_GRANDE : ICONO} color={colorIcono} /> : null}
      <Text style={[estilos.etiqueta, estilos[`etiqueta_${variante}`], cta && estilos.cta]}>{visible}</Text>
    </Pressable>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    base: {
      minHeight: tema.hit.min,
      minWidth: tema.hit.min,
      borderRadius: tema.radius.mini,
      paddingHorizontal: tema.space.s4,
      flexDirection: 'row',
      gap: tema.space.s2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    grande: { minHeight: tema.hit.cta },
    bajo: { minHeight: tema.hit.min },
    principal: { backgroundColor: tema.color.primary },
    principalPulsado: { backgroundColor: tema.color.secondary },
    secundario: { borderWidth: tema.border.control, borderColor: tema.color.outline, backgroundColor: tema.color.surface },
    secundarioPulsado: { backgroundColor: tema.color.surfaceHigh },
    texto: {},
    textoPulsado: { backgroundColor: tema.color.surfaceHigh },
    deshabilitado: { opacity: tema.opacity.deshabilitado },
    etiqueta: { ...texto(tema, 'body'), ...letra(tema, 'sans', '700'), textAlign: 'center' },
    etiqueta_principal: { color: tema.color.onPrimary },
    etiqueta_secundario: { color: tema.color.onBackground },
    // El pulsado normal aclara el rojo y el blanco dejaría de leerse.
    ctaPulsado: { backgroundColor: tema.color.primary, opacity: tema.opacity.pulsado },
    cta: { ...texto(tema, 'heading'), color: tema.color.onCta },
    etiqueta_texto: { color: tema.color.onBackground, textDecorationLine: 'underline' },
  });
}
