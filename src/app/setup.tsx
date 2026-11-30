// First-launch setup: welcome, profile (name + picture), preferences, first meal plan.
// The root layout only shows this screen until setup is finished (see _layout.jsx).

import { useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  ZoomIn,
} from "react-native-reanimated";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import { ChipRow, FormChip } from "@/components/formChip";
import { Colors } from "@/constants/Colors";
import { completeSetup, useAppData } from "@/storage/appStore";
import {
  deleteProfilePicture,
  pickProfilePicture,
  takeProfilePicture,
} from "../../data/util/profilePicture";
import {
  buildStarterPlan,
  countTemplateMeals,
  DEFAULT_PREFERENCES,
  GOAL_PORTION,
  isValidDisplayName,
  MAX_NAME_LENGTH,
  Preferences,
  starterMenu,
  STARTER_TIMES,
  unfilledMealTypes,
} from "../../data/recipe/starter-plan";
import { createEmptyPlan } from "../../data/recipe/meal-plan";
import { DIET, GOAL, MEAL_TYPE, WEEKDAYS } from "../../data/util/types";

type PlanChoice = "starter" | "scratch" | "keep";

// Welcome, then the three steps the progress bar counts
const STEP_COUNT = 3;

const GOAL_HINT: Record<GOAL, string> = {
  [GOAL.WEIGHT_LOSS]: "Slightly smaller portions",
  [GOAL.MAINTENANCE]: "Standard portions",
  [GOAL.MUSCLE_GAIN]: "Larger portions",
};

const FEATURES = [
  { icon: "calendar-outline", text: "Plan your week in a few taps" },
  { icon: "cart-outline", text: "A shopping list that builds itself" },
  { icon: "leaf-outline", text: "Use what you have, waste less" },
] as const;

