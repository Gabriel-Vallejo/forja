package es.forja.dieta.servicio;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.forja.comun.api.ErrorNegocio;
import es.forja.cuenta.repositorio.UsuarioRepositorio;
import es.forja.dieta.modelo.NuevoProducto;
import es.forja.dieta.modelo.ProductoCesta;
import es.forja.dieta.modelo.ProductoGuardado;
import es.forja.dieta.repositorio.ProductoRepositorio;

/** Los productos de cada usuario. Un precio o una cadena distintos añaden una entrada al historial. */
@Service
public class ServicioProductos {

	public static final int MAXIMO_POR_USUARIO = 100;

	private static final String NO_EXISTE = "No tienes ese producto.";

	private final ProductoRepositorio repositorio;
	private final UsuarioRepositorio usuarios;
	private final Clock reloj;

	public ServicioProductos(ProductoRepositorio repositorio, UsuarioRepositorio usuarios, Clock reloj) {
		this.repositorio = repositorio;
		this.usuarios = usuarios;
		this.reloj = reloj;
	}

	public List<ProductoGuardado> listar(UUID usuario) {
		return repositorio.listar(idDe(usuario));
	}

	/** @throws ErrorNegocio 422 si no hay ninguno guardado */
	public List<ProductoCesta> paraLaCesta(UUID usuario) {
		List<ProductoCesta> guardados = listar(usuario).stream().map(ProductoGuardado::aCesta).toList();
		if (guardados.isEmpty()) {
			throw ErrorNegocio.noProcesable("Todavía no tienes productos. Añade alguno para calcular la cesta.");
		}
		return guardados;
	}

	@Transactional
	public ProductoGuardado crear(UUID usuario, NuevoProducto nuevo) {
		long usuarioId = idDe(usuario);
		if (repositorio.contar(usuarioId) >= MAXIMO_POR_USUARIO) {
			throw ErrorNegocio.noProcesable(
					"Ya tienes " + MAXIMO_POR_USUARIO + " productos. Borra alguno antes de añadir otro.");
		}
		Instant ahora = reloj.instant();
		long id = repositorio.insertar(usuarioId, nuevo, ahora);
		repositorio.insertarPrecio(id, nuevo.precioCentimos(), nuevo.cadena(), ahora);
		return repositorio.buscar(usuarioId, id).orElseThrow();
	}

	@Transactional
	public ProductoGuardado cambiar(UUID usuario, long id, NuevoProducto cambios) {
		long usuarioId = idDe(usuario);
		Instant ahora = reloj.instant();
		if (!repositorio.actualizar(usuarioId, id, cambios, ahora)) {
			throw ErrorNegocio.noEncontrado(NO_EXISTE);
		}
		ProductoGuardado.Precio vigente = repositorio.buscar(usuarioId, id).orElseThrow().precios().getFirst();
		if (vigente.centimos() != cambios.precioCentimos() || !Objects.equals(vigente.cadena(), cambios.cadena())) {
			repositorio.insertarPrecio(id, cambios.precioCentimos(), cambios.cadena(), ahora);
		}
		return repositorio.buscar(usuarioId, id).orElseThrow();
	}

	@Transactional
	public void borrar(UUID usuario, long id) {
		if (!repositorio.borrar(idDe(usuario), id)) {
			throw ErrorNegocio.noEncontrado(NO_EXISTE);
		}
	}

	private long idDe(UUID usuario) {
		return usuarios.porUuid(usuario).orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida."))
				.id();
	}
}
