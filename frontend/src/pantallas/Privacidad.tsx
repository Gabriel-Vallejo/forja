import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ErrorApi, mensajeDeError } from '../api/errores';
import type { Consentimiento, DispositivoCuenta } from '../api/esquemas';
import { enFila } from '../componentes/filaQueEnvuelve';
import { Aviso } from '../componentes/Aviso';
import { BarraDeVuelta } from '../componentes/BarraDeVuelta';
import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { ConConsulta } from '../componentes/ConConsulta';
import { Confirmacion } from '../componentes/Confirmacion';
import { FilaOpcion } from '../componentes/FilaOpcion';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { CONSENTIMIENTOS, type InfoConsentimiento } from '../privacidad/catalogo';
import {
  useCerrarDispositivo,
  useConsentimientos,
  useDescargarDatos,
  useDispositivos,
  useRetirarConsentimiento,
} from '../privacidad/consultas';
import { useResumenProgreso } from '../progreso/resumen';
import { type Theme, useTheme } from '../theme';

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

function TarjetaConsentimiento({ info, dado }: { info: InfoConsentimiento; dado: Consentimiento | undefined }) {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const [confirmando, setConfirmando] = useState(false);
  const retirar = useRetirarConsentimiento();
  const nombre = info.nombre.toLowerCase();

  const estado = dado ? `Dado el ${fecha(dado.dadoEn)}` : info.rutaParaDar ? 'No lo has dado' : 'Sin usar todavía';
  return (
    <View accessibilityLabel={`Consentimiento: ${info.nombre}`} style={estilos.tarjeta}>
      <Texto peso="700">{info.nombre}</Texto>
      <Texto estilo="nota" tono="secundario">{info.cubre}</Texto>
      <Texto estilo="nota">{estado}</Texto>
      {dado && !confirmando ? (
        <Boton variante="texto" etiqueta="Retirar" etiquetaAccesible={`Retirar consentimiento de ${nombre}`} onPress={() => setConfirmando(true)} />
      ) : null}
      {!dado && info.rutaParaDar ? (
        <Boton
          variante="secundario"
          etiqueta="Dar consentimiento"
          etiquetaAccesible={`Dar consentimiento de ${nombre}`}
          onPress={() => router.push(info.rutaParaDar!)}
        />
      ) : null}
      {dado && confirmando ? (
        <Confirmacion
          mensaje={info.alRetirar}
          etiquetaConfirmar={info.etiquetaRetirar}
          etiquetaCargando="Retirando…"
          cargando={retirar.isPending}
          error={retirar.isError ? mensajeDeError(retirar.error) : undefined}
          alConfirmar={() => retirar.mutate(info.tipo, { onSuccess: () => setConfirmando(false) })}
          alCancelar={() => {
            retirar.reset();
            setConfirmando(false);
          }}
        />
      ) : null}
    </View>
  );
}

function Consentimientos() {
  const consulta = useConsentimientos();
  const estilos = crearEstilos(useTheme());
  const [abierta, setAbierta] = useState(false);
  return (
    <ConConsulta consulta={consulta} cargando="Cargando tus consentimientos…">
      {(dados) => {
        const activos = CONSENTIMIENTOS.filter((info) => dados.some((c) => c.tipo === info.tipo)).length;
        return (
          <FilaOpcion titulo="Consentimientos" detalle={`${activos} de ${CONSENTIMIENTOS.length} activos`} abierta={abierta} alPulsar={() => setAbierta(!abierta)}>
            <Texto estilo="mini" tono="secundario">Tú decides qué guarda Forja. Retirar uno borra lo que dependía de él y la app sigue funcionando sin él.</Texto>
            <View style={estilos.lista}>
              {CONSENTIMIENTOS.map((info) => (
                <TarjetaConsentimiento key={info.tipo} info={info} dado={dados.find((c) => c.tipo === info.tipo)} />
              ))}
            </View>
          </FilaOpcion>
        );
      }}
    </ConConsulta>
  );
}

function FilaDispositivo({ dispositivo }: { dispositivo: DispositivoCuenta }) {
  const estilos = crearEstilos(useTheme());
  const [confirmando, setConfirmando] = useState(false);
  const cerrar = useCerrarDispositivo();
  const plataforma = dispositivo.plataforma === 'pc' ? 'PC' : 'Móvil';
  const uso = dispositivo.ultimaActividad ? `último uso el ${fecha(dispositivo.ultimaActividad)}` : 'sin actividad registrada';
  return (
    <View accessibilityLabel={`Dispositivo: ${dispositivo.nombre}`} style={[estilos.tarjeta, dispositivo.actual && estilos.actual]}>
      <Texto estilo="texto" peso="700">{dispositivo.nombre}</Texto>
      <Texto estilo="mini" tono="secundario">{`${plataforma} · ${uso}`}</Texto>
      {dispositivo.actual ? (
        <>
          <View style={estilos.entre}>
            <Texto estiloExtra={enFila.crece} estilo="mini" peso="700">Este dispositivo</Texto>
            <Texto estiloExtra={enFila.alFinal} estilo="mini">Activo</Texto>
          </View>
          <Texto estilo="mini" tono="secundario">Para salir de aquí usa «Cerrar sesión» en tu perfil.</Texto>
        </>
      ) : confirmando ? (
        <Confirmacion
          mensaje={`¿Cerrar la sesión en ${dispositivo.nombre}? Ese dispositivo tendrá que volver a entrar con tu contraseña.`}
          etiquetaConfirmar="Sí, cerrar sesión"
          etiquetaCargando="Cerrando…"
          cargando={cerrar.isPending}
          error={cerrar.isError ? mensajeDeError(cerrar.error) : undefined}
          alConfirmar={() => cerrar.mutate(dispositivo.id)}
          alCancelar={() => {
            cerrar.reset();
            setConfirmando(false);
          }}
        />
      ) : (
        <Boton variante="texto" etiqueta="Cerrar sesión" etiquetaAccesible={`Cerrar sesión en ${dispositivo.nombre}`} onPress={() => setConfirmando(true)} />
      )}
    </View>
  );
}

