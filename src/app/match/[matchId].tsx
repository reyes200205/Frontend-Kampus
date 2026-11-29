import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ImageViewer } from "@/components/chat/image-viewer";
import { GroupAvatar } from "@/components/groups/group-avatar";
import { StackHeader } from "@/components/layout/stack-header";
import { Avatar } from "@/components/matches/avatar";
import { ReportDialog } from "@/components/safety/report-dialog";
import { ThemedText } from "@/components/themed-text";
import { Chip } from "@/components/ui/chip";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MenuGroup, MenuRow } from "@/components/ui/menu-list";
import { showToast } from "@/components/ui/toast";
import { MaxFormWidth, Radius, Spacing } from "@/constants/theme";
import { removeMatch } from "@/hooks/use-matches";
import { useTheme } from "@/hooks/use-theme";
import { ApiError } from "@/services/api";
import { getMatchProfile } from "@/services/matches";
import { blockUser } from "@/services/safety";
import type { MatchProfile } from "@/types/match-profile";

/**
 * Info del match (T-22), como la "Info. del contacto" de WhatsApp: se abre tocando el nombre en el chat.
 * Muestra el perfil actual de la otra persona (sus fotos pudieron cambiar desde el match), los intereses y
 * grupos en común y, abajo, Bloquear y Reportar.
 */
