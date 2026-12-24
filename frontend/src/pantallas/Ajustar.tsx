import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { PlanActual } from '../api/esquemas';
import { Boton } from '../componentes/Boton';
import { FilaEnlace } from '../componentes/FilaEnlace';
import { Pantalla } from '../componentes/Pantalla';
import { Tarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { TituloPantalla } from '../componentes/TituloPantalla';
import { Truchi } from '../componentes/Truchi';
import { AjustarPlan } from '../plan/AjustarPlan';
import { diasDesdeHoy } from '../plan/plan';
import { type Theme, useTheme } from '../theme';
import { ConPlan } from './ConPlan';

const ANCHO_TRUCHI = 150;

/** Los ejercicios de la sesión que toca; la ficha de cada uno explica por qué está. */
function PorQue({ plan }: { plan: PlanActual }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const [hoy] = diasDesdeHoy(plan);
  if (!hoy) return null;
  return (
    <View style={estilos.bloque}>
      <Texto estilo="seccion" encabezado>¿Por qué este ejercicio?</Texto>
      {hoy.ejercicios.map((e) => (
        <FilaEnlace
          key={e.idExterno}
          etiqueta={e.nombre}
          detalle="Ver por qué está en tu plan"
          alPulsar={() => router.push({ pathname: '/ejercicio', params: { dia: String(hoy.dia), id: e.idExterno } })}
        />
      ))}
    </View>
  );
}

/**
 * La pestaña central de las referencias, con lo que Forja sabe hacer por reglas: explicar un ejercicio y ajustar el
 * plan. Sin conversación y sin llamarlo IA: aquí no la hay.
 */
export function Ajustar() {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  return (
    <Pantalla bordes={['top']} hueco="s4">
      <TituloPantalla titulo="Ajustar" kanji="問" />
      <Tarjeta estiloExtra={estilos.saludo}>
        <Truchi ancho={ANCHO_TRUCHI} />
        <Texto estilo="destacado">¿Qué quieres saber o cambiar?</Texto>
      </Tarjeta>
      <ConPlan>
        {(plan) => (
          <>
            <PorQue plan={plan} />
            <AjustarPlan />
          </>
        )}
      </ConPlan>
      <Boton variante="secundario" etiqueta="Días, minutos y material" onPress={() => router.push('/ajustes-plan')} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    saludo: { alignItems: 'center', gap: tema.space.s3, padding: tema.space.s4 },
    bloque: { gap: tema.space.s2 },
  });
}
