import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { kinds, tabOrder, tabRoute } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const tabs = usePlatformTabsOptions();
  const colors = useThemeColors();
  return (
    <NativeTabs {...tabs} tintColor={colors.primary} indicatorColor={colors.secondary} labelVisibilityMode="labeled">
      {tabOrder.map((kind) => (
        <NativeTabs.Trigger key={kind} name={tabRoute[kind]}>
          <NativeTabs.Trigger.Icon
            sf={{ default: kinds[kind].symbol.ios as never, selected: kinds[kind].selected as never }}
            md={kinds[kind].symbol.android as never}
          />
          <NativeTabs.Trigger.Label>{kinds[kind].title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
