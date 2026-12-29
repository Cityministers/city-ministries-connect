import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { kinds, tabOrder, tabRoute } from "@/lib/kinds";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useThemeColors();
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {tabOrder.map((kind) => (
        <Tabs.Screen
          key={kind}
          name={tabRoute[kind]}
          options={{
            title: kinds[kind].title,
            tabBarIcon: ({ color, size }) => (
              <SymbolView name={{ web: kinds[kind].symbol.web as never }} tintColor={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
