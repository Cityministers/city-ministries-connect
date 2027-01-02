import { Image, type ImageSource } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/**
 * Makes a picture tappable: a tap shows it large over the page, and the X, a tap beside
 * the picture or the phone's back button returns. With no picture to show it is left plain.
 */
export function EnlargePhoto({
  source,
  children,
  what = "Profile picture",
}: {
  /** What the picture is, for people using a screen reader. */
  what?: string;
  /** The picture to show large; nothing when the person has none. */
  source: ImageSource | number | null;
  children: ReactNode;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  if (source == null) return <>{children}</>;
  const side = Math.min(width, height - insets.top - insets.bottom - 140, 640);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${what}. Make it bigger`}
        className="active:opacity-80"
      >
        {children}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View className="flex-1 items-center justify-center" accessibilityViewIsModal>
          <Pressable
            onPress={close}
            accessible={false}
            className="absolute bottom-0 left-0 right-0 top-0 bg-black/90"
          />
          <Image
            source={source}
            contentFit="contain"
            accessibilityLabel={`${what}, enlarged`}
            style={{ width: side, height: side }}
          />
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close picture"
            className="absolute right-[16px] min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-secondary active:opacity-80"
            style={{ top: insets.top + 12 }}
          >
            <SymbolView
              {...symbolProps("xmark")}
              size={22}
              tintColor={colors.foreground}
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
