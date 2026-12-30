import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { KindIcon } from "@/components/KindIcon";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useThemeColors();
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) =>
              tab.kind ? (
                <KindIcon kind={tab.kind} size={size} color={String(color)} />
              ) : (
                <SymbolView name={{ web: tab.md as never }} tintColor={color} size={size} />
              ),
          }}
        />
      ))}
    </Tabs>
  );
}
