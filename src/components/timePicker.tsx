// Wheel time picker (hour, minute, AM/PM). Times outside [min, max] are grayed out
// and the picker snaps back to the nearest allowed time.

import { StyleSheet, Text, View } from "react-native";
import TimeWheel, { WheelItem } from "@/components/timeWheel";
import { Colors } from "@/constants/Colors";
import { clampMinutes, FIRST_MINUTE, LAST_MINUTE } from "@/utils/mealTime";

export type TimePickerProps = {
  value: number; // minutes since midnight
  onChange: (minutes: number) => void;
  min?: number;
  max?: number;
};

// Index 0 is "12" so the row index equals the hour within AM or PM.
const HOUR_LABELS = ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
const MINUTE_LABELS = Array.from({ length: 60 }, (_, m) => String(m).padStart(2, "0"));
const PERIOD_LABELS = ["AM", "PM"];

// True if the range [start, end] touches [min, max].
const overlaps = (start: number, end: number, min: number, max: number) =>
  start <= max && end >= min;

// The time picker. The parent holds the value.
export default function TimePicker({
  value,
  onChange,
  min = FIRST_MINUTE,
  max = LAST_MINUTE,
}: TimePickerProps) {
  const period = value >= 720 ? 1 : 0; // 0 = AM, 1 = PM
  const hourIndex = Math.floor(value / 60) % 12;
  const minute = value % 60;

  // Combines the wheel values into one time, clamped to [min, max].
  const commit = (p: number, h: number, m: number) => {
    onChange(clampMinutes(p * 720 + h * 60 + m, min, max));
  };

  // AM/PM rows; disabled if no allowed time falls in that half of the day.
  const periodItems: WheelItem[] = PERIOD_LABELS.map((label, p) => ({
    label,
    disabled: !overlaps(p * 720, p * 720 + 719, min, max),
  }));
  // Hour rows; disabled if no allowed time falls in that hour.
  const hourItems: WheelItem[] = HOUR_LABELS.map((label, h) => {
    const start = period * 720 + h * 60;
    return { label, disabled: !overlaps(start, start + 59, min, max) };
  });
  // Minute rows; disabled if that minute is outside [min, max].
  const minuteItems: WheelItem[] = MINUTE_LABELS.map((label, m) => {
    const t = period * 720 + hourIndex * 60 + m;
    return { label, disabled: t < min || t > max };
  });

  return (
    <View style={styles.row}>
      <TimeWheel
        items={hourItems}
        selectedIndex={hourIndex}
        // New hour, same minute and AM/PM
        onSelect={(h) => commit(period, h, minute)}
        accessibilityLabel="Hour"
      />
      <Text style={styles.colon}>:</Text>
      <TimeWheel
        items={minuteItems}
        selectedIndex={minute}
        // New minute, same hour and AM/PM
        onSelect={(m) => commit(period, hourIndex, m)}
        accessibilityLabel="Minute"
      />
      <TimeWheel
        items={periodItems}
        selectedIndex={period}
        // New AM/PM, same hour and minute
        onSelect={(p) => commit(p, hourIndex, minute)}
        accessibilityLabel="AM or PM"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  colon: { fontSize: 24, fontWeight: "700", color: Colors.primaryDark },
});
