import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { mensajeDeError } from '../api/errores';
import { Aviso } from '../componentes/Aviso';
import { Boton } from '../componentes/Boton';
import { useSincronizacion } from '../registro/sincronizacion';
import { type Theme, useTheme } from '../theme';
import { useSesion } from './sesion';

const ERROR_BORRAR = 'No se han podido borrar los entrenos. La sesión sigue abierta.';

/** Entrenos sin enviar, o null si no se ha podido mirar. */
type SinEnviar = number | null;

function mensajeAviso(sinEnviar: SinEnviar): string {
  const cuantos =
    sinEnviar === null
      ? 'No se ha podido comprobar si te quedan entrenos sin enviar en este móvil.'
      : `Tienes ${sinEnviar} ${sinEnviar === 1 ? 'entreno' : 'entrenos'} sin enviar en este móvil.`;
  return `${cuantos} Pueden llevar el dolor que anotaste. Si los conservas, se quedan aquí hasta que vuelvas a entrar con esta cuenta; ninguna otra los ve. Si los borras, se pierden.`;
}

/** «Cerrar sesión» del perfil: con entrenos sin enviar pregunta antes si se conservan o se borran. Cancelar no cierra nada. */
export function CerrarSesion() {
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { api, salir } = useSesion();
  const { outbox, abriendo, error } = useSincronizacion();
  const [aviso, setAviso] = useState<{ sinEnviar: SinEnviar } | null>(null);

  const cierre = useMutation({
    mutationFn: async (borrar: boolean) => {
      if (borrar) {
        // Antes de salir: si no se pueden borrar, la persona tiene que saberlo y la sesión no se cierra.
        const usuario = await api.usuarioActual();
        if (!outbox || !usuario) throw new Error(ERROR_BORRAR);
        await outbox.borrarDatosDe(usuario).catch(() => {
          throw new Error(ERROR_BORRAR);
        });
      }
      await salir(async (usuario) => {
        if (outbox && usuario) await outbox.borrarLoYaEnviadoDe(usuario);
      });
    },
  });
  const revision = useMutation({
    mutationFn: async (): Promise<SinEnviar> => {
      // Sin base local (web) no hay nada que perder; si existe pero no se ha abierto, no se sabe.
      if (!outbox) return abriendo || error ? null : 0;
      return outbox.sinEnviar().catch(() => null);
    },
    onSuccess: (sinEnviar) => {
      if (sinEnviar === 0) cierre.mutate(false);
      else setAviso({ sinEnviar });
    },
  });

  const fallo = cierre.isError ? <Aviso tipo="error" mensaje={mensajeDeError(cierre.error)} /> : null;
  if (!aviso) {
    return (
      <>
        {fallo}
        <Boton
          variante="secundario"
          etiqueta="Cerrar sesión"
          etiquetaCargando="Cerrando sesión…"
          cargando={revision.isPending || cierre.isPending}
          onPress={() => revision.mutate()}
        />
      </>
    );
  }
  const cerrando = (borrar: boolean) => cierre.isPending && cierre.variables === borrar;
  return (
    <View style={estilos.contenedor}>
      <Aviso tipo="aviso" mensaje={mensajeAviso(aviso.sinEnviar)} />
      {fallo}
      <Boton
        etiqueta="Conservar y cerrar sesión"
        etiquetaCargando="Cerrando sesión…"
        cargando={cerrando(false)}
        deshabilitado={cerrando(true)}
        onPress={() => cierre.mutate(false)}
      />
      {outbox ? (
        <Boton
          variante="secundario"
          etiqueta="Borrar y cerrar sesión"
          etiquetaCargando="Borrando…"
          cargando={cerrando(true)}
          deshabilitado={cerrando(false)}
          onPress={() => cierre.mutate(true)}
        />
      ) : null}
      <Boton
        variante="texto"
        etiqueta="Cancelar"
        deshabilitado={cierre.isPending}
        onPress={() => {
          cierre.reset();
          setAviso(null);
        }}
      />
    </View>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({ contenedor: { gap: tema.space.s2 } });
}
