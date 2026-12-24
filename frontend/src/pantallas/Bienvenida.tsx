import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton } from '../componentes/Boton';
import { Icono, type NombreIcono } from '../componentes/Icono';
import { MarcaAcceso } from '../componentes/MarcaAcceso';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { type Theme, useTheme } from '../theme';

/** Solo lo que ya está encendido en la app. */
const PUNTOS: readonly { icono: NombreIcono; texto: string }[] = [
  { icono: 'entreno', texto: 'Plan a tu medida' },
  { icono: 'info', texto: 'Cada ejercicio, con su porqué' },
  { icono: 'progreso', texto: 'Progreso y rangos' },
  { icono: 'nube', texto: 'Registro sin conexión' },
];

/** La primera pantalla sin sesión: qué es Forja y por dónde se entra. */
export function Bienvenida() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  return (
    <Pantalla hueco="s4">
      <MarcaAcceso />
      <View style={estilos.saludo}>
        <Texto estilo="pantalla" encabezado centrado>Bienvenido a Forja</Texto>
        <Texto estilo="nota" tono="secundario" centrado>Entrenamiento y progreso, con un plan que se ajusta a lo que tú indicas.</Texto>
      </View>
      <View>
        {PUNTOS.map((p) => (
          <View key={p.texto} style={estilos.punto}>
            <Icono nombre={p.icono} color={tema.color.primary} />
            <Texto estilo="texto" peso="700" estiloExtra={estilos.texto}>{p.texto}</Texto>
          </View>
        ))}
      </View>
      <Boton etiqueta="Empezar" grande onPress={() => router.push('/registro')} />
      <Boton variante="texto" etiqueta="Ya tengo cuenta" onPress={() => router.push('/entrar')} />
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    saludo: { gap: tema.space.s2 },
    punto: { flexDirection: 'row', alignItems: 'center', gap: tema.space.s3, minHeight: tema.hit.min, borderBottomWidth: tema.border.fino, borderBottomColor: tema.color.surfaceVariant },
    texto: { flex: 1 },
  });
}
