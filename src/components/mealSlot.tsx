import { View, Text, Pressable, StyleSheet } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import IngredientRow from "@/components/ingredientRow";
import SwipeableRow from "@/components/swipeableRow";
import { Meal, mealLabel } from "../../data/recipe/meal-plan";
import { MEAL_TYPE } from "../../data/util/types";
import { formatMealTime } from "@/utils/mealTime";

// Same timings as the pantry list
const ROW_EXIT = FadeOut.duration(160);
const ROW_LAYOUT = LinearTransition.duration(240).easing(
  Easing.out(Easing.cubic),
);

const ICONS: Record<
  MEAL_TYPE,
  { name: keyof typeof Ionicons.glyphMap; bg: string; fg: string }
> = {
  Breakfast: { name: "sunny-outline", bg: "#FDF0C8", fg: "#B7791F" },
  Lunch: { name: "restaurant-outline", bg: "#FDE5C8", fg: "#C05621" },
  Dinner: { name: "moon-outline", bg: "#E3E8FB", fg: "#4C5FC7" },
  Snack: { name: "cafe-outline", bg: "#DCEFE4", fg: "#2E7D4F" },
};

// "chicken-breast" -> "Chicken breast"
const pretty = (s: string) => {
  const t = s.replace(/-/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

type Props = {
  type: MEAL_TYPE; // picks the icon; also the title of an empty slot
  meal?: Meal; // omit for an empty slot
  onAdd?: () => void;
  onRemoveItem?: (meal: Meal, index: number) => void;
  nameOf?: (ingredientId: string) => string;
  done?: boolean;
  onToggleDone?: () => void;
  // Opens the meal sheet (name, type, time, delete). Omit to make the card read-only.
  onEditMeal?: (meal: Meal) => void;
};

export default function MealSlot({
  type,
  meal,
  onAdd,
  onRemoveItem,
  nameOf = (id) => id,
  done,
  onToggleDone,
  onEditMeal,
}: Props) {
  const icon = ICONS[type];
  const title = meal ? mealLabel(meal) : type;
  const seen: Record<string, number> = {};

  const timeContent = meal && (
    <>
      <Ionicons name="time-outline" size={13} color={Colors.primaryDark} />
      <Text style={styles.timeText}>{formatMealTime(meal.time)}</Text>
    </>
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {onToggleDone && (
          <Pressable
            onPress={onToggleDone}
            hitSlop={8}
            style={[styles.check, done && styles.checkDone]}
          >
            {done && <Ionicons name="checkmark" size={16} color="white" />}
          </Pressable>
        )}
        <View style={[styles.iconCircle, { backgroundColor: icon.bg }]}>
          <Ionicons name={icon.name} size={22} color={icon.fg} />
        </View>
        <View style={styles.titleBlock}>
          <Text
            style={[styles.title, done && styles.titleDone]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {meal ? (
            onEditMeal ? (
              <Pressable
                onPress={() => onEditMeal(meal)}
                hitSlop={6}
                style={styles.timePill}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${title}, now ${formatMealTime(meal.time)}`}
              >
                {timeContent}
              </Pressable>
            ) : (
              <View style={[styles.timePill, styles.timeStatic]}>
                {timeContent}
              </View>
            )
          ) : (
            <Text style={styles.sub}>Nothing planned</Text>
          )}
        </View>
        {meal && onEditMeal && (
          <Pressable
            onPress={() => onEditMeal(meal)}
            hitSlop={10}
            style={styles.menuButton}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${title}`}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={20}
              color={Colors.primaryDark}
            />
          </Pressable>
        )}
      </View>

      {meal && meal.items.length > 0 && (
        <View style={styles.items}>
          {meal.items.map((item, index) => {
            const n = (seen[item.ingredientId] =
              (seen[item.ingredientId] ?? 0) + 1);

            const row = (
              <IngredientRow
                title={pretty(nameOf(item.ingredientId))}
                value={`${item.quantity.amount} ${item.quantity.unit}`}
                trailing={
                  onRemoveItem ? (
                    <Pressable
                      onPress={() => onRemoveItem(meal, index)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={Colors.textMuted}
                      />
                    </Pressable>
                  ) : undefined
                }
              />
            );

            return (
              <Animated.View
                key={`${meal.id}-${item.ingredientId}-${n}`}
                entering={FadeIn.duration(200)}
                exiting={ROW_EXIT}
                layout={ROW_LAYOUT}
              >
                {onRemoveItem ? (
                  <SwipeableRow onDelete={() => onRemoveItem(meal, index)}>
                    {row}
                  </SwipeableRow>
                ) : (
                  row
                )}
              </Animated.View>
            );
          })}
        </View>
      )}

      {onAdd && (
        <Pressable style={styles.addPill} onPress={onAdd}>
          <Ionicons name="add" size={18} color="#0f4d3a" />
          <Text style={styles.addText}>Add recipe or ingredient</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    padding: 16,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: { flex: 1 },
  title: { fontSize: 18, fontWeight: "700", color: Colors.primaryDark },
  sub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  menuButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    backgroundColor: Colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
  },
  timeStatic: { backgroundColor: "transparent", paddingHorizontal: 0 },
  timeText: { fontSize: 12, fontWeight: "600", color: Colors.primaryDark },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "#0f4d3a",
    alignItems: "center",
    justifyContent: "center",
  },
  checkDone: { backgroundColor: "#0f4d3a" },
  titleDone: { textDecorationLine: "line-through", color: Colors.textMuted },
  items: { gap: 8, marginTop: 12 },
  addPill: {
    marginTop: 12,
    backgroundColor: "#E6F1EC",
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  addText: { fontSize: 14, fontWeight: "600", color: "#0f4d3a" },
});
