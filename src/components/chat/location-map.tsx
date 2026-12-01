import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { KampusMap } from "@/components/map/kampus-map";
import type { Coordinates } from "@/types/chat";

/** Nivel de calle, como la vista previa de WhatsApp (el mapa de Kampus llega hasta 17). */
const LocationZoom = 16;

export type LocationMapProps = {
  location: Coordinates;
  width: number;
  height: number;
  /** Etiqueta junto al punto, p. ej. "Tú" en la confirmación. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Mini-mapa de una ubicación compartida en el chat (T-32), con el mismo mapa oscuro de Cerca de ti
 * (`KampusMap`, OpenFreeMap) y el punto de color de acento en el centro. Es fijo: no se arrastra ni hace zoom.
 */
export function LocationMap({ location, width, height, label, style }: LocationMapProps) {
  const coordinate = { lat: location.latitude, lng: location.longitude };

  return (
    <View style={[{ width, height }, styles.map, style]}>
      <KampusMap
        center={coordinate}
        zoom={LocationZoom}
        interactive={false}
        markers={[{ id: "location", coordinate, kind: "dot", label }]}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={label ? "Mapa con tu ubicación" : "Mapa con la ubicación compartida"}
      />
      {/* El mapa no recibe toques: así el toque llega a la burbuja (abrir en Mapas), también en el WebView. */}
      <View style={StyleSheet.absoluteFill} />
    </View>
  );
}

/**
 * Abre la ubicación en la app de mapas: Google Maps en Android y web; en iOS abre Google Maps si está
 * instalado o el navegador.
 */
export function openInMaps({ latitude, longitude }: Coordinates) {
  const query = `${latitude},${longitude}`;
  void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`);
}

const styles = StyleSheet.create({
  map: {
    overflow: "hidden",
  },
});
