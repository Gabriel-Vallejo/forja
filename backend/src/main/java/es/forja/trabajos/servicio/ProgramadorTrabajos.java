package es.forja.trabajos.servicio;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Mantenimiento periódico de la cola: leases vencidos, caducidad y purga. Se apaga con
 * {@code forja.trabajos.mantenimiento-activo=false} (los tests lo llaman a mano para controlar el reloj).
 */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "forja.trabajos.mantenimiento-activo", havingValue = "true", matchIfMissing = true)
public class ProgramadorTrabajos {

	private final ServicioTrabajos trabajos;

	public ProgramadorTrabajos(ServicioTrabajos trabajos) {
		this.trabajos = trabajos;
	}

	/** Cada 15 s: un lease de 120 s vencido vuelve a la cola, como mucho, 15 s tarde. */
	@Scheduled(fixedDelayString = "${forja.trabajos.mantenimiento-ms:15000}")
	public void mantener() {
		trabajos.mantenimiento();
	}
}