export default function SetupScreen() {
  const { profile, plan: savedPlan, recipes, ingredients } = useAppData();

  const [step, setStep] = useState(0);
  const [forward, setForward] = useState(true);
  const [name, setName] = useState(profile.name);
  const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);

  // Someone who planned meals before setup existed can keep that plan
  const hasSavedPlan = countTemplateMeals(savedPlan) > 0 ||
    Object.keys(savedPlan.overrides).length > 0;
  const [planChoice, setPlanChoice] = useState<PlanChoice>(
    hasSavedPlan ? "keep" : "starter",
  );

  const menu = useMemo(
    () => starterMenu(prefs, recipes, ingredients),
    [prefs, recipes, ingredients],
  );
  const unfilled = useMemo(
    () => unfilledMealTypes(prefs, recipes, ingredients),
    [prefs, recipes, ingredients],
  );

  const go = (next: number) => {
    setForward(next > step);
    setStep(next);
  };

  const canContinue =
    step === 0 ||
    (step === 1 && isValidDisplayName(name)) ||
    (step === 2 && prefs.meals.length > 0) ||
    step === 3;

  const finish = () => {
    const plan =
      planChoice === "keep"
        ? null
        : planChoice === "scratch"
          ? createEmptyPlan()
          : buildStarterPlan(prefs, recipes, ingredients);
    completeSetup({ profile: { name, avatarUri }, preferences: prefs, plan });
    // The root layout sees setupComplete and opens the Meal Plan tab
  };

  /* ---------- Profile picture ---------- */

  const setPicture = async (source: "library" | "camera") => {
    try {
      const uri =
        source === "library"
          ? await pickProfilePicture(avatarUri)
          : await takeProfilePicture(avatarUri);
      if (uri) setAvatarUri(uri);
    } catch (error) {
      Alert.alert(
        source === "camera" ? "Can't open the camera" : "Can't use that picture",
        source === "camera"
          ? "Allow camera access in your phone's settings, or pick a photo from your gallery."
          : "Try a different picture.",
      );
      console.warn("Profile picture failed", error);
    }
  };

  const removePicture = () => {
    deleteProfilePicture(avatarUri);
    setAvatarUri(undefined);
  };

  /* ---------- Steps ---------- */

  const welcome = (
    <View style={styles.welcome}>
      <Animated.View entering={ZoomIn.duration(500)} style={styles.logo}>
        <MaterialCommunityIcons
          name="leaf-circle-outline"
          size={72}
          color={Colors.primaryDark}
        />
      </Animated.View>
      <Animated.Text
        entering={FadeInDown.delay(200).duration(500)}
        style={styles.brand}
      >
        Mealock
      </Animated.Text>
      <Animated.Text
        entering={FadeInDown.delay(350).duration(500)}
        style={styles.tagline}
      >
        Healthy meals. Less waste.
      </Animated.Text>

      <View style={styles.features}>
        {FEATURES.map((f, i) => (
          <Animated.View
            key={f.text}
            entering={FadeInDown.delay(550 + i * 120).duration(450)}
            style={styles.feature}
          >
            <View style={styles.featureIcon}>
              <Ionicons name={f.icon} size={20} color={Colors.primary} />
            </View>
            <Text style={styles.featureText}>{f.text}</Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );

  const profileStep = (
    <View style={styles.stepBody}>
      <Text style={styles.title}>Let&apos;s get to know you</Text>
      <Text style={styles.subtitle}>
        Your name and picture show on your dashboard.
      </Text>

      <View style={styles.avatarBlock}>
        <View style={styles.avatar}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : name.trim() ? (
            <Text style={styles.avatarInitial}>
              {name.trim().charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Ionicons name="person-outline" size={44} color={Colors.primaryDark} />
          )}
        </View>
        <View style={styles.avatarActions}>
          <SmallButton
            icon="images-outline"
            label="Choose photo"
            onPress={() => setPicture("library")}
          />
          {Platform.OS !== "web" && (
            <SmallButton
              icon="camera-outline"
              label="Take photo"
              onPress={() => setPicture("camera")}
            />
          )}
        </View>
        {avatarUri ? (
          <Pressable onPress={removePicture} hitSlop={8}>
            <Text style={styles.link}>Use the default picture</Text>
          </Pressable>
        ) : (
          <Text style={styles.hint}>Optional, you can skip it</Text>
        )}
      </View>

      <Text style={styles.label}>Your name</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Name or nickname"
        placeholderTextColor={Colors.textMuted}
        maxLength={MAX_NAME_LENGTH}
        autoCapitalize="words"
        autoComplete="name"
        returnKeyType="next"
        onSubmitEditing={() => isValidDisplayName(name) && go(2)}
        style={styles.input}
        accessibilityLabel="Your name"
      />
    </View>
  );

  const toggleMeal = (type: MEAL_TYPE) =>
    setPrefs((p) => ({
      ...p,
      meals: p.meals.includes(type)
        ? p.meals.filter((t) => t !== type)
        : [...p.meals, type],
    }));

  const preferencesStep = (
    <View style={styles.stepBody}>
      <Text style={styles.title}>How do you eat?</Text>
      <Text style={styles.subtitle}>
        We use this to build your first week. You can change every meal later.
      </Text>

      <Text style={styles.label}>Goal</Text>
      <ChipRow>
        {Object.values(GOAL).map((g) => (
          <FormChip
            key={g}
            label={g}
            active={prefs.goal === g}
            onPress={() => setPrefs((p) => ({ ...p, goal: g }))}
          />
        ))}
      </ChipRow>
      <Text style={styles.hint}>
        {GOAL_HINT[prefs.goal]}
        {GOAL_PORTION[prefs.goal] !== 1
          ? ` (${Math.round(GOAL_PORTION[prefs.goal] * 100)}%)`
          : ""}
      </Text>

      <Text style={styles.label}>Diet</Text>
      <ChipRow>
        {Object.values(DIET).map((d) => (
          <FormChip
            key={d}
            label={d === DIET.NONE ? "No restrictions" : d}
            active={prefs.diet === d}
            onPress={() => setPrefs((p) => ({ ...p, diet: d }))}
          />
        ))}
      </ChipRow>

      <Text style={styles.label}>Meals per day</Text>
      <View style={styles.mealToggles}>
        {Object.values(MEAL_TYPE).map((type) => {
          const on = prefs.meals.includes(type);
          return (
            <Pressable
              key={type}
              onPress={() => toggleMeal(type)}
              style={[styles.mealToggle, on && styles.mealToggleOn]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <Ionicons
                name={on ? "checkbox" : "square-outline"}
                size={22}
                color={on ? Colors.primary : Colors.textMuted}
              />
              <Text style={styles.mealToggleText}>{type}</Text>
              <Text style={styles.mealToggleTime}>{STARTER_TIMES[type]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>
        {prefs.meals.length === 0
          ? "Pick at least one meal."
          : `${prefs.meals.length} meal${prefs.meals.length === 1 ? "" : "s"} a day`}
      </Text>
    </View>
  );

  const days = Object.values(WEEKDAYS);
  const planStep = (
    <View style={styles.stepBody}>
      <Text style={styles.title}>Your first meal plan</Text>
      <Text style={styles.subtitle}>
        This becomes your usual week. Any day can still be changed on its own.
      </Text>

      {hasSavedPlan && (
        <PlanOption
          icon="time-outline"
          title="Keep my current plan"
          text="Leave the meals you already planned as they are."
          selected={planChoice === "keep"}
          onPress={() => setPlanChoice("keep")}
        />
      )}
      <PlanOption
        icon="sparkles-outline"
        title="Starter plan"
        text={`A ${prefs.diet === DIET.NONE ? "" : prefs.diet.toLowerCase() + " "}week made from our recipes, ${prefs.meals.length} meal${prefs.meals.length === 1 ? "" : "s"} a day.`}
        selected={planChoice === "starter"}
        onPress={() => setPlanChoice("starter")}
      />
      <PlanOption
        icon="create-outline"
        title="Start from scratch"
        text="An empty week. Add your own recipes and ingredients."
        selected={planChoice === "scratch"}
        onPress={() => setPlanChoice("scratch")}
      />

      {planChoice === "starter" && (
        <Animated.View entering={FadeIn.duration(250)} style={styles.preview}>
          <Text style={styles.previewTitle}>Your week</Text>
          {days.map((day) => (
            <View key={day} style={styles.previewDay}>
              <Text style={styles.previewDayName}>{day.slice(0, 3)}</Text>
              <Text style={styles.previewMeals} numberOfLines={2}>
                {menu[day].length > 0
                  ? menu[day].map((m) => m.recipe.name).join(" · ")
                  : "Nothing planned"}
              </Text>
            </View>
          ))}
          {unfilled.length > 0 && (
            <Text style={styles.warning}>
              No {prefs.diet.toLowerCase()} recipe for{" "}
              {unfilled.map((t) => t.toLowerCase()).join(", ")} yet. Those
              meals stay empty for you to fill in.
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );

  const content = [welcome, profileStep, preferencesStep, planStep][step];
  const isLast = step === STEP_COUNT;

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {step > 0 && (
          <View style={styles.topBar}>
            <Pressable
              onPress={() => go(step - 1)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Ionicons name="chevron-back" size={26} color={Colors.primaryDark} />
            </Pressable>
            <View style={styles.progress}>
              {Array.from({ length: STEP_COUNT }, (_, i) => (
                <View
                  key={i}
                  style={[styles.progressSegment, i < step && styles.progressDone]}
                />
              ))}
            </View>
            <Text style={styles.stepCount}>
              {step}/{STEP_COUNT}
            </Text>
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Keyed by step so each step slides in from the side it comes from */}
          <Animated.View
            key={step}
            entering={(forward ? FadeInRight : FadeInLeft).duration(280)}
            exiting={FadeOut.duration(120)}
          >
            {content}
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={[styles.primary, !canContinue && styles.primaryDisabled]}
            disabled={!canContinue}
            onPress={isLast ? finish : () => go(step + 1)}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canContinue }}
          >
            <Text style={styles.primaryText}>
              {step === 0 ? "Get started" : isLast ? "Finish setup" : "Continue"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

/* ---------- Small pieces ---------- */

function SmallButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.smallButton} onPress={onPress} accessibilityRole="button">
      <Ionicons name={icon} size={18} color={Colors.primaryDark} />
      <Text style={styles.smallButtonText}>{label}</Text>
    </Pressable>
  );
}

function PlanOption({
  icon,
  title,
  text,
  selected,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      <View style={[styles.optionIcon, selected && styles.optionIconSelected]}>
        <Ionicons
          name={icon}
          size={20}
          color={selected ? "white" : Colors.primaryDark}
        />
      </View>
      <View style={styles.flex}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionText}>{text}</Text>
      </View>
      <Ionicons
        name={selected ? "radio-button-on" : "radio-button-off"}
        size={22}
        color={selected ? Colors.primary : Colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 32, flexGrow: 1 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  progress: { flex: 1, flexDirection: "row", gap: 6 },
  progressSegment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  progressDone: { backgroundColor: Colors.primary },
  stepCount: { fontSize: 13, color: Colors.textMuted, minWidth: 28, textAlign: "right" },

  welcome: { flex: 1, alignItems: "center", paddingTop: 48 },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { fontSize: 36, fontWeight: "800", color: "#0d3332", marginTop: 20 },
  tagline: { fontSize: 17, color: Colors.textMuted, marginTop: 6 },
  features: { alignSelf: "stretch", gap: 12, marginTop: 40 },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { fontSize: 15, color: Colors.textDark, flex: 1 },

  stepBody: { gap: 8 },
  title: { fontSize: 26, fontWeight: "700", color: "#0d3332" },
  subtitle: { fontSize: 15, color: Colors.textMuted, marginBottom: 8 },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.primaryDark,
    marginTop: 16,
    marginBottom: 4,
  },
  hint: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  link: { fontSize: 14, color: Colors.primary, fontWeight: "600", marginTop: 4 },
  warning: { fontSize: 13, color: Colors.statCostText, marginTop: 8 },

  avatarBlock: { alignItems: "center", gap: 12, marginVertical: 8 },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarInitial: { fontSize: 44, fontWeight: "700", color: Colors.primaryDark },
  avatarActions: { flexDirection: "row", gap: 8 },
  smallButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  smallButtonText: { fontSize: 14, fontWeight: "600", color: Colors.primaryDark },

  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.textDark,
  },

  mealToggles: { gap: 8 },
  mealToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 12,
  },
  mealToggleOn: { borderColor: Colors.primary },
  mealToggleText: { flex: 1, fontSize: 15, color: Colors.textDark },
  mealToggleTime: { fontSize: 13, color: Colors.textMuted },

  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 4,
  },
  optionSelected: { borderColor: Colors.primary, backgroundColor: "#F2FAF5" },
  optionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  optionIconSelected: { backgroundColor: Colors.primary },
  optionTitle: { fontSize: 16, fontWeight: "700", color: Colors.textDark },
  optionText: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },

  preview: {
    marginTop: 12,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  previewTitle: { fontSize: 15, fontWeight: "700", color: Colors.primaryDark },
  previewDay: { flexDirection: "row", gap: 10 },
  previewDayName: { width: 36, fontSize: 13, fontWeight: "700", color: Colors.textDark },
  previewMeals: { flex: 1, fontSize: 13, color: Colors.textMuted },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  primary: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: "center",
  },
  primaryDisabled: { opacity: 0.4 },
  primaryText: { color: Colors.textOnPrimary, fontSize: 16, fontWeight: "700" },
});
