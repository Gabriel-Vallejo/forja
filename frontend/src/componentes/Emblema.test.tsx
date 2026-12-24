import { imagenDeEmblema } from './Emblema';

test('en tamaños de lista sale la imagen del catálogo y muy grande se dibuja, para no verse borroso', () => {
  expect(imagenDeEmblema('oro', 2, 56)).toBeDefined();
  expect(imagenDeEmblema('forjado', 3, 104)).toBeDefined();
  expect(imagenDeEmblema('oro', 2, 190)).toBeUndefined();
});
