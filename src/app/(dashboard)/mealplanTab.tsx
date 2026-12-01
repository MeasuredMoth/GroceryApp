import { useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import dayjs from "dayjs";
import Screen from "@/components/Screen";
import Header from "@/components/header";
import DaySelector from "@/components/daySelector";
import { DayScreen } from "@/components/dayScreen";
import { closeOpenRow } from "@/components/swipeableRow";
import RecipePickerModal from "@/components/recipePickerModal";
import MealSheet, { MealChanges } from "@/components/mealSheet";
import {
  addMeal,
  createMeal,
  editMeal,
  EditScope,
  hasOverride,
  Meal,
  mealsFor,
  PlanItem,
  removeMeal,
  resetDay,
  weekdayOf,
} from "../../../data/recipe/meal-plan";
import { Recipe, recipeToItems } from "../../../data/recipe/recipe";
import { updatePlan, useAppData } from "@/storage/appStore";
import { MEAL_TYPE } from "../../../data/util/types";
import { FontAwesome } from "@expo/vector-icons";

// Time given to a meal created from the picker. Tap the time on the card to change it.
const DEFAULT_TIMES: Record<MEAL_TYPE, string> = {
  Breakfast: "08:00",
  Lunch: "12:30",
  Dinner: "19:00",
  Snack: "16:00",
};

const WEEKS = 8; // how many weeks you can swipe to on each side of this one

// Starts on a Monday, so index % 7 is the position inside the week strip.
function buildDays(): Date[] {
  const today = dayjs().startOf("day");
  const monday = today.subtract((today.day() + 6) % 7, "day");
  const start = monday.subtract(WEEKS, "week");
  return Array.from({ length: (WEEKS * 2 + 1) * 7 }, (_, i) =>
    start.add(i, "day").toDate(),
  );
}

const DAYS = buildDays();
const TODAY_INDEX = WEEKS * 7 + ((new Date().getDay() + 6) % 7);

export default function MealPlanTab() {
  // Saved on the device and shared with the today tab
  const { plan } = useAppData();
  const [selected, setSelected] = useState(TODAY_INDEX);
  const [pageWidth, setPageWidth] = useState(0);
  // Which slot the recipe/ingredient picker was opened from.
  // mealId is set when adding to an existing meal, empty for an empty slot.
  const [pickerFor, setPickerFor] = useState<{
    type: MEAL_TYPE;
    mealId?: string;
  } | null>(null);
  // Meal (and its day) shown in the meal sheet. isNew = a draft not in the plan yet.
  const [sheet, setSheet] = useState<{
    date: Date;
    meal: Meal;
    isNew: boolean;
  } | null>(null);
  const listRef = useRef<FlatList<Date>>(null);

  const date = DAYS[selected];
  const weekStart = selected - (selected % 7);
  const week = DAYS.slice(weekStart, weekStart + 7);

  // Tapping the week strip jumps to that day. Swiping updates `selected` in onScroll.
  const goTo = (index: number) => {
    setSelected(index);
    listRef.current?.scrollToIndex({ index, animated: false });
  };

  const addItems = (items: PlanItem[], scope: EditScope) => {
    if (!pickerFor) return;
    const { type, mealId } = pickerFor;
    updatePlan((p) => {
      // Add to the meal that was tapped; only create a new one for an empty slot
      const existing = mealId
        ? mealsFor(p, date).find((m) => m.id === mealId)
        : undefined;
      return existing
        ? editMeal(
            p,
            date,
            { ...existing, items: [...existing.items, ...items] },
            scope,
          )
        : addMeal(p, date, createMeal(type, DEFAULT_TIMES[type], items), scope);
    });
    setPickerFor(null);
  };

  const addRecipe = (recipe: Recipe, scope: EditScope, servings: number) =>
    addItems(recipeToItems(recipe, servings), scope);

  const addIngredient = (item: PlanItem, scope: EditScope) =>
    addItems([item], scope);

  const removeItem = (d: Date, meal: Meal, index: number) => {
    updatePlan((p) =>
      editMeal(
        p,
        d,
        { ...meal, items: meal.items.filter((_, i) => i !== index) },
        "day",
      ),
    );
  };

  // Saves a new meal or the edits to an existing one, then closes the sheet.
  const saveMeal = (changes: MealChanges, scope: EditScope) => {
    if (!sheet) return;
    const { date: d, meal, isNew } = sheet;
    const next = { ...meal, ...changes };
    updatePlan((p) =>
      isNew ? addMeal(p, d, next, scope) : editMeal(p, d, next, scope),
    );
    setSheet(null);
  };

  const deleteMeal = (scope: EditScope) => {
    if (!sheet) return;
    const { date: d, meal } = sheet;
    updatePlan((p) => removeMeal(p, d, meal.id, scope));
    setSheet(null);
  };

  return (
    <Screen>
      <View style={styles.headerContainer}>
        <Header
          icon={<FontAwesome name="calendar-o" size={24} color="#0d3332" />}
          textHeader="Meal Plan"
          secondSubheading="Swipe between days to see or change your plan."
        />
      </View>

      <DaySelector
        days={week}
        selected={selected % 7}
        onSelect={(i) => goTo(weekStart + i)}
      />

      {hasOverride(plan, date) && (
        <Pressable onPress={() => updatePlan((p) => resetDay(p, date))}>
          <Text style={styles.reset}>
            Changed for this day only. Tap to go back to every {weekdayOf(date)}
            .
          </Text>
        </Pressable>
      )}

      <View
        style={styles.pager}
        onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}
      >
        {pageWidth > 0 && (
          <FlatList
            ref={listRef}
            data={DAYS}
            extraData={plan}
            onScrollBeginDrag={closeOpenRow}
            keyExtractor={(d) => d.toISOString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={TODAY_INDEX}
            getItemLayout={(_, i) => ({
              length: pageWidth,
              offset: pageWidth * i,
              index: i,
            })}
            scrollEventThrottle={16}
            onScroll={(e) =>
              setSelected(Math.round(e.nativeEvent.contentOffset.x / pageWidth))
            }
            renderItem={({ item }) => (
              <ScrollView
                style={{ width: pageWidth }}
                contentContainerStyle={styles.page}
                showsVerticalScrollIndicator={false}
              >
                <DayScreen
                  date={item}
                  plan={plan}
                  onAdd={(type, meal) =>
                    setPickerFor({ type, mealId: meal?.id })
                  }
                  onRemoveItem={(meal, i) => removeItem(item, meal, i)}
                  // The time pill and the "..." button both open the meal sheet
                  onEditMeal={(meal) =>
                    setSheet({ date: item, meal, isNew: false })
                  }
                  // A new meal starts as a draft and only enters the plan on save
                  onAddMeal={() =>
                    setSheet({
                      date: item,
                      meal: createMeal(
                        MEAL_TYPE.SNACK,
                        DEFAULT_TIMES[MEAL_TYPE.SNACK],
                      ),
                      isNew: true,
                    })
                  }
                />
              </ScrollView>
            )}
          />
        )}
      </View>

      <RecipePickerModal
        type={pickerFor?.type ?? null}
        weekday={weekdayOf(date)}
        onPick={addRecipe}
        onPickIngredient={addIngredient}
        onClose={() => setPickerFor(null)}
      />

      <MealSheet
        meal={sheet?.meal ?? null}
        isNew={sheet?.isNew ?? false}
        // Used for the time limits
        dayMeals={sheet ? mealsFor(plan, sheet.date) : []}
        weekday={sheet ? weekdayOf(sheet.date) : ""}
        onSave={saveMeal}
        onDelete={deleteMeal}
        onClose={() => setSheet(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerContainer: { paddingHorizontal: 16, paddingBottom: 12 },
  reset: {
    color: "#0f4d3a",
    fontSize: 13,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  pager: { flex: 1, marginTop: 16 },
  page: { paddingHorizontal: 16, paddingBottom: 24 },
});
