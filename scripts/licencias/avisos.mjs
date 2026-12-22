const RAYA = '='.repeat(78);

const bloque = (titulo, texto) => `${RAYA}\n${titulo}\n${RAYA}\n\n${texto}\n`;

/** Archivo completo de avisos: npm con sus textos y Android con su licencia y su texto común. */
export function componerAvisos({ npm, totalNpm, android, textosAndroid }) {
  const cabecera = `AVISOS DE TERCEROS DE LA APP FORJA PARA ANDROID

Generado con scripts/licencias; no lo edites a mano.

1. JavaScript: ${totalNpm} paquetes de npm
2. Bibliotecas nativas de Android: ${android.length}

Paquetes de npm que se publican sin archivo de licencia. Vale la que declaran:
${npm.sinTexto.map((s) => `- ${s}`).join('\n')}
`;
  const deNpm = [...npm.porTexto].map(([texto, quienes]) => bloque(quienes.join('\n'), texto));
  const lista = android.map((a) => `- ${a.modulo}:${a.version} (${a.licencias.join(', ')})`).join('\n');
  const deAndroid = android.length === 0 ? [] : [bloque('Bibliotecas nativas de Android', lista), ...textosAndroid.map((t) => bloque(t.titulo, t.texto))];
  return [cabecera, ...deNpm, ...deAndroid].join('\n');
}
