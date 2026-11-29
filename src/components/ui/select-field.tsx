import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type HostInstance,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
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

type Anchor = { x: number; y: number; width: number; height: number };

const OptionHeight = 40;
const MenuPadding = Spacing.one;
const MenuGap = 6;
const ScreenMargin = Spacing.two;

/**
 * Selector compacto para filtros: muestra la opción elegida y abre un menú propio debajo (o arriba si no
 * cabe), con los colores de la app en web, iOS y Android. Se dibuja en un `Modal` para quedar encima de
 * la tabla sin pelear con `zIndex`.
 */
export function SelectField<T extends string | number>({ label, options, value, onChange, style }: SelectFieldProps<T>) {
  const theme = useTheme();
  const window = useWindowDimensions();
  const trigger = useRef<HostInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const selected = options.find((option) => option.value === value) ?? options[0];

  const open = () => {
    trigger.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  };
  const close = () => {
    setAnchor(null);
    setHovered(null);
  };

  let menuStyle: ViewStyle | null = null;
  if (anchor) {
    const width = Math.max(anchor.width, 180);
    const height = Math.min(options.length * OptionHeight + MenuPadding * 2, window.height / 2);
    const fitsBelow = anchor.y + anchor.height + MenuGap + height <= window.height - ScreenMargin;
    menuStyle = {
      width,
      maxHeight: height,
      left: Math.max(ScreenMargin, Math.min(anchor.x, window.width - width - ScreenMargin)),
      top: fitsBelow ? anchor.y + anchor.height + MenuGap : Math.max(ScreenMargin, anchor.y - MenuGap - height),
    };
  }

  return (
    <View style={[styles.container, style]}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        ref={trigger}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? ""}`}
        accessibilityState={{ expanded: !!anchor }}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
            borderColor: anchor ? theme.accent : theme.border,
          },
        ]}
      >
        <ThemedText type="small" style={styles.value} numberOfLines={1}>
          {selected?.label}
        </ThemedText>
        <SymbolView
          name={
            anchor
              ? { ios: "chevron.up", android: "expand_less", web: "expand_less" }
              : { ios: "chevron.down", android: "expand_more", web: "expand_more" }
          }
          size={18}
          tintColor={theme.textSecondary}
        />
      </Pressable>

      <Modal visible={!!anchor} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Cerrar" />
        {menuStyle && (
          <View
            style={[styles.menu, menuStyle, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}
            accessibilityRole="menu"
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
                      style={[styles.optionLabel, isSelected && { fontFamily: FontFamily.semibold, color: theme.accent }]}
                    >
                      {option.label}
                    </ThemedText>
                    {isSelected && (
                      <SymbolView
                        name={{ ios: "checkmark", android: "check", web: "check" }}
                        size={16}
                        tintColor={theme.accent}
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </Modal>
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
  menu: {
    position: "absolute",
    borderRadius: Radius.medium,
    borderWidth: 1,
    overflow: "hidden",
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
    elevation: 8,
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
