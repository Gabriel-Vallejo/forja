"""Emparejador determinista de sustancias (ADR 0010 §4.2). Sin LLM: un LLM que «corrige» puede borrar una sustancia.

- Palabra completa, también sin espacios para códigos y nombres partidos («LGD 4033», «ostar ina»).
- Aproximado por distancia de edición según la longitud: hasta 5 caracteres, solo exacta; 6-8, una; 9 o más, dos.
- Si el trozo leído es exactamente otro nombre conocido (otra sustancia o una inocua de la lista de pares), no se
  marca como aproximación de la parecida: «fenilefrina» no es «etilefrina».
"""

from collections import defaultdict
from dataclasses import dataclass

from forja_vision.ocr.normalizador import distancia_edicion
from forja_vision.ocr.sustancias import Lista, Variante

LONGITUD_SOLO_EXACTA = 5
LONGITUD_UNA_EDICION = 8
PALABRAS_DE_RELLENO = frozenset(
    {"de", "del", "la", "el", "los", "las", "y", "e", "con", "en", "por", "sin", "mg", "g", "ug", "mcg", "a", "o"}
)


@dataclass(frozen=True)
class Coincidencia:
    variante: Variante
    exacta: bool
    texto_leido: str


def ediciones_permitidas(longitud: int) -> int:
    if longitud <= LONGITUD_SOLO_EXACTA:
        return 0
    return 1 if longitud <= LONGITUD_UNA_EDICION else 2


class Emparejador:
    def __init__(self, lista: Lista) -> None:
        self._por_texto: dict[str, list[Variante]] = defaultdict(list)
        self._por_compacto: dict[str, list[Variante]] = defaultdict(list)
        self._por_longitud: dict[int, list[Variante]] = defaultdict(list)
        for v in lista.variantes:
            self._por_texto[v.texto].append(v)
            self._por_compacto[v.compacto].append(v)
            if ediciones_permitidas(len(v.compacto)):
                self._por_longitud[len(v.compacto)].append(v)
        self._conocidos = set(self._por_texto) | set(lista.inocuas)
        self._conocidos_compactos = set(self._por_compacto) | {i.replace(" ", "") for i in lista.inocuas}
        self._max_palabras = max(v.palabras for v in lista.variantes) + 1

    def buscar(self, texto_normalizado: str) -> list[Coincidencia]:
        """Una coincidencia por sustancia; la exacta gana a la aproximada."""
        tokens = texto_normalizado.split()
        ventanas = [(i, n) for i in range(len(tokens)) for n in range(1, min(self._max_palabras, len(tokens) - i) + 1)]
        exactas: dict[str, Coincidencia] = {}
        cubiertos: set[int] = set()  # palabras ya explicadas por una coincidencia exacta
        for i, n in ventanas:
            frase, compacto = " ".join(tokens[i : i + n]), "".join(tokens[i : i + n])
            for v in self._por_texto.get(frase, []) + self._por_compacto.get(compacto, []):
                exactas.setdefault(v.sustancia, Coincidencia(v, True, frase))
                cubiertos.update(range(i, i + n))
        aproximadas: dict[str, Coincidencia] = {}
        for i, n in ventanas:
            ventana = tokens[i : i + n]
            frase, compacto = " ".join(ventana), "".join(ventana)
            if cubiertos.intersection(range(i, i + n)) or not self._es_candidata(ventana, frase, compacto):
                continue
            for v in self._aproximadas(compacto, n):
                aproximadas.setdefault(v.sustancia, Coincidencia(v, False, frase))
        return list(exactas.values()) + [c for s, c in aproximadas.items() if s not in exactas]

    def _es_candidata(self, ventana: list[str], frase: str, compacto: str) -> bool:
        if frase in self._conocidos or compacto in self._conocidos_compactos or compacto.isdigit():
            return False
        # «inulina 5» compactada a «inulina5» quedaba a dos ediciones de «insulinas»: una palabra ya conocida y larga
        # se explica sola, y la ventana más corta que la contiene ya la evalúa.
        if len(ventana) > 1 and any(len(t) > LONGITUD_SOLO_EXACTA and t in self._conocidos for t in ventana):
            return False
        return ventana[0] not in PALABRAS_DE_RELLENO and ventana[-1] not in PALABRAS_DE_RELLENO

    def _aproximadas(self, compacto: str, palabras: int) -> list[Variante]:
        encontradas = []
        for longitud in range(len(compacto) - 2, len(compacto) + 3):
            for v in self._por_longitud.get(longitud, []):
                # Una ventana puede tener una palabra más que la variante (nombre partido por el OCR), no menos de una
                if not v.palabras - 1 <= palabras <= v.palabras + 1:
                    continue
                maximo = ediciones_permitidas(len(v.compacto))
                if distancia_edicion(compacto, v.compacto, maximo) <= maximo:
                    encontradas.append(v)
        return encontradas
