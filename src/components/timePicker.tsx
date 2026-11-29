// Simple time picker that looks and works the same on iOS, Android and web:
// up/down buttons for the hour and minute, and a button that switches AM/PM.
// Plain React Native only, so it needs no native module and works in Expo Go.

import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";

export type TimePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
};

const MINUTE_STEP = 5;

/** The picker itself: hour and minute steppers plus an AM/PM button. Reports every change through onChange. */
export default function TimePicker({ value, onChange }: TimePickerProps) {
  const hours = value.getHours(); // 0-23
  const minutes = value.getMinutes();

  // Keeps hours and minutes in range, so :55 + 5 minutes is :00
  const set = (h: number, m: number) => {
    const d = new Date(value);
    d.setHours(((h % 24) + 24) % 24, ((m % 60) + 60) % 60, 0, 0);
    onChange(d);
  };

  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const isPm = hours >= 12;

  // Moves the hour around 1-12 without touching AM/PM (11 -> 12 -> 1 stays AM or PM).
  // Only the AM/PM button switches between them.
  const stepHour = (delta: number) => {
    const h12 = ((hour12 - 1 + delta + 12) % 12) + 1;
    set((h12 % 12) + (isPm ? 12 : 0), minutes);
  };

  return (
    <View style={styles.row}>
      <Stepper
        label={String(hour12)}
        name="hour"
        onUp={() => stepHour(1)}
        onDown={() => stepHour(-1)}
      />
      <Text style={styles.colon}>:</Text>
      <Stepper
        label={String(minutes).padStart(2, "0")}
        name="minute"
        onUp={() => set(hours, minutes + MINUTE_STEP)}
        onDown={() => set(hours, minutes - MINUTE_STEP)}
      />
      <Pressable
        style={styles.ampm}
        onPress={() => set(hours + 12, minutes)}
        accessibilityRole="button"
        accessibilityLabel={isPm ? "Switch to AM" : "Switch to PM"}
      >
        <Text style={styles.ampmText}>{isPm ? "PM" : "AM"}</Text>
      </Pressable>
    </View>
  );
}

/** One column of the picker: an up arrow, the number, and a down arrow. Used for the hour and the minute. */
function Stepper({
  label,
  name,
  onUp,
  onDown,
}: {
  label: string;
  name: string;
  onUp: () => void;
  onDown: () => void;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={onUp}
        style={styles.arrow}
        accessibilityRole="button"
        accessibilityLabel={`Increase ${name}`}
      >
        <Ionicons name="chevron-up" size={26} color={Colors.primaryDark} />
      </Pressable>
      <Text style={styles.value}>{label}</Text>
      <Pressable
        onPress={onDown}
        style={styles.arrow}
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${name}`}
      >
        <Ionicons name="chevron-down" size={26} color={Colors.primaryDark} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 8,
  },
  stepper: { alignItems: "center", gap: 4 },
  // Large enough to tap comfortably with a thumb
  arrow: {
    width: 56,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 40,
    fontWeight: "700",
    color: Colors.primaryDark,
    minWidth: 64,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  colon: { fontSize: 40, fontWeight: "700", color: Colors.primaryDark },
  ampm: {
    marginLeft: 8,
    borderRadius: 999,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ampmText: { fontSize: 16, fontWeight: "700", color: Colors.textOnPrimary },
});
