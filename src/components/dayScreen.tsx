import { StyleSheet, Text, View, Pressable } from "react-native";
import dayjs from "dayjs";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/card";
import MealSlot from "@/components/mealSlot";
import { Colors } from "@/constants/Colors";
import { Meal, mealsFor, Plan } from "../../data/recipe/meal-plan";
import { MEAL_TYPE } from "../../data/util/types";

interface DayScreenProps {
  date: Date;
  plan: Plan;
  // `meal` is set when adding to an existing meal, undefined for an empty slot
  onAdd?: (type: MEAL_TYPE, meal?: Meal) => void;
  onRemoveItem?: (meal: Meal, index: number) => void;
  isDone?: (meal: Meal) => boolean;
  onToggleDone?: (meals: Meal[]) => void;
  onEditMeal?: (meal: Meal) => void; // opens the meal sheet
  onAddMeal?: () => void; // adds a whole new meal to the day
}

const RELATIVE_LABELS: Record<number, string> = {
  [-1]: "Yesterday",
  0: "Today",
  1: "Tomorrow",
};

export function DayScreen({
  date,
  plan,
  onAdd,
  onRemoveItem,
  isDone,
  onToggleDone,
  onEditMeal,
  onAddMeal,
}: DayScreenProps) {
  const today = dayjs();
  const d = dayjs(date);

  const dayDiff = d.startOf("day").diff(today.startOf("day"), "day");
  const relativeLabel = RELATIVE_LABELS[dayDiff];

  const formatted = d.format("dddd, MMM D");
  const title = relativeLabel ? `${relativeLabel} - ${formatted}` : formatted;

  const meals = mealsFor(plan, date);

  return (
    <Card>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.slots}>
        {/* One card per meal, grouped by type. A type with no meal gets an empty card. */}
        {Object.values(MEAL_TYPE).flatMap((type) => {
          const ofType = meals.filter((m) => m.type === type);
          if (ofType.length === 0) {
            return [
              <MealSlot
                key={type}
                type={type}
                onAdd={onAdd ? () => onAdd(type) : undefined}
              />,
            ];
          }
          return ofType.map((meal) => (
            <MealSlot
              key={meal.id}
              type={type}
              meal={meal}
              onAdd={onAdd ? () => onAdd(type, meal) : undefined}
              onRemoveItem={onRemoveItem}
              done={!!isDone && isDone(meal)}
              onToggleDone={
                onToggleDone ? () => onToggleDone([meal]) : undefined
              }
              onEditMeal={onEditMeal}
            />
          ));
        })}

        {onAddMeal && (
          <Pressable
            style={styles.addMeal}
            onPress={onAddMeal}
            accessibilityRole="button"
          >
            <Ionicons
              name="add-circle-outline"
              size={18}
              color={Colors.primaryDark}
            />
            <Text style={styles.addMealText}>Add meal</Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f4d3a",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  slots: { gap: 12, paddingHorizontal: 16 },
  addMeal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
  },
  addMealText: { fontSize: 14, fontWeight: "600", color: Colors.primaryDark },
});
