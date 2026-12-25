// Con FORJA_MUESTRARIO=1 la app arranca en `muestrario/` (pantallas apagadas con datos sintéticos). Sin ella, que es
// como se compilan el APK y el PC, la raíz sigue siendo `app/` y el muestrario no entra en el paquete.
module.exports = ({ config }) =>
  process.env.FORJA_MUESTRARIO === '1' ? { ...config, extra: { ...config.extra, router: { ...config.extra?.router, root: 'muestrario' } } } : config;
