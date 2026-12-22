const RAYA = '='.repeat(78);

/** Los avisos como los enseña la app: a quién se refiere cada texto y el texto. */
export function seccionesDeAvisos({ npm, android, textosAndroid }) {
  const secciones = [...npm.porTexto].map(([texto, paquetes]) => ({ paquetes, texto }));
  if (npm.sinTexto.length > 0) {
    secciones.push({ paquetes: npm.sinTexto, texto: 'Se publican sin archivo de licencia. Vale la que declaran, entre paréntesis.' });
  }
  for (const { titulo, licencia, texto } of textosAndroid) {
    // Un texto con el nombre de una licencia acompaña a las bibliotecas que la llevan; los demás van con su título.
    const paquetes = android.filter((a) => a.licencias.includes(licencia)).map((a) => `${a.modulo} ${a.version} (${a.licencias.join(', ')})`);
    secciones.push({ paquetes: licencia ? paquetes : [titulo], texto });
  }
  return secciones;
}

/** Las licencias nativas que necesitan un texto y no lo tienen en textos/. */
export function textosQueFaltan(android, textosAndroid) {
  const hay = new Set(textosAndroid.map((t) => t.licencia));
  return [...new Set(android.flatMap((a) => a.licencias))].filter((l) => !hay.has(l));
}

export function avisosEnTexto(secciones, { npm, android }) {
  const cabecera = `AVISOS DE TERCEROS DE LA APP FORJA PARA ANDROID

Generado con scripts/licencias; no lo edites a mano. La app enseña lo mismo en Perfil, «Datos y licencias».
${npm} paquetes de JavaScript y ${android} bibliotecas nativas.
`;
  return [cabecera, ...secciones.map((s) => `${RAYA}\n${s.paquetes.join('\n')}\n${RAYA}\n\n${s.texto}\n`)].join('\n');
}
