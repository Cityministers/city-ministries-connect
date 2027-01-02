import { SymbolView } from "expo-symbols";
import { Pressable, TextInput, View } from "react-native";

import { fonts } from "@/lib/kinds";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** The app's one search field: a magnifying glass, the typed words, and a button that clears them. */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  onSubmit,
  autoFocus = false,
}: {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  label: string;
  /** Called when the keyboard's search key is pressed. */
  onSubmit?: () => void;
  /** Opened from a section's search icon: put the cursor in the field. */
  autoFocus?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <View className="min-h-[52px] flex-row items-center gap-stack rounded-control bg-input pl-item">
      <SymbolView
        {...symbolProps("magnifyingglass")}
        size={22}
        tintColor={colors.mutedForeground}
        style={{ width: 22, height: 22 }}
      />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        accessibilityLabel={label}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        className="min-h-[52px] flex-1"
        style={{
          fontFamily: fonts.body,
          fontSize: 18,
          color: colors.foreground,
          // Beside a button on a narrow phone the field shrinks instead of pushing its clear button away.
          minWidth: 0,
          outlineStyle: "solid",
          outlineWidth: 0,
        }}
      />
      {value ? (
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          className="min-h-[52px] min-w-[48px] items-center justify-center active:opacity-60"
        >
          <SymbolView
            {...symbolProps("xmark.circle.fill")}
            size={22}
            tintColor={colors.mutedForeground}
            style={{ width: 22, height: 22 }}
          />
        </Pressable>
      ) : (
        <View className="w-[12px]" />
      )}
    </View>
  );
}
