package es.forja.entreno.movilidad.servicio;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.EnumMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.forja.comun.api.ErrorNegocio;
import es.forja.comun.cifrado.Cifrador;
import es.forja.consentimiento.modelo.ConsentimientoRevocado;
import es.forja.consentimiento.modelo.TipoConsentimiento;
import es.forja.consentimiento.servicio.ServicioConsentimientos;
import es.forja.entreno.movilidad.modelo.Movilidad;
import es.forja.entreno.movilidad.modelo.Movilidad.ResultadoMovilidad;
import es.forja.entreno.movilidad.modelo.TestMovilidad;
import es.forja.entreno.movilidad.modelo.Tramo;
import es.forja.entreno.movilidad.modelo.TramosMovilidad;
import es.forja.entreno.movilidad.repositorio.MovilidadRepositorio;

/**
 * Tests de movilidad del usuario (RF-08). Es una medida del cuerpo: como el ADR 0004 trata por exceso todo lo dudoso
 * como dato de salud, exige el consentimiento de {@code medidas_salud}, y revocarlo borra los tests (RF-46).
 */
@Service
public class ServicioMovilidad {

	private static final TipoConsentimiento CONSENTIMIENTO = TipoConsentimiento.MEDIDAS_SALUD;

	private final MovilidadRepositorio repositorio;
	private final ServicioConsentimientos consentimientos;
	private final Cifrador cifrador;
	private final Clock reloj;

	public ServicioMovilidad(MovilidadRepositorio repositorio, ServicioConsentimientos consentimientos,
			Cifrador cifrador, Clock reloj) {
		this.cifrador = cifrador;
		this.repositorio = repositorio;
		this.consentimientos = consentimientos;
		this.reloj = reloj;
	}

	public Movilidad obtener(UUID usuario) {
		return Movilidad.de(leer(consentimientos.exigir(usuario, CONSENTIMIENTO), usuario));
	}

	@Transactional
	public Movilidad guardar(UUID usuario, TramosMovilidad cuerpo) {
		long usuarioId = consentimientos.exigir(usuario, CONSENTIMIENTO);
		Map<TestMovilidad, Tramo> tramos;
		try {
			tramos = cuerpo.aMapa();
		} catch (IllegalArgumentException e) {
			throw ErrorNegocio.datosNoValidos(e.getMessage());
		}
		Map<TestMovilidad, ResultadoMovilidad> antes = leer(usuarioId, usuario);
		Instant ahora = reloj.instant();
		for (TestMovilidad test : TestMovilidad.values()) {
			Tramo tramo = tramos.get(test);
			if (tramo == null) {
				repositorio.borrar(usuarioId, test);
				continue;
			}
			// Si el tramo no cambia, conserva su fecha.
			ResultadoMovilidad previo = antes.get(test);
			Instant hecho = previo != null && previo.tramo().equals(tramo.codigo()) ? previo.hechoEn() : ahora;
			repositorio.guardar(usuarioId, test, cifrador.cifrar(MovilidadRepositorio.TABLA,
					MovilidadRepositorio.columna(test.codigo()), usuario,
					tramo.codigo().getBytes(StandardCharsets.UTF_8)), hecho);
		}
		return Movilidad.de(leer(usuarioId, usuario));
	}

	private Map<TestMovilidad, ResultadoMovilidad> leer(long usuarioId, UUID usuario) {
		Map<TestMovilidad, ResultadoMovilidad> resultados = new EnumMap<>(TestMovilidad.class);
		repositorio.deUsuario(usuarioId).forEach((test, fila) -> resultados.put(test, new ResultadoMovilidad(
				new String(cifrador.descifrar(MovilidadRepositorio.TABLA,
						MovilidadRepositorio.columna(test.codigo()), usuario, fila.datos()), StandardCharsets.UTF_8),
				fila.hechoEn())));
		return resultados;
	}

	/** Los tramos que usa la rutina: los del usuario si tiene el consentimiento y, si no, ninguno. */
	public Map<TestMovilidad, Tramo> paraLaRutina(UUID usuario) {
		Map<TestMovilidad, Tramo> tramos = new EnumMap<>(TestMovilidad.class);
		if (!consentimientos.tiene(usuario, CONSENTIMIENTO)) {
			return tramos;
		}
		leer(consentimientos.exigir(usuario, CONSENTIMIENTO), usuario)
				.forEach((test, r) -> Tramo.desdeCodigo(r.tramo()).ifPresent(t -> tramos.put(test, t)));
		return tramos;
	}

	/** Revocar el consentimiento de medidas de salud borra los tests, en la misma transacción. */
	@EventListener
	public void alRevocarUnConsentimiento(ConsentimientoRevocado revocado) {
		if (revocado.tipo() == CONSENTIMIENTO) {
			repositorio.borrarTodos(revocado.usuarioId());
		}
	}
}
