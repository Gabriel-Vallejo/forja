// Las preguntas de alarma (zonas con dolor y diez señales). Las comparten el cuestionario de dolor y «Cuéntame» (INV-26).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { SolicitudBanderas } from '../api/esquemas';
import { type CodigoRegion, codigos, REGIONES } from '../limitaciones/catalogo';
import { type Theme, useTheme } from '../theme';
import { FichaOpcion, opcionesFila, Seleccion } from './Seleccion';
import { SiNo } from './SiNo';
import { Texto } from './Texto';

type ClaveSenal = Exclude<keyof SolicitudBanderas, 'dolorPorZona'>;
type Senales = Partial<Record<ClaveSenal, boolean>>;

/** Redactadas en lenguaje de calle: son las señales que pide el backend, sin tecnicismos. */
const SENALES: readonly { clave: ClaveSenal; texto: string }[] = [
  { clave: 'dolorEnReposo', texto: '¿Te duele aunque estés en reposo, sin moverte?' },
  { clave: 'dolorNocturnoQueDespierta', texto: '¿Te despierta el dolor por la noche?' },
  { clave: 'hormigueoOEntumecimiento', texto: '¿Notas hormigueo o una zona dormida, de forma nueva o que va a más?' },
  { clave: 'perdidaDeFuerza', texto: '¿Has notado una pérdida de fuerza nueva, o que va a más, en un brazo o una pierna?' },
  {
    clave: 'perdidaControlEsfinteresOAnestesiaSillaDeMontar',
    texto: '¿Has perdido el control de la vejiga o el intestino, o notas dormida la zona genital o anal?',
  },
  { clave: 'fiebreConDolorDeEspalda', texto: '¿Tienes fiebre y, a la vez, dolor de espalda?' },
  { clave: 'traumatismoReciente', texto: '¿Has tenido un golpe o una caída fuerte hace poco?' },
  { clave: 'perdidaDePesoSinExplicacion', texto: '¿Has perdido peso sin explicación, sin dieta ni cambios en tu vida?' },
  { clave: 'dolorToracico', texto: '¿Notas dolor u opresión en el pecho?' },
  { clave: 'mareoODesmayo', texto: '¿Te has mareado o desmayado?' },
];

const NIVELES_DOLOR = Array.from({ length: 11 }, (_, i) => ({ valor: String(i), etiqueta: String(i) }));
const NOMBRES_REGION = codigos(REGIONES);

const completas = (s: Senales): s is Record<ClaveSenal, boolean> => SENALES.every((x) => s[x.clave] !== undefined);

/**
 * Las respuestas viven solo en este estado. `solicitud` es nula mientras falte alguna: ninguna viene marcada.
 * `alCambiar` avisa de cada cambio, para descartar un resultado que ya no corresponde.
 */
export function usePreguntasDolor(alCambiar?: () => void) {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const [marcadas, setMarcadas] = useState<readonly CodigoRegion[]>([]);
  const [dolor, setDolor] = useState<Partial<Record<CodigoRegion, number>>>({});
  const [senales, setSenales] = useState<Senales>({});

  const alternar = (region: CodigoRegion) => {
    const quitar = marcadas.includes(region);
    setMarcadas(quitar ? marcadas.filter((r) => r !== region) : [...marcadas, region]);
    if (quitar) setDolor(Object.fromEntries(Object.entries(dolor).filter(([r]) => r !== region)));
    alCambiar?.();
  };
  const solicitud: SolicitudBanderas | null =
    completas(senales) && marcadas.every((r) => dolor[r] !== undefined)
      ? { dolorPorZona: Object.fromEntries(marcadas.map((r) => [r, dolor[r] ?? 0])), ...senales }
      : null;
  const vaciar = () => {
    setMarcadas([]);
    setDolor({});
    setSenales({});
  };
  const vista = (
    <>
      <View style={estilos.bloque}>
        <Texto estilo="heading" encabezado>¿Dónde notas dolor ahora?</Texto>
        <Texto tono="secundario">Marca las zonas y pon cuánto duele, de 0 (nada) a 10 (lo máximo). Si no te duele nada, sáltatelo.</Texto>
        <View accessibilityLabel="Zonas con dolor" style={opcionesFila(tema)}>
          {NOMBRES_REGION.map((r) => (
            <FichaOpcion key={r} etiqueta={REGIONES[r]} rol="checkbox" marcada={marcadas.includes(r)} alPulsar={() => alternar(r)} />
          ))}
        </View>
        {marcadas.map((r) => (
          <Seleccion
            key={r}
            etiqueta={`Dolor en ${REGIONES[r].toLowerCase()}, de 0 a 10`}
            opciones={NIVELES_DOLOR}
            valor={dolor[r] === undefined ? undefined : String(dolor[r])}
            alCambiar={(v) => v !== undefined && (setDolor({ ...dolor, [r]: Number(v) }), alCambiar?.())}
          />
        ))}
      </View>
      <View style={estilos.bloque}>
        <Texto estilo="heading" encabezado>Otras señales</Texto>
        {SENALES.map((s) => (
          <SiNo key={s.clave} etiqueta={s.texto} valor={senales[s.clave]} alCambiar={(v) => {
              setSenales({ ...senales, [s.clave]: v });
              alCambiar?.();
            }} />
        ))}
      </View>
    </>
  );
  return { solicitud, vista, vaciar };
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ bloque: { gap: tema.space.s3 } });
}
