import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ActiveThemeMode, FontFamily, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

import { formatTime, nextRoundHour, parseTime, toTimeValue, type TimeFieldProps } from "./time-field.types";

export type { TimeFieldProps } from "./time-field.types";

/**
 * Campo de hora con el selector nativo de `@expo/ui`: en Android abre el reloj de Material 3 y en iOS
 * muestra la rueda de hora debajo del campo. En web se usa `time-field.web.tsx`.
 */
export function TimeField({ label, value, onChange, placeholder = "Elige la hora", hint, error }: TimeFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const formatted = formatTime(value);
  const time = parseTime(value) ?? nextRoundHour();
  const pickerValue = new Date();
  pickerValue.setHours(time.hours, time.minutes, 0, 0);

  function handlePick(date: Date) {
    onChange(toTimeValue(date.getHours(), date.getMinutes()));
    // En Android el diálogo se cierra al confirmar; en iOS la rueda sigue abierta hasta "Listo".
    if (Platform.OS === "android") setOpen(false);
  }

  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatted ?? placeholder}`}
        accessibilityHint={error ?? hint}
        style={[
          styles.field,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: error ? theme.danger : open ? theme.accent : theme.border,
          },
        ]}
      >
        <SymbolView
          name={{ ios: "clock", android: "schedule", web: "schedule" }}
          size={18}
          tintColor={open ? theme.accent : theme.placeholder}
        />
        <ThemedText type="small" themeColor={formatted ? "text" : "placeholder"} style={styles.value}>
          {formatted ?? placeholder}
        </ThemedText>
      </Pressable>

      {open && Platform.OS === "android" && (
        <DateTimePicker
          value={pickerValue}
          mode="time"
          onValueChange={(_, date) => handlePick(date)}
          onDismiss={() => setOpen(false)}
          accentColor={theme.accent}
          themeVariant={ActiveThemeMode}
          positiveButton={{ label: "Aceptar" }}
          negativeButton={{ label: "Cancelar" }}
        />
      )}

      {open && Platform.OS === "ios" && (
        <View style={[styles.inline, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <DateTimePicker
            value={pickerValue}
            mode="time"
            display="spinner"
            onValueChange={(_, date) => handlePick(date)}
            accentColor={theme.accent}
            themeVariant={ActiveThemeMode}
            locale="es_MX"
          />
          <Button title="Listo" variant="ghost" onPress={() => setOpen(false)} />
        </View>
      )}

      {(error || hint) && (
        <ThemedText type="caption" themeColor={error ? "danger" : "textSecondary"}>
          {error ?? hint}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  label: {
    fontFamily: FontFamily.medium,
  },
  field: {
    height: MinTouchSize + 6,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderRadius: Radius.medium,
    borderWidth: 1,
    gap: 10,
  },
  value: {
    flex: 1,
  },
  inline: {
    borderRadius: Radius.medium,
    borderWidth: 1,
    padding: Spacing.two,
  },
});
