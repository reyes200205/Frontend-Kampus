/** Bloquear y reportar estudiantes (T-21 en el backend, T-22 en la app; RF-13 y RF-14). */

import { apiRequest } from "@/services/api";
import type { ReportReason } from "@/types/admin";
import type { Paginated } from "@/types/api";

/** Persona bloqueada, en la lista de Perfil → Bloqueados. */
export type BlockedUser = {
  user_id: number;
  name: string;
  university: string | null;
  photo_url: string | null;
  blocked_at: string;
};

/** Personas que bloqueó el estudiante, de la más reciente a la más antigua (50 por página). */
export function getBlockedUsers(page = 1) {
  return apiRequest<Paginated<BlockedUser>>(`/blocks?page=${page}`);
}

/** Desbloquea: vuelven a verse en Descubrir y, si tenían match, regresa el chat. */
export function unblockUser(userId: number) {
  return apiRequest<null>(`/blocks/${userId}`, { method: "DELETE" });
}

/** Bloquea a la persona: desaparece de Descubrir, de los matches y del chat de los dos. No se le avisa. */
export function blockUser(userId: number) {
  return apiRequest<{ data: { user_id: number; blocked_at: string } }>("/blocks", {
    method: "POST",
    body: { user_id: userId },
  });
}

export type ReportBody = {
  user_id: number;
  reason: ReportReason;
  /** Obligatoria con el motivo `otro`. */
  description?: string;
  /** Conversación como evidencia: tiene que ser un match entre las dos personas. */
  match_id?: number;
  /** Bloquear en el mismo paso. */
  block?: boolean;
};

/** Manda el reporte al equipo de moderación. Un segundo reporte mientras el primero sigue pendiente da 409. */
export function reportUser(body: ReportBody) {
  return apiRequest<{ message: string; data: { id: number; blocked: boolean } }>("/reports", {
    method: "POST",
    body,
  });
}
