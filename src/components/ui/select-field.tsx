import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Popover, usePopoverAnchor } from "@/components/ui/popover";
import { FontFamily, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type SelectOption<T extends string | number> = { value: T; label: string };

export type SelectFieldProps<T extends string | number> = {
  /** Etiqueta a la izquierda del selector (p. ej. "Universidad"). */
  label: string;
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

const OptionHeight = 40;
const MenuPadding = Spacing.one;

/**
 * Selector compacto para filtros: muestra la opción elegida y abre un menú propio debajo (o arriba si no
 * cabe), con los colores de la app en web, iOS y Android.
 */
export function SelectField<T extends string | number>({ label, options, value, onChange, style }: SelectFieldProps<T>) {
  const theme = useTheme();
  const { triggerRef, anchor, open: isOpen, show, hide } = usePopoverAnchor();
  const [hovered, setHovered] = useState<number | null>(null);

  const selected = options.find((option) => option.value === value) ?? options[0];

  const close = () => {
    hide();
    setHovered(null);
  };

  return (
    <View style={[styles.container, style]}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        ref={triggerRef}
        onPress={show}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? ""}`}
        accessibilityState={{ expanded: isOpen }}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
            borderColor: isOpen ? theme.accent : theme.border,
          },
        ]}
      >
        <ThemedText type="small" style={styles.value} numberOfLines={1}>
          {selected?.label}
        </ThemedText>
        <SymbolView
          name={
            isOpen
              ? { ios: "chevron.up", android: "expand_less", web: "expand_less" }
              : { ios: "chevron.down", android: "expand_more", web: "expand_more" }
          }
          size={18}
          tintColor={theme.textSecondary}
        />
      </Pressable>

      <Popover
        anchor={anchor}
        onClose={close}
        width={180}
        height={options.length * OptionHeight + MenuPadding * 2}
        accessibilityLabel={label}
      >
        <ScrollView contentContainerStyle={styles.menuContent} bounces={false}>
          {options.map((option, index) => {
            const isSelected = option.value === selected?.value;
            return (
              <Pressable
                key={String(option.value)}
                onPress={() => {
                  onChange(option.value);
                  close();
                }}
                onHoverIn={() => setHovered(index)}
                onHoverOut={() => setHovered((current) => (current === index ? null : current))}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.option,
                  (pressed || hovered === index) && { backgroundColor: theme.backgroundSelected },
                ]}
              >
                <ThemedText
                  type="small"
                  numberOfLines={1}
                  style={[styles.optionLabel, isSelected && { fontFamily: FontFamily.semibold, color: theme.accentText }]}
                >
                  {option.label}
                </ThemedText>
                {isSelected && (
                  <SymbolView name={{ ios: "checkmark", android: "check", web: "check" }} size={16} tintColor={theme.accent} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </Popover>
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
  trigger: {
    height: MinTouchSize,
    minWidth: 150,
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
  menuContent: {
    padding: MenuPadding,
  },
  option: {
    height: OptionHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
    paddingHorizontal: Spacing.two + 4,
    borderRadius: Radius.small,
  },
  optionLabel: {
    flexShrink: 1,
  },
});
