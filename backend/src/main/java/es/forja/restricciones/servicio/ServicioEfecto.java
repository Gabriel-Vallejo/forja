package es.forja.restricciones.servicio;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.forja.entreno.catalogo.repositorio.EjercicioRepositorio;
import es.forja.entreno.perfil.modelo.AjustesEntreno;
import es.forja.entreno.perfil.repositorio.PerfilEntrenoRepositorio;
import es.forja.restricciones.filtro.AdaptadorCatalogo;
import es.forja.restricciones.filtro.Decision;
import es.forja.restricciones.filtro.EjercicioCandidato;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Restriccion;

/** Aplica el filtro sobre el catálogo con las restricciones del usuario, para enseñarle qué cambia. */
@Service
public class ServicioEfecto {

	private final ServicioRestricciones restricciones;
	private final EjercicioRepositorio ejercicios;
	private final PerfilEntrenoRepositorio perfiles;
	private final FiltroRestricciones filtro = new FiltroRestricciones();

	// shortcut: el catálogo solo cambia al arrancar (Flyway), así que se carga una vez; si se edita en caliente, invalidar aquí.
	private volatile List<EjercicioCandidato> catalogo;

	public ServicioEfecto(ServicioRestricciones restricciones, EjercicioRepositorio ejercicios,
			PerfilEntrenoRepositorio perfiles) {
		this.perfiles = perfiles;
		this.restricciones = restricciones;
		this.ejercicios = ejercicios;
	}

	/**
	 * Solo los ejercicios que cambian (excluidos, sustituidos o permitidos con anotaciones) y que el generador puede
	 * poner en el plan: los curados. Los derivados nunca entran y su nombre está sin traducir.
	 *
	 * <p>Como el generador, solo mira lo que se puede hacer con el material guardado (o el de por defecto): así no
	 * ofrece un relevo que la persona no tiene.
	 */
	@Transactional(readOnly = true)
	public List<EfectoEjercicio> calcular(UUID usuario) {
		long usuarioId = restricciones.exigir(usuario);
		List<Restriccion> activas = restricciones.listarDeUsuarioId(usuarioId).stream()
				.map(RestriccionGuardada::restriccion).toList();
		List<String> material = perfiles.buscar(usuarioId).orElse(AjustesEntreno.POR_DEFECTO).material();
		List<EjercicioCandidato> candidatos = catalogo().stream().filter(c -> material.contains(c.implemento()))
				.toList();
		Map<String, EjercicioCandidato> porId = candidatos.stream()
				.collect(Collectors.toMap(EjercicioCandidato::idExterno, e -> e));
		return filtro.aplicar(candidatos, activas).entrySet().stream()
				.filter(e -> porId.get(e.getKey()).curado() && cambia(e.getValue()))
				.map(e -> new EfectoEjercicio(porId.get(e.getKey()), e.getValue(), sustituto(e.getValue(), porId)))
				.toList();
	}

	private static boolean cambia(Decision decision) {
		return !(decision instanceof Decision.Permitido p) || !p.anotaciones().isEmpty();
	}

	private static EjercicioCandidato sustituto(Decision decision, Map<String, EjercicioCandidato> porId) {
		return decision instanceof Decision.Sustituido s ? porId.get(s.porIdExterno()) : null;
	}

	/** El catálogo entero visto por el filtro; también lo usa el generador de la rutina. */
	@Transactional(readOnly = true)
	public List<EjercicioCandidato> catalogo() {
		List<EjercicioCandidato> cargado = catalogo;
		if (cargado == null) {
			// El adaptador necesita la sesión abierta: estamos dentro de la transacción de solo lectura.
			Map<String, Set<String>> primarios = ejercicios.primariosPorIdExterno();
			cargado = ejercicios.findAll().stream()
					.map(e -> AdaptadorCatalogo.desde(e, primarios.getOrDefault(e.getIdExterno(), Set.of()))).toList();
			catalogo = cargado;
		}
		return cargado;
	}
}
