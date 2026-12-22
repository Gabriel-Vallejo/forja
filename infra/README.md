# infra

Despliegue en Azure (Azure for Students).

## ◆ Qué se crea
| Recurso | Para qué | Tamaño |
|---|---|---|
| Azure Database for MySQL Flexible | La base de datos (MySQL 8.4) | B1ms, 20 GB, copias 7 días |
| Container Registry | La imagen del backend (se compila en local con Docker: Azure for Students no permite `az acr build`) | Basic |
| Container Apps | El backend con HTTPS | 0,5 vCPU, 1 GiB, 1 réplica siempre encendida |
| Communication Services Email | Correos de verificación y recuperación | Dominio gestionado por Azure, datos en Europa |

Todo en el grupo `forja`, región `spaincentral` (cámbiala con `REGION=…`).

## ◆ Desplegar
```bash
az login                      # una vez (Docker necesita el plugin buildx)
infra/azure/desplegar.sh      # crea lo que falte, sube la versión del commit actual e imprime la URL
```
- Se puede repetir: las siguientes veces solo compila y sube la imagen nueva (~3 min).
- Los secretos (contraseña de MySQL, clave JWT, clave de cifrado de columnas) se generan la primera vez en `infra/azure/.env.azure`, ignorado por git. **Guarda una copia fuera del portátil**: sin la clave de cifrado, las limitaciones guardadas no se pueden leer.
- Una réplica siempre encendida (~10 $/mes del crédito). Con `REPLICAS_MINIMAS=0 infra/azure/desplegar.sh` se duerme sin uso y sale casi gratis, pero tarda ~32 s en despertar y la primera petición da 503.
- Logs: `az containerapp logs show -g forja -n forja-api --tail 100`.

## ◆ Bicep (fase 5, sin aplicar)
`main.bicep` describe lo mismo que `desplegar.sh`. Compila en el CI, pero **no se ha aplicado ni comparado con Azure**: hasta entonces manda el script. No crea presupuesto ni red privada.

```bash
set -a; . infra/azure/.env.azure; set +a
VERSION=<commit desplegado> az deployment group what-if -g forja -p infra/azure/main.bicepparam
```
`what-if` no cambia nada. Míralo entero antes de un `create`: lo que Azure tenga y el Bicep no declare (por ejemplo, los registros del entorno de Container Apps) puede perderse.

## ◆ vision-service y worker ([ADR 0010](../docs/adr/0010-limites-y-arquitectura-vision-ia.md))
`desplegar.sh` crea `forja-vision`: Container App con ingress **exterior** (en este entorno el backend no llega a una interna), protegida con `FORJA_VISION_TOKEN` en todo salvo `/health`, 0-1 réplicas, 1 vCPU y 2 GiB. Cualquier petición de internet puede despertarla, aunque se lleve un 401. El backend no la llama (foto, etiqueta y texto libre responden 503) salvo tras desplegar con `ACTIVAR_VISION=1`; los despliegues siguientes la dejan como esté y `ACTIVAR_VISION=0` la apaga.

El worker corre en el portátil con la GPU y tira de la cola por HTTPS:
```bash
set -a; . infra/azure/.env.azure; set +a
FORJA_BACKEND_URL=https://<url-del-backend> docker compose --profile gpu up -d ollama worker
docker compose exec ollama ollama pull qwen3.5:9b   # la primera vez
```
El compose pide además las variables del perfil `dev` en `.env` aunque no se levanten.

Arranque en frío: `infra/azure/medir_frio.sh` (espera a 0 réplicas y cronometra; unos 6 min por vuelta).

## ◆ Límites conocidos
- MySQL acepta conexiones de cualquier servicio de Azure (regla `0.0.0.0`), con TLS y contraseña larga. La red privada (VNet) sigue pendiente.
- El dominio de correo gestionado por Azure envía como mucho 10 correos por hora. Con un dominio propio verificado se puede pedir más.
