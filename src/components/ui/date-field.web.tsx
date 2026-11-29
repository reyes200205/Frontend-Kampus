import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Calendar } from "@/components/ui/calendar";
import { Popover, usePopoverAnchor } from "@/components/ui/popover";
import { FontFamily, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

import { formatLongDate, fromIsoDate, toIsoDate, type DateFieldProps } from "./date-field.types";

export type { DateFieldProps } from "./date-field.types";

/**
 * Campo de fecha en web: muestra la fecha escrita ("28 de noviembre de 2026") y abre un calendario propio,
 * con los colores de la app, en lugar del `<input type="date">` del navegador. En iOS y Android se usa
 * el selector nativo (`date-field.tsx`).
 */
export function DateField({
  label,
  value,
  onChange,
  placeholder = "Elige una fecha",
  hint,
  error,
  minimumDate,
  maximumDate,
}: DateFieldProps) {
  const theme = useTheme();
  const { triggerRef, anchor, open: isOpen, show, hide } = usePopoverAnchor();
  const formatted = formatLongDate(value);

  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      {/* El botón que abre el calendario y el de borrar van lado a lado dentro de la caja: en web un
          <button> no puede ir dentro de otro. */}
      <View
        ref={triggerRef}
        style={[
          styles.field,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: error ? theme.danger : isOpen ? theme.accent : theme.border,
          },
        ]}
      >
        <Pressable
          onPress={show}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${formatted ?? placeholder}`}
          accessibilityHint={error ?? hint}
          accessibilityState={{ expanded: isOpen }}
          style={styles.trigger}
        >
          <SymbolView
            name={{ ios: "calendar", android: "calendar_month", web: "calendar_month" }}
            size={18}
            tintColor={isOpen ? theme.accent : theme.placeholder}
          />
          <ThemedText type="small" themeColor={formatted ? "text" : "placeholder"} style={styles.value}>
            {formatted ?? placeholder}
          </ThemedText>
        </Pressable>
        {formatted && (
          <Pressable
            onPress={() => onChange("")}
            hitSlop={(MinTouchSize - 18) / 2}
            accessibilityRole="button"
            accessibilityLabel={`Borrar ${label.toLowerCase()}`}
          >
            <SymbolView
              name={{ ios: "xmark.circle.fill", android: "cancel", web: "cancel" }}
              size={18}
              tintColor={theme.placeholder}
            />
          </Pressable>
        )}
      </View>

      <Popover
        anchor={anchor}
        onClose={hide}
        width={304}
        height={360}
        matchTriggerWidth={false}
        accessibilityLabel={label}
      >
        <Calendar
          value={fromIsoDate(value)}
          onChange={(date) => {
            onChange(toIsoDate(date));
            hide();
          }}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      </Popover>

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
  trigger: {
    flex: 1,
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  value: {
    flex: 1,
  },
});
