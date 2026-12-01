import { SymbolView } from "expo-symbols";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { PasswordRules as Rules } from "@/constants/auth";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * Lista de reglas de la contraseña bajo el campo (H-01): cada una se marca en verde al cumplirse mientras
 * se escribe. Con `showErrors`, las que faltan se pintan en rojo (después de intentar enviar).
 */
export function PasswordRules({ password, showErrors }: { password: string; showErrors?: boolean }) {
  const theme = useTheme();

  return (
    <View style={styles.list} accessibilityLabel="Requisitos de la contraseña">
      {Rules.map((rule) => {
        const ok = rule.test(password);
        const color = ok ? theme.success : showErrors ? theme.danger : theme.textSecondary;
        return (
          <View
            key={rule.key}
            style={styles.row}
            accessible
            accessibilityLabel={`${rule.label}: ${ok ? "cumple" : "falta"}`}
          >
            <SymbolView
              name={
                ok
                  ? { ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }
                  : { ios: "circle", android: "radio_button_unchecked", web: "radio_button_unchecked" }
              }
              size={16}
              tintColor={color}
            />
            <ThemedText type="caption" style={{ color }}>
              {rule.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.one,
    marginTop: -Spacing.one,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
});
