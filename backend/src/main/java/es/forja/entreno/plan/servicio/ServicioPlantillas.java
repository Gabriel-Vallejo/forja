package es.forja.entreno.plan.servicio;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

import es.forja.comun.api.ErrorNegocio;
import es.forja.entreno.perfil.modelo.PerfilEntreno;
import es.forja.entreno.perfil.servicio.ServicioPerfilEntreno;
import es.forja.entreno.plan.modelo.CatalogoPlantillas;
import es.forja.entreno.plan.modelo.Plantilla;
import es.forja.entreno.rutina.modelo.ConfiguracionRutina;
import es.forja.entreno.rutina.modelo.EjercicioRutina;
import es.forja.entreno.rutina.modelo.EntradaRutina;
import es.forja.entreno.rutina.servicio.PropiedadesRutina;
import es.forja.entreno.rutina.servicio.ServicioRutina;
import es.forja.restricciones.bloqueo.ServicioBloqueo;
import es.forja.restricciones.filtro.FiltroRestricciones;
import es.forja.restricciones.modelo.Restriccion;
import es.forja.restricciones.servicio.ServicioRestricciones;

/**
 * Adapta las plantillas al material, los días y los minutos, con las mismas exigencias que el plan manual. Si a una le
 * falta un ejercicio obligatorio, no se enseña.
 */
@Service
public class ServicioPlantillas {

	private final ServicioRutina rutinas;
	private final ServicioPerfilEntreno perfil;
	private final ServicioRestricciones restricciones;
	private final ServicioBloqueo bloqueo;
	private final ConfiguracionRutina config;

	public ServicioPlantillas(ServicioRutina rutinas, ServicioPerfilEntreno perfil,
			ServicioRestricciones restricciones, ServicioBloqueo bloqueo, PropiedadesRutina propiedades) {
		this.rutinas = rutinas;
		this.perfil = perfil;
		this.restricciones = restricciones;
		this.bloqueo = bloqueo;
		this.config = propiedades.aConfiguracion();
	}

	/** Sin material o sin minutos, los del perfil; sin días, todas con su frecuencia habitual. */
	public List<Plantilla> para(UUID usuario, @Nullable Integer dias, @Nullable Integer minutos,
			@Nullable List<String> material) {
		bloqueo.exigirSinBloqueo(usuario, ServicioBloqueo.MENSAJE_ENTRENAR);
		if (dias != null && (dias < EntradaRutina.DIAS_MINIMOS || dias > EntradaRutina.DIAS_MAXIMOS)) {
			throw ErrorNegocio.datosNoValidos("Los días por semana van de 2 a 6.");
		}
		if (minutos != null
				&& (minutos < EntradaRutina.MINUTOS_MINIMOS || minutos > EntradaRutina.MINUTOS_MAXIMOS)) {
			throw ErrorNegocio.datosNoValidos("Los minutos por sesión van de 30 a 120.");
		}
		PerfilEntreno ajustes = perfil.obtener(usuario);
		Set<String> suMaterial = Set.copyOf(material == null || material.isEmpty() ? ajustes.material() : material);
		int tope = 60 * (minutos == null ? ajustes.minutosPorSesion() : minutos);
		List<Restriccion> suyas = restricciones.paraLaRutina(usuario);
		Map<String, EjercicioRutina> disponibles = rutinas.catalogo().ejercicios().stream()
				.filter(e -> e.candidato().curado() && e.aptoFuerza())
				.filter(e -> suMaterial.contains(e.candidato().implemento()))
				.filter(e -> FiltroRestricciones.cumple(e.candidato(), suyas))
				.collect(Collectors.toMap(EjercicioRutina::idExterno, Function.identity()));
		return CatalogoPlantillas.TODAS.stream()
				.filter(base -> dias == null || base.frecuencias().contains(dias))
				.map(base -> adaptar(base, dias == null ? base.frecuencias().getFirst() : dias, tope, disponibles))
				.flatMap(Optional::stream).toList();
	}

	private Optional<Plantilla> adaptar(CatalogoPlantillas.Base base, int frecuencia, int tope,
			Map<String, EjercicioRutina> disponibles) {
		List<Plantilla.Dia> dias = IntStream.range(0, frecuencia)
				.mapToObj(i -> dia(i + 1, base.dias().get(i % base.dias().size()), tope, disponibles))
				.filter(Objects::nonNull).toList();
		return dias.size() == frecuencia
				? Optional.of(new Plantilla(base.codigo(), base.nombre(), base.descripcion(), dias))
				: Optional.empty();
	}

	/** Nulo si no hay con qué llenar un hueco obligatorio. Lo opcional entra mientras quepa en los minutos. */
	private Plantilla.@Nullable Dia dia(int numero, CatalogoPlantillas.DiaBase base, int tope,
			Map<String, EjercicioRutina> disponibles) {
		List<Plantilla.Ejercicio> ejercicios = new ArrayList<>();
		int total = 0;
		for (CatalogoPlantillas.Hueco hueco : base.huecos()) {
			EjercicioRutina e = hueco.candidatos().stream().map(disponibles::get).filter(Objects::nonNull)
					.filter(c -> ejercicios.stream().noneMatch(p -> p.idExterno().equals(c.idExterno())))
					.findFirst().orElse(null);
			if (e == null) {
				if (hueco.opcional()) {
					continue;
				}
				return null;
			}
			int segundos = hueco.series() * e.segundosPorSerie(config.tiempos())
					+ config.tiempos().segundosDeTransicion();
			if (hueco.opcional() && total + segundos > tope) {
				continue;
			}
			total += segundos;
			ejercicios.add(new Plantilla.Ejercicio(e.idExterno(), e.nombre(), hueco.series(), hueco.repeticionesMin(),
					hueco.repeticionesMax(), hueco.rirObjetivo()));
		}
		return new Plantilla.Dia(numero, base.nombre(), total, List.copyOf(ejercicios));
	}
}
