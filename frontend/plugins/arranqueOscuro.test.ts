import { defaultTheme } from '../src/theme';
import { FONDO, fondoEnColores, fondoEnEstilos } from './arranqueOscuro';

test('el arranque usa el fondo oscuro de la marca, el mismo que el icono', () => {
  expect(FONDO).toBe(defaultTheme.color.background);
  expect(require('../app.json').expo.android.adaptiveIcon.backgroundColor).toBe(FONDO);
  expect(require('../app.json').expo.plugins).toContain('./plugins/arranqueOscuro');
});

test('cambia el blanco de la plantilla sin tocar los demás colores', () => {
  const colores = { resources: { color: [{ $: { name: 'splashscreen_background' }, _: '#FFFFFF' }, { $: { name: 'colorPrimary' }, _: '#023c69' }] } };

  expect(fondoEnColores(colores).resources.color).toEqual([
    { $: { name: 'splashscreen_background' }, _: FONDO },
    { $: { name: 'colorPrimary' }, _: '#023c69' },
  ]);
});

test('el fondo de ventana es un color, no el dibujo de relleno', () => {
  const estilos = {
    resources: {
      style: [
        { $: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' }, item: [{ $: { name: 'android:windowBackground' }, _: '@drawable/splashscreen_logo' }] },
        { $: { name: 'Otro', parent: 'AppTheme' }, item: [] },
      ],
    },
  };

  const [arranque, otro] = fondoEnEstilos(estilos).resources.style;

  expect(arranque!.item).toEqual([{ $: { name: 'android:windowBackground' }, _: '@color/splashscreen_background' }]);
  expect(otro!.item).toEqual([]);
});
