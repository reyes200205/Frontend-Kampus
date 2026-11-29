/**
 * Carreras de cada universidad para elegir en el perfil, en lugar de escribirlas a mano. Así el filtro de
 * carrera de Descubrir (que compara el texto) junta a quienes estudian lo mismo.
 *
 * Las llaves son el `short_name` de la universidad (`GET /universities`), no su id: el id cambia entre bases.
 * TODO: completar con la oferta real de cada universidad; por ahora son las de `DemoSeeder`. Cuando el backend
 * tenga un catálogo de carreras, cambiar esto por su endpoint. Quien no encuentre la suya elige "Otra carrera".
 */
export const CareersByUniversity: Record<string, string[]> = {
  UTT: [
    "Ingeniería en Desarrollo y Gestión de Software",
    "Ingeniería en Tecnologías de la Información",
    "Ingeniería en Mecatrónica",
    "Ingeniería en Mantenimiento Industrial",
    "Licenciatura en Gestión de Negocios",
  ],
  UAdeC: ["Medicina", "Derecho", "Arquitectura", "Psicología", "Contaduría Pública", "Ingeniería Civil"],
  ITL: [
    "Ingeniería en Sistemas Computacionales",
    "Ingeniería Industrial",
    "Ingeniería Electrónica",
    "Ingeniería Mecánica",
    "Ingeniería en Gestión Empresarial",
  ],
};

/** Carreras de la universidad del estudiante; sin universidad, todas sin repetir. */
export function careersFor(universityShortName: string | null | undefined): string[] {
  if (universityShortName && CareersByUniversity[universityShortName]) return CareersByUniversity[universityShortName];
  return [...new Set(Object.values(CareersByUniversity).flat())].sort((a, b) => a.localeCompare(b, "es"));
}
