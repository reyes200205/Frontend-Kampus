import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackHeader } from "@/components/layout/stack-header";
import { PasswordDialog } from "@/components/security/password-dialog";
import { RecoveryCodes } from "@/components/security/recovery-codes";
import { TwoFactorSetup } from "@/components/security/two-factor-setup";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { MenuGroup, MenuRow } from "@/components/ui/menu-list";
import { showToast } from "@/components/ui/toast";
import { MaxFormWidth, Spacing } from "@/constants/theme";
import { endSession } from "@/hooks/end-session";
import { useTheme } from "@/hooks/use-theme";
import { deleteAccount } from "@/services/account";
import { ApiError } from "@/services/api";
import { getBlockedUsers } from "@/services/safety";
import {
  disableTwoFactor,
  getTwoFactorStatus,
  getSessions,
  regenerateRecoveryCodes,
  startTwoFactor,
} from "@/services/security";
import type { TwoFactorSetup as Setup, TwoFactorStatus } from "@/types/security";

/** Qué se ve debajo del encabezado: el estado, el QR para activar o los códigos recién generados. */
type View_ =
  | { kind: "status" }
  | { kind: "setup"; setup: Setup }
  | { kind: "codes"; codes: string[] };

/** Acción que espera la contraseña actual en el diálogo. */
type PasswordAction = "enable" | "disable" | "regenerate" | "delete";

const PasswordCopy: Record<PasswordAction, { title: string; description: string; confirm: string }> = {
  enable: {
    title: "Activar verificación en dos pasos",
    description: "Confirma tu contraseña para empezar. Después vas a escanear un código QR con tu app de autenticación.",
    confirm: "Continuar",
  },
  disable: {
    title: "Desactivar verificación en dos pasos",
    description: "Tu cuenta volverá a pedir solo la contraseña al iniciar sesión. Tus códigos de respaldo dejarán de servir.",
    confirm: "Desactivar",
  },
  regenerate: {
    title: "Generar códigos nuevos",
    description: "Los códigos de respaldo que tienes ahora dejarán de servir.",
    confirm: "Generar",
  },
  // Eliminar la cuenta (T-23, RF-16): la API pide la contraseña y borra todo de inmediato.
  delete: {
    title: "¿Eliminar tu cuenta?",
    description:
      "Se borran tu perfil, tus fotos, tus matches con sus chats y tu lugar en los grupos. No se puede deshacer. Escribe tu contraseña para confirmar.",
    confirm: "Eliminar cuenta",
  },
};

/**
 * Seguridad (Perfil → Seguridad): la verificación en dos pasos con una app de autenticación (T-50, API de
 * T-47), las personas bloqueadas (T-22), las sesiones activas (T-46) y eliminar la cuenta (T-23).
 */
