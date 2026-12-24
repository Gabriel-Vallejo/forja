// Vista de pruebas de las pantallas apagadas. Solo existe con FORJA_MUESTRARIO=1 (app.config.js): no va en el APK.
import { Inter_400Regular, Inter_500Medium, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_400Regular, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import { NotoSerifJP_900Black } from '@expo-google-fonts/noto-serif-jp';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Texto } from '../src/componentes/Texto';
import { ProveedorSincronizacion } from '../src/registro/sincronizacion';
import { ProveedorSesion } from '../src/sesion/sesion';
import { useTheme } from '../src/theme';
import { crearApiSintetica } from './apiSintetica';

export const ROTULO = 'Datos sintéticos · vista de pruebas';

const FUENTES = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_700Bold,
  Inter_800ExtraBold,
  JetBrainsMono_400Regular,
  JetBrainsMono_700Bold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
  NotoSerifJP_900Black,
};

const sinAlmacen = async () => null;
const sinRed = () => () => undefined;

export default function RaizDePruebas() {
  const tema = useTheme();
  const [consultas] = useState(() => new QueryClient());
  const [api] = useState(crearApiSintetica);
  const [cargadas, error] = useFonts(FUENTES);
  if (!cargadas && !error) return null;
  return (
    <GestureHandlerRootView style={estilos.raiz}>
      <QueryClientProvider client={consultas}>
        <ProveedorSesion api={api}>
          <ProveedorSincronizacion abrirAlmacen={sinAlmacen} escucharRed={sinRed}>
            <View style={{ backgroundColor: tema.color.primaryContainer, paddingTop: tema.space.s6, paddingBottom: tema.space.s1 }}>
              <Texto estilo="mini" peso="700" centrado>{ROTULO}</Texto>
            </View>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: tema.color.background } }} />
          </ProveedorSincronizacion>
        </ProveedorSesion>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const estilos = StyleSheet.create({ raiz: { flex: 1 } });
