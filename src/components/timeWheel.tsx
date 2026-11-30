// One scrolling, snapping column of the time picker (iOS Alarm style).
// Plain React Native, so it works in Expo Go. Disabled rows are grayed out and skipped.

import { ComponentRef, useEffect, useRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "@/constants/Colors";

export const ROW_HEIGHT = 40;
const VISIBLE_ROWS = 5; // odd, so there's one middle row
const PADDING = ROW_HEIGHT * Math.floor(VISIBLE_ROWS / 2); // lets the first/last row reach the middle

export type WheelItem = {
  label: string;
  disabled?: boolean;
};

type Props = {
  items: WheelItem[];
  selectedIndex: number;
  onSelect: (index: number) => void; // called when the wheel settles on a new row
  width?: number;
  accessibilityLabel: string;
};

// Returns the closest row to `index` that isn't disabled.
function nearestEnabled(items: WheelItem[], index: number): number {
  if (!items[index]?.disabled) return index;
  for (let d = 1; d < items.length; d++) {
    if (items[index - d] && !items[index - d].disabled) return index - d;
    if (items[index + d] && !items[index + d].disabled) return index + d;
  }
  return index;
}

// A single wheel column. The parent controls the selected row.
export default function TimeWheel({
  items,
  selectedIndex,
  onSelect,
  width = 72,
  accessibilityLabel,
}: Props) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const gliding = useRef(false); // true while a flick is still moving
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scrolls so row `index` is in the middle.
  const scrollToIndex = (index: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y: index * ROW_HEIGHT, animated });
  };

  // Follow selection changes made by the parent (e.g. a clamped time).
  useEffect(() => {
    scrollToIndex(selectedIndex, true);
  }, [selectedIndex]);

  // Clear the timer on unmount.
  useEffect(() => () => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
  }, []);

  // Picks the row at scroll position `y`, skipping disabled rows, and reports it.
  const settle = (y: number) => {
    const raw = Math.round(y / ROW_HEIGHT);
    const index = nearestEnabled(items, Math.max(0, Math.min(items.length - 1, raw)));
    scrollToIndex(index, true);
    if (index !== selectedIndex) onSelect(index);
  };

  // A flick started gliding; let its end do the settling.
  const onMomentumBegin = () => {
    gliding.current = true;
    if (settleTimer.current) clearTimeout(settleTimer.current);
  };

  // The glide stopped; settle here.
  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    gliding.current = false;
    settle(e.nativeEvent.contentOffset.y);
  };

  // Finger lifted; settle unless a glide starts (slow drags have no glide).
  const onDragEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      if (!gliding.current) settle(y);
    }, 80);
  };

  return (
    <View
      style={[styles.frame, { width }]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: items[selectedIndex]?.label }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      // Screen-reader swipe: move to the next enabled row up or down.
      onAccessibilityAction={(e) => {
        const step = e.nativeEvent.actionName === "increment" ? 1 : -1;
        for (let i = selectedIndex + step; i >= 0 && i < items.length; i += step) {
          if (!items[i].disabled) return onSelect(i);
        }
      }}
    >
      {/* Highlight behind the middle row */}
      <View pointerEvents="none" style={styles.band} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW_HEIGHT}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: selectedIndex * ROW_HEIGHT }}
        contentContainerStyle={{ paddingVertical: PADDING }}
        onMomentumScrollBegin={onMomentumBegin}
        onMomentumScrollEnd={onMomentumEnd}
        onScrollEndDrag={onDragEnd}
        // Android can ignore contentOffset, so align again after layout
        onLayout={() => Platform.OS === "android" && scrollToIndex(selectedIndex, false)}
        nestedScrollEnabled
      >
        {/* One row per item; tapping a row selects it */}
        {items.map((item, i) => {
          const selected = i === selectedIndex;
          return (
            <Pressable
              key={item.label}
              style={styles.row}
              disabled={item.disabled}
              // Scrolls to the tapped row and selects it
              onPress={() => {
                scrollToIndex(i, true);
                if (i !== selectedIndex) onSelect(i);
              }}
              importantForAccessibility="no"
            >
              <Text
                style={[
                  styles.label,
                  selected && styles.labelSelected,
                  item.disabled && styles.labelDisabled,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: ROW_HEIGHT * VISIBLE_ROWS, overflow: "hidden" },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    top: PADDING,
    height: ROW_HEIGHT,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
  },
  row: { height: ROW_HEIGHT, alignItems: "center", justifyContent: "center" },
  label: {
    fontSize: 20,
    color: Colors.textMuted,
    fontVariant: ["tabular-nums"],
  },
  labelSelected: { fontSize: 24, fontWeight: "700", color: Colors.primaryDark },
  labelDisabled: { color: Colors.border, textDecorationLine: "line-through" },
});
