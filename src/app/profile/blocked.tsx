import { useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StackHeader } from "@/components/layout/stack-header";
import { Avatar } from "@/components/matches/avatar";
import { ThemedText } from "@/components/themed-text";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MenuGroup } from "@/components/ui/menu-list";
import { showToast } from "@/components/ui/toast";
import { MaxFormWidth, Spacing } from "@/constants/theme";
import { loadMatches } from "@/hooks/use-matches";
import { useTheme } from "@/hooks/use-theme";
import { ApiError } from "@/services/api";
import { getBlockedUsers, unblockUser, type BlockedUser } from "@/services/safety";

/**
 * Perfil → Seguridad → Bloqueados (T-22, RF-13), como en WhatsApp: a quién bloqueó el estudiante y, al tocar a alguien,
 * desbloquearlo. Se bloquea desde la info del match (tocando el nombre en el chat).
 */
export default function BlockedScreen() {
  const theme = useTheme();
  const [blocked, setBlocked] = useState<BlockedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unblocking, setUnblocking] = useState<BlockedUser | null>(null);

  useFocusEffect(
    useCallback(() => {
      getBlockedUsers()
        .then((res) => {
          setBlocked(res.data);
          setError(null);
        })
        .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "No se pudo cargar la lista."));
    }, []),
  );

  return (
    <SafeAreaView edges={["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: theme.background }]}>
      <StackHeader title="Personas bloqueadas" fallback="/profile/security" />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {blocked === null && !error && <ActivityIndicator color={theme.accent} style={styles.loading} />}

          {error && blocked === null && (
            <EmptyState
              icon={{ ios: "wifi.exclamationmark", android: "wifi_off", web: "wifi_off" }}
              title="No se pudo cargar"
              message={error}
            />
          )}

          {blocked?.length === 0 && (
            <EmptyState
              icon={{ ios: "hand.raised", android: "block", web: "block" }}
              title="No has bloqueado a nadie"
              message="Para bloquear a alguien, abre su chat y toca su nombre."
            />
          )}

          {blocked && blocked.length > 0 && (
            <MenuGroup
              footer="Las personas bloqueadas no pueden escribirte ni llamarte, y no se ven en Descubrir ni en Cerca. Toca a alguien para desbloquearlo."
              withIcons={false}
            >
              {blocked.map((person) => (
                <Pressable
                  key={person.user_id}
                  onPress={() => setUnblocking(person)}
                  accessibilityRole="button"
                  accessibilityLabel={`${person.name}, bloqueado. Desbloquear`}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundSelected }]}
                >
                  <Avatar uri={person.photo_url} name={person.name} size={44} />
                  <View style={styles.flex}>
                    <ThemedText numberOfLines={1}>{person.name}</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                      {[person.university, `Bloqueado el ${blockedOn(person.blocked_at)}`].filter(Boolean).join(" · ")}
                    </ThemedText>
                  </View>
                  <SymbolView
                    name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }}
                    size={16}
                    tintColor={theme.textSecondary}
                  />
                </Pressable>
              ))}
            </MenuGroup>
          )}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={unblocking !== null}
        title={`¿Desbloquear a ${unblocking?.name.split(" ")[0] ?? ""}?`}
        description="Podrán volver a verse en Descubrir y en Cerca. Si tenían match, el chat regresa a los dos. No le avisamos."
        confirmLabel="Desbloquear"
        onClose={() => setUnblocking(null)}
        onConfirm={async () => {
          if (!unblocking) return;
          await unblockUser(unblocking.user_id);
          setBlocked((current) => current?.filter((item) => item.user_id !== unblocking.user_id) ?? null);
          showToast({ title: `Desbloqueaste a ${unblocking.name.split(" ")[0]}`, tone: "success" });
          setUnblocking(null);
          // Si tenían match, vuelve a aparecer en Chats.
          void loadMatches();
        }}
      />
    </SafeAreaView>
  );
}

function blockedOn(value: string) {
  return new Date(value).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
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
  },
  loading: {
    marginTop: Spacing.five,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
});
