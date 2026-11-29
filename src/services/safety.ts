/** Bloquear y reportar estudiantes (T-21 en el backend, T-22 en la app; RF-13 y RF-14). */

import { apiRequest } from "@/services/api";
import type { ReportReason } from "@/types/admin";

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
