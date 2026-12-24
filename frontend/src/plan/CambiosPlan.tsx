import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { useCambiosPlan } from './cambios';

/** Qué quitó o cambió el generador al hacer este plan, y sus notas. */
export function CambiosPlan({ plan }: { plan: PlanActual }) {
  const cambios = useCambiosPlan(plan);
  const [abierto, setAbierto] = useState(false);
  const estilos = crearEstilos(useTheme());
  if (!cambios) return null;
  const { ejercicios, notas } = cambios;
  const cuantos = ejercicios.length === 1 ? '1 ejercicio retirado o cambiado' : `${ejercicios.length} ejercicios retirados o cambiados`;

  return (
    <View style={estilos.bloque}>
      <Texto estilo="seccion" encabezado>Cambios al generar</Texto>
      {notas.map((nota) => (
        <Aviso key={nota} tipo="info" mensaje={nota} />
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

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    bloque: { gap: tema.space.s2, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
  });
}
