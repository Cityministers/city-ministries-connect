import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

// Apple's symbol set has no praying hands, so the Prayers tab carries its own image.
const prayingHands = require("../../assets/icons/praying-hands.png");

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  const colors = useThemeColors();
  return (
    <NativeTabs
      {...options}
      tintColor={colors.primary}
      indicatorColor={colors.secondary}
      labelVisibilityMode="labeled"
    >
      {tabs.map((tab) => (
        <NativeTabs.Trigger
          key={tab.name}
          name={tab.name}
          disableAutomaticContentInsets={
            tab.name === "churches" || tab.name === "needs" || tab.name === "prayers"
          }
        >
          {tab.kind === "prayers" ? (
            <NativeTabs.Trigger.Icon src={prayingHands} renderingMode="template" />
          ) : (
            <NativeTabs.Trigger.Icon
              sf={{ default: tab.sf.default as never, selected: tab.sf.selected as never }}
              md={tab.md as never}
            />
          )}
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