export default function MatchInfoScreen() {
  const theme = useTheme();
  const { matchId: rawId } = useLocalSearchParams<{ matchId: string }>();
  const matchId = Number(rawId);
  const [match, setMatch] = useState<MatchProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ uri: string; key: string } | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    getMatchProfile(matchId)
      .then(setMatch)
      .catch((e: unknown) =>
        setError(
          e instanceof ApiError && e.status === 404
            ? "Este perfil ya no está disponible."
            : e instanceof ApiError
              ? e.message
              : "No se pudo cargar el perfil.",
        ),
      );
  }, [matchId]);

  /** Después de bloquear: el match desaparece de Chats y se regresa ahí. */
  function leaveAfterBlock(message: string) {
    removeMatch(matchId);
    showToast({ title: message, tone: "success" });
    router.dismissTo("/chats");
  }

  const fallback = { pathname: "/chat/[matchId]" as const, params: { matchId: String(matchId) } };

  if (!match) {
    return (
      <SafeAreaView edges={["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: theme.background }]}>
        <StackHeader title="Info. del match" fallback={fallback} />
        <View style={styles.center}>
          {error ? (
            <EmptyState
              icon={{ ios: "person.crop.circle.badge.exclamationmark", android: "person_off", web: "person_off" }}
              title={error}
              message="Puede que haya cerrado su cuenta o que alguno de los dos haya bloqueado al otro."
              action={{ title: "Volver a Chats", onPress: () => router.dismissTo("/chats") }}
            />
          ) : (
            <ActivityIndicator color={theme.accent} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const { user } = match;
  const firstName = user.name.split(" ")[0];
  const photos = [...user.photos].sort((a, b) => a.position - b.position);
  const sharedInterests = user.interests.filter((interest) => interest.shared).length;
  const summary = [user.university?.short_name, user.age ? `${user.age} años` : null].filter(Boolean).join(" · ");
  const matchedOn = match.matched_at
    ? new Date(match.matched_at).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <SafeAreaView edges={["top", "left", "right", "bottom"]} style={[styles.flex, { backgroundColor: theme.background }]}>
      <StackHeader title="Info. del match" fallback={fallback} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {/* Foto, nombre y acciones rápidas, como en WhatsApp. */}
          <View style={styles.hero}>
            <Pressable
              onPress={() => photos[0] && setViewing({ uri: photos[0].temporary_url, key: `photo-${photos[0].id}` })}
              disabled={!photos[0]}
              accessibilityRole="imagebutton"
              accessibilityLabel={`Ver la foto de ${firstName}`}
            >
              <Avatar uri={photos[0]?.temporary_url ?? null} name={user.name} size={120} ring />
            </Pressable>
            <ThemedText type="title" style={styles.centerText}>
              {user.name}
            </ThemedText>
            {summary !== "" && (
              <ThemedText themeColor="textSecondary" style={styles.centerText}>
                {summary}
              </ThemedText>
            )}
          </View>

          <View style={styles.actions}>
            <QuickAction
              icon={{ ios: "message", android: "chat", web: "chat" }}
              label="Mensaje"
              onPress={() => router.back()}
            />
            <QuickAction
              icon={{ ios: "phone", android: "call", web: "call" }}
              label="Llamar"
              onPress={() => router.push({ pathname: "/call/[matchId]", params: { matchId: String(matchId), type: "audio" } })}
            />
            <QuickAction
              icon={{ ios: "video", android: "videocam", web: "videocam" }}
              label="Video"
              onPress={() => router.push({ pathname: "/call/[matchId]", params: { matchId: String(matchId), type: "video" } })}
            />
          </View>

          {photos.length > 0 && (
            <Section title={`Fotos · ${photos.length}`}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
                {photos.map((photo) => (
                  <Pressable
                    key={photo.id}
                    onPress={() => setViewing({ uri: photo.temporary_url, key: `photo-${photo.id}` })}
                    accessibilityRole="imagebutton"
                    accessibilityLabel={`Ver foto ${photo.position + 1} de ${firstName}`}
                  >
                    <Image
                      source={{ uri: photo.temporary_url, cacheKey: `photo-${photo.id}` }}
                      style={[styles.photo, { backgroundColor: theme.backgroundSelected }]}
                      contentFit="cover"
                    />
                  </Pressable>
                ))}
              </ScrollView>
            </Section>
          )}

          <Section>
            <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              {user.bio ? <ThemedText>{user.bio}</ThemedText> : null}
              <Detail label="Carrera" value={user.career} />
              <Detail label="Semestre" value={user.semester ? `${user.semester}° semestre` : null} />
              <Detail label="Universidad" value={user.university?.name ?? null} />
              <Detail label="Hicieron match" value={matchedOn} />
            </View>
          </Section>

          {user.interests.length > 0 && (
            <Section
              title="Intereses"
              caption={sharedInterests > 0 ? `Resaltados, los ${sharedInterests} que tienen en común.` : undefined}
            >
              <View style={styles.chips}>
                {user.interests.map((interest) => (
                  <Chip key={interest.id} label={interest.name} selected={interest.shared} />
                ))}
              </View>
            </Section>
          )}

          {match.shared_groups.length > 0 && (
            <MenuGroup title={`${match.shared_groups.length} ${match.shared_groups.length === 1 ? "grupo" : "grupos"} en común`} withIcons={false}>
              {match.shared_groups.map((group) => (
                <MenuRow
                  key={group.id}
                  label={group.name}
                  value={group.is_official ? "Oficial" : undefined}
                  trailing={<GroupAvatar group={group} size={32} />}
                  onPress={() => router.push({ pathname: "/groups/[groupId]", params: { groupId: String(group.id) } })}
                />
              ))}
            </MenuGroup>
          )}

          <MenuGroup footer="No le avisamos. Bloquear quita el match y el chat a los dos.">
            <MenuRow
              icon={{ ios: "hand.raised", android: "block", web: "block" }}
              label={`Bloquear a ${firstName}`}
              onPress={() => setConfirmBlock(true)}
              destructive
            />
            <MenuRow
              icon={{ ios: "hand.thumbsdown", android: "flag", web: "flag" }}
              label={`Reportar a ${firstName}`}
              onPress={() => setReporting(true)}
              destructive
            />
          </MenuGroup>
        </View>
      </ScrollView>

      <ImageViewer uri={viewing?.uri ?? null} cacheKey={viewing?.key} onClose={() => setViewing(null)} />

      <ConfirmDialog
        visible={confirmBlock}
        title={`¿Bloquear a ${firstName}?`}
        description="Ya no podrán escribirse ni llamarse y no se verán en Descubrir ni en Cerca. El match y el chat desaparecen para los dos. No le avisamos."
        confirmLabel="Bloquear"
        onClose={() => setConfirmBlock(false)}
        onConfirm={async () => {
          await blockUser(user.id);
          setConfirmBlock(false);
          leaveAfterBlock(`Bloqueaste a ${firstName}`);
        }}
      />

      <ReportDialog
        visible={reporting}
        user={{ id: user.id, name: user.name }}
        matchId={matchId}
        onClose={() => setReporting(false)}
        onReported={({ blocked, message }) => {
          setReporting(false);
          if (blocked) leaveAfterBlock(`Reportaste y bloqueaste a ${firstName}`);
          else showToast({ title: "Reporte enviado", message, tone: "success" });
        }}
      />
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, onPress }: { icon: SymbolViewProps["name"]; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement, borderColor: theme.border },
      ]}
    >
      <SymbolView name={icon} size={22} tintColor={theme.accent} />
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

function Section({ title, caption, children }: { title?: string; caption?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title && <ThemedText type="smallBold">{title}</ThemedText>}
      {children}
      {caption && (
        <ThemedText type="caption" themeColor="textSecondary">
          {caption}
        </ThemedText>
      )}
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.detail}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
  centerText: {
    textAlign: "center",
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
  },
  inner: {
    width: "100%",
    maxWidth: MaxFormWidth,
    alignSelf: "center",
    gap: Spacing.four,
  },
  hero: {
    alignItems: "center",
    gap: Spacing.two,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  action: {
    flex: 1,
    alignItems: "center",
    gap: Spacing.one,
    paddingVertical: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  section: {
    gap: Spacing.two,
  },
  photos: {
    gap: Spacing.two,
  },
  photo: {
    width: 96,
    height: 128,
    borderRadius: Radius.medium,
  },
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
    borderWidth: 1,
  },
  detail: {
    gap: Spacing.half,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
  },
});