function Dispositivos() {
  const consulta = useDispositivos();
  const estilos = crearEstilos(useTheme());
  const [abiertos, setAbiertos] = useState(false);
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>Dispositivos y sesión</Texto>
      <ConConsulta consulta={consulta} cargando="Cargando tus dispositivos…">
        {(lista) => {
          const otros = lista.filter((d) => !d.actual);
          return (
            <View style={estilos.lista}>
              {lista.filter((d) => d.actual).map((d) => (
                <FilaDispositivo key={d.id} dispositivo={d} />
              ))}
              <FilaOpcion
                titulo="Otros dispositivos"
                detalle={otros.length ? `${otros.length} con la sesión abierta` : 'Ninguno más'}
                abierta={abiertos}
                alPulsar={() => setAbiertos(!abiertos)}
              >
                <Texto estilo="mini" tono="secundario">Cierra la sesión de cualquiera que no reconozcas.</Texto>
                {otros.map((d) => (
                  <FilaDispositivo key={d.id} dispositivo={d} />
                ))}
              </FilaOpcion>
            </View>
          );
        }}
      </ConConsulta>
    </>
  );
}

const DEMASIADAS_PETICIONES = 429;
const LIMITE_DESCARGAS = 'Ya has descargado tus datos varias veces en la última hora. Vuelve a probar dentro de un rato.';

function errorDeDescarga(error: unknown): string {
  return error instanceof ErrorApi && error.estado === DEMASIADAS_PETICIONES ? LIMITE_DESCARGAS : mensajeDeError(error);
}

function TusDatos() {
  const descargar = useDescargarDatos();
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>Tus datos</Texto>
      <FilaOpcion
        titulo="Descargar mis datos"
        detalle={descargar.isPending ? 'Preparando tus datos…' : 'Exportación de tu información'}
        etiquetaAccesible={descargar.isPending ? 'Preparando tus datos…' : 'Descargar mis datos'}
        signo="↓"
        deshabilitada={descargar.isPending}
        alPulsar={() => descargar.mutate()}
      />
      <Texto estilo="mini" tono="secundario">
        Un archivo JSON con todo lo que Forja guarda de ti: cuenta, perfil, plan, sesiones y, si los diste, tus datos de salud. Guárdalo en un sitio seguro. Hasta 5 descargas por hora.
      </Texto>
      {descargar.isError ? <Aviso tipo="error" mensaje={errorDeDescarga(descargar.error)} /> : null}
      {descargar.isSuccess ? <Aviso tipo="exito" mensaje={`Archivo ${descargar.data} preparado.`} /> : null}
    </>
  );
}

function AccionesDeCuenta() {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>Acciones de cuenta</Texto>
      <Pressable accessibilityRole="button" accessibilityLabel="Borrar mi cuenta" onPress={() => router.push('/borrar-cuenta')} style={estilos.borrar}>
        <Texto peso="700">Borrar mi cuenta</Texto>
        <Texto estilo="mini">Elimina tus datos y sesiones de Forja.</Texto>
        <Texto estilo="mini" peso="700">Esta acción no se puede deshacer.</Texto>
      </Pressable>
    </>
  );
}

/** @param irADatos baja hasta el final, donde está «Tus datos», en cuanto carga lo de encima. */
export function Privacidad({ irADatos = false }: { irADatos?: boolean }) {
  const router = useRouter();
  const resumen = useResumenProgreso();
  return (
    <Pantalla hueco="s25" seguirFinal={irADatos} bordes={['top', 'left', 'right']} barra={<BarraDeVuelta activo="perfil" />}>
      <Cabecera racha={resumen.data?.semanasDeRacha} alPulsarRacha={() => router.push('/racha')} />
      <Texto estilo="pantalla" encabezado>Privacidad y datos</Texto>
      <Texto estilo="etiquetaEstrecha" tono="secundario">Tus datos, bajo tu control</Texto>
      <Consentimientos />
      <Dispositivos />
      <TusDatos />
      <AccionesDeCuenta />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    lista: { gap: tema.space.s2 },
    tarjeta: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, backgroundColor: tema.color.surfaceHigh },
    actual: { borderLeftWidth: tema.border.foco, borderLeftColor: tema.color.primary },
    entre: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    borrar: { gap: tema.space.s1, padding: tema.space.s35, borderRadius: tema.radius.md, borderWidth: tema.border.fino, borderColor: tema.color.primary, backgroundColor: tema.color.primaryContainer },
  });
}
