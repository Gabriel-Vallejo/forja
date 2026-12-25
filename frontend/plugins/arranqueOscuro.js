// La plantilla de Expo arranca con fondo blanco y un dibujo de relleno. Forja arranca con su fondo oscuro;
// el emblema del centro lo pone el propio Android (12 o posterior) con el icono de la app. En versiones
// anteriores queda el fondo liso. Sin dependencias nuevas: solo cambia recursos al generar `android/`.
const { AndroidConfig, withAndroidColors, withAndroidStyles } = require('expo/config-plugins');

const COLOR = 'splashscreen_background';
// El fondo del tema oscuro (`theme.ts`) y del icono (`app.json`); la prueba comprueba que coinciden.
const FONDO = '#0c0c0e';
const TEMAS = ['AppTheme', 'Theme.App.SplashScreen'];

const fondoEnColores = (colores) =>
  AndroidConfig.Colors.assignColorValue(colores, { name: COLOR, value: FONDO });

const fondoEnEstilos = (estilos) => ({
  ...estilos,
  resources: {
    ...estilos.resources,
    style: (estilos.resources.style ?? []).map((estilo) =>
      TEMAS.includes(estilo.$.name)
        ? {
            ...estilo,
            item: [
              ...(estilo.item ?? []).filter((i) => i.$.name !== 'android:windowBackground'),
              { $: { name: 'android:windowBackground' }, _: `@color/${COLOR}` },
            ],
          }
        : estilo,
    ),
  },
});

module.exports = (config) =>
  withAndroidStyles(
    withAndroidColors(config, (c) => {
      c.modResults = fondoEnColores(c.modResults);
      return c;
    }),
    (c) => {
      c.modResults = fondoEnEstilos(c.modResults);
      return c;
    },
  );
module.exports.FONDO = FONDO;
module.exports.fondoEnColores = fondoEnColores;
module.exports.fondoEnEstilos = fondoEnEstilos;
