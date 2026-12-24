package es.forja.cuenta.servicio;

import java.time.Clock;
import java.util.HashSet;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.forja.comun.api.ErrorNegocio;
import es.forja.cuenta.modelo.AjustesApp;
import es.forja.cuenta.repositorio.AjustesAppRepositorio;
import es.forja.cuenta.repositorio.UsuarioRepositorio;

/** Ajustes de la app de cada usuario. Son preferencias: no piden consentimiento. */
@Service
public class ServicioAjustesApp {

	private final AjustesAppRepositorio repositorio;
	private final UsuarioRepositorio usuarios;
	private final Clock reloj;

	public ServicioAjustesApp(AjustesAppRepositorio repositorio, UsuarioRepositorio usuarios, Clock reloj) {
		this.repositorio = repositorio;
		this.usuarios = usuarios;
		this.reloj = reloj;
	}

	@Transactional(readOnly = true)
	public AjustesApp obtener(UUID usuario) {
		return repositorio.buscar(idDe(usuario)).orElse(AjustesApp.POR_DEFECTO);
	}

	@Transactional
	public AjustesApp guardar(UUID usuario, AjustesApp ajustes) {
		if (new HashSet<>(ajustes.diasPreferidos()).size() != ajustes.diasPreferidos().size()) {
			throw ErrorNegocio.datosNoValidos("Hay días preferidos repetidos.");
		}
		long usuarioId = idDe(usuario);
		repositorio.guardar(usuarioId, ajustes, reloj.instant());
		return repositorio.buscar(usuarioId).orElseThrow();
	}

	private long idDe(UUID usuario) {
		return usuarios.porUuid(usuario).orElseThrow(() -> ErrorNegocio.noAutenticado("La sesión ya no es válida."))
				.id();
	}
}
