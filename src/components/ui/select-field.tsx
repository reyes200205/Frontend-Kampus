import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ActionSheet } from "@/components/ui/action-sheet";
import { FontFamily, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

import { selectedLabel, type SelectFieldProps } from "./select-field.types";

export type { SelectFieldProps, SelectOption } from "./select-field.types";

/**
 * Selector compacto en iOS y Android: muestra la opción elegida y abre una hoja con la lista.
 * En web se usa el `<select>` del navegador (`select-field.web.tsx`).
 */
export function SelectField<T extends string | number>({ label, options, value, onChange, style }: SelectFieldProps<T>) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.container, style]}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedLabel(options, value)}`}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}
      >
        <ThemedText type="small" style={styles.value} numberOfLines={1}>
          {selectedLabel(options, value)}
        </ThemedText>
        <SymbolView
          name={{ ios: "chevron.down", android: "expand_more", web: "expand_more" }}
          size={18}
          tintColor={theme.textSecondary}
        />
      </Pressable>

      <ActionSheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundSelected }]}
            >
              <ThemedText style={[styles.optionLabel, selected && styles.optionSelected]}>{option.label}</ThemedText>
              {selected && (
                <SymbolView
                  name={{ ios: "checkmark", android: "check", web: "check" }}
                  size={18}
                  tintColor={theme.accent}
                />
              )}
            </Pressable>
          );
        })}
      </ActionSheet>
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
    justifyContent: "space-between",
    gap: Spacing.two,
    paddingLeft: Spacing.three - 4,
    paddingRight: 10,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  value: {
    flexShrink: 1,
    fontFamily: FontFamily.medium,
  },
  option: {
    minHeight: MinTouchSize + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
  },
  optionLabel: {
    fontSize: 16,
  },
  optionSelected: {
    fontFamily: FontFamily.semibold,
  },
});