export default function SecurityScreen() {
  const theme = useTheme();
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<View_>({ kind: "status" });
  // La acción se conserva al cerrar para que el texto del diálogo no cambie mientras desaparece.
  const [action, setAction] = useState<PasswordAction>("enable");
  const [askingPassword, setAskingPassword] = useState(false);
  // Cuántas personas bloqueó, para "Bloqueados · 1 persona"; sin dato, la fila no muestra número.
  const [blockedCount, setBlockedCount] = useState<number | null>(null);
  // En cuántos dispositivos está abierta la cuenta, para "Sesiones activas · 2 dispositivos".
  const [sessionCount, setSessionCount] = useState<number | null>(null);

  // Al volver de Bloqueados o de Sesiones activas, los números se actualizan.
  useFocusEffect(
    useCallback(() => {
      getBlockedUsers()
        .then((res) => setBlockedCount(res.meta.total))
        .catch(() => setBlockedCount(null));
      getSessions()
        .then((sessions) => setSessionCount(sessions.length))
        .catch(() => setSessionCount(null));
    }, []),
  );

  function askPassword(next: PasswordAction) {
    setAction(next);
    setAskingPassword(true);
  }

  // El estado solo se actualiza cuando responde la API (al abrir, al reintentar y después de cada cambio).
  const load = useCallback(
    () =>
      getTwoFactorStatus()
        .then((next) => {
          setStatus(next);
          setLoadError(null);
        })
        .catch((e: unknown) => {
          setLoadError(e instanceof ApiError ? e.message : "No se pudo cargar la configuración de seguridad.");
        }),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function handlePassword(password: string) {
    if (action === "delete") {
      const { message } = await deleteAccount(password);
      setAskingPassword(false);
      // El backend ya cerró todas sus sesiones; aquí solo se limpia lo local.
      await endSession();
      router.replace("/auth/login");
      showToast({ title: "Cuenta eliminada", message });
      return;
    }
    if (action === "enable") {
      const setup = await startTwoFactor(password);
      setView({ kind: "setup", setup });
    } else if (action === "disable") {
      await disableTwoFactor(password);
      showToast({ title: "Verificación en dos pasos desactivada", tone: "success" });
      await load();
    } else {
      setView({ kind: "codes", codes: await regenerateRecoveryCodes(password) });
    }
    setAskingPassword(false);
  }

  function backToStatus() {
    setView({ kind: "status" });
    load();
  }

  function renderTwoFactor() {
    if (view.kind === "setup") {
      return (
        <TwoFactorSetup
          setup={view.setup}
          onConfirmed={(codes) => {
            showToast({ title: "Verificación en dos pasos activada", tone: "success" });
            setView({ kind: "codes", codes });
          }}
          // El secreto queda pendiente en el backend; al volver a activar se genera uno nuevo.
          onCancel={backToStatus}
        />
      );
    }

    if (view.kind === "codes") return <RecoveryCodes codes={view.codes} onDone={backToStatus} />;

    if (loadError) {
      return (
        <View style={styles.center}>
          <ThemedText type="small" themeColor="danger" style={styles.centerText}>
            {loadError}
          </ThemedText>
          <Button title="Reintentar" variant="secondary" size="small" onPress={load} />
        </View>
      );
    }

    if (!status) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accent} />
        </View>
      );
    }

    return status.enabled ? (
      <MenuGroup title="Verificación en dos pasos">
        <MenuRow
          icon={{ ios: "key", android: "key", web: "key" }}
          label="Códigos de respaldo"
          value={
            status.recovery_codes_left === 1
              ? "Te queda 1 código"
              : `Te quedan ${status.recovery_codes_left} códigos`
          }
          onPress={() => askPassword("regenerate")}
        />
        <MenuRow
          icon={{ ios: "lock.slash", android: "lock_open", web: "lock_open" }}
          label="Desactivar verificación en dos pasos"
          destructive
          onPress={() => askPassword("disable")}
        />
      </MenuGroup>
    ) : (
      <MenuGroup title="Verificación en dos pasos">
        <MenuRow
          icon={{ ios: "lock.shield", android: "shield", web: "shield" }}
          label="Activar verificación en dos pasos"
          value={status.pending_confirmation ? "No terminaste de activarla" : "Desactivada"}
          onPress={() => askPassword("enable")}
        />
      </MenuGroup>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: theme.background }]}>
      <StackHeader title="Seguridad" fallback="/profile" />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          {renderTwoFactor()}

          {/* Bloquear, reportar y eliminar la cuenta no dependen de la verificación en dos pasos. */}
          {view.kind === "status" && (
            <>
              {/* "Bloqueos" y no "Privacidad", para no confundirse con Privacidad y normas (H-07). */}
              <MenuGroup title="Bloqueos">
                <MenuRow
                  icon={{ ios: "hand.raised", android: "block", web: "block" }}
                  label="Personas bloqueadas"
                  value={
                    blockedCount === null
                      ? undefined
                      : blockedCount === 0
                        ? "Nadie"
                        : `${blockedCount} ${blockedCount === 1 ? "persona" : "personas"}`
                  }
                  onPress={() => router.push("/profile/blocked")}
                />
              </MenuGroup>

              <MenuGroup title="Cuenta">
                <MenuRow
                  icon={{ ios: "laptopcomputer.and.iphone", android: "devices", web: "devices" }}
                  label="Sesiones activas"
                  value={
                    sessionCount === null
                      ? undefined
                      : `${sessionCount} ${sessionCount === 1 ? "dispositivo" : "dispositivos"}`
                  }
                  onPress={() => router.push("/profile/sessions")}
                />
                <MenuRow
                  icon={{ ios: "trash", android: "delete", web: "delete" }}
                  label="Eliminar cuenta"
                  destructive
                  onPress={() => askPassword("delete")}
                />
              </MenuGroup>
            </>
          )}
        </View>
      </ScrollView>

      <PasswordDialog
        visible={askingPassword}
        title={PasswordCopy[action].title}
        description={PasswordCopy[action].description}
        confirmLabel={PasswordCopy[action].confirm}
        onClose={() => setAskingPassword(false)}
        onSubmit={handlePassword}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  inner: {
    width: "100%",
    maxWidth: MaxFormWidth,
    alignSelf: "center",
    gap: Spacing.four,
  },
  center: {
    alignItems: "center",
    gap: Spacing.three,
    paddingVertical: Spacing.five,
  },
  centerText: {
    textAlign: "center",
  },
});
