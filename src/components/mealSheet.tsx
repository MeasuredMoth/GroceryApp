// Bottom sheet to add a meal or edit one: type, name, time, scope, delete.

import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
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
import { MEAL_TYPE } from "../../data/util/types";

export type MealChanges = Pick<Meal, "type" | "name" | "time">;

type Props = {
  meal: Meal | null; // null = hidden. For a new meal, a draft that is not in the plan yet.
  isNew: boolean;
  dayMeals: Meal[]; // the day's meals, used for the time limits
  weekday: string; // e.g. "Monday"
  onSave: (changes: MealChanges, scope: EditScope) => void;
  onDelete: (scope: EditScope) => void;
  onClose: () => void;
};

export default function MealSheet(props: Props) {
  const { meal, onClose } = props;
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={meal !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          {/* key resets the state for each meal */}
          {meal && <SheetContent key={meal.id} {...props} meal={meal} />}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SheetContent({
  meal,
  isNew,
  dayMeals,
  weekday,
  onSave,
  onDelete,
  onClose,
}: Props & { meal: Meal }) {
  const [{ min, max }] = useState(() => mealTimeBounds(dayMeals, meal));
  const noRoom = min > max; // neighbours leave no valid time

  const [value, setValue] = useState(() =>
    noRoom
      ? timeToMinutes(meal.time)
      : clampMinutes(timeToMinutes(meal.time), min, max),
  );
  const [scope, setScope] = useState<EditScope>("day");
  const [type, setType] = useState<MEAL_TYPE>(meal.type);
  const [name, setName] = useState(meal.name ?? "");
  const time = minutesToTime(value);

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
        <Text style={styles.title}>{isNew ? "New meal" : "Edit meal"}</Text>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={22} color={Colors.primaryDark} />
        </Pressable>
      </View>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={type}
        placeholderTextColor={Colors.textMuted}
        maxLength={30}
        returnKeyType="done"
      />

      <Text style={styles.label}>Type</Text>
      <View style={styles.typeRow}>
        {Object.values(MEAL_TYPE).map((t) => (
          <FormChip
            key={t}
            label={t}
            active={type === t}
            onPress={() => setType(t)}
          />
        ))}
      </View>

      <Text style={styles.label}>Time</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {!noRoom && (
        <TimePicker value={value} onChange={setValue} min={min} max={max} />
      )}

      <ChipRow>
        <FormChip
          label="Just this day"
          active={scope === "day"}
          onPress={() => setScope("day")}
        />
        <FormChip
          label={`Every ${weekday}`}
          active={scope === "weekday"}
          onPress={() => setScope("weekday")}
        />
      </ChipRow>

      <Pressable
        style={[styles.save, noRoom && styles.saveDisabled]}
        disabled={noRoom}
        onPress={() =>
          onSave({ type, name: name.trim() || undefined, time }, scope)
        }
        accessibilityRole="button"
        accessibilityState={{ disabled: noRoom }}
      >
        <Text style={styles.saveText}>
          {isNew ? "Add meal" : "Save"} · {formatMealTime(time)}
        </Text>
      </Pressable>

      {!isNew && (
        <Pressable
          style={styles.delete}
          onPress={() => onDelete(scope)}
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
          <Text style={styles.deleteText}>
            {scope === "day"
              ? "Delete for this day"
              : `Delete from every ${weekday}`}
          </Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 20, fontWeight: "700", color: Colors.primaryDark },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textMuted,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.primaryDark,
  },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { fontSize: 14, color: Colors.textMuted },
  save: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  saveDisabled: { opacity: 0.4 },
  saveText: { fontSize: 15, fontWeight: "700", color: Colors.textOnPrimary },
  delete: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  deleteText: { fontSize: 14, fontWeight: "600", color: Colors.danger },
});
