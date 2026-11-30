// Tab bar for the dashboard: the stock Expo Router tab bar plus a green oval that slides behind the active tab's icon and label (iOS, Android and web)

import { Colors } from "@/constants/Colors";
import { useEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { BottomTabBar, type BottomTabBarProps } from "expo-router/tabs";

const OVAL_SIDE_GAP = 4;
const OVAL_MAX_WIDTH = 120;
const OVAL_HEIGHT = 52;
const OVAL_TOP = 6;
const SLIDE_DURATION_MS = 180;

// Draws the normal tab bar and slides an oval behind whichever tab is focused
export function SlidingTabBar(props: BottomTabBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const translateX = useSharedValue(0);

  const tabCount = props.state.routes.length;
  const tabWidth = tabCount > 0 ? barWidth / tabCount : 0;
  const ovalWidth = Math.min(tabWidth - OVAL_SIDE_GAP, OVAL_MAX_WIDTH);

  // Moves the oval whenever the active tab or the bar width changes
  useEffect(() => {
    const target = props.state.index * tabWidth + (tabWidth - ovalWidth) / 2;
    translateX.value = withTiming(target, { duration: SLIDE_DURATION_MS });
  }, [props.state.index, tabWidth, ovalWidth, translateX]);

  // Applies the animated horizontal offset to the oval
  const ovalStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  // Records the bar's width so each tab's slot can be measured
  const onLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  return (
    <View style={styles.container} onLayout={onLayout}>
      {barWidth > 0 && (
        <Animated.View pointerEvents="none" style={[styles.oval, { width: ovalWidth }, ovalStyle]} />
      )}
      <BottomTabBar {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.card,
  },
  oval: {
    position: "absolute",
    top: OVAL_TOP,
    left: 0,
    height: OVAL_HEIGHT,
    borderRadius: OVAL_HEIGHT / 2,
    backgroundColor: Colors.primarySoft,
  },
});
