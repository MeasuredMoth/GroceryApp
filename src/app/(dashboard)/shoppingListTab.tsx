import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import dayjs from "dayjs";
import { Ionicons } from "@expo/vector-icons";
import Feather from "@expo/vector-icons/Feather";
import Header from "@/components/header";
import Screen from "@/components/Screen";
import { Colors } from "@/constants/Colors";
import {
  addShoppingIngredient,
  addShoppingItem,
  changeShoppingPack,
  DEFAULT_SHOPPING_DAYS,
  finishShoppingTrip,
  regenerateShoppingList,
  removeShoppingItem,
  toggleShoppingItem,
  undoShoppingTrip,
  useAppData,
} from "@/storage/appStore";
import { mealsFor, Plan } from "../../../data/recipe/meal-plan";
import {
  canRevertTrip,
  getProgress,
  groupByAisle,
  itemName,
  ShoppingItem,
  ShoppingSource,
  SkippedLine,
} from "../../../data/recipe/shopping-list";
import { Ingredient } from "../../../data/recipe/ingredient";
import { createQuantity } from "../../../data/recipe/quantity";
import {
  LITERAL_UNIT,
  MEASUREMENT_TYPE,
  METRIC_UNIT,
  UNITS,
} from "../../../data/util/types";
import {
  getPossibleUnitsFromType,
  parseQuantity,
} from "../../../data/util/unit";
import { LinearGradient } from "expo-linear-gradient";

// How many days the user can ask the list to cover
const TIMEFRAMES = [1, 3, 5, 7, 14];

/* ---------- Display helpers ---------- */

const round2 = (n: number) => Math.round(n * 100) / 100;

/** "1.5 kg", "250 ml", "3 pieces". Quantities are stored in g / l / piece, people read kg / ml. */
function formatAmount(q: { amount: number; unit: string }): string {
  if (q.unit === "g" && q.amount >= 1000)
    return `${round2(q.amount / 1000)} kg`;
  if (q.unit === "l" && q.amount < 1) return `${round2(q.amount * 1000)} ml`;
  if (q.unit === "piece")
    return q.amount === 1 ? "1 piece" : `${round2(q.amount)} pieces`;
  return `${round2(q.amount)} ${q.unit}`;
}

/** "2 x 500 g" for packaged items, the plain amount for everything else. */
function formatToBuy(item: ShoppingItem): string {
  return item.packs && item.pack
    ? `${item.packs} × ${formatAmount(item.pack)}`
    : formatAmount(item.toBuy);
}

/** "For Today dinner, Thu lunch": which meals need this item. */
function sourceText(plan: Plan, sources: ShoppingSource[]): string {
  const labels: string[] = [];
  for (const source of sources) {
    const [y, m, d] = source.date.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const meal = mealsFor(plan, date).find((x) => x.id === source.mealId);
    const day = dayjs(date).isSame(dayjs(), "day")
      ? "Today"
      : dayjs(date).format("ddd");
    const label = `${day} ${meal ? meal.type.toLowerCase() : "meal"}`;
    if (!labels.includes(label)) labels.push(label);
  }
  return labels.length > 0 ? `For ${labels.join(", ")}` : "";
}

/* ---------- Screen ---------- */

