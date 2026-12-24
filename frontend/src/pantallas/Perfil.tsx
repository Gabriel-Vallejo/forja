import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BotonIcono } from '../componentes/BotonIcono';
import { Emblema } from '../componentes/Emblema';
import { Cabecera } from '../componentes/Cabecera';
import { Icono, type NombreIcono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { estiloTarjeta } from '../componentes/Tarjeta';
import { Texto } from '../componentes/Texto';
import { Tinta } from '../componentes/Tinta';
import { useAjustesApp } from '../plan/ajustesApp';
import { formatoDescanso, DESCANSO_MS } from '../registro/descanso';
import { DIETA_DISPONIBLE } from '../dieta/disponible';
import { ESCANER_DISPONIBLE } from '../escaner/disponible';
import { FOTO_PROPORCIONES_DISPONIBLE } from '../proporciones/disponible';
import { useRangos } from '../rango/consultas';
import { formatoCarga, useResumenProgreso } from '../progreso/resumen';
import { useResumenLimitaciones } from '../limitaciones/consultas';
import { useResumenMovilidad } from '../movilidad/consultas';
import { useResumenMedidas } from '../perfil/consultas';
import { useResumenPrivacidad } from '../privacidad/consultas';
import { resumenDiasYMinutos, resumenMaterial, usePerfilEntreno } from '../plan/ajustes';
import { nombreRangoMayusculas } from '../rango/rango';
import { CerrarSesion } from '../sesion/CerrarSesion';
import { type Theme, useTheme } from '../theme';

const EMBLEMA = 64;
const ICONO_FILA = 20;
const ICONO_BORRAR = 18;
const ICONO_AVATAR = 34;
/** Tres cifras en una fila: con la letra más grande, «sesiones» se partía. */
const MAXIMO_LETRA_CIFRAS = 1.4;

const RUTA_AJUSTES = '/ajustes-plan';
const RUTA_DATOS = '/perfil-datos';

const NOMBRE_TEMA: Record<string, string> = { oscuro: 'Oscuro', claro: 'Claro', sistema: 'Como el móvil' };

const textoSinAjustes = (fallo: boolean) => (fallo ? 'No disponible' : '…');

interface Opcion {
  icono: NombreIcono;
  etiqueta: string;
  valor: string;
  dato?: boolean;
  pendiente?: boolean;
  /** Pantalla a la que lleva; sin ella, «Próximamente». */
  ruta?: string;
}

function Grupo({ titulo, opciones, peligro }: { titulo: string; opciones: readonly Opcion[]; peligro?: { etiqueta: string; ruta: string } }) {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const ir = (o: Opcion) => (o.ruta ? router.push(o.ruta) : router.push({ pathname: '/proximamente', params: { titulo: o.etiqueta } }));
  return (
    <>
      <Texto estilo="etiquetaEstrecha" tono="secundario" encabezado>{titulo}</Texto>
      <View style={estilos.grupo}>
        {opciones.map((o, i) => (
          <Pressable
            key={o.etiqueta}
            accessibilityRole="button"
            accessibilityLabel={o.valor ? `${o.etiqueta}: ${o.valor}` : o.etiqueta}
            onPress={() => ir(o)}
            style={({ pressed }) => [estilos.opcion, i > 0 && estilos.separada, pressed && estilos.pulsada]}
          >
            <View style={estilos.nombre}>
              <Icono nombre={o.icono} tam={ICONO_FILA} color={tema.color.onSurfaceVariant} />
              <Texto estilo="body" estiloExtra={estilos.encoge}>{o.etiqueta}</Texto>
            </View>
            <Texto estilo={o.dato ? 'dataMedio' : 'texto'} color={o.pendiente ? tema.color.warning : tema.color.onSurfaceVariant} estiloExtra={estilos.valor}>
              {`${o.valor} ›`.trim()}
            </Texto>
          </Pressable>
        ))}
        {peligro ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={peligro.etiqueta}
            onPress={() => ir({ icono: 'papelera', etiqueta: peligro.etiqueta, valor: '', ruta: peligro.ruta })}
            style={({ pressed }) => [estilos.opcion, estilos.separada, pressed && estilos.pulsada]}
          >
            <View style={estilos.peligro}>
              <Icono nombre="papelera" tam={ICONO_BORRAR} color={tema.color.error} />
              <Texto estilo="body" color={tema.color.error}>{peligro.etiqueta}</Texto>
            </View>
            <Texto estilo="texto" color={tema.color.error}>›</Texto>
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

export function Perfil() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const g = useRangos().global;
  const limitaciones = useResumenLimitaciones();
  const movilidad = useResumenMovilidad();
  const ajustes = usePerfilEntreno();
  const ajustesApp = useAjustesApp();
  const privacidad = useResumenPrivacidad();
  const resumen = useResumenProgreso();
  const medidas = useResumenMedidas();
  const descanso = formatoDescanso(ajustesApp.data?.descansoSegundos ? ajustesApp.data.descansoSegundos * 1000 : DESCANSO_MS);
  const entreno: readonly Opcion[] = [
    {
      icono: 'calendario', etiqueta: 'Días y minutos',
      valor: ajustes.data ? resumenDiasYMinutos(ajustes.data) : textoSinAjustes(ajustes.isError),
      dato: true,
      ruta: RUTA_AJUSTES,
    },
    { icono: 'entreno', etiqueta: 'Material y gimnasio', valor: ajustes.data ? resumenMaterial(ajustes.data) : textoSinAjustes(ajustes.isError), ruta: RUTA_AJUSTES },
    { icono: 'escudo', etiqueta: 'Limitaciones', ...limitaciones, ruta: '/limitaciones' },
    { icono: 'correr', etiqueta: 'Tests de movilidad', ...movilidad, ruta: '/movilidad' },
    // No salen en la referencia, pero son funciones de la app: al final del grupo.
    { icono: 'regla', etiqueta: 'Medidas', ...medidas, ruta: RUTA_DATOS },
    { icono: 'camara', etiqueta: 'Proporciones', valor: FOTO_PROPORCIONES_DISPONIBLE ? 'Foto o cinta' : 'Con cinta', ruta: '/proporciones' },
  ];
  const r = resumen.data;
  const carga = formatoCarga(r?.kgMovidos ?? 0);
  // Mientras carga (o sin red) se ven guiones, no ceros que parezcan datos.
  const estadisticas = [
    { valor: r ? String(r.sesiones) : '–', texto: r?.sesiones === 1 ? 'sesión' : 'sesiones' },
    { valor: r ? String(r.semanasDeRacha) : '–', texto: r?.semanasDeRacha === 1 ? 'semana de racha' : 'semanas de racha', acento: true },
    { valor: r ? carga.valor : '–', texto: `${carga.unidad} ${carga.unidad === 't' ? 'movidas' : 'movidos'}` },
  ];

  return (
    <Pantalla bordes={['top']} hueco="s2">
      <Tinta>
        <Cabecera derecha={<BotonIcono icono="ajustes" etiqueta="Ajustes" onPress={() => router.push('/ajustes-app')} />} />
      </Tinta>
      <View style={estilos.tarjeta}>
        <View style={estilos.fila}>
          {g ? (
            <Emblema tipo={g.tipo} grado={g.grado} tam={EMBLEMA} />
          ) : (
            <View style={estilos.avatar}>
              <Icono nombre="perfil" tam={ICONO_AVATAR} color={tema.color.onSurfaceVariant} />
            </View>
          )}
          <View style={estilos.textos}>
            <Texto estilo="pantalla" encabezado>Tu perfil</Texto>
            <Texto estilo="texto" peso="700" color={g ? tema.rango[g.tipo].texto : tema.color.onSurfaceVariant}>
              {g ? nombreRangoMayusculas(g.tipo, g.grado) : 'Sin rango todavía'}
            </Texto>
          </View>
        </View>
        <View style={estilos.estadisticas}>
          {estadisticas.map((e, i) => (
            <View key={e.texto} style={[estilos.estadistica, i === 1 && estilos.central]}>
              <Texto estilo="cifraPequena" letraMaxima={MAXIMO_LETRA_CIFRAS} color={e.acento ? tema.destaque.titulo : undefined}>{e.valor}</Texto>
              <Texto estilo="mini" tono="secundario" letraMaxima={MAXIMO_LETRA_CIFRAS} estiloExtra={estilos.centrado}>{e.texto}</Texto>
            </View>
          ))}
        </View>
      </View>
      <Grupo titulo="Entreno" opciones={entreno} />
      <Grupo
        titulo="Personaliza"
        opciones={[
          { icono: 'luna', etiqueta: 'Tema', valor: NOMBRE_TEMA[ajustesApp.data?.tema ?? 'oscuro'] ?? 'Oscuro', ruta: '/ajustes-app' },
          { icono: 'reloj', etiqueta: 'Unidades · descanso', valor: `${ajustesApp.data?.unidad ?? 'kg'} · ${descanso}`, dato: true, ruta: '/ajustes-app' },
        ]}
      />
      <Grupo
        titulo="Privacidad"
        opciones={[
          { icono: 'escudo', etiqueta: 'Consentimientos y dispositivos', valor: privacidad, ruta: '/privacidad' },
          { icono: 'descargar', etiqueta: 'Descargar mis datos', valor: 'JSON', ruta: '/privacidad?seccion=datos' },
          { icono: 'documento', etiqueta: 'Datos y licencias', valor: 'Fuentes', ruta: '/licencias' },
        ]}
        peligro={{ etiqueta: 'Borrar mi cuenta', ruta: '/borrar-cuenta' }}
      />
      {DIETA_DISPONIBLE || ESCANER_DISPONIBLE ? (
        <Grupo
          titulo={[DIETA_DISPONIBLE ? 'Dieta' : null, ESCANER_DISPONIBLE ? 'Suplementos' : null].filter(Boolean).join(' y ')}
          opciones={[
            ...(DIETA_DISPONIBLE ? [{ icono: 'capas', etiqueta: 'Cesta de proteína', valor: 'La más barata', ruta: '/dieta' } as const] : []),
            ...(ESCANER_DISPONIBLE ? [{ icono: 'lupa', etiqueta: 'Escáner de suplementos', valor: '', ruta: '/escaner' } as const] : []),
          ]}
        />
      ) : null}
      <CerrarSesion />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    tarjeta: {
      gap: tema.space.s35,
      padding: tema.space.s4,
      borderRadius: tema.radius.md,
      backgroundColor: tema.destaque.fondo,
      borderWidth: tema.border.fino,
      borderColor: tema.rango.acero.borde,
    },
    fila: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s35 },
    avatar: { width: EMBLEMA, height: EMBLEMA, borderRadius: EMBLEMA / 2, borderWidth: tema.border.foco, borderColor: tema.color.primary, backgroundColor: tema.color.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
    textos: { gap: tema.space.s075 },
    estadisticas: { flexDirection: 'row' },
    estadistica: { flex: 1, alignItems: 'center', gap: tema.space.s05, paddingHorizontal: tema.space.s1 },
    // Con dos líneas («semanas de racha»), cada una centrada en su columna.
    centrado: { textAlign: 'center' },
    central: { borderLeftWidth: tema.border.fino, borderRightWidth: tema.border.fino, borderColor: tema.rango.acero.borde },
    grupo: { ...estiloTarjeta(tema) },
    opcion: {
      flexDirection: 'row',
      // Si el valor no cabe junto a su nombre, baja entero a otra línea en vez de partirse.
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: tema.space.s3,
      minHeight: tema.hit.min,
      paddingHorizontal: tema.space.s35,
      // Con letra grande las filas ocupan dos líneas: que no toquen el borde.
      paddingVertical: tema.space.s2,
    },
    // Con valores largos («1 de 5 · 4 dispositivos») los dos textos se reparten la fila en vez de salirse.
    encoge: { flexShrink: 1 },
    nombre: { flexDirection: 'row', flexShrink: 1, alignItems: 'center', gap: tema.space.s3 },
    valor: { flexShrink: 1, flexGrow: 1, textAlign: 'right' },
    separada: { borderTopWidth: tema.border.fino, borderTopColor: tema.color.surfaceVariant },
    pulsada: { backgroundColor: tema.color.surfaceHigh },
    peligro: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: tema.space.s2 },
  });
}
