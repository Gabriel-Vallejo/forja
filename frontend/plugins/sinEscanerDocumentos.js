// expo-camera incluye por defecto el escáner de documentos de Google (ML Kit, propietario).
// Forja no lo usa y su plugin no ofrece la opción, así que se apaga con su propiedad de Gradle.
const { withGradleProperties } = require('expo/config-plugins');

const PROPIEDAD = 'expo.camera.document-scanner-enabled';

const sinEscaner = (propiedades) => [
  ...propiedades.filter((p) => p.type !== 'property' || p.key !== PROPIEDAD),
  { type: 'property', key: PROPIEDAD, value: 'false' },
];

module.exports = (config) =>
  withGradleProperties(config, (c) => {
    c.modResults = sinEscaner(c.modResults);
    return c;
  });
module.exports.PROPIEDAD = PROPIEDAD;
module.exports.sinEscaner = sinEscaner;
