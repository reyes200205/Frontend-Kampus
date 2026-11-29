import { useEffect, useState } from "react";

import { getUniversities } from "@/services/universities";
import type { University } from "@/types/university";

/**
 * Catálogo de universidades (T-58). Se pide una sola vez por sesión de la app y se comparte entre
 * pantallas: es corto y casi nunca cambia. Mientras carga (o si falla) la lista viene vacía.
 */
let cache: University[] | null = null;
let pending: Promise<University[]> | null = null;

function loadUniversities() {
  pending ??= getUniversities()
    .then((list) => (cache = list))
    .catch((error: unknown) => {
      // Sin caché, el siguiente uso lo vuelve a intentar.
      pending = null;
      throw error;
    });
  return pending;
}

export function useUniversities(): University[] {
  const [universities, setUniversities] = useState<University[]>(cache ?? []);

  useEffect(() => {
    if (cache) return;
    let active = true;
    loadUniversities()
      .then((list) => {
        if (active) setUniversities(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return universities;
}

/** Universidad por id dentro del catálogo ya cargado. */
export function findUniversity(universities: University[], id: number | null | undefined) {
  return id == null ? undefined : universities.find((university) => university.id === id);
}
