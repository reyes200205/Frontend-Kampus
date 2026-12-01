import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Linking, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import type { Coordinates } from "@/types/chat";

/** Mosaicos de OpenStreetMap: 256 px cada uno, sin llave de API. Piden mostrar la atribución. */
const TileSize = 256;
const TileUrl = "https://tile.openstreetmap.org";
/** Nivel de calle, como la vista previa de WhatsApp. */
const DefaultZoom = 16;

export type LocationMapProps = {
  location: Coordinates;
  width: number;
  height: number;
  zoom?: number;
  style?: StyleProp<ViewStyle>;
};

/** Píxel del punto en el mapa del mundo a ese zoom (proyección Web Mercator). */
function worldPixel({ latitude, longitude }: Coordinates, zoom: number) {
  const scale = TileSize * 2 ** zoom;
  const lat = (Math.max(-85, Math.min(85, latitude)) * Math.PI) / 180;
  return {
    x: ((longitude + 180) / 360) * scale,
    y: ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * scale,
  };
}

/**
 * Mini-mapa estático de una ubicación (T-32): junta los mosaicos que cubren el recuadro, con el punto en el
 * centro y un pin encima. No necesita una librería de mapas ni llave, y se ve igual en web, iOS y Android.
 */
export function LocationMap({ location, width, height, zoom = DefaultZoom, style }: LocationMapProps) {
  const theme = useTheme();
  const center = worldPixel(location, zoom);
  const left = center.x - width / 2;
  const top = center.y - height / 2;
  const count = 2 ** zoom;

  const tiles: { key: string; uri: string; x: number; y: number }[] = [];
  for (let ty = Math.floor(top / TileSize); ty <= Math.floor((top + height - 1) / TileSize); ty++) {
    if (ty < 0 || ty >= count) continue;
    for (let tx = Math.floor(left / TileSize); tx <= Math.floor((left + width - 1) / TileSize); tx++) {
      // El mapa se repite hacia los lados.
      const wrapped = ((tx % count) + count) % count;
      tiles.push({
        key: `${tx}-${ty}`,
        uri: `${TileUrl}/${zoom}/${wrapped}/${ty}.png`,
        x: tx * TileSize - left,
        y: ty * TileSize - top,
      });
    }
  }

  return (
    <View style={[{ width, height, backgroundColor: theme.backgroundSelected }, styles.map, style]}>
      {tiles.map((tile) => (
        <Image
          key={tile.key}
          source={{ uri: tile.uri }}
          style={[styles.tile, { left: tile.x, top: tile.y }]}
          contentFit="fill"
          transition={120}
          accessible={false}
        />
      ))}
      {/* La punta del pin queda justo en el punto. */}
      <View style={[styles.pin, { left: width / 2 - PinSize / 2, top: height / 2 - PinSize }]} pointerEvents="none">
        <SymbolView
          name={{ ios: "mappin", android: "location_on", web: "location_on" }}
          size={PinSize}
          tintColor="#E5484D"
        />
      </View>
      <Text style={styles.attribution} accessible={false}>
        © OpenStreetMap
      </Text>
    </View>
  );
}

const PinSize = 36;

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
  tile: {
    position: "absolute",
    width: TileSize,
    height: TileSize,
  },
  pin: {
    position: "absolute",
    width: PinSize,
    height: PinSize,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  attribution: {
    position: "absolute",
    right: 0,
    bottom: 0,
    paddingHorizontal: 4,
    paddingVertical: 1,
    fontSize: 9,
    color: "#333",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
  },
});
