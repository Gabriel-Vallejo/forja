import { render, screen } from '@testing-library/react-native';

import RutaIa from '../../app/(dentro)/(tabs)/ia';
import { TabBar } from '../componentes/TabBar';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return { Redirect: ({ href }: { href: string }) => <Text>{`va a ${href}`}</Text> };
});

test('la barra no ofrece Forja IA', async () => {
  await render(<TabBar activo="hoy" alElegir={jest.fn()} />);

  expect(screen.getAllByRole('tab').map((p) => p.props.accessibilityLabel)).toEqual(['Hoy', 'Entreno', 'Ajustar', 'Progreso', 'Perfil']);
});

test('su ruta, también por enlace directo, lleva a Hoy sin enseñar el boceto', async () => {
  await render(<RutaIa />);

  expect(screen.getByText('va a /hoy')).toBeOnTheScreen();
  expect(screen.queryByText(/v0\.2|menisco/)).toBeNull();
});
