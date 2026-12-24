import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { useCambiosPlan } from './cambios';

/** Las notas que hablan de tus limitaciones o de dolor no se pliegan. */
const DE_SEGURIDAD = /limitaci|lesi|dolor/i;

/** Arriba, compacto: lo retirado o cambiado y las notas de limitaciones. */
export function CambiosDeSeguridad({ plan }: { plan: PlanActual }) {
  const cambios = useCambiosPlan(plan);
  const [abierto, setAbierto] = useState(false);
  const estilos = crearEstilos(useTheme());
  if (!cambios) return null;
  const { ejercicios } = cambios;
  const notas = cambios.notas.filter((n) => DE_SEGURIDAD.test(n));
  if (ejercicios.length === 0 && notas.length === 0) return null;
  const cuantos = ejercicios.length === 1 ? '1 ejercicio retirado o cambiado' : `${ejercicios.length} ejercicios retirados o cambiados`;

  return (
    <View style={estilos.bloque}>
      {notas.map((nota) => (
        <Aviso key={nota} tipo="aviso" mensaje={nota} />
      ))}
      {ejercicios.length > 0 ? (
        <Boton variante="texto" etiqueta={abierto ? 'Ocultar los cambios' : `Ver ${cuantos}`} onPress={() => setAbierto(!abierto)} />
      ) : null}
      {abierto
        ? ejercicios.map((e) => (
            <View key={e.idExterno}>
              <Texto estilo="body" peso="700">{e.nombre}</Texto>
              <Texto estilo="nota" tono="secundario">{e.motivo}</Texto>
            </View>
          ))
        : null}
    </View>
  );
}

/** Debajo de la lista, plegados en una línea: el resto de notas del generador y lo que haya que saber hoy. */
export function AvisosDelPlan({ plan, extra }: { plan: PlanActual; extra?: string }) {
  const cambios = useCambiosPlan(plan);
  const [abierto, setAbierto] = useState(false);
  const estilos = crearEstilos(useTheme());
  const avisos = [...(extra ? [extra] : []), ...(cambios?.notas.filter((n) => !DE_SEGURIDAD.test(n)) ?? [])];
  if (avisos.length === 0) return null;
  const cuantos = avisos.length === 1 ? 'Hay 1 aviso del plan' : `Hay ${avisos.length} avisos del plan`;

  return (
    <View style={estilos.bloque}>
      <Boton variante="texto" etiqueta={abierto ? 'Ocultar los avisos' : cuantos} onPress={() => setAbierto(!abierto)} />
      {abierto ? avisos.map((a) => <Aviso key={a} tipo="info" mensaje={a} />) : null}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { gap: tema.space.s2, paddingHorizontal: tema.space.s2, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
  });
}
