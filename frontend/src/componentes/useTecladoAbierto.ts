import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Si el teclado está abierto, para quitar de encima lo que tapa el contenido. En web no hay eventos. */
export function useTecladoAbierto(): boolean {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const escuchas = [Keyboard.addListener('keyboardDidShow', () => setAbierto(true)), Keyboard.addListener('keyboardDidHide', () => setAbierto(false))];
    return () => escuchas.forEach((e) => e.remove());
  }, []);
  return abierto;
}
