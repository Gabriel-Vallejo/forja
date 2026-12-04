# Protocolo: la foto contra la cinta (≥ 15 personas)

**Propuesta propia, sin validar.** Sirve para publicar cuánto acierta la foto; no para decir nada clínico.

## Antes
- Solo mayores de edad. Cada persona lee y acepta la hoja de abajo.
- Carpeta privada **fuera del repo**, en un disco cifrado. Identificadores correlativos (`p01`, `p02`…), sin nombres.

## Foto
- De frente, entera (de la cabeza a los tobillos, sin tocar el borde), recta, brazos relajados y algo separados, rodillas estiradas.
- Ropa ajustada o corta, pared lisa que contraste, luz de frente. Móvil apoyado a la altura de la cadera, a unos 3 m.
- Se guarda como `p01.jpg`.

## Cinta (cm, lado derecho, de pie)
| Columna | De | A |
|---|---|---|
| `femur_cm` | trocánter mayor | interlínea lateral de la rodilla |
| `torso_cm` | acromion | trocánter mayor |
| `humero_cm` | acromion | epicóndilo lateral del codo |
| `antebrazo_cm` | epicóndilo lateral | estiloides del cúbito |

Cada segmento se mide dos veces; si difieren más de 1 cm, una tercera y se toma la mediana. Siempre mide la misma persona.

`medidas.csv`:

```
id,femur_cm,torso_cm,humero_cm,antebrazo_cm
p01,42.5,50.0,31.5,25.0
```

## Medir y borrar
```bash
cd vision-service && uv run python -m forja_vision.cv.descargar_modelo
uv run python ../eval/pose/real.py /ruta/privada
```
Se versiona `eval/resultados/pose_real.json` (solo agregados). Al acabar se borran fotos y CSV, como muy tarde a los 30 días de la medida.

**Límite conocido:** los puntos de cinta no son los mismos que los de MediaPipe (que estima centros articulares). Parte del error medido es esa diferencia; se publica tal cual.

## Hoja de consentimiento
> Participo en la medición de Forja, un proyecto de Gabriel Vallejo García. Se me hará una foto de cuerpo entero y se me medirán cuatro segmentos con cinta. La foto y las medidas se usan solo para calcular el error de la app, se guardan en su equipo, no se comparten y se borran como muy tarde en 30 días. Solo se publican cifras del grupo. Puedo retirarme y pedir el borrado antes de que acabe, sin dar motivos (RGPD, arts. 7.3 y 9.2.a). Contacto: gabrivallejo@hotmail.com.
>
> Nombre, firma y fecha:
