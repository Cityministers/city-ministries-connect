import { requireOptionalNativeModule } from "expo";
import type * as ImageModule from "expo-image";
import type * as MapsModule from "expo-maps";
import { useEffect, useMemo, useState } from "react";
import { Platform, Text, View } from "react-native";

import { fonts, kinds } from "@/lib/kinds";
import { pinImageName, pinImageSource } from "@/lib/pin-images";
import { useThemeColors } from "@/lib/theme";

import { mapCenter, type CityMapProps } from "./CityMap.shared";

// The map ships inside the iPhone app itself; a copy installed before the map was added does not have it yet.
const Maps: typeof MapsModule | null =
  Platform.OS === "ios" && requireOptionalNativeModule("ExpoMaps") ? require("expo-maps") : null;
// Custom pins are images; without the image module the map falls back to Apple's own pins.
const Images: typeof ImageModule | null = requireOptionalNativeModule("ExpoImage")
  ? require("expo-image")
  : null;

type PinImage = Awaited<ReturnType<typeof ImageModule.Image.loadAsync>>;
const loaded = new Map<string, PinImage>();

/** The city at night with a pin per post, each carrying the same icon the website draws for it. */
export function CityMap({ pins, selectedId, onSelect, center: place }: CityMapProps) {
  const colors = useThemeColors();
  const middle = useMemo(() => mapCenter(pins), [pins]);
  const center = place ?? middle;
  const names = useMemo(
    () => pins.map((pin) => pinImageName(pin, pin.id === selectedId)),
    [pins, selectedId],
  );
  const [, setReady] = useState(0);

  useEffect(() => {
    if (!Images) return;
    let live = true;
    const missing = [...new Set(names)].filter((name) => !loaded.has(name));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map(async (name) => {
        const source = pinImageSource(name);
        if (source === undefined) return;
        try {
          loaded.set(name, await Images.Image.loadAsync(source));
        } catch {
          // This pin keeps Apple's own marker.
        }
      }),
    ).then(() => {
      if (live) setReady((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [names]);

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

  const drawn = pins.map((pin, i) => ({ pin, image: loaded.get(names[i] ?? "") }));
  const pick = (id: string | undefined) => {
    const pin = pins.find((p) => p.id === id);
    if (pin) onSelect(pin);
  };

  return (
    <Maps.AppleMaps.View
      style={{ flex: 1 }}
      colorScheme={Maps.AppleMaps.MapColorScheme.DARK}
      cameraPosition={
        center
          ? { coordinates: { latitude: center.lat, longitude: center.lng }, zoom: 11 }
          : undefined
      }
      uiSettings={{
        compassEnabled: false,
        myLocationButtonEnabled: false,
        scaleBarEnabled: false,
        togglePitchEnabled: false,
      }}
      annotations={drawn.flatMap(({ pin, image }) =>
        image
          ? [
              {
                id: pin.id,
                title: pin.title,
                coordinates: { latitude: pin.lat, longitude: pin.lng },
                icon: image,
              },
            ]
          : [],
      )}
      // A pin whose image has not loaded shows Apple's own marker meanwhile, so it is never missing.
      markers={drawn.flatMap(({ pin, image }) =>
        image
          ? []
          : [
              {
                id: pin.id,
                title: pin.title,
                coordinates: { latitude: pin.lat, longitude: pin.lng },
                tintColor: kinds[pin.kind].tone,
                systemImage: kinds[pin.kind].selected,
              },
            ],
      )}
      onAnnotationClick={(annotation) => pick(annotation.id)}
      onMarkerClick={(marker) => pick(marker.id)}
    />
  );
}
