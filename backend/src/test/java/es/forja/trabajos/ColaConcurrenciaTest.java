package es.forja.trabajos;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import es.forja.cuenta.api.ApiCuentaSoporte;
import es.forja.trabajos.modelo.TipoTrabajo;
import es.forja.trabajos.repositorio.TrabajoRepositorio;
import es.forja.trabajos.servicio.ServicioTrabajos;

/**
 * Dos workers reclamando a la vez contra MySQL real (ADR 0010 §5.3): con {@code FOR UPDATE SKIP LOCKED} en
 * {@code READ COMMITTED} ningún trabajo se reparte dos veces y no se queda ninguno sin reclamar.
 */
class ColaConcurrenciaTest extends ApiCuentaSoporte {

	private static final int TRABAJOS = 40;

	@Autowired
	private ServicioTrabajos trabajos;
	@Autowired
	private TrabajoRepositorio repositorio;
	@Autowired
	private es.forja.comun.cifrado.Cifrador cifrador;

	/** Sin bloquear al usuario, dos altas a la vez se bloqueaban entre sí (deadlock) y una salía como 500. */
	@Test
	void dosAltasAlaVezDelMismoUsuarioNuncaDanError500() throws Exception {
		String correo = crearCuenta();
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", correo);
		ExecutorService hilos = Executors.newFixedThreadPool(2);
		List<Throwable> errores = Collections.synchronizedList(new ArrayList<>());
		for (int ronda = 0; ronda < 15; ronda++) {
			jdbc.sql("DELETE FROM trabajo WHERE usuario_id = :u").param("u", usuario).update();
			CountDownLatch salida = new CountDownLatch(1);
			Callable<Void> alta = () -> {
				salida.await();
				try {
					trabajos.crear(usuario, TipoTrabajo.EXPLICAR_EJERCICIO, java.util.Map.of("a", 1), null);
				} catch (es.forja.comun.api.ErrorNegocio e) {
					// 429 por el tope de vivos: es lo esperado, no un fallo
				} catch (Throwable e) {
					errores.add(e);
				}
				return null;
			};
			Future<Void> a = hilos.submit(alta);
			Future<Void> b = hilos.submit(alta);
			salida.countDown();
			a.get();
			b.get();
		}
		hilos.shutdown();

		assertThat(errores).isEmpty();
	}

	/** Una carga que no se puede descifrar no puede dejar la cola bloqueada: el trabajo se reintenta o falla. */
	@Test
	void unaCargaIlegibleNoBloqueaLaCola() throws Exception {
		jdbc.sql("UPDATE trabajo SET estado = 'expirado', terminado_en = NOW(6) WHERE estado IN ('pendiente', "
				+ "'en_curso')").update();
		String correo = crearCuenta();
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", correo);
		Instant antes = reloj.instant().minusSeconds(1);
		UUID roto = UUID.randomUUID();
		repositorio.insertar(roto, usuario, TipoTrabajo.EXPLICAR_EJERCICIO, new byte[] { 1, 2, 3 }, null, 3, antes,
				antes.plus(Duration.ofHours(1)));
		UUID bueno = UUID.randomUUID();
		byte[] carga = cifrador.cifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_CARGA, bueno,
				"{}".getBytes(java.nio.charset.StandardCharsets.UTF_8));
		repositorio.insertar(bueno, usuario, TipoTrabajo.EXPLICAR_EJERCICIO, carga, null, 3, antes.plusSeconds(1),
				antes.plus(Duration.ofHours(1)));

		var primero = trabajos.reclamar("w", List.of(TipoTrabajo.EXPLICAR_EJERCICIO));
		var segundo = trabajos.reclamar("w", List.of(TipoTrabajo.EXPLICAR_EJERCICIO));

		assertThat(List.of(primero, segundo)).anySatisfy(r -> assertThat(r.map(x -> x.id())).contains(bueno));
		assertThat(contar("SELECT intentos FROM trabajo WHERE uuid = ?",
				(Object) es.forja.comun.repositorio.Conversiones.aBytes(roto))).isPositive();
	}

	@Test
	void dosReclamantesNuncaSeLlevanElMismoTrabajo() throws Exception {
		jdbc.sql("UPDATE trabajo SET estado = 'expirado', terminado_en = NOW(6) WHERE estado IN ('pendiente', "
				+ "'en_curso')").update();
		String correo = crearCuenta();
		long usuario = contar("SELECT id FROM usuario WHERE correo = ?", correo);
		Instant antes = reloj.instant().minusSeconds(1);
		List<UUID> creados = new ArrayList<>();
		for (int i = 0; i < TRABAJOS; i++) {
			UUID uuid = UUID.randomUUID();
			// Directo al repositorio: el tope de 5 vivos por usuario no es lo que se prueba aquí.
			byte[] carga = cifrador.cifrar(TrabajoRepositorio.TABLA, TrabajoRepositorio.COLUMNA_CARGA, uuid,
					"{}".getBytes(java.nio.charset.StandardCharsets.UTF_8));
			repositorio.insertar(uuid, usuario, TipoTrabajo.EXPLICAR_EJERCICIO, carga, null, 3, antes,
					antes.plus(Duration.ofHours(1)));
			creados.add(uuid);
		}
		List<UUID> reclamados = Collections.synchronizedList(new ArrayList<>());
		CountDownLatch salida = new CountDownLatch(1);
		Callable<Integer> reclamante = () -> {
			salida.await();
			int propios = 0;
			while (true) {
				var r = trabajos.reclamar("w", List.of(TipoTrabajo.EXPLICAR_EJERCICIO));
				if (r.isEmpty()) {
					return propios;
				}
				reclamados.add(r.get().id());
				propios++;
			}
		};
		ExecutorService hilos = Executors.newFixedThreadPool(2);
		Future<Integer> a = hilos.submit(reclamante);
		Future<Integer> b = hilos.submit(reclamante);
		salida.countDown();
		int total = a.get() + b.get();
		hilos.shutdown();

		assertThat(total).isEqualTo(TRABAJOS);
		assertThat(reclamados).doesNotHaveDuplicates().containsExactlyInAnyOrderElementsOf(creados);
	}

}
