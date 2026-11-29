/** Catálogo de universidades (T-58): los ids salen de la API, no se tienen fijos en la app. */

import { apiRequest } from "@/services/api";
import type { ApiResource } from "@/types/api";
import type { University } from "@/types/university";

/** Universidades activas, ordenadas por nombre corto. */
export function getUniversities() {
  return apiRequest<ApiResource<University[]>>("/universities").then((res) => res.data);
}
