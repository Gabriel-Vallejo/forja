import { useRouter } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Boton } from '../componentes/Boton';
import { Pantalla } from '../componentes/Pantalla';
import { Texto } from '../componentes/Texto';
import { PORTADA } from '../recursos';
import { type Theme, useTheme } from '../theme';

/** Parte del alto que ocupa el dibujo: con el texto y los dos botones cabe sin desplazar. */
const PARTE_DIBUJO = 0.6;

/** La primera pantalla sin sesión: el dibujo del yunque (lleva la marca) y por dónde se entra. */
export function Bienvenida() {
  const router = useRouter();
  const estilos = crearEstilos(useTheme());
  const { height } = useWindowDimensions();
  const pie = (
    <>
      <Boton etiqueta="Empezar" grande onPress={() => router.push('/registro')} />
      <Boton variante="texto" etiqueta="Ya tengo cuenta" onPress={() => router.push('/entrar')} />
    </>
  );
  return (
    <Pantalla hueco="s2" pie={pie}>
      <Image source={PORTADA} accessibilityLabel="Forja" resizeMode="cover" style={[estilos.dibujo, { height: Math.round(height * PARTE_DIBUJO) }]} />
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
    dibujo: { alignSelf: 'stretch', width: 'auto', marginTop: -tema.space.s4, marginHorizontal: -tema.space.s4 },
    saludo: { gap: tema.space.s2 },
  });
}
