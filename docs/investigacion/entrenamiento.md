# Entrenamiento y solver

Consulta: 2026-12-22 · Método: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

Resultado tras aplicar los arreglos: [seguimiento.md](seguimiento.md).

Este estudio no repite [mejoras-generador.md](mejoras-generador.md) ni [referencias.md](../referencias.md): mide en el código lo que allí se propuso y corrige una de sus propuestas.

## 1. Resumen ejecutivo
- **Los isquios reciben la mitad del trabajo que cuenta Forja** en gimnasio: 12,8 series por semana declaradas y 6,3 reales. Al corregir el catálogo suben a 12,1 sin bajar el cuádriceps.
- **En casa el arreglo cuesta:** los isquios suben de 5,1 a 8,2 series y el cuádriceps baja de 11,1 a 8,3.
- **El aviso de descarga salta en el 100 % de los casos simulados**, también en quien progresa un 1 % semanal. Es un efecto de la regla, no del cansancio.
- **La sesión real dura de media un 39 % más** de lo que calcula Forja si se descansa según el tipo de ejercicio y se hacen series de aproximación.
- **El salto fijo de 5 kg en polea y máquina no cabe** en aislamientos por debajo de unos 41 kg.

## 2. Preguntas de investigación
1. ¿El volumen que cuenta el solver es el que recibe el músculo?
2. ¿La duración prometida se cumple?
3. ¿El aviso de descarga distingue a quien se estanca de quien progresa?
4. ¿Caben los saltos de carga?
5. ¿Sigue vigente la configuración general frente al consenso más reciente?

## 3. Metodología
Se generaron rutinas con el solver real: 2 a 6 días, 45, 60 y 90 minutos, gimnasio y casa (mancuernas y peso corporal), con el catálogo actual y el corregido. La descarga se probó con la `MaquinaProgresion` real y un deportista simulado, 400 casos por condición. Datos y código en [experimentos/](experimentos/README.md).

«Corregido» significa quitar `isquiotibiales` como músculo secundario de sentadillas, zancadas, prensa y hip thrust (9 ejercicios) y añadir `aductores` a la sentadilla con barra y la frontal, según Kubo 2019 y Plotkin 2023, ya citados en `mejoras-generador.md`.

## 4. Hallazgos

### 4.1 Isquios

| | Gimnasio, actual | Gimnasio, corregido | Casa, actual | Casa, corregido |
|---|---|---|---|---|
| Series reales de isquios por semana | 6,3 | **12,1** | 5,1 | **8,2** |
| Planes por debajo de 10 | 15 de 15 | 1 de 15 | 15 de 15 | 8 de 15 |
| Series de curl femoral | 4,9 | 9,7 | 0 | 0 |
| Series de cuádriceps | 12,5 | 12,5 | 11,1 | **8,3** |

En casa no hay ningún ejercicio de flexión de rodilla sin máquina. Probé a añadir el curl nórdico (20 configuraciones, 45 y 60 min): los isquios pasan de 8,1 a 10,1 series, pero el cuádriceps se queda en 7,8 y un plan sale con cero. **El nórdico solo no lo arregla:** haría falta también más trabajo de cuádriceps sin máquina.

### 4.2 Duración de la sesión
Con descansos de 180 s en básicos pesados, 120 s en otros compuestos y 90 s en aislamientos, más dos aproximaciones por patrón compuesto, la sesión se alarga entre un 30 y un 62 %. 25 de 30 configuraciones pasan del tiempo pedido y 19 lo hacen por más de 15 minutos.

Meter esos descansos en el solver lo arregla casi del todo, con un precio:

| Media de 10 configuraciones (45 y 60 min) | Gimnasio, hoy* | Gimnasio, descansos reales | Casa, hoy* | Casa, descansos reales |
|---|---|---|---|---|
| Se pasan más de 15 min | 8 | **0** | 8 | **0** |
| Series por semana | 71,4 | 63,8 | 68,7 | 60,9 |
| Series de cuádriceps | 12,3 | 10,7 | 7,8 | 5,6 |

\* Con isquios corregidos y nórdico, pero con el modelo de tiempo actual.

No hay una respuesta «correcta»: es elegir entre cumplir el tiempo o el volumen.

### 4.3 Aviso de descarga
La regla compara el mejor e1RM de las tres últimas semanas con el mejor anterior y exige más de un 1 % de mejora.

| Compuesto, 80 kg, ruido diario 2,5 % | Progresa 1 %/sem | 0,5 %/sem | Estancado | Pierde 1 %/sem |
|---|---|---|---|---|
| Regla actual (3 sem, +1 %) | **100 %** | 100 % | 100 % | 100 % |
| 4 sem, caída del 2,5 % | 8 % | 40 % | 80 % | 100 % |
| Lo mismo, con RIR en el e1RM | **1 %** | 6 % | 42 % | **100 %** |

