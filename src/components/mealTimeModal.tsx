// Bottom sheet for changing a meal's time, for this day or every same weekday.

import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import { ChipRow, FormChip } from "@/components/formChip";
import TimePicker from "@/components/timePicker";
import {
  clampMinutes,
  FIRST_MINUTE,
  formatMealTime,
  LAST_MINUTE,
  mealTimeBounds,
  minutesToTime,
  timeToMinutes,
} from "@/utils/mealTime";
import { EditScope, Meal } from "../../data/recipe/meal-plan";

type Props = {
  meal: Meal | null; // null = hidden
  dayMeals: Meal[]; // the day's meals, used for the time limits
  weekday: string; // e.g. "Monday"
  onSave: (time: string, scope: EditScope) => void; // time is "HH:mm"
  onClose: () => void;
};

// The modal. Visible while `meal` is set; tapping the backdrop closes it.
export default function MealTimeModal({ meal, dayMeals, weekday, onSave, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={meal !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
        {/* key resets the state for each meal */}
        {meal && (
          <SheetContent
            key={meal.id}
            meal={meal}
            dayMeals={dayMeals}
            weekday={weekday}
            onSave={onSave}
            onClose={onClose}
          />
        )}
      </View>
    </Modal>
  );
}

// Sheet body: allowed range, picker, scope choice and Save button.
function SheetContent({ meal, dayMeals, weekday, onSave, onClose }: Props & { meal: Meal }) {
  const [{ min, max }] = useState(() => mealTimeBounds(dayMeals, meal));
  const noRoom = min > max; // neighbours leave no valid time

  // Start inside the allowed range, in case the saved time is out of order.
  const [value, setValue] = useState(() =>
    noRoom ? timeToMinutes(meal.time) : clampMinutes(timeToMinutes(meal.time), min, max),
  );
  const [scope, setScope] = useState<EditScope>("day");
  const time = minutesToTime(value);

  // Range hint, showing only the limits that exist.
  const hasMin = min > FIRST_MINUTE;
  const hasMax = max < LAST_MINUTE;
  const minText = formatMealTime(minutesToTime(min));
  const maxText = formatMealTime(minutesToTime(max));
  const hint = noRoom
    ? "The meals before and after are too close together to fit this one in between."
    : hasMin && hasMax
      ? `Between ${minText} and ${maxText}`
      : hasMin
        ? `${minText} or later`
        : hasMax
          ? `${maxText} or earlier`
          : null;

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{meal.type} time</Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={Colors.primaryDark} />
        </Pressable>
      </View>

      {hint && <Text style={styles.hint}>{hint}</Text>}

      {!noRoom && <TimePicker value={value} onChange={setValue} min={min} max={max} />}

      <ChipRow>
        {/* Choose whether the change applies to this day or every same weekday */}
        <FormChip label="Just this day" active={scope === "day"} onPress={() => setScope("day")} />
        <FormChip
          label={`Every ${weekday}`}
          active={scope === "weekday"}
          onPress={() => setScope("weekday")}
        />
      </ChipRow>

      <Pressable
        style={[styles.save, noRoom && styles.saveDisabled]}
        disabled={noRoom}
        // Sends the new time and scope to the screen
        onPress={() => onSave(time, scope)}
        accessibilityRole="button"
        accessibilityState={{ disabled: noRoom }}
      >
        <Text style={styles.saveText}>Save {formatMealTime(time)}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 14,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 20, fontWeight: "700", color: Colors.primaryDark },
  hint: { fontSize: 14, color: Colors.textMuted },
  save: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveDisabled: { opacity: 0.4 },
  saveText: { fontSize: 15, fontWeight: "700", color: Colors.textOnPrimary },
});
