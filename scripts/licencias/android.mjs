// Bibliotecas nativas del APK. La lista y los POM los saca android.init.gradle de lo que Gradle empaqueta de verdad.
import { motivoDeRechazo, POLITICA } from './politica.mjs';

/**
 * Los POM no usan SPDX: cada nombre exacto se traduce en `politica.android.nombres`, escrito a mano tras mirarlo. Un
 * módulo con varias licencias en el POM las cumple todas: el formato no distingue «y» de «o».
 */
export function revisarAndroid(modulos, politica = POLITICA) {
  const { nombres, excepciones, vetados = [] } = politica.android;
  const fallos = modulos.length === 0 ? ['Gradle no ha dado ninguna biblioteca'] : [];
  const revisados = modulos.map(({ modulo, version, licencias }) => {
    const id = `${modulo}:${version}`;
    // Aunque su licencia valga: firebase y datatransport son Apache-2.0 y mandan datos.
    const vetado = vetados.find((v) => modulo.startsWith(`${v.prefijo}:`) || modulo.startsWith(`${v.prefijo}.`));
    if (vetado) fallos.push(`${id}: no puede ir en la app. ${vetado.motivo}`);
    const excepcion = excepciones.find((e) => e.modulo === modulo);
    if (excepcion) return { modulo, version, licencias: [excepcion.licencia] };
    if (licencias.length === 0) fallos.push(`${id}: su POM no declara licencia`);
    const spdx = licencias.map(({ nombre, url }) => {
      const traducida = Object.hasOwn(nombres, nombre) ? nombres[nombre] : nombre;
      const motivo = motivoDeRechazo(traducida, modulo, politica);
      if (motivo) fallos.push(`${id}: ${motivo} (${url || 'sin enlace'})`);
      return traducida;
    });
    return { modulo, version, licencias: [...new Set(spdx)] };
  });
  return { revisados, fallos };
}
