import { PROPIEDAD, sinEscaner } from './sinEscanerDocumentos';

test('apaga el escáner de documentos de expo-camera sin tocar lo demás', () => {
  const otra = { type: 'property' as const, key: 'android.useAndroidX', value: 'true' };
  const antigua = { type: 'property' as const, key: PROPIEDAD, value: 'true' };

  expect(sinEscaner([otra, antigua])).toEqual([otra, { type: 'property', key: PROPIEDAD, value: 'false' }]);
});

test('expo-camera se compila desde el código: su AAR precompilado trae ML Kit e ignora las propiedades', () => {
  const paquete = require('../package.json');

  expect(paquete.expo.autolinking.android.buildFromSource).toContain('expo-camera');
});
