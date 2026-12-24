import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ObjetivoEjercicio } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { aNumero, aTexto, Contador } from '../componentes/Contador';
import { FichaOpcion, opcionesFila } from '../componentes/Seleccion';
import { Texto } from '../componentes/Texto';
import { pesoCorporal } from '../plan/plan';
import { aUnidad, deUnidad, useUnidad } from '../unidades';
import { type Theme, useTheme } from '../theme';
import { BotonGuardarSerie, usePieDeSerie } from './PieDeSerie';

/** Paso del peso si el plan no trae `incrementoKg` (peso corporal): el disco más pequeño habitual. */
export const PASO_PESO_KG = 2.5;
const MAX_PESO_KG = 1000;
/** Salto habitual de discos en libras. */
const PASO_LIBRAS = 5;
const MAX_REPETICIONES = 100;
/** Fichas de RIR: 0 a 3 y «4 o más», que a efectos de carga ya es lo mismo. */
const RIR_TOPE = 4;
const NIVELES_RIR = [0, 1, 2, 3, RIR_TOPE];
const MAX_DOLOR = 10;
const NIVELES_DOLOR = Array.from({ length: MAX_DOLOR + 1 }, (_, i) => i);
/** RPE de 6 a 10 en medios puntos: por debajo de 6 no es una serie de trabajo. */
const NIVELES_RPE = Array.from({ length: 9 }, (_, i) => 6 + i / 2);
/** Desde aquí la fila avisa y, al guardar, la sesión se para (§5.3, umbral [propuesta]). */
export const DOLOR_ALTO = 7;
export const MENSAJE_DOLOR_ALTO =
  'Dolor alto: para este ejercicio. Si el dolor sigue o es agudo, habla con un profesional sanitario; Forja no puede valorarlo.';

export interface ValoresSerie {
  pesoKg: number;
  repeticiones: number;
  rir: number;
  calentamiento: boolean;
  dolor?: number;
  rpe?: number;
}

/** Lo que se precarga: sin carga conocida (primera semana) el peso va vacío. */
export type ValoresIniciales = Omit<ValoresSerie, 'pesoKg'> & { pesoKg?: number };

interface PropsFilaSerie {
  objetivo: ObjetivoEjercicio;
  /** «Serie 2» o «Serie 2 (corrección)». */
  titulo: string;
  inicial: ValoresIniciales;
  etiquetaGuardar: string;
  alGuardar: (valores: ValoresSerie) => Promise<void>;
  alCancelar?: () => void;
  /** Entreno libre: no hay objetivo que enseñar. */
  sinObjetivo?: boolean;
  /** Lo que hiciste en esta serie la última vez: «60 kg × 8». */
  anterior?: string;
}

