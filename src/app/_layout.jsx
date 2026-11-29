import { useNotificationObserver } from "@/notifications/useNotificationObserver";
import { useAppData } from "@/storage/appStore";
import { router, Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  useNotificationObserver();

  // Until the first-launch setup is done, the setup screen is the only screen that can open
  const { setupComplete } = useAppData();

  // Finishing setup lands on the freshly filled Meal Plan tab instead of Today
  const wasComplete = useRef(setupComplete);
  useEffect(() => {
    if (setupComplete && !wasComplete.current) router.replace("/mealplanTab");
    wasComplete.current = setupComplete;
  }, [setupComplete]);

  //The stack is applied to every single tab and adds the top left arrow for history navigation
  return (
    // Swipeable rows need the gesture handler root around the whole app
    <GestureHandlerRootView style={{ flex: 1 }}>
<<<<<<< HEAD
      <Stack>
        <Stack.Protected guard={!setupComplete}>
          <Stack.Screen
            name="setup"
            options={{ headerShown: false, gestureEnabled: false }}
          />
        </Stack.Protected>

        <Stack.Protected guard={setupComplete}>
          {/* To remove the title on the top bar */}
          <Stack.Screen name="(dashboard)" options={{ headerShown: false }} />
          <Stack.Screen
            name="settings"
            options={{
              title: "Settings",
              headerBackButtonDisplayMode: "minimal",
            }}
          />
          {/* Add / edit pantry item, slides up as a sheet */}
          <Stack.Screen
            name="pantry-item"
            options={{ presentation: "modal", headerShown: false }}
          />
          {/* New ingredient / new recipe, opened from the Today tab */}
          <Stack.Screen
            name="ingredient-new"
            options={{ presentation: "modal", headerShown: false }}
          />
          <Stack.Screen
            name="recipe-new"
            options={{ presentation: "modal", headerShown: false }}
          />
          <Stack.Screen
            name="recipe-edit"
            options={{ presentation: "modal", headerShown: false }}
          />
        </Stack.Protected>
      </Stack>
=======
    <Stack>
      <Stack.Protected guard={!setupComplete}>
        <Stack.Screen name="setup" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={setupComplete}>
        {/* To remove the title on the top bar */}
        <Stack.Screen name="(dashboard)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: "Settings", headerBackButtonDisplayMode: "minimal"}} />
        {/* Add / edit pantry item, slides up as a sheet */}
        <Stack.Screen name="pantry-item" options={{ presentation: "modal", headerShown: false }} />
        {/* New ingredient / new recipe, opened from the Today tab */}
        <Stack.Screen name="ingredient-new" options={{ presentation: "modal", headerShown: false }} />
        <Stack.Screen name="recipe-new" options={{ presentation: "modal", headerShown: false }} />
      </Stack.Protected>
    </Stack>
>>>>>>> 0cdd889 (Add first-launch setup flow (#38) (#40))
    </GestureHandlerRootView>
  );
}
