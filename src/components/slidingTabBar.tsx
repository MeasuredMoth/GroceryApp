// Tab bar for the dashboard: the stock Expo Router tab bar plus a green pill that slides under the active tab (iOS, Android and web)

import { Colors } from "@/constants/Colors";
import { useEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { BottomTabBar, type BottomTabBarProps } from "expo-router/tabs";

const INDICATOR_HEIGHT = 3;
const INDICATOR_WIDTH_RATIO = 0.4;
const SLIDE_DURATION_MS = 250;

// Draws the normal tab bar and slides an indicator to whichever tab is focused
export function SlidingTabBar(props: BottomTabBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const translateX = useSharedValue(0);

  const tabCount = props.state.routes.length;
  const tabWidth = tabCount > 0 ? barWidth / tabCount : 0;
  const indicatorWidth = tabWidth * INDICATOR_WIDTH_RATIO;

  // Moves the pill whenever the active tab or the bar width changes
  useEffect(() => {
    const target = props.state.index * tabWidth + (tabWidth - indicatorWidth) / 2;
    translateX.value = withTiming(target, { duration: SLIDE_DURATION_MS });
  }, [props.state.index, tabWidth, indicatorWidth, translateX]);

  // Applies the animated horizontal offset to the pill
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  // Records the bar's width so each tab's slot can be measured
  const onLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  return (
    <View onLayout={onLayout}>
      <BottomTabBar {...props} />
      {barWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: indicatorWidth }, indicatorStyle]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    position: "absolute",
    top: 0,
    left: 0,
    height: INDICATOR_HEIGHT,
    borderBottomLeftRadius: INDICATOR_HEIGHT,
    borderBottomRightRadius: INDICATOR_HEIGHT,
    backgroundColor: Colors.primary,
  },
});
