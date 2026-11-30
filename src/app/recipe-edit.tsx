// Lists your recipes. Tap one to edit its name, category, servings and ingredients.

import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Href, router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/Colors";
import { ChipRow, FormChip } from "@/components/formChip";
import { ServingsStepper } from "@/components/servingsStepper";
import { UnitDropdown } from "@/components/unitDropdown";
import { deleteRecipe, saveRecipe, useAppData } from "@/storage/appStore";
import { Ingredient } from "../../data/recipe/ingredient";
import { PlanItem } from "../../data/recipe/meal-plan";
import { createQuantity } from "../../data/recipe/quantity";
import { Recipe } from "../../data/recipe/recipe";
import { RECIPE_CATEGORY, UNITS } from "../../data/util/types";
import { DefaultUnit, getPossibleUnitsFromType } from "../../data/util/unit";
import { Keyboard } from "react-native"; // add to your react-native imports
import { useEffect } from "react"; // add to your react imports

const MAX_MATCHES = 6;

function parseAmount(text: string): number {
  const cleaned = text.replace(",", ".").trim();
  return /^\d*\.?\d+$/.test(cleaned) ? Number(cleaned) : NaN;
}

const formatAmount = (n: number) => String(Math.round(n * 100) / 100);

/** Adds the item, or sums it into a line with the same ingredient and unit. */
function addItem(items: PlanItem[], item: PlanItem): PlanItem[] {
  const index = items.findIndex(
    (i) =>
      i.ingredientId === item.ingredientId &&
      i.quantity.unit === item.quantity.unit,
  );
  if (index === -1) return [...items, item];
  const total = items[index].quantity.amount + item.quantity.amount;
  return items.map((i, n) =>
    n === index
      ? { ...i, quantity: createQuantity(total, i.quantity.unit) }
      : i,
  );
}

/* ------------------------------ The screen ------------------------------ */

