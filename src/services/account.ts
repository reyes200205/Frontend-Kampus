/**
 * Aviso de privacidad, normas de comunidad y eliminación de la cuenta (T-23, RF-04 y RF-16).
 */

import { apiRequest } from "@/services/api";
import type { ApiResource, MessageResponse } from "@/types/api";
import type { User } from "@/types/auth";

/** Documentos que faltan por aceptar: cuentas creadas antes de que el registro los pidiera. */
export function pendingLegal(user: User | null) {
  return { privacy: user?.privacy_accepted_at == null, rules: user?.rules_accepted_at == null };
}

export function needsLegalAcceptance(user: User | null) {
  const pending = pendingLegal(user);
  return user?.role === "student" && (pending.privacy || pending.rules);
}

/** Guarda la aceptación de los documentos que se manden; devuelve el usuario con las fechas. */
export function acceptLegal(documents: { privacy?: true; rules?: true }) {
  return apiRequest<ApiResource<User>>("/legal/accept", { method: "POST", body: documents }).then((res) => res.data);
}

/**
 * Borra la cuenta y todos sus datos de inmediato; no se deshace. La API pide la contraseña (`422` en
 * `password` si no coincide) y rechaza las cuentas de staff con `403`.
 */
export function deleteAccount(password: string) {
  return apiRequest<MessageResponse>("/user", { method: "DELETE", body: { password } });
}
