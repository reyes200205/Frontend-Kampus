import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { LocationMap } from "@/components/chat/location-map";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { Coordinates } from "@/types/chat";

const MapHeight = 170;

export type ShareLocationDialogProps = {
  visible: boolean;
  /** Nombre de pila de la otra persona, para el texto de confirmación. */
  recipient: string;
  onClose: () => void;
  onConfirm: (location: Coordinates) => void;
};

/**
 * Confirmación antes de compartir la ubicación en el chat (T-32, RNF-11): busca la ubicación actual, la
 * muestra en el mini-mapa y solo se envía si el estudiante toca "Enviar ubicación".
 */
export function ShareLocationDialog(props: ShareLocationDialogProps) {
  // Se monta de nuevo cada vez que se abre: así vuelve a buscar la ubicación y no arrastra errores.
  return props.visible ? <ShareLocationPanel {...props} /> : null;
}

type Found = Coordinates & { accuracy: number | null };

/** Sin permiso de ubicación: su mensaje ya es para el estudiante. */
class PermissionError extends Error {}

function ShareLocationPanel({ recipient, onClose, onConfirm }: ShareLocationDialogProps) {
  const theme = useTheme();
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mapWidth, setMapWidth] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== Location.PermissionStatus.GRANTED) {
        throw new PermissionError(
          permission.canAskAgain
            ? "Sin el permiso de ubicación no podemos compartirla."
            : "Kampus no tiene permiso de ubicación. Actívalo en los ajustes de tu celular o de tu navegador.",
        );
      }
      // Precisión alta: aquí sí se manda el punto exacto, porque el estudiante decidió compartirlo.
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      };
    })()
      .then((next) => {
        if (active) setFound(next);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(
          e instanceof PermissionError
            ? e.message
            : "No pudimos obtener tu ubicación. Revisa que el GPS esté encendido e intenta de nuevo.",
        );
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Dialog
      visible
      title="Enviar tu ubicación"
      description={`${recipient} verá en el mapa el punto exacto donde estás ahora. Puedes eliminarla del chat después.`}
      onClose={onClose}
      maxWidth={420}
      footer={
        <>
          <Button title="Cancelar" variant="ghost" size="small" onPress={onClose} />
          <Button
            title="Enviar ubicación"
            size="small"
            disabled={!found}
            onPress={() => {
              if (found) onConfirm({ latitude: found.latitude, longitude: found.longitude });
            }}
          />
        </>
      }
    >
      <View
        onLayout={(e) => setMapWidth(Math.floor(e.nativeEvent.layout.width))}
        style={[styles.mapBox, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
      >
        {found && mapWidth > 0 ? (
          <LocationMap location={found} width={mapWidth} height={MapHeight} label="Tú" />
        ) : (
          <View style={styles.state}>
            {error ? (
              <ThemedText type="small" themeColor="danger" style={styles.center}>
                {error}
              </ThemedText>
            ) : (
              <>
                <ActivityIndicator color={theme.accent} />
                <ThemedText type="caption" themeColor="textSecondary">
                  Buscando tu ubicación…
                </ThemedText>
              </>
            )}
          </View>
        )}
      </View>
      {found?.accuracy != null && (
        <ThemedText type="caption" themeColor="textSecondary">
          {`Precisión aproximada: ${Math.round(found.accuracy)} m`}
        </ThemedText>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  mapBox: {
    height: MapHeight,
    borderRadius: Radius.medium,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    padding: Spacing.three,
  },
  center: {
    textAlign: "center",
  },
});