export default function RecipesScreen() {
  const { recipes } = useAppData();
  const [editingId, setEditingId] = useState<string | null>(null);

  const editing = recipes.find((r) => r.id === editingId);

  return (
    <>
      {/* Hides the top bar (back arrow + title) and opens the screen as a popup card */}
      <Stack.Screen options={{ headerShown: false, presentation: "modal" }} />

      {editing ? (
        // key makes the form start fresh for each recipe
        <RecipeEditor
          key={editing.id}
          recipe={editing}
          onClose={() => setEditingId(null)}
        />
      ) : (
        <View style={styles.screen}>
          <View style={styles.titleBar}>
            <View
              style={[
                styles.titleIcon,
                { backgroundColor: Colors.addRecipeBg },
              ]}
            >
              <Ionicons
                name="book-outline"
                size={20}
                color={Colors.addRecipeIcon}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Your recipes</Text>
              <Text style={styles.subtitle}>Tap a recipe to edit it</Text>
            </View>
            <Pressable
              onPress={() => router.back()}
              style={styles.closeButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={18} color={Colors.textMuted} />
            </Pressable>
          </View>

          <FlatList
            data={recipes}
            keyExtractor={(r) => r.id}
            contentContainerStyle={styles.content}
            ListEmptyComponent={
              <Text
                style={[styles.muted, { textAlign: "center", marginTop: 40 }]}
              >
                No recipes yet. Add one from the Today tab.
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                style={styles.recipeRow}
                onPress={() => setEditingId(item.id)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.name}`}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.muted}>
                    {item.category} · {item.items.length}{" "}
                    {item.items.length === 1 ? "ingredient" : "ingredients"} ·{" "}
                    {item.servings}{" "}
                    {item.servings === 1 ? "serving" : "servings"}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            )}
          />
        </View>
      )}
    </>
  );
}

/* ------------------------------ The editor ------------------------------ */

type EditorProps = {
  recipe: Recipe;
  onClose: () => void;
};

function RecipeEditor({
  recipe,
  onClose,
}: {
  recipe: Recipe;
  onClose: () => void;
}) {
  const { ingredients, recipes } = useAppData();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState(recipe.name);
  const [category, setCategory] = useState<RECIPE_CATEGORY>(recipe.category);
  const [servings, setServings] = useState(recipe.servings);
  const [items, setItems] = useState<PlanItem[]>(recipe.items);

  // The ingredient being added or edited right now
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<Ingredient | null>(null);
  const [amountText, setAmountText] = useState("");
  const [unit, setUnit] = useState<UNITS | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const nameOf = (id: string) =>
    ingredients.find((i) => i.id === id)?.name ?? id;

  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ingredients
      .filter((i) => i.name.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, search]);

  const matches =
    showAll || search.trim() !== "" ? filtered : filtered.slice(0, MAX_MATCHES);
  const hiddenCount = filtered.length - matches.length;

  const trimmed = name.trim();
  const duplicateName = recipes.some(
    (r) => r.id !== recipe.id && r.name.toLowerCase() === trimmed.toLowerCase(),
  );
  const canSave = trimmed !== "" && !duplicateName && items.length > 0;

  const amount = parseAmount(amountText);
  const amountOk = Number.isFinite(amount) && amount > 0;
  const canConfirm = chosen !== null && unit !== null && amountOk;

  const choose = (ingredient: Ingredient) => {
    setChosen(ingredient);
    setUnit(DefaultUnit[ingredient.allowedUnits[0]]);
    setAmountText("");
    setEditingIndex(null);
  };

  const cancelItem = () => {
    setChosen(null);
    setAmountText("");
    setUnit(null);
    setEditingIndex(null);
  };

  /** Tapping a line loads it into the editor card. */
  const startEditItem = (index: number) => {
    const item = items[index];
    const ingredient = ingredients.find((i) => i.id === item.ingredientId);
    if (!ingredient) return; // ingredient was deleted: it can only be removed
    setChosen(ingredient);
    setUnit(item.quantity.unit);
    setAmountText(formatAmount(item.quantity.amount));
    setEditingIndex(index);
  };

  const confirmItem = () => {
    if (!chosen || !unit || !amountOk) return;
    const updated: PlanItem = {
      ingredientId: chosen.id,
      quantity: createQuantity(amount, unit),
    };
    setItems((current) =>
      addItem(
        editingIndex === null
          ? current
          : current.filter((_, i) => i !== editingIndex),
        updated,
      ),
    );
    cancelItem();
    setSearch("");
  };

  const removeItem = (index: number) => {
    cancelItem();
    setItems((current) => current.filter((_, i) => i !== index));
  };

  const createIngredientShortcut = () => {
    const query = search.trim();
    router.push(
      (query
        ? `/ingredient-new?name=${encodeURIComponent(query)}`
        : "/ingredient-new") as Href,
    );
  };

  const save = () => {
    if (!canSave) return;
    // Spreading the old recipe keeps its id and photo
    saveRecipe({ ...recipe, name: trimmed, category, servings, items });
    onClose();
  };

  const confirmDelete = () =>
    Alert.alert(
      "Delete recipe?",
      `"${recipe.name}" will be removed. Meals already in your plan keep their ingredients.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteRecipe(recipe.id);
            onClose();
          },
        },
      ],
    );

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.titleBar}>
        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back to recipes"
        >
          <Ionicons name="chevron-back" size={18} color={Colors.textMuted} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Edit recipe</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {recipe.name}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            style={styles.textField}
            value={name}
            onChangeText={setName}
            placeholder="Recipe name"
            placeholderTextColor={Colors.textMuted}
          />
          {duplicateName && (
            <Text style={styles.error}>
              You already have a recipe called {trimmed}
            </Text>
          )}

          <Text style={[styles.fieldLabel, { marginTop: 6 }]}>Category</Text>
          <ChipRow>
            {Object.values(RECIPE_CATEGORY).map((c) => (
              <FormChip
                key={c}
                label={c}
                active={c === category}
                onPress={() => setCategory(c)}
              />
            ))}
          </ChipRow>

          <View style={[styles.row, { marginTop: 6 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Servings</Text>
              <Text style={styles.muted}>
                Amounts below are for this many servings
              </Text>
            </View>
            <ServingsStepper value={servings} onChange={setServings} />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            INGREDIENTS · {servings} {servings === 1 ? "SERVING" : "SERVINGS"}
          </Text>
          <Text style={styles.sectionCount}>
            {items.length} {items.length === 1 ? "item" : "items"} · tap to edit
          </Text>
        </View>

        <View style={styles.list}>
          {items.length === 0 && (
            <Text style={[styles.muted, { padding: 14 }]}>
              No ingredients. Add at least one below.
            </Text>
          )}
          {items.map((item, index) => (
            <View
              key={`${item.ingredientId}-${item.quantity.unit}`}
              style={[
                styles.itemRow,
                editingIndex === index && styles.itemRowEditing,
              ]}
            >
              <Pressable
                style={styles.itemTap}
                onPress={() => startEditItem(index)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${nameOf(item.ingredientId)}`}
              >
                <Text style={styles.itemName}>{nameOf(item.ingredientId)}</Text>
                <Text style={styles.itemAmount}>
                  {formatAmount(item.quantity.amount)} {item.quantity.unit}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => removeItem(index)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${nameOf(item.ingredientId)}`}
              >
                <Ionicons name="close" size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
          ))}
        </View>

        {chosen && unit ? (
          <View style={styles.selectedCard}>
            <View style={styles.row}>
              <Text style={styles.selectedName}>{chosen.name}</Text>
              <View style={{ flex: 1 }} />
              <Pressable onPress={cancelItem} hitSlop={8}>
                <Text style={styles.link}>
                  {editingIndex === null ? "Change" : "Cancel"}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Amount</Text>
            <TextInput
              style={styles.textField}
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="e.g. 100"
              placeholderTextColor={Colors.textMuted}
              autoFocus
              onSubmitEditing={confirmItem}
            />
            {amountText !== "" && !amountOk && (
              <Text style={styles.error}>Enter an amount greater than 0</Text>
            )}

            <Text style={styles.fieldLabel}>Unit</Text>
            <UnitDropdown
              units={getPossibleUnitsFromType(chosen.allowedUnits)}
              value={unit}
              onChange={setUnit}
            />
          </View>
        ) : (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search ingredients to add"
                placeholderTextColor={Colors.textMuted}
                autoCorrect={false}
              />
              {search !== "" && (
                <Pressable onPress={() => setSearch("")} hitSlop={8}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={Colors.textMuted}
                  />
                </Pressable>
              )}
            </View>

            <View style={styles.list}>
              {matches.map((ingredient) => (
                <Pressable
                  key={ingredient.id}
                  style={styles.matchRow}
                  onPress={() => choose(ingredient)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${ingredient.name}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{ingredient.name}</Text>
                    <Text style={styles.muted}>
                      {ingredient.ingredientCategory}
                    </Text>
                  </View>
                  <Ionicons
                    name="add-circle-outline"
                    size={22}
                    color={Colors.textMuted}
                  />
                </Pressable>
              ))}
              {hiddenCount > 0 && (
                <Pressable
                  style={styles.matchRow}
                  onPress={() => setShowAll(true)}
                >
                  <Text style={styles.link}>Show all ({filtered.length})</Text>
                </Pressable>
              )}
              {matches.length === 0 && (
                <Text style={[styles.muted, { padding: 14 }]}>
                  No ingredients match.
                </Text>
              )}
              <Pressable
                style={styles.matchRow}
                onPress={createIngredientShortcut}
                accessibilityRole="button"
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.link}>Can&apos;t find it?</Text>
                  <Text style={styles.muted}>
                    {search.trim()
                      ? `Create "${search.trim()}" as a new ingredient`
                      : "Create a new ingredient"}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            </View>
          </>
        )}

        <Pressable
          style={styles.deleteButton}
          onPress={confirmDelete}
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          <Text style={styles.deleteText}>Delete recipe</Text>
        </Pressable>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom:
              keyboardHeight > 0
                ? keyboardHeight + 12
                : Math.max(insets.bottom, 12),
          },
        ]}
      >
        {chosen && unit ? (
          <Pressable
            style={[styles.saveButton, !canConfirm && styles.disabled]}
            onPress={confirmItem}
            disabled={!canConfirm}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canConfirm }}
          >
            <Ionicons
              name={editingIndex === null ? "add" : "checkmark"}
              size={20}
              color="white"
            />
            <Text style={styles.saveButtonText}>
              {editingIndex === null ? "Add to recipe" : "Update ingredient"}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.saveButton, !canSave && styles.disabled]}
            onPress={save}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="white" />
            <Text style={styles.saveButtonText}>Save changes</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 20, fontWeight: "700", color: Colors.primaryDark },
  subtitle: { fontSize: 13, color: Colors.textMuted },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  recipeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  textField: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 15,
    color: Colors.textDark,
  },
  error: { fontSize: 12, color: Colors.danger },
  muted: { fontSize: 12, color: Colors.textMuted },
  link: { fontSize: 15, fontWeight: "600", color: Colors.primaryDark },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  sectionCount: { fontSize: 11, color: Colors.textMuted },
  list: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    overflow: "hidden",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  titleIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  itemRowEditing: { backgroundColor: Colors.primarySoft },
  itemTap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  itemName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: Colors.textDark,
  },
  itemAmount: { fontSize: 14, color: Colors.textMuted },
  matchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 15, color: Colors.textDark },
  selectedCard: {
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  selectedName: { fontSize: 17, fontWeight: "700", color: Colors.textDark },
  addButton: {
    marginTop: 6,
    flexDirection: "row",
    gap: 6,
    backgroundColor: Colors.primaryDark,
    borderRadius: 12,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: { color: "white", fontSize: 15, fontWeight: "700" },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    marginTop: 8,
  },
  deleteText: { fontSize: 15, fontWeight: "600", color: Colors.danger },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  saveButton: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#0f4d3a",
    borderRadius: 14,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { opacity: 0.4 },
  saveButtonText: { color: "white", fontSize: 16, fontWeight: "700" },
});
