import { useRouter } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Boton } from '../componentes/Boton';
import { Cabecera } from '../componentes/Cabecera';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { PORTADA } from '../recursos';
import { type Theme, useTheme } from '../theme';

/** El dibujo se queda con el alto que dejen el texto y los botones, sin bajar de esta parte de la pantalla. */
const PARTE_MINIMA = 0.2;

/** La primera pantalla sin sesión: la ilustración del yunque con la marca y por dónde se entra. */
export function Bienvenida() {
  const router = useRouter();
  const tema = useTheme();
  const estilos = crearEstilos(tema);
  const { height } = useWindowDimensions();
  const pie = (
    <>
      <Boton etiqueta="Empezar" grande onPress={() => router.push('/registro')} />
      <Boton variante="texto" etiqueta="Ya tengo cuenta" onPress={() => router.push('/entrar')} />
    </>
  );
  return (
    <Pantalla hueco="s2" pie={pie} llena>
      <View style={[estilos.dibujo, { minHeight: Math.round(height * PARTE_MINIMA) }]}>
        <Image
          source={PORTADA}
          accessibilityRole="image"
          accessibilityLabel="Forja"
          resizeMode="cover"
          style={estilos.imagen}
        />
        <View style={estilos.marca} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Cabecera />
        </View>
      </View>
      <View style={estilos.saludo}>
        <Texto estilo="pantalla" encabezado centrado>Bienvenido a Forja</Texto>
        <Texto estilo="texto" tono="secundario" centrado>Tu herramienta para entrenar, progresar y seguir un plan que se ajusta a lo que tú indicas.</Texto>
      </View>
    </Pantalla>
  );
}

function crearEstilos(tema: Theme) {
  return StyleSheet.create({
    // A sangre: se come el margen de la pantalla por arriba y por los lados.
    dibujo: { flexGrow: 1, alignSelf: 'stretch', marginTop: -tema.space.s4, marginHorizontal: -tema.space.s4 },
    imagen: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
    // Sombra para que la marca se lea sobre el cielo de la ilustración.
    marca: { position: 'absolute', left: 0, bottom: 0, paddingVertical: tema.space.s2, paddingHorizontal: tema.space.s4, borderTopRightRadius: tema.radius.md, backgroundColor: tema.color.background, opacity: 0.86 },
    saludo: { gap: tema.space.s2 },
  });
}
