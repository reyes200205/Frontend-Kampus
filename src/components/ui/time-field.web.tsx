import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Popover, usePopoverAnchor } from "@/components/ui/popover";
import { FontFamily, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

import { formatTime, nextRoundHour, parseTime, toTimeValue, type TimeFieldProps } from "./time-field.types";

export type { TimeFieldProps } from "./time-field.types";

const ItemHeight = 40;
const VisibleItems = 5;
const Hours12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const Minutes = Array.from({ length: 12 }, (_, i) => i * 5);

/**
 * Campo de hora en web: muestra la hora como se dice ("6:30 p. m.") y abre un panel con columnas de hora,
 * minutos y a. m. / p. m. Se elige con clics, sin escribir. En iOS y Android se usa el selector nativo
 * (`time-field.tsx`).
 */
export function TimeField({ label, value, onChange, placeholder = "Elige la hora", hint, error }: TimeFieldProps) {
  const theme = useTheme();
  const { triggerRef, anchor, open: isOpen, show, hide } = usePopoverAnchor();
  const formatted = formatTime(value);
  const [draft, setDraft] = useState(() => parseTime(value) ?? nextRoundHour());

  function open() {
    setDraft(parseTime(value) ?? nextRoundHour());
    show();
  }

  const isPm = draft.hours >= 12;
  const hour12 = draft.hours % 12 === 0 ? 12 : draft.hours % 12;
  const to24 = (hour: number, pm: boolean) => (hour % 12) + (pm ? 12 : 0);
  // Una hora guardada con minutos fuera de los múltiplos de 5 (p. ej. 18:17) también se puede ver.
  const minutes = Minutes.includes(draft.minutes) ? Minutes : [...Minutes, draft.minutes].sort((a, b) => a - b);

  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        ref={triggerRef}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatted ?? placeholder}`}
        accessibilityHint={error ?? hint}
        accessibilityState={{ expanded: isOpen }}
        style={[
          styles.field,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: error ? theme.danger : isOpen ? theme.accent : theme.border,
          },
        ]}
      >
        <SymbolView
          name={{ ios: "clock", android: "schedule", web: "schedule" }}
          size={18}
          tintColor={isOpen ? theme.accent : theme.placeholder}
        />
        <ThemedText type="small" themeColor={formatted ? "text" : "placeholder"} style={styles.value}>
          {formatted ?? placeholder}
        </ThemedText>
      </Pressable>

      <Popover
        anchor={anchor}
        onClose={hide}
        width={280}
        height={ItemHeight * VisibleItems + 120}
        matchTriggerWidth={false}
        accessibilityLabel={label}
      >
        <View style={styles.panel}>
          <View style={styles.columns}>
            <Column
              title="Hora"
              items={Hours12.map((hour) => ({ key: hour, label: String(hour) }))}
              selected={hour12}
              onSelect={(hour) => setDraft({ ...draft, hours: to24(hour, isPm) })}
            />
            <Column
              title="Min"
              items={minutes.map((minute) => ({ key: minute, label: String(minute).padStart(2, "0") }))}
              selected={draft.minutes}
              onSelect={(minute) => setDraft({ ...draft, minutes: minute })}
            />
            <Column
              title=""
              items={[
                { key: 0, label: "a. m." },
                { key: 1, label: "p. m." },
              ]}
              selected={isPm ? 1 : 0}
              onSelect={(period) => setDraft({ ...draft, hours: to24(hour12, period === 1) })}
            />
          </View>
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {formatTime(toTimeValue(draft.hours, draft.minutes))}
            </ThemedText>
            <Button
              title="Listo"
              size="small"
              onPress={() => {
                onChange(toTimeValue(draft.hours, draft.minutes));
                hide();
              }}
            />
          </View>
        </View>
      </Popover>

      {(error || hint) && (
        <ThemedText type="caption" themeColor={error ? "danger" : "textSecondary"}>
          {error ?? hint}
        </ThemedText>
      )}
    </View>
  );
}

type ColumnProps = {
  title: string;
  items: { key: number; label: string }[];
  selected: number;
  onSelect: (key: number) => void;
};

/** Columna desplazable; al abrir, la opción elegida queda a la vista. */
function Column({ title, items, selected, onSelect }: ColumnProps) {
  const theme = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const selectedIndex = items.findIndex((item) => item.key === selected);

  useEffect(() => {
    // Solo al montar: si se moviera con cada clic, la lista saltaría bajo el mouse.
    scroll.current?.scrollTo({ y: Math.max(0, (selectedIndex - 2) * ItemHeight), animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.column}>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.columnTitle}>
        {title || " "}
      </ThemedText>
      <ScrollView ref={scroll} style={styles.list} showsVerticalScrollIndicator={false}>
        {items.map((item) => {
          const isSelected = item.key === selected;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelect(item.key)}
              accessibilityRole="button"
              accessibilityLabel={`${title} ${item.label}`.trim()}
              accessibilityState={{ selected: isSelected }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.item,
                (pressed || hovered) && !isSelected && { backgroundColor: theme.backgroundSelected },
                isSelected && { backgroundColor: theme.accent },
              ]}
            >
              <ThemedText
                type="small"
                style={isSelected && { color: theme.onAccent, fontFamily: FontFamily.semibold }}
              >
                {item.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>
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
  panel: {
    padding: Spacing.two,
    gap: Spacing.two,
  },
  columns: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  column: {
    flex: 1,
    gap: Spacing.one,
  },
  columnTitle: {
    textAlign: "center",
  },
  list: {
    height: ItemHeight * VisibleItems,
  },
  item: {
    height: ItemHeight,
    borderRadius: Radius.small,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.two,
  },
});
