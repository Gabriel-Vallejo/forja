import { screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { AvisosGuardado } from '../plan/AvisosGuardado';
import { renderizar } from '../pruebas/renderizar';
import { FilaEjercicio } from './FilaEjercicio';
import { TabBar } from './TabBar';
import { TiraSemana } from './TiraSemana';

const ventana = Dimensions.get('window');
const letra = (fontScale: number) => Dimensions.set({ window: { ...ventana, fontScale } });
afterAll(() => Dimensions.set({ window: ventana }));

const NOTA = 'Suma 8 series semanales de cuádriceps.';
const fila = () => renderizar(<FilaEjercicio id="x" musculos={[]} numero="01" nombre="Sentadilla" prescripcion="4 × 6-10" nota={NOTA} nivel="H" alPulsar={jest.fn()} />);

test.each([1, 2])('con letra a %s el porqué y la prescripción salen enteros', async (escala) => {
  letra(escala);
  await fila();

  expect(screen.getByText(NOTA, { includeHiddenElements: true }).props.numberOfLines).toBeUndefined();
  expect(screen.getByText('4 × 6-10', { includeHiddenElements: true }).props.numberOfLines).toBeUndefined();
});

test('los avisos de guardado van separados', async () => {
  await renderizar(<AvisosGuardado avisos={['Uno']} alCerrar={jest.fn()} />);

  expect(StyleSheet.flatten(screen.getByTestId('avisos-guardado').props.style).gap).toBeGreaterThan(0);
});

test('la barra y la semana encogen el rótulo en una línea sin perder el nombre accesible', async () => {
  letra(2);
  await renderizar(
    <>
      <TabBar activo="hoy" alElegir={jest.fn()} />
      <TiraSemana dias={[{ abreviatura: 'Dom', estado: 'nada', hoy: false }]} />
    </>,
  );

  for (const rotulo of ['Progreso', 'Dom']) {
    expect(screen.getByText(rotulo, { includeHiddenElements: true }).props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
  }
  expect(screen.getByRole('tab', { name: 'Progreso' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Dom: sin entreno')).toBeOnTheScreen();
});