Porcentaje de casos con al menos una descarga en 12 semanas. El patrón aguanta con ruido del 1 y del 4,2 %, y también sin error en el RIR.

**Por qué pasa:** a 6-10 repeticiones, una más sube el e1RM un 2,5-2,8 %. Quien mejora un 1 % semanal tarda casi tres semanas en ganarla, así que la ventana se cierra antes de que el progreso se vea.

**Corrección a `mejoras-generador.md`:** su mejora 7 (sumar el RIR al e1RM) por sí sola no ayuda: 3,25 descargas de media frente a 3,04. Funciona al cambiar también el umbral.

**Coste:** la regla nueva detecta menos a quien está justo estancado (42 %) y avisa más tarde. En aislamientos de 30 kg apenas salta salvo que haya pérdida (83 %).

### 4.4 Saltos de carga

| Tipo | Salto actual | Cabe desde |
|---|---|---|
| Aislamiento en polea o máquina | 5 kg | 41,5 kg |
| Aislamiento con mancuerna | 2 kg | 16,5 kg |
| Compuesto en polea o máquina | 5 kg | 48 kg |
| Compuesto con barra | 2,5 kg | 24 kg |
| Compuesto con mancuerna | 2 kg | 19,5 kg |

A 10 kg, sumar 5 es un 50 % más y no se espera ninguna repetición. AHA 2023 propone subir entre un 2 y un 10 % cuando se superan dos repeticiones del objetivo.

### 4.5 Lo que ya está bien
El posicionamiento del ACSM de 2026 (137 revisiones, más de 30.000 personas) apoya al menos 10 series semanales por músculo y no ve ventaja consistente en llegar al fallo, en un tipo de equipo o en periodizar. Encaja con el mínimo de 10 y con el RIR 1-2 de Forja. Swinton 2024 añade que las mejoras semana a semana son muy pequeñas (0,03), otro motivo para no juzgar el progreso en tres semanas.

## 5. Evidencia y calidad de las fuentes

| Afirmación | Nivel | Base |
|---|---|---|
| Sentadilla y prensa hacen crecer poco los isquios | B | Dos ensayos pequeños con resonancia o ecografía |
| 10 series o más por músculo | A | ACSM 2026 |
| Descansos por tipo de ejercicio | B/H | Los segundos exactos son un supuesto |
| Umbral de descarga nuevo | P | Simulación propia |
| Saltos de carga | Aritmética | Fórmula de Epley |

## 6. Limitaciones
La simulación no son personas: el ruido, el error de RIR (0,8) y el progreso son supuestos. El solver para por tiempo, así que los planes no siempre son los óptimos. Los tests del repo con MySQL no se ejecutaron en estos experimentos. Contar 0,5 series por músculo secundario es una convención.

## 7. Implicaciones para Forja
Los arreglos cambian rutinas y avisos que la gente ya ve, así que tres de los cuatro son decisiones de Gabriel. El salto de carga es un fallo claro.

## 8. Propuestas de mejora
INV-03 (saltos), INV-09 (isquios), INV-11 (descarga), INV-12 (tiempo), INV-17 (cuádriceps en casa).

## 9. Prioridad
Alta: INV-03, INV-09, INV-11. Media: INV-12, INV-17.

## 10. Referencias verificadas
Consultadas el 2026-12-22. **R** = resumen; **T** = texto.

- Currier et al. 2026, posicionamiento del ACSM, *Med Sci Sports Exerc* 58(4):851-872. [doi:10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897) (T, parcial)
- Grgic et al. 2020, *Sports Med Open*. [doi:10.1186/s40798-020-00260-z](https://doi.org/10.1186/s40798-020-00260-z) (T; variación mediana del 1RM del 4,2 % entre pruebas)
- Nuzzo et al. 2024, *Sports Med*. [doi:10.1007/s40279-024-02009-0](https://doi.org/10.1007/s40279-024-02009-0) (T; narrativa)
- Paluch et al. 2023, declaración de la AHA, *Circulation*. [doi:10.1161/CIR.0000000000001189](https://doi.org/10.1161/CIR.0000000000001189) (T)
- Swinton et al. 2024, *Sports Med*. [doi:10.1007/s40279-024-02006-3](https://doi.org/10.1007/s40279-024-02006-3) (T)
- Kubo 2019, Plotkin 2023 y el resto: con DOI en [mejoras-generador.md](mejoras-generador.md).
