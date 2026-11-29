import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ActiveThemeMode, FontFamily, FontSize, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

import type { SelectFieldProps } from "./select-field.types";

export type { SelectFieldProps, SelectOption } from "./select-field.types";

/**
 * Selector compacto en web: el `<select>` del navegador (lista nativa, teclado y lectores de pantalla),
 * con la etiqueta a la izquierda. Para filtros que no caben como chips.
 */
export function SelectField<T extends string | number>({ label, options, value, onChange, style }: SelectFieldProps<T>) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <View style={[styles.container, style]}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <View
        style={[
          styles.field,
          { backgroundColor: theme.backgroundElement, borderColor: focused ? theme.accent : theme.border },
        ]}
      >
        <select
          aria-label={label}
          value={index}
          onChange={(e) => onChange(options[Number(e.target.value)].value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            height: "100%",
            minWidth: 0,
            paddingLeft: 12,
            paddingRight: 32,
            border: "none",
            outline: "none",
            background: "transparent",
            appearance: "none",
            cursor: "pointer",
            color: theme.text,
            fontFamily: FontFamily.medium,
            fontSize: FontSize.input,
            // Lista desplegable con el mismo modo (oscuro o claro) que la app.
            colorScheme: ActiveThemeMode,
          }}
        >
          {options.map((option, i) => (
            <option key={String(option.value)} value={i}>
              {option.label}
            </option>
          ))}
        </select>
        <View pointerEvents="none" style={styles.chevron}>
          <SymbolView
            name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
            size={18}
            tintColor={theme.textSecondary}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  label: {
    fontFamily: FontFamily.medium,
  },
  field: {
    height: MinTouchSize,
    minWidth: 140,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  chevron: {
    position: "absolute",
    right: 10,
  },
});
