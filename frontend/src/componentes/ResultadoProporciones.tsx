import { StyleSheet, View } from 'react-native';

import { type AnalisisPose, TRAMOS_PROPORCION } from '../api/esquemas';
import { DEFINICIONES, esVigente, HEURISTICA_PALANCAS } from '../proporciones/textos';
import { type Theme, useTheme } from '../theme';
import { Texto } from './Texto';

type Medida = AnalisisPose['proporciones'][number];

function linea(m: Medida, titulo: string) {
  return m.tramo === 'indeterminado'
    ? `${titulo}: no se ve claro. Repite la foto o ponlo a mano abajo.`
    : `${titulo}: ${m.tramo} (confianza ${m.confianza})`;
}

/** Lo que ha salido de la foto: una tarjeta por proporción con su tramo marcado en corto, medio o largo. */
export function ResultadoProporciones({ medidas }: { medidas: readonly Medida[] }) {
  const estilos = crearEstilos(useTheme());
  const vigentes = medidas.flatMap((m) => (esVigente(m.nombre) ? [{ ...m, titulo: DEFINICIONES[m.nombre].titulo }] : []));
  if (vigentes.length === 0) return null;
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Resultado de la foto</Texto>
      {vigentes.map((m) => (
        <View key={m.nombre} style={estilos.tarjeta}>
          <Texto estilo="texto" peso="700">{linea(m, m.titulo)}</Texto>
          <View style={estilos.tramos} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {TRAMOS_PROPORCION.map((t) => (
              <View key={t} style={estilos.columna}>
                <View style={[estilos.barra, t === m.tramo && estilos.marcada]} />
                <Texto estilo="micro" tono={t === m.tramo ? undefined : 'secundario'} centrado>{t}</Texto>
              </View>
            ))}
          </View>
        </View>
      ))}
      <Texto estilo="mini" tono="secundario">{HEURISTICA_PALANCAS}</Texto>
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: { gap: tema.space.s25, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surface },
    tramos: { flexDirection: 'row', gap: tema.space.s1 },
    columna: { flex: 1, gap: tema.space.s1 },
    barra: { height: tema.space.s15, borderRadius: tema.radius.xs, backgroundColor: tema.color.surfaceVariant },
    marcada: { backgroundColor: tema.color.primary },
  });
}
