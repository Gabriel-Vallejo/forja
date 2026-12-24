import { type ReactNode, useEffect, useState } from 'react';

import { ErrorApi } from '../api/errores';
import type { PlanActual } from '../api/esquemas';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { Texto } from '../componentes/Texto';
import { fechaCorta, usePlanActual } from '../plan/plan';
import { useSincronizacion } from '../registro/sincronizacion';
import { ConPlan } from './ConPlan';

// Entrenar no puede depender de la red (ADR 0008): con registro local, cada plan que llega bien se guarda en el
// móvil y, si `GET /planes/actual` falla o tarda, se entrena con el guardado.

/** Lo que se espera a la red antes de tirar del plan guardado (no se esperan los reintentos de TanStack Query). */
export const ESPERA_RED_MS = 4000;
const CONFLICTO = 409;
export const SIN_PLAN_SIN_RED =
  'No hay conexión y este móvil todavía no tiene tu plan guardado. Conéctate una vez para descargarlo; después podrás entrenar sin red.';

export interface PlanParaEntrenar {
  consulta: ReturnType<typeof usePlanActual>;
  /** La red ha fallado o tarda: toca el plan guardado. */
  sinRed: boolean;
  /** 409: ahora no se entrena. */
  rechazado: boolean;
  /** undefined mientras se lee; null si no hay (o no hay registro local). */
  guardado: { plan: PlanActual; guardadoEn: number } | null | undefined;
}

export function usePlanParaEntrenar(): PlanParaEntrenar {
  const { outbox } = useSincronizacion();
  const consulta = usePlanActual();
  const [guardado, setGuardado] = useState<PlanParaEntrenar['guardado']>(undefined);
  const [agotada, setAgotada] = useState(false);
  const { isSuccess, isPending, data } = consulta;
  // Un 409 no es falta de red: el servidor dice que ahora no se entrena (ADR 0010 §3) y el plan guardado no vale.
  const fallo = consulta.error ?? consulta.failureReason;
  const rechazado = fallo instanceof ErrorApi && fallo.estado === CONFLICTO;

  useEffect(() => {
    // Si no se puede guardar, se sigue con el de red: solo se pierde el respaldo sin conexión.
    if (!outbox || !isSuccess) return;
    outbox
      .guardarPlan(data)
      // Se relee para que, si la red se cae después, el respaldo sea este y no lo que había al abrir.
      .then(() => outbox.planGuardado())
      .then(setGuardado)
      .catch(() => undefined);
  }, [outbox, isSuccess, data]);

  useEffect(() => {
    if (!outbox) return undefined;
    let vigente = true;
    outbox.planGuardado().then(
      (g) => vigente && setGuardado(g),
      () => vigente && setGuardado(null),
    );
    return () => {
      vigente = false;
    };
  }, [outbox]);

  useEffect(() => {
    if (!outbox || !rechazado) return;
    outbox.guardarPlan(null).catch(() => undefined);
  }, [outbox, rechazado]);

  useEffect(() => {
    if (!isPending) return undefined;
    const id = setTimeout(() => setAgotada(true), ESPERA_RED_MS);
    return () => clearTimeout(id);
  }, [isPending]);

  const caida = !isSuccess && !rechazado && (consulta.isError || consulta.failureCount > 0);
  // Una vez caída, se sigue con el guardado hasta que el plan llegue: al reintentar, la consulta sin datos vuelve a
  // «pendiente» y la pantalla de entreno parpadearía a «Cargando tu plan…», perdiendo lo que hubiera a la vista.
  if (caida && !agotada) setAgotada(true);
  const sinRed = !isSuccess && !rechazado && (caida || agotada);
  return { consulta, sinRed, rechazado, guardado: outbox && !rechazado ? guardado : null };
}

/** Como `ConPlan`, pero con registro local y sin red pinta `children` con el plan guardado y lo dice. */
export function ConPlanParaEntrenar({ children }: { children: (plan: PlanActual) => ReactNode }) {
  const { outbox } = useSincronizacion();
  const { consulta, sinRed, rechazado, guardado } = usePlanParaEntrenar();
  // Con y sin red, `children` cuelga del mismo sitio del árbol: si cambiara, la sesión se montaría de nuevo y, al
  // volver la red tras terminar, «Sesión terminada» se convertiría en una sesión nueva y vacía.
  const plan = !outbox || rechazado ? null : (consulta.data ?? (sinRed ? guardado?.plan : null));
  if (plan) {
    return (
      <>
        {sinRed && guardado ? <Texto estilo="nota" tono="secundario">{`Sin conexión: usas el plan guardado el ${fechaCorta(guardado.guardadoEn)}`}</Texto> : null}
        {children(plan)}
      </>
    );
  }
  if (!outbox || !sinRed) return <ConPlan>{children}</ConPlan>;
  if (guardado === undefined) return <Texto tono="secundario">Cargando tu plan…</Texto>;
  return (
    <>
      <Aviso tipo="aviso" mensaje={SIN_PLAN_SIN_RED} />
      <Boton variante="secundario" etiqueta="Reintentar" onPress={() => consulta.refetch()} />
    </>
  );
}
