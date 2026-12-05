# vision-service en CPU (pose, OCR y banderas) y, con otro comando, el worker de GPU.
FROM python:3.12.13-slim

# opencv-contrib y MediaPipe cargan libGL, glib, EGL y GLES aunque no abran ventanas ni usen GPU
# upgrade: la imagen base va por detrás de los parches de Debian y esta está expuesta a internet
RUN apt-get update \
    && apt-get upgrade -y \
    && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 libegl1 libgles2 \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HOME=/tmp \
    FORJA_POSE_MODELO=/app/modelos/pose_landmarker_full.task

WORKDIR /app
COPY pyproject.toml ./
COPY forja_vision ./forja_vision
COPY datos ./datos
# Editable: los datos se leen relativos al código, en /app/datos
RUN pip install -e ".[pose]"

# El modelo de pose se descarga aquí, una vez, y el script aborta si el SHA-256 no cuadra. Nunca al arrancar.
RUN python -m forja_vision.cv.descargar_modelo --destino "$FORJA_POSE_MODELO"

RUN useradd --system --uid 10001 --no-create-home forja
USER forja

EXPOSE 8000
# Sin access log: ni rutas con datos ni cuerpos en los logs
CMD ["uvicorn", "--factory", "forja_vision.api.app:app_por_defecto", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