export default function ShoppingTab() {
  const {
    ingredients,
    plan,
    pantry,
    done,
    shoppingList,
    purchaseHistory,
    lastTrip,
  } = useAppData();
  const [skipped, setSkipped] = useState<SkippedLine[]>([]);
  const [adding, setAdding] = useState(false);
  const [packFor, setPackFor] = useState<ShoppingItem | null>(null);

  // Keeps the list in step with the plan and the pantry. Saving a list that changed does not
  // change any of these, so this can't loop.
  useEffect(() => {
    setSkipped(regenerateShoppingList());
  }, [plan, pantry, ingredients, done, purchaseHistory]);

  const byId = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients],
  );
  const days = shoppingList?.days ?? DEFAULT_SHOPPING_DAYS;
  const progress = shoppingList
    ? getProgress(shoppingList)
    : { checked: 0, total: 0, fraction: 0 };
  const uncheckedCount = progress.total - progress.checked;

  // Grouped by aisle, and inside an aisle the items still to buy come before the ones in the basket
  const sections = useMemo(
    () =>
      shoppingList
        ? groupByAisle(shoppingList, ingredients).map(({ aisle, items }) => ({
            title: aisle as string,
            data: [...items].sort(
              (a, b) => Number(a.checked) - Number(b.checked),
            ),
          }))
        : [],
    [shoppingList, ingredients],
  );

  const finishTrip = () => {
    const rest =
      uncheckedCount === 0
        ? ""
        : ` ${uncheckedCount} unchecked item${uncheckedCount === 1 ? "" : "s"} stay on the list.`;
    Alert.alert(
      "Finish shopping?",
      `${progress.checked} item${progress.checked === 1 ? "" : "s"} will be added to your pantry.${rest}`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Finish trip", onPress: () => finishShoppingTrip() },
      ],
    );
  };

  const confirmUndo = () =>
    Alert.alert(
      "Undo this trip?",
      "What you bought is taken out of your pantry again and the items go back on the list.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Undo trip",
          style: "destructive",
          onPress: () => undoShoppingTrip(),
        },
      ],
    );

  const skippedNames = skipped.map(
    (s) => byId.get(s.ingredientId)?.name ?? "a deleted ingredient",
  );

  return (
    <Screen>
      <View style={styles.headerContainer}>
        <Header
          icon={<Feather name="shopping-cart" size={24} color="#0d3332" />}
          textHeader="Shopping"
          secondSubheading={
            days === 1
              ? "What you need for today"
              : `What you need for the next ${days} days`
          }
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.top}>
            {/* The last trip can be undone for a while */}
            {canRevertTrip(lastTrip) && (
              <View style={styles.tripBanner}>
                <View style={styles.tripText}>
                  <Text style={styles.tripTitle}>Trip finished</Text>
                  <Text style={styles.subtitle}>
                    {lastTrip.count} item{lastTrip.count === 1 ? "" : "s"} added
                    to your pantry ·{" "}
                    {dayjs(lastTrip.finishedAt).format("ddd HH:mm")}
                  </Text>
                </View>
                <Pressable style={styles.undoButton} onPress={confirmUndo}>
                  <Text style={styles.undoLabel}>Undo</Text>
                </Pressable>
              </View>
            )}

            {/* How many days the list covers */}
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.chipsScroll}
                contentContainerStyle={styles.chipsRow}
              >
                {TIMEFRAMES.map((n) => (
                  <Pressable
                    key={n}
                    style={[styles.chip, n === days && styles.chipActive]}
                    onPress={() => setSkipped(regenerateShoppingList(n))}
                  >
                    <Text
                      style={[
                        styles.chipLabel,
                        n === days && styles.chipLabelActive,
                      ]}
                    >
                      {n === 1 ? "Today" : `${n} days`}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <LinearGradient
                colors={["rgba(246,248,247,0)", "rgb(246,248,247)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.fadeRight}
              />
            </View>
            {/* Progress while shopping */}
            <View style={styles.card}>
              <View style={styles.progressTop}>
                <Text style={styles.progressTitle}>Shopping progress</Text>
                <Text style={styles.progressCount}>
                  {progress.checked} of {progress.total} in basket
                </Text>
              </View>
              <View style={styles.track} accessibilityRole="progressbar">
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.round(progress.fraction * 100)}%` },
                  ]}
                />
              </View>
            </View>

            {/* Add from your ingredients, or a free-text item */}
            <Pressable
              style={styles.addItemRow}
              onPress={() => setAdding(true)}
            >
              <Ionicons name="add-circle-outline" size={22} color={GREEN} />
              <Text style={styles.addItemLabel}>Add an item</Text>
            </Pressable>

            {skippedNames.length > 0 && (
              <View style={styles.warning}>
                <Text style={styles.warningText}>
                  Couldn't add {skippedNames.join(", ")} to the list: its unit
                  can't be converted. Check the ingredient's piece weight or
                  density.
                </Text>
              </View>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const sources = sourceText(plan, item.sources);
          const alreadyBought =
            !item.checked && item.checkedAmount ? item.checkedAmount : 0;
          return (
            <View style={[styles.row, item.checked && styles.rowChecked]}>
              <Pressable
                style={styles.rowMain}
                onPress={() => toggleShoppingItem(item.id)}
                onLongPress={() => {
                  if (!item.manual) return;
                  Alert.alert("Remove item?", itemName(item, byId), [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Remove",
                      style: "destructive",
                      onPress: () => removeShoppingItem(item.id),
                    },
                  ]);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.checked }}
              >
                <View
                  style={[styles.circle, item.checked && styles.circleChecked]}
                >
                  {item.checked && (
                    <Ionicons name="checkmark" size={16} color="white" />
                  )}
                </View>
                <View style={styles.rowText}>
                  <Text
                    style={[styles.name, item.checked && styles.struck]}
                    numberOfLines={1}
                  >
                    {itemName(item, byId)}
                  </Text>
                  {sources !== "" && (
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {sources}
                    </Text>
                  )}
                  {alreadyBought > 0 && (
                    <Text style={styles.subtitle}>
                      {formatAmount({
                        amount: alreadyBought,
                        unit: item.toBuy.unit,
                      })}{" "}
                      already in your basket
                    </Text>
                  )}
                </View>
                <Text style={[styles.amount, item.checked && styles.struck]}>
                  {formatToBuy(item)}
                </Text>
              </Pressable>

              {/* Pack bought: pre-selected, so confirming costs nothing and changing is one tap */}
              {item.checked && item.pack && (
                <Pressable
                  style={styles.packChip}
                  onPress={() => setPackFor(item)}
                >
                  <Text style={styles.packChipText}>
                    Bought {formatToBuy(item)} ·{" "}
                    <Text style={styles.packChange}>Change</Text>
                  </Text>
                </Pressable>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing to buy</Text>
            <Text style={styles.emptyText}>
              Either your pantry already covers the next {days} day
              {days === 1 ? "" : "s"} of meals, or no meals are planned yet.
            </Text>
          </View>
        }
      />

      {/* Always visible while shopping */}
      <View style={styles.footer}>
        <Pressable
          style={[
            styles.finish,
            progress.checked === 0 && styles.finishDisabled,
          ]}
          disabled={progress.checked === 0}
          onPress={finishTrip}
        >
          <Text style={styles.finishLabel}>Finish trip</Text>
        </Pressable>
      </View>

      <PackModal
        item={packFor}
        suggestions={
          packFor?.ingredientId
            ? (purchaseHistory[packFor.ingredientId] ?? []).map((f) =>
                formatAmount(f.pack),
              )
            : []
        }
        onClose={() => setPackFor(null)}
      />

      <AddItemModal
        visible={adding}
        ingredients={ingredients}
        onClose={() => setAdding(false)}
      />
    </Screen>
  );
}

/* ---------- Change the pack that was bought ---------- */

function PackModal({
  item,
  suggestions,
  onClose,
}: {
  item: ShoppingItem | null;
  suggestions: string[];
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  // Start empty every time the modal opens for an item
  useEffect(() => {
    setText("");
    setError("");
  }, [item?.id]);

  const save = (value: string) => {
    if (!item) return;
    let pack = null;
    try {
      pack = parseQuantity(value);
    } catch {
      pack = null; // an unknown unit makes parseQuantity throw
    }
    if (!pack) return setError("Type a size like 500 g or 1 kg.");
    if (!changeShoppingPack(item.id, pack))
      return setError("That size can't be used for this ingredient.");
    onClose();
  };

  return (
    <Modal
      visible={item !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={() => {}}>
          <Text style={styles.modalTitle}>What size did you buy?</Text>
          <Text style={styles.modalHint}>
            The list recalculates how many packs you need.
          </Text>

          {suggestions.length > 0 && (
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable key={s} style={styles.chip} onPress={() => save(s)}>
                  <Text style={styles.chipLabel}>{s}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={(v) => {
              setText(v);
              setError("");
            }}
            placeholder="e.g. 1 kg"
            placeholderTextColor="#8A978F"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => save(text)}
          />
          {error !== "" && <Text style={styles.error}>{error}</Text>}

          <View style={styles.modalButtons}>
            <Pressable style={styles.modalCancel} onPress={onClose}>
              <Text style={styles.modalCancelLabel}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.modalSave} onPress={() => save(text)}>
              <Text style={styles.finishLabel}>Save</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ---------- Add an item: pick one of the app's ingredients, then the amount ---------- */

/** Units offered for an ingredient: the ones it allows, without the rarely useful mg, kl and pinch. */
function unitsFor(ing: Ingredient): UNITS[] {
  const hidden: UNITS[] = [
    LITERAL_UNIT.PINCH,
    METRIC_UNIT.MILLIGRAM,
    METRIC_UNIT.KILOLITER,
  ];
  return getPossibleUnitsFromType(ing.allowedUnits).filter(
    (u) => !hidden.includes(u),
  );
}

/** A sensible first amount: the usual pack if there is one, else 1 piece, 500 g or 1 l. */
function startQuantity(ing: Ingredient): { amount: number; unit: UNITS } {
  if (ing.defaultPackSize)
    return {
      amount: ing.defaultPackSize.amount,
      unit: ing.defaultPackSize.unit,
    };
  if (ing.shoppingUnit === LITERAL_UNIT.PIECE)
    return { amount: 1, unit: LITERAL_UNIT.PIECE };
  if (ing.allowedUnits.includes(MEASUREMENT_TYPE.MASS))
    return { amount: 500, unit: METRIC_UNIT.GRAM };
  if (ing.allowedUnits.includes(MEASUREMENT_TYPE.VOLUME))
    return { amount: 1, unit: METRIC_UNIT.LITER };
  return { amount: 1, unit: LITERAL_UNIT.PIECE };
}

function AddItemModal({
  visible,
  ingredients,
  onClose,
}: {
  visible: boolean;
  ingredients: Ingredient[];
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Ingredient | null>(null);
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<UNITS>(LITERAL_UNIT.PIECE);
  const [error, setError] = useState("");

  // Start from the search step every time it opens
  useEffect(() => {
    if (visible) {
      setSearch("");
      setPicked(null);
      setError("");
    }
  }, [visible]);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients
      .filter((i) => q === "" || i.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, search]);

  const pick = (ing: Ingredient) => {
    const start = startQuantity(ing);
    setPicked(ing);
    setAmount(String(start.amount));
    setUnit(start.unit);
    setError("");
  };

  const add = () => {
    if (!picked) return;
    const n = parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0)
      return setError("Type an amount greater than 0.");
    if (!addShoppingIngredient(picked.id, createQuantity(n, unit)))
      return setError("That unit can't be used for this ingredient.");
    onClose();
  };

  const addFreeText = () => {
    addShoppingItem(search);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {picked === null ? (
              <>
                <Text style={styles.modalTitle}>Add an item</Text>
                <TextInput
                  style={styles.input}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search your ingredients"
                  placeholderTextColor="#8A978F"
                  autoFocus
                  returnKeyType="search"
                />
                {search.trim() !== "" && (
                  <Pressable style={styles.freeText} onPress={addFreeText}>
                    <Ionicons name="create-outline" size={18} color={GREEN} />
                    <Text style={styles.freeTextLabel} numberOfLines={1}>
                      Add "{search.trim()}" as a free-text item
                    </Text>
                  </Pressable>
                )}
                <FlatList
                  style={styles.pickList}
                  data={matches}
                  keyExtractor={(i) => i.id}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.pickRow}
                      onPress={() => pick(item)}
                    >
                      <Text style={styles.name}>{item.name}</Text>
                      <Text style={styles.subtitle}>
                        {item.aisle ?? item.ingredientCategory}
                      </Text>
                    </Pressable>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.modalHint}>No ingredient matches.</Text>
                  }
                />
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>Add {picked.name}</Text>
                <Text style={styles.modalHint}>
                  How much do you want to buy?
                </Text>
                <TextInput
                  style={styles.input}
                  value={amount}
                  onChangeText={(v) => {
                    setAmount(v);
                    setError("");
                  }}
                  keyboardType="decimal-pad"
                  autoFocus
                  selectTextOnFocus
                />
                <View style={styles.chips}>
                  {unitsFor(picked).map((u) => (
                    <Pressable
                      key={u}
                      style={[styles.chip, u === unit && styles.chipActive]}
                      onPress={() => setUnit(u)}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          u === unit && styles.chipLabelActive,
                        ]}
                      >
                        {u}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {error !== "" && <Text style={styles.error}>{error}</Text>}
                <View style={styles.modalButtons}>
                  <Pressable
                    style={styles.modalCancel}
                    onPress={() => setPicked(null)}
                  >
                    <Text style={styles.modalCancelLabel}>Back</Text>
                  </Pressable>
                  <Pressable style={styles.modalSave} onPress={add}>
                    <Text style={styles.finishLabel}>Add</Text>
                  </Pressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const GREEN = "#0f4d3a";

const styles = StyleSheet.create({
  headerContainer: { paddingHorizontal: 16, paddingBottom: 8 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  top: { gap: 12, paddingBottom: 8 },

  chipsScroll: { flexGrow: 0, marginHorizontal: -16 },
  chipsRow: { flexDirection: "row", gap: 6, paddingHorizontal: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  fadeRight: { position: "absolute", right: -16, top: 0, bottom: 0, width: 32 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  chipActive: { backgroundColor: GREEN, borderColor: GREEN },
  chipLabel: { color: "#0d3332", fontWeight: "600" },
  chipLabelActive: { color: "white" },

  card: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    gap: 10,
  },
  progressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressTitle: { fontSize: 15, fontWeight: "700", color: "#0d3332" },
  progressCount: { fontSize: 14, color: "#6B7A72" },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "#E3EBE6",
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 999, backgroundColor: GREEN },

  input: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    fontSize: 16,
    color: "#0d3332",
  },
  addItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: GREEN,
  },
  addItemLabel: { fontSize: 16, fontWeight: "600", color: GREEN },

  tripBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#E3EBE6",
  },
  tripText: { flex: 1, gap: 2 },
  tripTitle: { fontSize: 15, fontWeight: "700", color: "#0d3332" },
  undoButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: GREEN,
  },
  undoLabel: { color: "white", fontWeight: "700" },

  warning: { padding: 12, borderRadius: 12, backgroundColor: "#FFF4DB" },
  warningText: { color: "#7A5B00", fontSize: 14 },

  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: "#6B7A72",
  },
  row: {
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  rowChecked: { opacity: 0.65 },
  rowMain: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  circleChecked: { backgroundColor: GREEN },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "600", color: "#0d3332" },
  subtitle: { fontSize: 13, color: "#6B7A72" },
  amount: { fontSize: 15, fontWeight: "600", color: GREEN },
  struck: { textDecorationLine: "line-through" },

  packChip: {
    marginHorizontal: 14,
    marginBottom: 12,
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#E3EBE6",
  },
  packChipText: { fontSize: 13, color: "#0d3332" },
  packChange: { fontWeight: "700", color: GREEN },

  empty: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 24,
    gap: 6,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#0d3332" },
  emptyText: { fontSize: 15, color: "#6B7A72", textAlign: "center" },

  footer: { paddingHorizontal: 16, paddingVertical: 12 },
  finish: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: GREEN,
  },
  finishDisabled: { opacity: 0.4 },
  finishLabel: { color: "white", fontSize: 16, fontWeight: "700" },

  flex: { flex: 1 },
  pickList: { maxHeight: 280 },
  pickRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 2,
  },
  freeText: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  freeTextLabel: { flex: 1, fontSize: 15, fontWeight: "600", color: GREEN },
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalCard: {
    padding: 20,
    borderRadius: 18,
    backgroundColor: "white",
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#0d3332" },
  modalHint: { fontSize: 14, color: "#6B7A72" },
  error: { color: "#B3261E", fontSize: 14 },
  modalButtons: { flexDirection: "row", gap: 8, justifyContent: "flex-end" },
  modalCancel: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  modalCancelLabel: { color: "#0d3332", fontWeight: "600" },
  modalSave: {
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: GREEN,
  },
});
