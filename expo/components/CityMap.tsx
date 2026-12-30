import { requireOptionalNativeModule } from "expo";
import type * as MapsModule from "expo-maps";
import { useMemo } from "react";
import { Platform, Text, View } from "react-native";

import { fonts, kinds } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

import { mapCenter, type CityMapProps } from "./CityMap.shared";

// The map ships inside the iPhone app itself; a copy installed before the map was added does not have it yet.
const Maps: typeof MapsModule | null =
  Platform.OS === "ios" && requireOptionalNativeModule("ExpoMaps") ? require("expo-maps") : null;

/** The city at night with a pin per post. */
export function CityMap({ pins, onSelect }: CityMapProps) {
  const colors = useThemeColors();
  const center = useMemo(() => mapCenter(pins), [pins]);

  if (!Maps) {
    return (
      <View className="flex-1 items-center justify-center bg-card px-margin">
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.mutedForeground,
            textAlign: "center",
          }}
        >
          The map isn't available on this phone yet. Everything on it is in the list below.
        </Text>
      </View>
    );
  }

  return (
    <Maps.AppleMaps.View
      style={{ flex: 1 }}
      colorScheme={Maps.AppleMaps.MapColorScheme.DARK}
      cameraPosition={center ? { coordinates: { latitude: center.lat, longitude: center.lng }, zoom: 11 } : undefined}
      uiSettings={{ compassEnabled: false, myLocationButtonEnabled: false, scaleBarEnabled: false, togglePitchEnabled: false }}
      markers={pins.map((pin) => ({
        id: pin.id,
        title: pin.title,
        coordinates: { latitude: pin.lat, longitude: pin.lng },
        tintColor: kinds[pin.kind].tone,
        systemImage: kinds[pin.kind].selected,
      }))}
      onMarkerClick={(marker) => {
        const pin = pins.find((p) => p.id === marker.id);
        if (pin) onSelect(pin);
      }}
    />
  );
}
