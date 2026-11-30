import { useState } from "react";
import { View, StyleSheet, Pressable, Text } from "react-native";
import { Href, router } from "expo-router";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";
import Header from "@/components/header";
import IngredientRow from "@/components/ingredientRow";
import SwipeableRow, { closeOpenRow } from "@/components/swipeableRow";
import IngredientsListHeader from "@/components/ingredientListHeader";
import SearchAndFilters from "@/components/searchAndFilters";
import { deletePantryEntry, useAppData } from "@/storage/appStore";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import Feather from "@expo/vector-icons/Feather";
import { Ingredient } from "../../../data/recipe/ingredient";
import { PantryEntry } from "../../../data/recipe/pantry";
import PantryResume from "@/components/pantryResume";
import PantryFilterSheet from "@/components/pantryFilterSheet";
import { formatExpiry } from "@/components/formatExpiry";
import {
  DEFAULT_FILTERS,
  PantryFilters,
  applyFilters,
  countActiveFilters,
  daysUntil,
  matchesExpiry,
} from "@/components/pantryFilters";
import { INGREDIENT_CATEGORY } from "../../../data/util/types";

enum CATEGORIES {
  ALLITEMS = "All items",
  PROTEINS = "Proteins",
  CARBS = "Carbs",
  VEGETABLES = "Vegetables",
  DAIRY = "Dairy",
  FRUIT = "Fruit",
  OTHER = "Other",
}

const LabelCategories: Record<CATEGORIES | string, INGREDIENT_CATEGORY | null> =
  {
    [CATEGORIES.ALLITEMS]: null,
    [CATEGORIES.PROTEINS]: INGREDIENT_CATEGORY.PROTEIN,
    [CATEGORIES.CARBS]: INGREDIENT_CATEGORY.CARB,
    [CATEGORIES.VEGETABLES]: INGREDIENT_CATEGORY.VEGETABLE,
    [CATEGORIES.DAIRY]: INGREDIENT_CATEGORY.DAIRY,
    [CATEGORIES.FRUIT]: INGREDIENT_CATEGORY.FRUIT,
    [CATEGORIES.OTHER]: INGREDIENT_CATEGORY.OTHER,
  };

//TODO check that when adding a new ingredient and so adding the allowed units, you can only add those units in the pantry

type Row = { entry: PantryEntry; ingredient: Ingredient };

// Removed rows fade out quickly, then the rows below glide up. No spring, so nothing bounces.
const ROW_EXIT = FadeOut.duration(160);
const ROW_LAYOUT = LinearTransition.duration(240).easing(
  Easing.out(Easing.cubic),
);

export default function PantryTab() {
  const { ingredients, pantry } = useAppData();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES.ALLITEMS);
  const [filters, setFilters] = useState<PantryFilters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  const rows: Row[] = pantry.flatMap((entry) => {
    const ingredient = ingredients.find((i) => i.id === entry.ingredientId);
    return ingredient ? [{ entry, ingredient }] : [];
  });

  // Search + category first; the filter sheet narrows and sorts from here.
  const matching = rows.filter(
    ({ ingredient }) =>
      (category === CATEGORIES.ALLITEMS ||
        ingredient.ingredientCategory === LabelCategories[category]) &&
      ingredient.name.toLowerCase().includes(search.toLowerCase()),
  );
  const visible = applyFilters(matching, filters);
  const activeCount = countActiveFilters(filters);

  // Summary card is computed from all rows, so search/filters don't change it.
  const expiringSoonCount = rows.filter((row) =>
    matchesExpiry(row, "soon"),
  ).length;
  const nextExpiring = rows
    .flatMap(({ entry, ingredient }) => {
      if (!entry.expiresOn || entry.quantity.amount <= 0) return [];
      const daysLeft = daysUntil(entry.expiresOn);
      return daysLeft === null ? [] : [{ name: ingredient.name, daysLeft }];
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)[0];

  const showExpiring = () => {
    closeOpenRow();
    setSearch("");
    setCategory(CATEGORIES.ALLITEMS);
    setFilters({ ...DEFAULT_FILTERS, expiry: "soon", sort: "expiry" });
  };

  return (
    <Screen>
      {/* Fixed (non-scrolling) area */}
      <View style={styles.headerContainer}>
        <Header
          icon={<Feather name="archive" size={24} color="#0d3332" />}
          textHeader="Pantry"
          secondSubheading="Your ingredient database"
          action={
            <Pressable
              style={styles.addButton}
              onPress={() => {
                closeOpenRow();
                router.push("/pantry-item" as Href);
              }}
            >
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.addLabel}>Add item</Text>
            </Pressable>
          }
        />
      </View>

      <View style={styles.resumeContainer}>
        <PantryResume
          totalItems={rows.length}
          expiringSoonCount={expiringSoonCount}
          nextExpiring={nextExpiring}
          onExpiringPress={showExpiring}
        />
      </View>

      <SearchAndFilters
        search={search}
        onSearchChange={setSearch}
        onFilterPress={() => {
          closeOpenRow();
          setSheetOpen(true);
        }}
        categories={Object.values(CATEGORIES)}
        category={category}
        onCategoryChange={setCategory}
        placeholder="Search ingredients"
      />

      {activeCount > 0 && (
        <View style={styles.activeRow}>
          <Text style={styles.activeText}>
            {activeCount} {activeCount === 1 ? "filter" : "filters"} active
          </Text>
          <Pressable
            onPress={() => setFilters(DEFAULT_FILTERS)}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        </View>
      )}

      {/* Only this scrolls. Swipe a row left for Edit / Remove. */}
      <Animated.FlatList
        data={visible}
        keyExtractor={(item) => item.entry.id}
        itemLayoutAnimation={ROW_LAYOUT}
        onScrollBeginDrag={closeOpenRow}
        renderItem={({ item }) => (
          <Animated.View entering={FadeIn.duration(200)} exiting={ROW_EXIT}>
            <SwipeableRow
              onEdit={() =>
                router.push(
                  `/pantry-item?id=${encodeURIComponent(item.entry.id)}` as Href,
                )
              }
              onDelete={() => deletePantryEntry(item.entry.id)}
            >
              <IngredientRow
                title={item.ingredient.name}
                value={`${item.entry.quantity.amount} ${item.entry.quantity.unit}`}
                subtitle={
                  item.entry.expiresOn
                    ? formatExpiry(item.entry.expiresOn)
                    : undefined
                }
                badge={item.entry.quantity.amount === 0 ? "OUT" : undefined}
                onPress={closeOpenRow}
              />
            </SwipeableRow>
          </Animated.View>
        )}
        ListHeaderComponent={<IngredientsListHeader count={visible.length} />}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      />

      <PantryFilterSheet
        visible={sheetOpen}
        filters={filters}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
        getResultCount={(draft) => applyFilters(matching, draft).length}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#0f4d3a",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  addLabel: { color: "white", fontWeight: "600" },
  headerContainer: { paddingHorizontal: 16, paddingBottom: 8 },
  resumeContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    marginBottom: 4,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  activeText: { fontSize: 13, color: "#737373" },
  clearText: { fontSize: 13, fontWeight: "600", color: "#0f4d3a" },
});
