import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DEFAULT_FILTERS,
  ExpiryFilter,
  PantryFilters,
  SortOption,
  StockFilter,
} from "@/components/pantryFilters";

interface Option<T extends string> {
  value: T;
  label: string;
}

const EXPIRY_OPTIONS: Option<ExpiryFilter>[] = [
  { value: "any", label: "Any" },
  { value: "soon", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "fresh", label: "Fresh" },
  { value: "none", label: "No date" },
];

const STOCK_OPTIONS: Option<StockFilter>[] = [
  { value: "any", label: "Any" },
  { value: "in", label: "In stock" },
  { value: "out", label: "Out of stock" },
];

const SORT_OPTIONS: Option<SortOption>[] = [
  { value: "name", label: "Name (A-Z)" },
  { value: "expiry", label: "Expiry (soonest)" },
  { value: "quantity", label: "Quantity (low to high)" },
];

interface Props {
  visible: boolean;
  filters: PantryFilters;
  onApply: (filters: PantryFilters) => void;
  onClose: () => void;
  /** Lets the apply button show a live count for the current draft. */
  getResultCount: (draft: PantryFilters) => number;
}

function Group<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function PantryFilterSheet({
  visible,
  filters,
  onApply,
  onClose,
  getResultCount,
}: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<PantryFilters>(filters);

  // Start from the applied filters each time the sheet opens.
  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const count = getResultCount(draft);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close filters"
        />

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <Pressable
              onPress={() => setDraft(DEFAULT_FILTERS)}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.reset}>Reset all</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Group
              title="Expiry"
              options={EXPIRY_OPTIONS}
              value={draft.expiry}
              onChange={(expiry) => setDraft((d) => ({ ...d, expiry }))}
            />
            <Group
              title="Stock"
              options={STOCK_OPTIONS}
              value={draft.stock}
              onChange={(stock) => setDraft((d) => ({ ...d, stock }))}
            />
            <Group
              title="Sort by"
              options={SORT_OPTIONS}
              value={draft.sort}
              onChange={(sort) => setDraft((d) => ({ ...d, sort }))}
            />
          </ScrollView>

          <Pressable
            onPress={() => onApply(draft)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.apply,
              pressed && styles.applyPressed,
            ]}
          >
            <Text style={styles.applyText}>
              Show {count} {count === 1 ? "item" : "items"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const GREEN = "#0f4d3a";

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    maxHeight: "85%",
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D4D4D4",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: "700", color: "#171717" },
  reset: { fontSize: 14, fontWeight: "600", color: GREEN },
  group: { marginTop: 16 },
  groupTitle: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "600",
    color: "#737373",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
  },
  chipSelected: { backgroundColor: GREEN },
  chipText: { fontSize: 14, fontWeight: "500", color: "#404040" },
  chipTextSelected: { color: "#FFFFFF" },
  apply: {
    marginTop: 20,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: GREEN,
  },
  applyPressed: { opacity: 0.85 },
  applyText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
});
