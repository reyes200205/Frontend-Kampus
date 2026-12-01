import { useFocusEffect } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackHeader } from "@/components/layout/stack-header";
import { ThemedText } from "@/components/themed-text";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MenuGroup, MenuRow } from "@/components/ui/menu-list";
import { showToast } from "@/components/ui/toast";
import { MaxFormWidth, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { ApiError } from "@/services/api";
import { closeOtherSessions, closeSession, getSessions } from "@/services/security";
import type { Session } from "@/types/security";

/** Lo que se va a cerrar, mientras se confirma. */
type Closing = { kind: "one"; session: Session } | { kind: "others" };

/**
 * Sesiones activas (Perfil → Seguridad → Sesiones activas, T-46), como "Dispositivos vinculados" de
 * WhatsApp: en qué dispositivos está abierta la cuenta, cerrar uno o cerrar todos los demás.
 */
export default function SessionsScreen() {
  const theme = useTheme();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState<Closing | null>(null);

  const load = useCallback(() => {
    getSessions()
      .then((next) => {
        setSessions(next);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "No se pudieron cargar tus sesiones."));
  }, []);

  useFocusEffect(load);

  const current = sessions?.find((session) => session.current) ?? null;
  const others = sessions?.filter((session) => !session.current) ?? [];

  async function confirmClose() {
    if (!closing) return;
    if (closing.kind === "one") {
      await closeSession(closing.session.id);
      setSessions((list) => list?.filter((item) => item.id !== closing.session.id) ?? null);
      showToast({ title: `Cerraste la sesión de ${closing.session.device}`, tone: "success" });
    } else {
      const { closed } = await closeOtherSessions();
      setSessions((list) => list?.filter((item) => item.current) ?? null);
      showToast({
        title: closed === 1 ? "Cerraste 1 sesión" : `Cerraste ${closed} sesiones`,
        tone: "success",
      });
    }
    setClosing(null);
  }

  function renderContent() {
    if (error && !sessions) {
      return (
        <EmptyState
          icon={{ ios: "wifi.exclamationmark", android: "wifi_off", web: "wifi_off" }}
          title="No se pudo cargar"
          message={error}
          action={{ title: "Reintentar", onPress: load }}
        />
      );
    }

    if (!sessions) return <ActivityIndicator color={theme.accent} style={styles.loading} />;

    return (
      <>
        {current && (
          <MenuGroup title="Este dispositivo">
            <SessionRow session={current} />
          </MenuGroup>
        )}

        <MenuGroup title="Otros dispositivos">
          {others.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.none}>
              Tu cuenta no está abierta en ningún otro dispositivo.
            </ThemedText>
          ) : (
            others.map((session) => (
              <SessionRow key={session.id} session={session} onPress={() => setClosing({ kind: "one", session })} />
            ))
          )}
        </MenuGroup>

        {others.length > 0 && (
          <MenuGroup>
            <MenuRow
              icon={{ ios: "rectangle.portrait.and.arrow.right", android: "logout", web: "logout" }}
              label="Cerrar las demás sesiones"
              destructive
              onPress={() => setClosing({ kind: "others" })}
            />
          </MenuGroup>
        )}
      </>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: theme.background }]}>
      <StackHeader title="Sesiones activas" fallback="/profile/security" />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>{renderContent()}</View>
      </ScrollView>

      <ConfirmDialog
        visible={closing !== null}
        title={closing?.kind === "others" ? "¿Cerrar las demás sesiones?" : "¿Cerrar esta sesión?"}
        description={
          closing?.kind === "one"
            ? `${closing.session.device} tendrá que volver a iniciar sesión.`
            : "Todos los demás dispositivos tendrán que volver a iniciar sesión. Este se queda abierto."
        }
        confirmLabel="Cerrar sesión"
        onClose={() => setClosing(null)}
        onConfirm={confirmClose}
      />
    </SafeAreaView>
  );
}

/** Fila de una sesión: ícono del dispositivo, su nombre y cuándo se usó por última vez. */
function SessionRow({ session, onPress }: { session: Session; onPress?: () => void }) {
  const theme = useTheme();
  const activity = session.current ? "Activa ahora" : `Última actividad: ${lastSeen(session.last_used_at ?? session.created_at)}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${session.device}. ${activity}${onPress ? ". Cerrar sesión" : ""}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundSelected }]}
    >
      <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
        <SymbolView name={deviceIcon(session)} size={22} tintColor={theme.text} />
      </View>
      <View style={styles.flex}>
        <ThemedText numberOfLines={1}>{session.device}</ThemedText>
        <ThemedText type="caption" themeColor={session.current ? "accentText" : "textSecondary"} numberOfLines={1}>
          {activity}
        </ThemedText>
      </View>
      {onPress && (
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }}
          size={16}
          tintColor={theme.textSecondary}
        />
      )}
    </Pressable>
  );
}

function deviceIcon(session: Session): SymbolViewProps["name"] {
  const mobile = /Android|iOS|iPadOS|App de Kampus/.test(session.device) || session.name === "ios" || session.name === "android";
  return mobile
    ? { ios: "iphone", android: "smartphone", web: "smartphone" }
    : { ios: "laptopcomputer", android: "computer", web: "computer" };
}

/** "hoy a las 14:05", "ayer a las 9:30" o "12 nov 2026". */
function lastSeen(value: string | null) {
  if (!value) return "sin datos";
  const date = new Date(value);
  const time = date.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const days = Math.round(
    (new Date(today.toDateString()).getTime() - new Date(date.toDateString()).getTime()) / 86_400_000,
  );
  if (days <= 0) return `hoy a las ${time}`;
  if (days === 1) return `ayer a las ${time}`;
  return date.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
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
  loading: {
    marginTop: Spacing.five,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 4,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  none: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
});
