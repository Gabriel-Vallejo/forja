import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import { Aviso } from '../componentes/Aviso';
import { ConConsulta } from '../componentes/ConConsulta';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Cabecera } from '../componentes/Cabecera';
import { FilaOpcion } from '../componentes/FilaOpcion';
import { Pantalla } from '../componentes/Pantalla';
import { FichaOpcion, Seleccion } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { useResumenLimitaciones } from '../limitaciones/consultas';
import { useResumenMovilidad } from '../movilidad/consultas';
import { resumenDiasYMinutos, resumenMaterial, usePerfilEntreno } from '../plan/ajustes';
import { useAjustesApp, useGuardarAjustesApp } from '../plan/ajustesApp';
import { useResumenProgreso } from '../progreso/resumen';
import { DESCANSO_MS, formatoDescanso } from '../registro/descanso';
import { type Theme, useTheme } from '../theme';

export const SIN_SERVIDOR = 'El servidor todavía no guarda estos ajustes: el descanso es de 2:00 hasta que se actualice.';

const OPCIONES_DESCANSO = [60, 90, 120, 150, 180, 240, 300].map((s) => ({ valor: String(s), etiqueta: formatoDescanso(s * 1000) }));

const OPCIONES_UNIDAD = [{ valor: 'kg', etiqueta: 'Kilos (kg)' }, { valor: 'lb', etiqueta: 'Libras (lb)' }];

const OPCIONES_TEMA = [
  { valor: 'oscuro', etiqueta: 'Oscuro' },
  { valor: 'claro', etiqueta: 'Claro' },
  { valor: 'sistema', etiqueta: 'Como el móvil' },
];

const DIAS_SEMANA = [
  ['Lunes', 'L'], ['Martes', 'M'], ['Miércoles', 'X'], ['Jueves', 'J'], ['Viernes', 'V'], ['Sábado', 'S'], ['Domingo', 'D'],
] as const;

type Desplegable = 'tema' | 'unidad' | 'descanso' | 'dias';

/** Tema, unidades, descanso y días que sueles entrenar. */
function Preferencias() {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const consulta = useAjustesApp();
  const guardar = useGuardarAjustesApp();
  const [abierta, setAbierta] = useState<Desplegable | null>(null);
  const alternar = (d: Desplegable) => setAbierta(abierta === d ? null : d);
  if (consulta.error instanceof ErrorApi && consulta.error.estado === 404) return <Aviso tipo="info" mensaje={SIN_SERVIDOR} />;
  return (
    <ConConsulta consulta={consulta} cargando="Cargando tus ajustes…">
      {(guardados) => {
        const a = guardar.isPending ? guardar.variables : guardados;
        const descanso = a.descansoSegundos ?? DESCANSO_MS / 1000;
        const dias = a.diasPreferidos;
        const alternarDia = (dia: number) =>
          guardar.mutate({ ...a, diasPreferidos: (dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia]).sort((x, y) => x - y) });
        return (
          <>
            <FilaOpcion icono="luna" titulo="Tema" detalle={OPCIONES_TEMA.find((o) => o.valor === a.tema)?.etiqueta ?? 'Oscuro'} abierta={abierta === 'tema'} alPulsar={() => alternar('tema')}>
              <Seleccion etiqueta="Tema" opciones={OPCIONES_TEMA} valor={a.tema} alCambiar={(v) => v && guardar.mutate({ ...a, tema: v })} />
            </FilaOpcion>
            <FilaOpcion icono="regla" titulo="Unidades" detalle={OPCIONES_UNIDAD.find((o) => o.valor === a.unidad)?.etiqueta ?? a.unidad} abierta={abierta === 'unidad'} alPulsar={() => alternar('unidad')}>
              <Seleccion etiqueta="Unidad de peso" opciones={OPCIONES_UNIDAD} valor={a.unidad} alCambiar={(v) => v && guardar.mutate({ ...a, unidad: v })} />
              <Texto estilo="nota" tono="secundario">La calculadora y los rangos siguen en kg.</Texto>
            </FilaOpcion>
            <FilaOpcion icono="reloj" titulo="Descanso entre series" detalle={formatoDescanso(descanso * 1000)} abierta={abierta === 'descanso'} alPulsar={() => alternar('descanso')}>
              <Seleccion
                etiqueta="Descanso entre series"
                opciones={OPCIONES_DESCANSO}
                valor={String(descanso)}
                alCambiar={(v) => v && guardar.mutate({ ...a, descansoSegundos: Number(v) })}
              />
              <Texto estilo="nota" tono="secundario">Vale para los descansos que empiecen a partir de ahora.</Texto>
            </FilaOpcion>
            <FilaOpcion
              icono="calendario"
              titulo="Días de entrenamiento"
              detalle={dias.length ? DIAS_SEMANA.filter((_, i) => dias.includes(i + 1)).map(([n]) => n).join(', ') : 'Sin elegir'}
              abierta={abierta === 'dias'}
              alPulsar={() => alternar('dias')}
            >
              <View accessibilityRole="group" accessibilityLabel="Días de entrenamiento" style={estilos.dias}>
                {DIAS_SEMANA.map(([nombre, letra], i) => (
                  <FichaOpcion key={nombre} etiqueta={letra} etiquetaAccesible={nombre} rol="checkbox" compacta marcada={dias.includes(i + 1)} alPulsar={() => alternarDia(i + 1)} />
                ))}
              </View>
              <Texto estilo="nota" tono="secundario">Sirven para colocar tu semana en Hoy y en Mi plan. No mandan avisos.</Texto>
            </FilaOpcion>
            {guardar.isError ? <Aviso tipo="error" mensaje={mensajeDeError(guardar.error)} /> : null}
          </>
        );
      }}
    </ConConsulta>
  );
}

/** «Ajustes de entrenamiento»: cómo entrenas y cómo se ve la app, en una sola lista. */
export function AjustesApp() {
  const router = useRouter();
  const resumen = useResumenProgreso();
  const perfil = usePerfilEntreno();
  const limitaciones = useResumenLimitaciones();
  const movilidad = useResumenMovilidad();
  const sinDato = perfil.isError ? 'No disponible' : '…';
  return (
    <Pantalla hueco="s25" bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Ajustes de entrenamiento</Texto>
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>Tu forma de entrenar</Texto>
      <FilaOpcion icono="calendario" titulo="Días y duración" detalle={perfil.data ? resumenDiasYMinutos(perfil.data) : sinDato} alPulsar={() => router.push('/ajustes-plan')} />
      <FilaOpcion icono="entreno" titulo="Material y gimnasio" detalle={perfil.data ? resumenMaterial(perfil.data) : sinDato} alPulsar={() => router.push('/ajustes-plan')} />
      <FilaOpcion icono="escudo" titulo="Limitaciones" detalle={limitaciones.valor} alPulsar={() => router.push('/limitaciones')} />
      <FilaOpcion icono="correr" titulo="Tests de movilidad" detalle={movilidad.valor} alPulsar={() => router.push('/movilidad')} />
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>Preferencias de la app</Texto>
      <Preferencias />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    dias: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s2 },
  });
}
