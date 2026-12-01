import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { FontFamily, FontSize, MinTouchSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { LocalChatImage } from "@/types/chat";

/** Límite de la API (`StoreMessageRequest`). */
const MaxLength = 5000;
/** Peso máximo de una imagen del chat que acepta la API (5 MB). */
const MaxImageBytes = 5 * 1024 * 1024;
/** La API solo acepta JPG y PNG en el chat (`mimes:jpg,jpeg,png`). */
const AcceptedTypes = ["image/jpeg", "image/jpg", "image/png"];
/** Tamaño de la miniatura de la imagen elegida. */
const ThumbSize = 72;
/** Círculo de cada opción del panel de adjuntos. */
const OptionSize = 60;

/** Colores de las opciones del panel, como los de WhatsApp: se leen bien en tema claro y oscuro. */
const OptionColors = {
  photos: "#3B82F6",
  camera: "#9CA3AF",
  location: "#10B981",
};

const PickerOptions: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.8,
  // En iOS las fotos suelen ser HEIC, que la API no acepta: así se entregan como JPEG.
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

export type ChatComposerProps = {
  onSend: (body: string, image?: LocalChatImage) => void;
  /** Abre la confirmación para compartir la ubicación actual (T-32). */
  onShareLocation?: () => void;
  disabled?: boolean;
};

/**
 * Barra del chat al estilo de WhatsApp: "+" abre el panel de adjuntos (Fotos, Cámara y Ubicación), el campo
 * redondo para escribir, la cámara a la mano mientras no hay texto y el botón de enviar.
 */
export function ChatComposer({ onSend, onShareLocation, disabled }: ChatComposerProps) {
  const theme = useTheme();
  const [text, setText] = useState("");
  const [image, setImage] = useState<LocalChatImage>();
  const [error, setError] = useState<string>();
  const [panelOpen, setPanelOpen] = useState(false);
  const body = text.trim();
  const canSend = (body !== "" || !!image) && !disabled;

  function send() {
    if (!canSend) return;
    onSend(body, image);
    setText("");
    setImage(undefined);
    setError(undefined);
  }

  function applyAsset(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    const type = asset.mimeType ?? asset.file?.type ?? "image/jpeg";
    if (!AcceptedTypes.includes(type)) {
      setError("Solo puedes enviar imágenes JPG o PNG.");
      return;
    }
    const size = asset.fileSize ?? asset.file?.size;
    if (size && size > MaxImageBytes) {
      setError("La imagen pesa más de 5 MB. Elige una más ligera.");
      return;
    }

    setImage({
      file: asset.file ?? {
        uri: asset.uri,
        name: asset.fileName ?? `imagen.${type === "image/png" ? "png" : "jpg"}`,
        type,
      },
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
    });
  }

  async function pickImage() {
    setPanelOpen(false);
    setError(undefined);
    // En web el selector se abre solo como respuesta directa a un toque, por eso va aquí.
    applyAsset(await ImagePicker.launchImageLibraryAsync(PickerOptions));
  }

  async function takePhoto() {
    setPanelOpen(false);
    setError(undefined);
    // En web el navegador abre la cámara (o el selector de archivos en computadora) sin pedir permiso aparte.
    if (Platform.OS !== "web") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError(
          permission.canAskAgain
            ? "Sin el permiso de cámara no puedes tomar una foto."
            : "Kampus no tiene permiso de cámara. Actívalo en los ajustes de tu celular.",
        );
        return;
      }
    }
    applyAsset(await ImagePicker.launchCameraAsync(PickerOptions));
  }

  function shareLocation() {
    setPanelOpen(false);
    onShareLocation?.();
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {image && (
        <View style={styles.attachment}>
          <View style={[styles.thumb, { backgroundColor: theme.backgroundSelected }]}>
            <Image
              source={{ uri: image.uri }}
              style={styles.thumbImage}
              contentFit="cover"
              accessibilityLabel="Imagen para enviar"
            />
          </View>
          <Pressable
            onPress={() => setImage(undefined)}
            accessibilityRole="button"
            accessibilityLabel="Quitar imagen"
            hitSlop={(MinTouchSize - 24) / 2}
            style={[styles.remove, { backgroundColor: theme.text }]}
          >
            <SymbolView
              name={{ ios: "xmark", android: "close", web: "close" }}
              size={12}
              tintColor={theme.background}
            />
          </Pressable>
        </View>
      )}
      {error && (
        <ThemedText type="caption" themeColor="danger" accessibilityRole="alert">
          {error}
        </ThemedText>
      )}
      <View style={styles.bar}>
        <IconButton
          icon={
            panelOpen
              ? { ios: "xmark", android: "close", web: "close" }
              : { ios: "plus", android: "add", web: "add" }
          }
          size={26}
          label={panelOpen ? "Cerrar adjuntos" : "Adjuntar"}
          onPress={() => setPanelOpen((open) => !open)}
          disabled={disabled}
        />
        <View style={[styles.field, { backgroundColor: theme.backgroundElement }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            onFocus={() => setPanelOpen(false)}
            placeholder={image ? "Agrega un texto (opcional)" : "Mensaje"}
            placeholderTextColor={theme.placeholder}
            selectionColor={theme.accent}
            cursorColor={theme.accent}
            accessibilityLabel="Mensaje"
            multiline
            maxLength={MaxLength}
            editable={!disabled}
            // En web, Enter envía y Shift+Enter hace un salto de línea.
            onKeyPress={(e) => {
              const event = e.nativeEvent as { key: string; shiftKey?: boolean };
              if (event.key === "Enter" && !event.shiftKey && "preventDefault" in e) {
                (e as unknown as { preventDefault: () => void }).preventDefault();
                send();
              }
            }}
            style={[styles.input, { color: theme.text }]}
          />
        </View>
        {/* Como en WhatsApp, la cámara queda a la mano mientras no hay nada escrito. */}
        {!canSend && (
          <IconButton
            icon={{ ios: "camera", android: "photo_camera", web: "photo_camera" }}
            size={24}
            label="Tomar foto"
            onPress={takePhoto}
            disabled={disabled}
          />
        )}
        <Pressable
          onPress={send}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Enviar mensaje"
          accessibilityState={{ disabled: !canSend }}
          style={({ pressed }) => [
            styles.send,
            { backgroundColor: canSend ? theme.accent : theme.backgroundSelected },
            pressed && styles.pressed,
          ]}
        >
          <SymbolView
            name={{ ios: "paperplane.fill", android: "send", web: "send" }}
            size={20}
            tintColor={canSend ? theme.onAccent : theme.placeholder}
          />
        </Pressable>
      </View>

      {panelOpen && (
        <View style={[styles.panel, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <AttachOption
            icon={{ ios: "photo.on.rectangle", android: "photo_library", web: "photo_library" }}
            color={OptionColors.photos}
            label="Fotos"
            onPress={pickImage}
          />
          <AttachOption
            icon={{ ios: "camera.fill", android: "photo_camera", web: "photo_camera" }}
            color={OptionColors.camera}
            label="Cámara"
            onPress={takePhoto}
          />
          {onShareLocation && (
            <AttachOption
              icon={{ ios: "mappin.circle.fill", android: "location_on", web: "location_on" }}
              color={OptionColors.location}
              label="Ubicación"
              onPress={shareLocation}
              // Una imagen elegida se manda con su texto; la ubicación va sola.
              disabled={!!image}
            />
          )}
        </View>
      )}
    </View>
  );
}

function IconButton({
  icon,
  size,
  label,
  onPress,
  disabled,
}: {
  icon: SymbolViewProps["name"];
  size: number;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <SymbolView name={icon} size={size} tintColor={disabled ? theme.placeholder : theme.text} />
    </Pressable>
  );
}

/** Opción del panel de adjuntos: círculo con el ícono a color y el nombre abajo. */
function AttachOption({
  icon,
  color,
  label,
  onPress,
  disabled,
}: {
  icon: SymbolViewProps["name"];
  color: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.option, (pressed || disabled) && styles.pressed]}
    >
      <View style={[styles.optionIcon, { backgroundColor: theme.backgroundSelected }]}>
        <SymbolView name={icon} size={28} tintColor={color} />
      </View>
      <ThemedText type="caption">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.one,
  },
  attachment: {
    alignSelf: "flex-start",
    marginLeft: Spacing.two,
    // Deja lugar al botón de quitar, que sobresale de la esquina.
    paddingTop: Spacing.two,
    paddingRight: Spacing.two,
  },
  thumb: {
    width: ThumbSize,
    height: ThumbSize,
    borderRadius: Radius.medium,
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  remove: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: {
    width: MinTouchSize - Spacing.one,
    height: MinTouchSize,
    alignItems: "center",
    justifyContent: "center",
  },
  field: {
    flex: 1,
    minHeight: MinTouchSize,
    justifyContent: "center",
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.three,
  },
  input: {
    maxHeight: 140,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: FontSize.input,
    fontFamily: FontFamily.regular,
    // En web el navegador dibuja su propio contorno al enfocar.
    outlineWidth: 0,
  },
  send: {
    width: MinTouchSize,
    height: MinTouchSize,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  panel: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    rowGap: Spacing.three,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.large,
    borderWidth: StyleSheet.hairlineWidth,
  },
  option: {
    width: 84,
    alignItems: "center",
    gap: Spacing.two,
  },
  optionIcon: {
    width: OptionSize,
    height: OptionSize,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
