import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";

import { pickGroupImage } from "@/components/groups/pick-group-image";
import { ThemedText } from "@/components/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { GroupImageFile } from "@/types/groups";

export type PickedCover = { file: GroupImageFile; previewUri: string };

export type CoverPickerProps = {
  /** Imagen a mostrar: la recién elegida o la que ya tiene el grupo. */
  uri: string | null;
  onPick: (cover: PickedCover) => void;
  /** Archivo que no sirve (tipo o peso); el mensaje va debajo de la portada. */
  onInvalid: (message: string) => void;
  error?: string;
  disabled?: boolean;
  /** Alto máximo; en un diálogo conviene más baja que en la pantalla completa. */
  maxHeight?: number;
};

/**
 * Portada de un grupo, como la de un grupo de Facebook: tocarla abre la galería. La usan el formulario de
 * grupos de los estudiantes y el diálogo de grupo oficial del staff (T-61).
 */
export function CoverPicker({ uri, onPick, onInvalid, error, disabled, maxHeight = 240 }: CoverPickerProps) {
  const theme = useTheme();

  async function choose() {
    const picked = await pickGroupImage();
    if (picked.kind === "invalid") onInvalid(picked.message);
    if (picked.kind === "picked") onPick({ file: picked.file, previewUri: picked.previewUri });
  }

  return (
    <View style={styles.field}>
      <Pressable
        onPress={choose}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={uri ? "Cambiar portada" : "Agregar portada"}
        style={({ pressed }) => [
          styles.cover,
          { maxHeight, backgroundColor: theme.backgroundElement, borderColor: error ? theme.danger : theme.border },
          pressed && styles.pressed,
        ]}
      >
        {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        <View style={[styles.button, { backgroundColor: theme.backgroundSelected }]}>
          <SymbolView name={{ ios: "photo", android: "image", web: "image" }} size={18} tintColor={theme.text} />
          <ThemedText type="smallBold">{uri ? "Cambiar portada" : "Agregar portada"}</ThemedText>
        </View>
      </Pressable>
      <ThemedText type="caption" themeColor={error ? "danger" : "textSecondary"}>
        {error ?? "Opcional. JPG, PNG o WebP de hasta 5 MB."}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  cover: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: Radius.large,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.full,
  },
  pressed: {
    opacity: 0.85,
  },
});
