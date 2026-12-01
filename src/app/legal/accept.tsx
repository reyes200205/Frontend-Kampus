import { Redirect, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MaxFormWidth, Spacing } from "@/constants/theme";
import { endSession } from "@/hooks/end-session";
import { updateSessionUser, useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { acceptLegal, needsLegalAcceptance, pendingLegal } from "@/services/account";
import { ApiError } from "@/services/api";

/**
 * Aceptar el aviso de privacidad y las normas de comunidad (T-23, RF-04). Lo ven las cuentas creadas antes
 * de que el registro los pidiera, o si algún día cambian: sin aceptarlos no se entra a la app.
 */
export default function AcceptLegalScreen() {
  const theme = useTheme();
  const { isSignedIn, user } = useSession();
  const pending = pendingLegal(user);
  const [privacy, setPrivacy] = useState(false);
  const [rules, setRules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isSignedIn) return <Redirect href="/auth/login" />;
  if (!needsLegalAcceptance(user)) return <Redirect href="/" />;

  async function handleAccept() {
    if ((pending.privacy && !privacy) || (pending.rules && !rules)) {
      setError(
        pending.privacy && pending.rules
          ? "Acepta el aviso de privacidad y las normas de comunidad para continuar."
          : pending.privacy
            ? "Acepta el aviso de privacidad para continuar."
            : "Acepta las normas de comunidad para continuar.",
      );
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const updated = await acceptLegal({
        ...(pending.privacy && { privacy: true as const }),
        ...(pending.rules && { rules: true as const }),
      });
      updateSessionUser({
        privacy_accepted_at: updated.privacy_accepted_at,
        rules_accepted_at: updated.rules_accepted_at,
      });
      router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Ocurrió un error inesperado.");
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await endSession({ revoke: true });
    router.replace("/auth/login");
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
            <SymbolView
              name={{ ios: "doc.text", android: "description", web: "description" }}
              size={32}
              tintColor={theme.accent}
            />
          </View>
          <ThemedText type="subtitle" style={styles.center}>
            Antes de seguir
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            Para usar Kampus necesitamos que leas y aceptes cómo cuidamos tus datos y las normas para que todos se
            sientan seguros.
          </ThemedText>

          <View style={styles.checks}>
            {pending.privacy && (
              <Checkbox
                label="Acepto el"
                link={{ text: "Aviso de privacidad", href: "/legal/privacy" }}
                value={privacy}
                onValueChange={setPrivacy}
              />
            )}
            {pending.rules && (
              <Checkbox
                label="Acepto las"
                link={{ text: "Normas de comunidad", href: "/legal/guidelines" }}
                value={rules}
                onValueChange={setRules}
              />
            )}
            {error && (
              <ThemedText type="caption" themeColor="danger">
                {error}
              </ThemedText>
            )}
          </View>

          <Button title="Aceptar y continuar" onPress={handleAccept} loading={busy} style={styles.stretch} />
          <Button
            title="Cerrar sesión"
            variant="ghost"
            onPress={handleSignOut}
            disabled={busy}
            style={styles.stretch}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
  },
  inner: {
    width: "100%",
    maxWidth: MaxFormWidth,
    alignSelf: "center",
    alignItems: "center",
    gap: Spacing.three,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    textAlign: "center",
  },
  checks: {
    alignSelf: "stretch",
    gap: Spacing.three,
    marginVertical: Spacing.two,
  },
  stretch: {
    alignSelf: "stretch",
  },
});
