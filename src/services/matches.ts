/** Lista de matches (T-10 en el backend, T-12 en el frontend, RF-07). */

import { apiRequest } from "@/services/api";
import type { ApiResource, Paginated } from "@/types/api";
import type { Match } from "@/types/discovery";
import type { MatchProfile } from "@/types/match-profile";

/** Matches del alumno, del más reciente al más antiguo, de 20 en 20. `user` es la otra persona. */
export function getMatches(page = 1) {
  return apiRequest<Paginated<Match>>(`/matches?page=${page}`);
}

/** Info de un match (T-22): perfil completo de la otra persona, intereses y grupos en común. */
export function getMatchProfile(matchId: number) {
  return apiRequest<ApiResource<MatchProfile>>(`/matches/${matchId}`).then((res) => res.data);
}