/** Fila de registro de serie en edición (docs/design-system.md §5.3). Lo imprescindible arriba; el dolor, a demanda. */
export function FilaSerie({ objetivo, titulo, inicial, etiquetaGuardar, alGuardar, alCancelar, sinObjetivo = false, anterior }: PropsFilaSerie) {
  const estilos = crearEstilos(useTheme());
  const unidad = useUnidad();
  const [textoInicial] = useState(inicial.pesoKg === undefined ? '' : aTexto(aUnidad(inicial.pesoKg)));
  const [peso, setPeso] = useState(textoInicial);
  const [repeticiones, setRepeticiones] = useState(aTexto(inicial.repeticiones));
  const [rir, setRir] = useState(aTexto(inicial.rir));
  const [calentamiento, setCalentamiento] = useState(inicial.calentamiento);
  const [dolor, setDolor] = useState(inicial.dolor);
  const [conDolor, setConDolor] = useState(inicial.dolor !== undefined);
  const [rpe, setRpe] = useState(inicial.rpe);
  const [conRpe, setConRpe] = useState(inicial.rpe !== undefined);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const contexto = `${objetivo.nombre}, ${titulo.toLowerCase()}`;
  const corporal = pesoCorporal(objetivo);

  const guardar = async () => {
    const valores = { pesoKg: aNumero(peso), repeticiones: aNumero(repeticiones), rir: aNumero(rir) };
    if (Number.isNaN(valores.pesoKg) && peso.trim() === '' && !Number.isNaN(valores.repeticiones) && !Number.isNaN(valores.rir)) {
      // Lo normal la primera vez: el peso viene vacío para que lo elijas. Mejor decir justo eso.
      setError(`Falta el ${corporal ? 'lastre' : 'peso'}: escribe con cuántos ${unidad} haces esta serie.`);
      return;
    }
    if (Object.values(valores).some(Number.isNaN)) {
      setError('Escribe peso, repeticiones y RIR con números.');
      return;
    }
    setError(null);
    setGuardando(true);
    try {
      // Sin tocar el campo se guardan los mismos kg: ida y vuelta por libras no acumula redondeos.
      const pesoKg = peso === textoInicial && inicial.pesoKg !== undefined ? inicial.pesoKg : deUnidad(valores.pesoKg);
      await alGuardar({ ...valores, pesoKg, calentamiento, dolor: conDolor ? dolor : undefined, rpe: conRpe ? rpe : undefined });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido guardar.');
    } finally {
      setGuardando(false);
    }
  };

  const textoBoton = guardando ? 'Guardando…' : etiquetaGuardar;
  const boton = { etiqueta: textoBoton, accesible: `${textoBoton}, ${contexto}`, guardando, error, guardar: () => void guardar() };
  const enLaFila = usePieDeSerie(boton);

  return (
    <View style={estilos.fila} accessibilityLabel={`${objetivo.nombre}, ${titulo}`}>
      <View style={estilos.cabecera}>
        <Texto estilo="seccion" estiloExtra={estilos.titulo}>{titulo}</Texto>
        {anterior ? <Texto estilo="dataMini" tono="secundario">{`última vez: ${anterior}`}</Texto> : null}
      </View>
      <View style={estilos.contadores}>
        <Contador
          etiqueta={corporal ? 'Lastre' : 'Peso'}
          unidad={unidad}
          contexto={contexto}
          valor={peso}
          alCambiar={setPeso}
          paso={unidad === 'lb' ? PASO_LIBRAS : objetivo.incrementoKg || PASO_PESO_KG}
          min={0}
          max={aUnidad(MAX_PESO_KG)}
          decimales
          sugerencia="elige"
          pista={inicial.pesoKg === undefined ? 'primera vez: elige la carga' : undefined}
          grande
        />
        <Contador
          etiqueta="Repeticiones"
          contexto={contexto}
          valor={repeticiones}
          alCambiar={setRepeticiones}
          paso={1}
          min={0}
          max={MAX_REPETICIONES}
          grande
        />
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={`RIR, ${contexto}`} style={estilos.dolor}>
        <Texto estilo="etiquetaEstrecha" tono="secundario">
          RIR · te sobraban
        </Texto>
        <View style={estilos.rir}>
          {NIVELES_RIR.map((n) => (
            <FichaOpcion
              key={n}
              etiqueta={n === RIR_TOPE ? `${n}+` : String(n)}
              etiquetaAccesible={`RIR ${n === RIR_TOPE ? `${n} o más` : n}, ${contexto}`}
              rol="radio"
              // Una serie ya guardada con más de 4 se ve como «4+» y no cambia mientras no se toque.
              marcada={Math.min(aNumero(rir), RIR_TOPE) === n}
              alPulsar={() => setRir(String(n))}
            />
          ))}
        </View>
      </View>
      {/* El dolor va donde la referencia; calentamiento y RPE, que no salen en ella, debajo. */}
      <FichaOpcion
        discontinua
        etiqueta={conDolor && dolor !== undefined ? `Dolor: ${dolor}` : 'Dolor: sin marcar'}
        rol="checkbox"
        marcada={conDolor}
        alPulsar={() => {
          setConDolor((c) => !c);
          setDolor(undefined);
        }}
      />
      {calentamiento ? <Texto estilo="nota" tono="secundario">El calentamiento no cuenta para el volumen ni para subir la carga.</Texto> : null}
      {conDolor ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={`Dolor de 0 a 10, ${contexto}`} style={estilos.dolor}>
          <Texto estilo="nota" tono="secundario">Dolor de 0 (nada) a 10 (el peor). Opcional.</Texto>
          <View style={estilos.opciones}>
            {NIVELES_DOLOR.map((n) => (
              <FichaOpcion
                key={n}
                etiqueta={String(n)}
                rol="radio"
                marcada={dolor === n}
                alPulsar={() => setDolor((d) => (d === n ? undefined : n))}
              />
            ))}
          </View>
        </View>
      ) : null}
      {conDolor && dolor !== undefined && dolor >= DOLOR_ALTO ? <Aviso tipo="aviso" mensaje={MENSAJE_DOLOR_ALTO} /> : null}
      {conRpe ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={`RPE de 6 a 10, ${contexto}`} style={estilos.dolor}>
          <Texto estilo="nota" tono="secundario">Esfuerzo percibido: 10 es que no podías hacer ni una más. Opcional.</Texto>
          <View style={estilos.opciones}>
            {NIVELES_RPE.map((n) => (
              <FichaOpcion
                key={n}
                etiqueta={aTexto(n)}
                etiquetaAccesible={`RPE ${aTexto(n)}`}
                rol="radio"
                marcada={rpe === n}
                alPulsar={() => setRpe((r) => (r === n ? undefined : n))}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={estilos.secundarias}>
        <FichaOpcion discreta etiqueta="Calentamiento" rol="checkbox" marcada={calentamiento} alPulsar={() => setCalentamiento((c) => !c)} />
        <FichaOpcion
          discreta
          etiqueta="RPE"
          etiquetaAccesible="Anotar RPE"
          rol="checkbox"
          marcada={conRpe}
          alPulsar={() => {
            setConRpe((c) => !c);
            setRpe(undefined);
          }}
        />
      </View>
      {enLaFila ? <BotonGuardarSerie {...boton} /> : null}
      {alCancelar ? <Boton variante="texto" etiqueta="Cancelar" onPress={alCancelar} /> : null}
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    fila: {
      gap: tema.space.s2,
      padding: tema.space.s25,
      borderRadius: tema.radius.md,
      borderWidth: tema.border.control,
      borderColor: tema.color.primary,
      backgroundColor: tema.color.surface,
    },
    cabecera: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: tema.space.s2 },
    titulo: { textTransform: 'uppercase' },
    contadores: { gap: tema.space.s2 },
    opciones: opcionesFila(tema),
    // Las cinco fichas de RIR en una sola fila.
    rir: { flexDirection: 'row', gap: tema.space.s1 },
    secundarias: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.space.s1 },
    dolor: { gap: tema.space.s2 },
  });
}
