import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

/** A screen with fields: scrolls, and keeps the field being typed in clear of the keyboard. */
export function FormScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          padding: 20,
          paddingBottom: insets.bottom + 32,
          gap: 20,
        }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Heading({ children }: { children: string }) {
  const colors = useThemeColors();
  return (
    <Text
      accessibilityRole="header"
      style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 37, color: colors.foreground }}
    >
      {children}
    </Text>
  );
}

export function Note({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "error" | "plain";
}) {
  const colors = useThemeColors();
  return (
    <Text
      accessibilityRole={tone === "error" ? "alert" : undefined}
      style={{
        fontFamily: fonts.body,
        fontSize: 17,
        lineHeight: 24,
        color:
          tone === "error"
            ? colors.destructive
            : tone === "plain"
              ? colors.foreground
              : colors.mutedForeground,
      }}
    >
      {children}
    </Text>
  );
}

type FieldProps = TextInputProps & {
  label: string;
  /** Shown under the field in the error colour. */
  error?: string;
  /** Shows "12 / 400" under the field. */
  max?: number;
  help?: string;
};

/** One labelled field, sized for older readers. */
export function Field({ label, error, max, help, multiline, value, style, ...props }: FieldProps) {
  const colors = useThemeColors();
  const length = (value ?? "").length;
  return (
    <View className="gap-stack">
      <Text
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 17,
          lineHeight: 22,
          color: colors.foreground,
        }}
      >
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        multiline={multiline}
        maxLength={max}
        placeholderTextColor={colors.mutedForeground}
        textAlignVertical={multiline ? "top" : "center"}
        className={
          multiline
            ? "min-h-[132px] rounded-control bg-input px-inset py-item"
            : "min-h-[52px] rounded-control bg-input px-inset"
        }
        style={[
          {
            fontFamily: fonts.body,
            fontSize: 18,
            lineHeight: multiline ? 25 : undefined,
            color: colors.foreground,
            borderWidth: 1,
            borderColor: error ? colors.destructive : colors.border,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 20,
            color: colors.destructive,
          }}
        >
          {error}
        </Text>
      ) : help || max ? (
        <View className="flex-row justify-between gap-item">
          <Text
            className="flex-1"
            style={{
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 20,
              color: colors.mutedForeground,
            }}
          >
            {help ?? ""}
          </Text>
          {max ? (
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 15,
                lineHeight: 20,
                color: colors.mutedForeground,
              }}
            >
              {`${length} / ${max}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

type ActionProps = {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** `outline` is a second choice that still reads as a button: gold edge and gold words. */
  kind?: "primary" | "quiet" | "danger" | "outline";
};

/** A full-width button. `busy` shows the wait inside the button and stops a second tap. */
export function Action({
  label,
  onPress,
  busy = false,
  disabled = false,
  kind = "primary",
}: ActionProps) {
  const colors = useThemeColors();
  const off = busy || disabled;
  const text =
    kind === "primary"
      ? colors.primaryForeground
      : kind === "danger"
        ? colors.destructive
        : kind === "outline"
          ? colors.primary
          : colors.foreground;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      className={
        kind === "primary"
          ? "min-h-[56px] flex-row items-center justify-center gap-stack rounded-control bg-primary px-inset active:opacity-80"
          : kind === "outline"
            ? "min-h-[56px] flex-row items-center justify-center gap-stack rounded-control border-2 border-primary bg-card px-inset active:opacity-80"
            : "min-h-[56px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-80"
      }
      style={{ opacity: off && !busy ? 0.5 : 1 }}
    >
      {busy ? <ActivityIndicator color={text} /> : null}
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 24, color: text }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A text link inside a screen, tall enough to tap. */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      className="min-h-[44px] items-start justify-center active:opacity-60"
    >
      <Text
        style={{ fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22, color: colors.primary }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
