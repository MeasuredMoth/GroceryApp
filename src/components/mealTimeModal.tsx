// Bottom sheet for changing when a meal is eaten. Opened by tapping the time on a meal card.
// Like adding food, the change can apply to just this day or to every same weekday.

import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import { ChipRow, FormChip } from "@/components/formChip";
import TimePicker from "@/components/timePicker";
import { dateToTime, formatMealTime, timeToDate } from "@/utils/mealTime";
import { EditScope, Meal } from "../../data/recipe/meal-plan";

type Props = {
  meal: Meal | null; // null = hidden
  weekday: string; // "Monday", used in the "every Monday" option
  onSave: (time: string, scope: EditScope) => void; // time is "HH:mm"
  onClose: () => void;
};

/** The bottom sheet. Shown while a meal is passed in, hidden when it's null. Tapping the dark background closes it. */
export default function MealTimeModal({ meal, weekday, onSave, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={meal !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
        {/* key gives every opened meal fresh state, starting from its current time */}
        {meal && (
          <SheetContent key={meal.id} meal={meal} weekday={weekday} onSave={onSave} onClose={onClose} />
        )}
      </View>
    </Modal>
  );
}

/**
 * Everything inside the sheet: title, time preview, the TimePicker, the
 * "Just this day" / "Every <weekday>" choice and the Save button.
 * Starts from the meal's current time each time the sheet opens.
 */
function SheetContent({ meal, weekday, onSave, onClose }: Props & { meal: Meal }) {
  const [value, setValue] = useState(() => timeToDate(meal.time));
  const [scope, setScope] = useState<EditScope>("day");
  const time = dateToTime(value);

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{meal.type} time</Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={Colors.primaryDark} />
        </Pressable>
      </View>

      <Text style={styles.preview}>{formatMealTime(time)}</Text>

      <TimePicker value={value} onChange={setValue} />

      <ChipRow>
        <FormChip label="Just this day" active={scope === "day"} onPress={() => setScope("day")} />
        <FormChip
          label={`Every ${weekday}`}
          active={scope === "weekday"}
          onPress={() => setScope("weekday")}
        />
      </ChipRow>

      <Pressable style={styles.save} onPress={() => onSave(time, scope)} accessibilityRole="button">
        <Text style={styles.saveText}>Save time</Text>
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
  preview: { fontSize: 14, color: Colors.textMuted },
  save: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveText: { fontSize: 15, fontWeight: "700", color: Colors.textOnPrimary },
});
