// «Esto es lo que he entendido» (RF-06): cada propuesta con su cita; nada entra sin que la persona lo confirme.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import type { Transcripcion } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { ESTADOS, LADOS, PATRONES, REGIONES, TIPOS } from '../limitaciones/catalogo';
import { CLAVE_EFECTO, CLAVE_RESTRICCIONES } from '../limitaciones/consultas';
import { borradorDeAmbiguedad, borradorDePropuesta, type BorradorRestriccion, validarRestriccion } from '../limitaciones/restriccion';
import { RegenerarPlan } from '../plan/RegenerarPlan';
import { useSesion } from '../sesion/sesion';
import { type Theme, useTheme } from '../theme';
import { FormularioRestriccion } from './FormularioLimitacion';

interface Elemento {
  cita: string;
  borrador: BorradorRestriccion;
  /** Lo que se entendió; sin ello, es una ambigüedad y hay que completarla. */
  resumen?: string;
}

function resumen(b: BorradorRestriccion): string {
  return [b.region && REGIONES[b.region], b.patron && PATRONES[b.patron], b.tipo && TIPOS[b.tipo], b.lado && LADOS[b.lado], b.estado && ESTADOS[b.estado]]
    .filter(Boolean)
    .join(' · ');
}

function Tarjeta({ elemento, alGuardar }: { elemento: Elemento; alGuardar: () => void }) {
  const { api } = useSesion();
  const consultas = useQueryClient();
  const estilos = crearEstilos(useTheme());
  const [modo, setModo] = useState<'propuesta' | 'editando' | 'guardada' | 'descartada'>('propuesta');
  const { datos } = validarRestriccion(elemento.borrador);
  const guardada = () => {
    setModo('guardada');
    alGuardar();
  };
  const confirmar = useMutation({
    mutationFn: (d: NonNullable<typeof datos>) => api.crearRestriccion(d),
    onSuccess: async () => {
      guardada();
      await Promise.all([consultas.invalidateQueries({ queryKey: CLAVE_RESTRICCIONES }), consultas.invalidateQueries({ queryKey: CLAVE_EFECTO })]);
    },
  });

  if (modo === 'descartada') return null;
  return (
    <View style={estilos.tarjeta}>
      <Texto estilo="nota" tono="secundario">{`«${elemento.cita}»`}</Texto>
      {modo === 'guardada' ? <Texto peso="700">Guardada.</Texto> : null}
      {modo === 'editando' ? <FormularioRestriccion inicial={elemento.borrador} alTerminar={guardada} /> : null}
      {modo === 'propuesta' ? (
        <>
          <Texto peso="700">{elemento.resumen ?? 'No me ha quedado claro. Complétalo tú.'}</Texto>
          {confirmar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(confirmar.error)} /> : null}
          {elemento.resumen && datos ? <Boton etiqueta="Confirmar" etiquetaCargando="Guardando…" cargando={confirmar.isPending} onPress={() => confirmar.mutate(datos)} /> : null}
          <Boton variante="secundario" etiqueta={elemento.resumen ? 'Editar' : 'Completar'} onPress={() => setModo('editando')} />
          <Boton variante="texto" etiqueta="Descartar" onPress={() => setModo('descartada')} />
        </>
      ) : null}
    </View>
  );
}

export function Entendido({ transcripcion }: { transcripcion: Transcripcion }) {
  const [algunaGuardada, setAlgunaGuardada] = useState(false);
  const elementos: Elemento[] = [
    ...transcripcion.restricciones.map((p) => ({ cita: p.cita, borrador: borradorDePropuesta(p), resumen: resumen(borradorDePropuesta(p)) })),
    // Una tarjeta por frase: el backend manda una ambigüedad por cada motivo y aquí el motivo no cambia el formulario.
    ...[...new Map(transcripcion.ambiguedades.map((a) => [a.cita, a])).values()].map((a) => ({ cita: a.cita, borrador: borradorDeAmbiguedad(a) })),
  ];
  return (
    <>
      <Texto estilo="heading" encabezado>Esto es lo que he entendido</Texto>
      <Texto tono="secundario">Lo propone un modelo y puede equivocarse. Solo cuenta lo que confirmes.</Texto>
      {elementos.map((e, i) => (
        <Tarjeta key={`${i}-${e.cita}`} elemento={e} alGuardar={() => setAlgunaGuardada(true)} />
      ))}
      {algunaGuardada ? <RegenerarPlan etiqueta="Regenerar mi plan con mis limitaciones" /> : null}
    </>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ tarjeta: { gap: tema.space.s2, padding: tema.space.s4, borderRadius: tema.radius.md, backgroundColor: tema.color.surface } });
}
