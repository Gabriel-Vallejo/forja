import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AjustesDeApp } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { FichaOpcion, opcionesFila, Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';
import { HAY_AVISOS, hayPermiso, pedirPermiso } from './avisos';
import { HORA_POR_DEFECTO } from './useAvisos';

export const SIN_PERMISO = 'El móvil no da permiso para avisarte. Actívalo en los ajustes del sistema, en Forja > Notificaciones.';

const DIAS = [
  ['L', 'Lunes'], ['M', 'Martes'], ['X', 'Miércoles'], ['J', 'Jueves'], ['V', 'Viernes'], ['S', 'Sábado'], ['D', 'Domingo'],
] as const;
const HORAS = ['07:00', '09:00', '12:00', '17:00', '19:00', '21:00'].map((h) => ({ valor: h, etiqueta: h }));

interface PropsRecordatorios {
  ajustes: AjustesDeApp;
  alGuardar: (ajustes: AjustesDeApp) => void;
}

/** Avisos locales. Una opción sale marcada solo si además el móvil deja avisar; el permiso se pide al activarla. */
export function Recordatorios({ ajustes, alGuardar }: PropsRecordatorios) {
  const estilos = crearEstilos(useTheme());
  const consultas = useQueryClient();
  const permiso = useQuery({ queryKey: ['avisos', 'permiso'], queryFn: hayPermiso, enabled: HAY_AVISOS });
  const [denegado, setDenegado] = useState(false);
  if (!HAY_AVISOS) return null;
  const entreno = ajustes.avisoEntreno === true && permiso.data === true;
  const descanso = ajustes.avisoDescanso === true && permiso.data === true;

  const alternar = async (campo: 'avisoEntreno' | 'avisoDescanso', marcado: boolean) => {
    setDenegado(false);
    if (!marcado) {
      const concedido = await pedirPermiso().catch(() => false);
      consultas.setQueryData(['avisos', 'permiso'], concedido);
      if (!concedido) {
        setDenegado(true);
        return;
      }
    }
    alGuardar({ ...ajustes, [campo]: !marcado });
  };
  const alternarDia = (dia: number) => {
    const dias = ajustes.diasPreferidos.includes(dia) ? ajustes.diasPreferidos.filter((d) => d !== dia) : [...ajustes.diasPreferidos, dia];
    alGuardar({ ...ajustes, diasPreferidos: dias.sort((a, b) => a - b) });
  };

  return (
    <View accessibilityRole="group" accessibilityLabel="Avisos" style={estilos.grupo}>
      <Texto peso="700">Avisos</Texto>
      <View style={estilos.fichas}>
        <FichaOpcion etiqueta="Recordarme entrenar" rol="checkbox" marcada={entreno} alPulsar={() => void alternar('avisoEntreno', entreno)} />
        <FichaOpcion etiqueta="Avisar al acabar el descanso" rol="checkbox" marcada={descanso} alPulsar={() => void alternar('avisoDescanso', descanso)} />
      </View>
      {denegado ? <Aviso tipo="aviso" mensaje={SIN_PERMISO} /> : null}
      {entreno ? (
        <>
          <Texto estilo="nota" tono="secundario">{ajustes.diasPreferidos.length === 0 ? 'Elige los días en los que quieres que te avise.' : 'Días en los que te aviso.'}</Texto>
          <View style={estilos.fichas}>
            {DIAS.map(([corto, largo], i) => (
              <FichaOpcion key={largo} etiqueta={corto} etiquetaAccesible={largo} rol="checkbox" marcada={ajustes.diasPreferidos.includes(i + 1)} alPulsar={() => alternarDia(i + 1)} />
            ))}
          </View>
          <Seleccion
            etiqueta="Hora"
            opciones={HORAS}
            valor={typeof ajustes.horaAvisoEntreno === 'string' ? ajustes.horaAvisoEntreno : HORA_POR_DEFECTO}
            alCambiar={(v) => v && alGuardar({ ...ajustes, horaAvisoEntreno: v })}
          />
        </>
      ) : null}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    grupo: { gap: tema.space.s2 },
    fichas: opcionesFila(tema),
  });
}
