import { useRef, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type HostInstance,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Anchor = { x: number; y: number; width: number; height: number };

const Gap = 6;
const ScreenMargin = Spacing.two;

/**
 * Posición del elemento que abre el popover. `triggerRef` va en el `ref` del botón; `show()` mide dónde
 * está en la ventana y abre el popover pegado a él.
 */
export function usePopoverAnchor() {
  const triggerRef = useRef<HostInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  return {
    triggerRef,
    anchor,
    open: anchor !== null,
    show: () => triggerRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height })),
    hide: () => setAnchor(null),
  };
}

export type PopoverProps = {
  anchor: Anchor | null;
  onClose: () => void;
  /** Ancho mínimo; si el botón es más ancho, se usa el del botón (salvo con `matchTriggerWidth={false}`). */
  width: number;
  matchTriggerWidth?: boolean;
  /** Alto aproximado, para decidir si cabe debajo del botón o va arriba. */
  height: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Panel flotante pegado a un botón (menús, calendario, selector de hora). Va en un `Modal` para quedar
 * encima de diálogos y tablas sin pelear con `zIndex`; tocar fuera lo cierra.
 */
export function Popover({
  anchor,
  onClose,
  width,
  height,
  matchTriggerWidth = true,
  accessibilityLabel,
  style,
  children,
}: PopoverProps) {
  const theme = useTheme();
  const window = useWindowDimensions();

  let position: ViewStyle | null = null;
  if (anchor) {
    const finalWidth = Math.min(matchTriggerWidth ? Math.max(anchor.width, width) : width, window.width - ScreenMargin * 2);
    const finalHeight = Math.min(height, window.height - ScreenMargin * 2);
    const fitsBelow = anchor.y + anchor.height + Gap + finalHeight <= window.height - ScreenMargin;
    position = {
      width: finalWidth,
      maxHeight: finalHeight,
      left: Math.max(ScreenMargin, Math.min(anchor.x, window.width - finalWidth - ScreenMargin)),
      top: fitsBelow
        ? anchor.y + anchor.height + Gap
        : Math.max(ScreenMargin, anchor.y - Gap - finalHeight),
    };
  }

  return (
    <Modal visible={anchor !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
      {position && (
        <View
          accessibilityLabel={accessibilityLabel}
          style={[
            styles.panel,
            position,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            style,
          ]}
        >
          {children}
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    borderRadius: Radius.medium,
    borderWidth: 1,
    overflow: "hidden",
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
    elevation: 8,
  },
});
