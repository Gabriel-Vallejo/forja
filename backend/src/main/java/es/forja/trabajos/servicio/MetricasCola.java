package es.forja.trabajos.servicio;

import org.springframework.stereotype.Component;

import es.forja.trabajos.modelo.EstadoTrabajo;
import es.forja.trabajos.repositorio.TrabajoRepositorio;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.binder.MeterBinder;

/** Longitud de la cola del worker de GPU. Solo cuenta trabajos: ni usuarios ni contenido. */
@Component
public class MetricasCola implements MeterBinder {

	private final TrabajoRepositorio trabajos;

	public MetricasCola(TrabajoRepositorio trabajos) {
		this.trabajos = trabajos;
	}

	@Override
	public void bindTo(MeterRegistry registro) {
		for (EstadoTrabajo estado : new EstadoTrabajo[] { EstadoTrabajo.PENDIENTE, EstadoTrabajo.EN_CURSO }) {
			Gauge.builder("forja.trabajos", () -> trabajos.contar(estado))
					.description("Trabajos en la cola")
					.tag("estado", estado.codigo())
					.register(registro);
		}
	}
}
