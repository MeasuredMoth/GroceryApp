import { createQuantity } from "../../data/recipe/quantity";
import { createRecipe, Recipe } from "../../data/recipe/recipe";
import {
  IMPERIAL_UNITS,
  LITERAL_UNIT,
  MEAL_TYPE,
  METRIC_UNIT,
  RECIPE_CATEGORY,
  UNITS,
} from "../../data/util/types";

const item = (ingredientId: string, amount: number, unit: UNITS) => ({
  ingredientId,
  quantity: createQuantity(amount, unit),
});
const G = METRIC_UNIT.GRAM;
const ML = METRIC_UNIT.MILILITER;
const PC = LITERAL_UNIT.PIECE;
const CUP = IMPERIAL_UNITS.CUP;

export const recipes: Recipe[] = [
  // BREAKFAST

  createRecipe(
    "Overnight Oats",
    [
      { ingredientId: "oats", quantity: createQuantity(80, METRIC_UNIT.GRAM) },
      {
        ingredientId: "milk",
        quantity: createQuantity(200, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "banana",
        quantity: createQuantity(1, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "peanut-butter",
        quantity: createQuantity(20, METRIC_UNIT.GRAM),
      },
      { ingredientId: "honey", quantity: createQuantity(0, METRIC_UNIT.GRAM) },
    ],
    { id: "recipe-overnight-oats", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Scrambled Eggs & Toast",
    [
      { ingredientId: "eggs", quantity: createQuantity(3, LITERAL_UNIT.PIECE) },
      {
        ingredientId: "bread",
        quantity: createQuantity(2, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "butter",
        quantity: createQuantity(10, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "milk",
        quantity: createQuantity(30, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-scrambled-eggs", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Greek Yogurt Bowl",
    [
      {
        ingredientId: "greek-yogurt",
        quantity: createQuantity(200, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "granola",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "blueberries",
        quantity: createQuantity(80, METRIC_UNIT.GRAM),
      },
      { ingredientId: "honey", quantity: createQuantity(15, METRIC_UNIT.GRAM) },
      {
        ingredientId: "banana",
        quantity: createQuantity(1, LITERAL_UNIT.PIECE),
      },
    ],
    { id: "recipe-yogurt-bowl", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Banana Pancakes",
    [
      {
        ingredientId: "banana",
        quantity: createQuantity(1, LITERAL_UNIT.PIECE),
      },
      { ingredientId: "eggs", quantity: createQuantity(2, LITERAL_UNIT.PIECE) },
      {
        ingredientId: "flour",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "milk",
        quantity: createQuantity(100, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "baking-powder",
        quantity: createQuantity(5, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-banana-pancakes", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  // LUNCH

  createRecipe(
    "Chicken Rice Bowl",
    [
      {
        ingredientId: "chicken-breast",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      { ingredientId: "rice", quantity: createQuantity(100, METRIC_UNIT.GRAM) },
      {
        ingredientId: "broccoli",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "soy-sauce",
        quantity: createQuantity(15, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-chicken-rice", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Tuna Pasta",
    [
      {
        ingredientId: "pasta",
        quantity: createQuantity(120, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "canned-tuna",
        quantity: createQuantity(120, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato-sauce",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "parmesan",
        quantity: createQuantity(15, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-tuna-pasta", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Chickpea Salad",
    [
      {
        ingredientId: "chickpeas",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "cucumber",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      { ingredientId: "feta", quantity: createQuantity(40, METRIC_UNIT.GRAM) },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "lemon",
        quantity: createQuantity(0.5, LITERAL_UNIT.PIECE),
      },
    ],
    { id: "recipe-chickpea-salad", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Turkey Sandwich",
    [
      {
        ingredientId: "bread",
        quantity: createQuantity(2, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "turkey-breast",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "cheese",
        quantity: createQuantity(30, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "lettuce",
        quantity: createQuantity(20, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-turkey-sandwich", category: RECIPE_CATEGORY.LUNCH },
  ),

  // DINNER

  createRecipe(
    "Salmon & Roasted Potatoes",
    [
      {
        ingredientId: "salmon",
        quantity: createQuantity(180, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "potatoes",
        quantity: createQuantity(250, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "broccoli",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(15, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "lemon",
        quantity: createQuantity(0.5, LITERAL_UNIT.PIECE),
      },
    ],
    { id: "recipe-salmon-potatoes", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Spaghetti Bolognese",
    [
      {
        ingredientId: "pasta",
        quantity: createQuantity(120, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "ground-beef",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato-sauce",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      { ingredientId: "onion", quantity: createQuantity(50, METRIC_UNIT.GRAM) },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "parmesan",
        quantity: createQuantity(15, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-bolognese", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Chicken Quesadillas",
    [
      {
        ingredientId: "chicken-breast",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tortilla",
        quantity: createQuantity(2, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "cheese",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "bell-pepper",
        quantity: createQuantity(80, METRIC_UNIT.GRAM),
      },
      { ingredientId: "onion", quantity: createQuantity(40, METRIC_UNIT.GRAM) },
    ],
    { id: "recipe-chicken-quesadillas", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Vegetable Fried Rice",
    [
      { ingredientId: "rice", quantity: createQuantity(100, METRIC_UNIT.GRAM) },
      { ingredientId: "eggs", quantity: createQuantity(2, LITERAL_UNIT.PIECE) },
      { ingredientId: "peas", quantity: createQuantity(50, METRIC_UNIT.GRAM) },
      {
        ingredientId: "carrots",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "soy-sauce",
        quantity: createQuantity(15, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-fried-rice", category: RECIPE_CATEGORY.DINNER },
  ),

  // SNACKS

  createRecipe(
    "Peanut Butter Banana Toast",
    [
      {
        ingredientId: "bread",
        quantity: createQuantity(2, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "peanut-butter",
        quantity: createQuantity(30, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "banana",
        quantity: createQuantity(1, LITERAL_UNIT.PIECE),
      },
      { ingredientId: "honey", quantity: createQuantity(10, METRIC_UNIT.GRAM) },
    ],
    { id: "recipe-banana-toast", category: RECIPE_CATEGORY.SNACK },
  ),

  createRecipe(
    "Protein Yogurt Bowl",
    [
      {
        ingredientId: "greek-yogurt",
        quantity: createQuantity(200, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "protein-powder",
        quantity: createQuantity(30, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "strawberries",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "granola",
        quantity: createQuantity(30, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-protein-yogurt", category: RECIPE_CATEGORY.SNACK },
  ),

  // PLANT-BASED AND LOW-CARB
  // So every diet picked during setup gets a starter plan (see data/recipe/starter-plan.ts)

  createRecipe(
    "Peanut Butter Oat Bowl",
    [
      { ingredientId: "oats", quantity: createQuantity(80, METRIC_UNIT.GRAM) },
      {
        ingredientId: "banana",
        quantity: createQuantity(1, LITERAL_UNIT.PIECE),
      },
      {
        ingredientId: "peanut-butter",
        quantity: createQuantity(20, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "blueberries",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-pb-oat-bowl", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Cheese & Pepper Omelette",
    [
      { ingredientId: "eggs", quantity: createQuantity(3, LITERAL_UNIT.PIECE) },
      {
        ingredientId: "cheese",
        quantity: createQuantity(30, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "bell-pepper",
        quantity: createQuantity(50, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "butter",
        quantity: createQuantity(10, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-cheese-omelette", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Chickpea Veggie Bowl",
    [
      {
        ingredientId: "chickpeas",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      { ingredientId: "rice", quantity: createQuantity(100, METRIC_UNIT.GRAM) },
      {
        ingredientId: "bell-pepper",
        quantity: createQuantity(80, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "cucumber",
        quantity: createQuantity(80, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "lemon",
        quantity: createQuantity(0.5, LITERAL_UNIT.PIECE),
      },
    ],
    { id: "recipe-chickpea-bowl", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Tuna Salad",
    [
      {
        ingredientId: "canned-tuna",
        quantity: createQuantity(120, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "lettuce",
        quantity: createQuantity(60, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "cucumber",
        quantity: createQuantity(80, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato",
        quantity: createQuantity(60, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(15, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-tuna-salad", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Pasta Pomodoro",
    [
      {
        ingredientId: "pasta",
        quantity: createQuantity(120, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "tomato-sauce",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      { ingredientId: "onion", quantity: createQuantity(40, METRIC_UNIT.GRAM) },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-pasta-pomodoro", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Veggie Stir-Fry Rice",
    [
      { ingredientId: "rice", quantity: createQuantity(100, METRIC_UNIT.GRAM) },
      {
        ingredientId: "broccoli",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "carrots",
        quantity: createQuantity(60, METRIC_UNIT.GRAM),
      },
      { ingredientId: "peas", quantity: createQuantity(60, METRIC_UNIT.GRAM) },
      {
        ingredientId: "soy-sauce",
        quantity: createQuantity(15, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "olive-oil",
        quantity: createQuantity(10, METRIC_UNIT.MILILITER),
      },
    ],
    { id: "recipe-veggie-stir-fry", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Salmon & Buttered Broccoli",
    [
      {
        ingredientId: "salmon",
        quantity: createQuantity(180, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "broccoli",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "butter",
        quantity: createQuantity(15, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "lemon",
        quantity: createQuantity(0.5, LITERAL_UNIT.PIECE),
      },
    ],
    { id: "recipe-salmon-broccoli", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Berries & Yogurt",
    [
      {
        ingredientId: "greek-yogurt",
        quantity: createQuantity(150, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "strawberries",
        quantity: createQuantity(60, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-berries-yogurt", category: RECIPE_CATEGORY.SNACK },
  ),

  createRecipe(
    "Veggie Sticks & Peanut Butter",
    [
      {
        ingredientId: "carrots",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "cucumber",
        quantity: createQuantity(100, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "peanut-butter",
        quantity: createQuantity(25, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-veggie-sticks", category: RECIPE_CATEGORY.SNACK },
  ),

  // DESSERT

  createRecipe(
    "Chocolate Mug Cake",
    [
      { ingredientId: "flour", quantity: createQuantity(40, METRIC_UNIT.GRAM) },
      {
        ingredientId: "cocoa-powder",
        quantity: createQuantity(15, METRIC_UNIT.GRAM),
      },
      { ingredientId: "sugar", quantity: createQuantity(25, METRIC_UNIT.GRAM) },
      {
        ingredientId: "milk",
        quantity: createQuantity(50, METRIC_UNIT.MILILITER),
      },
      {
        ingredientId: "butter",
        quantity: createQuantity(15, METRIC_UNIT.GRAM),
      },
      {
        ingredientId: "baking-powder",
        quantity: createQuantity(3, METRIC_UNIT.GRAM),
      },
    ],
    { id: "recipe-chocolate-mug-cake", category: RECIPE_CATEGORY.DESSERT },
  ),
  // ---------- MORE BREAKFAST ----------

  createRecipe(
    "Avocado Toast with Egg",
    [
      item("whole-wheat-bread", 2, PC),
      item("avocado", 0.5, PC), // fractional piece
      item("eggs", 2, PC),
      item("salt", 1, G), // tiny amounts
      item("black-pepper", 0.5, G),
    ],
    { id: "recipe-avocado-toast", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Spinach & Mushroom Omelette",
    [
      item("eggs", 3, PC),
      item("spinach", 60, G), // spinach and mushrooms are expired in the demo pantry
      item("mushrooms", 80, G),
      item("feta", 30, G),
      item("butter", 10, G),
    ],
    { id: "recipe-spinach-omelette", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Chia Pudding",
    [
      item("chia-seeds", 30, G),
      item("almond-milk", 250, ML),
      item("maple-syrup", 15, ML),
      item("strawberries", 60, G),
    ],
    { id: "recipe-chia-pudding", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Warm Cinnamon Porridge",
    [
      item("oats", 60, G),
      item("milk", 1, CUP), // imperial unit on a metric pantry
      item("apple", 1, PC),
      item("cinnamon", 1, G),
      item("honey", 10, G),
    ],
    { id: "recipe-cinnamon-porridge", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Tofu Scramble",
    [
      item("tofu", 200, G),
      item("spinach", 50, G),
      item("onion", 40, G),
      item("bell-pepper", 50, G),
      item("olive-oil", 10, ML),
      item("paprika", 2, G),
      item("salt", 1, G),
    ],
    { id: "recipe-tofu-scramble", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  createRecipe(
    "Banana Protein Smoothie",
    [
      item("banana", 1, PC), // banana is out of stock in the demo pantry
      item("protein-powder", 30, G),
      item("milk", 250, ML),
      item("peanut-butter", 15, G),
      item("spinach", 30, G),
    ],
    { id: "recipe-protein-smoothie", category: RECIPE_CATEGORY.BREAKFAST },
  ),

  // ---------- MORE LUNCH ----------

  createRecipe(
    "Lentil Soup",
    [
      item("lentils", 100, G),
      item("carrots", 80, G),
      item("onion", 60, G),
      item("celery", 40, G),
      item("garlic", 2, PC),
      item("vegetable-broth", 500, ML),
      item("olive-oil", 10, ML),
      item("cumin", 2, G),
      item("salt", 2, G),
    ],
    { id: "recipe-lentil-soup", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Quinoa Power Bowl",
    [
      item("quinoa", 80, G),
      item("black-beans", 100, G),
      item("corn", 60, G),
      item("avocado", 0.5, PC),
      item("bell-pepper", 60, G),
      item("lemon", 0.5, PC),
      item("olive-oil", 10, ML),
    ],
    { id: "recipe-quinoa-bowl", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Chicken Yogurt Wrap",
    [
      item("tortilla", 1, PC),
      item("chicken-breast", 120, G),
      item("lettuce", 40, G),
      item("greek-yogurt", 30, G),
      item("parmesan", 10, G),
    ],
    { id: "recipe-chicken-wrap", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Lemon Shrimp Couscous",
    [
      item("shrimp", 150, G),
      item("couscous", 80, G),
      item("zucchini", 100, G),
      item("garlic", 1, PC),
      item("lemon", 0.5, PC),
      item("olive-oil", 10, ML),
    ],
    { id: "recipe-shrimp-couscous", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Hummus Veggie Wrap",
    [
      item("tortilla", 1, PC),
      item("hummus", 60, G),
      item("cucumber", 60, G),
      item("carrots", 40, G),
      item("spinach", 20, G),
      item("bell-pepper", 40, G),
    ],
    { id: "recipe-hummus-wrap", category: RECIPE_CATEGORY.LUNCH },
  ),

  createRecipe(
    "Tomato Mozzarella Salad",
    [
      item("tomato", 2, PC), // tomato counted in pieces elsewhere it is grams
      item("mozzarella", 100, G),
      item("basil", 3, G),
      item("olive-oil", 10, ML),
      item("balsamic-vinegar", 10, ML),
    ],
    { id: "recipe-caprese", category: RECIPE_CATEGORY.LUNCH },
  ),

  // ---------- MORE DINNER ----------

  createRecipe(
    "Steak & Sweet Potato",
    [
      item("beef-steak", 200, G),
      item("sweet-potato", 1, PC),
      item("asparagus", 100, G),
      item("butter", 10, G),
      item("garlic", 1, PC),
      item("salt", 2, G),
      item("black-pepper", 1, G),
    ],
    { id: "recipe-steak-sweet-potato", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Coconut Chicken Curry",
    [
      item("chicken-breast", 150, G),
      item("coconut-milk", 200, ML),
      item("rice", 100, G),
      item("onion", 50, G),
      item("garlic", 2, PC),
      item("spinach", 50, G),
      item("cumin", 2, G),
      item("paprika", 2, G),
    ],
    { id: "recipe-chicken-curry", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Mushroom Risotto",
    [
      item("rice", 100, G),
      item("mushrooms", 120, G),
      item("onion", 40, G),
      item("vegetable-broth", 400, ML),
      item("parmesan", 20, G),
      item("butter", 10, G),
    ],
    { id: "recipe-mushroom-risotto", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Baked Cod & Potatoes",
    [
      item("cod", 180, G),
      item("green-beans", 150, G),
      item("potatoes", 200, G),
      item("lemon", 0.5, PC),
      item("olive-oil", 10, ML),
    ],
    { id: "recipe-baked-cod", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Tofu Noodle Stir-Fry",
    [
      item("tofu", 200, G),
      item("noodles", 100, G),
      item("broccoli", 100, G),
      item("bell-pepper", 60, G),
      item("soy-sauce", 20, ML),
      item("coconut-oil", 10, ML),
      item("garlic", 1, PC),
    ],
    { id: "recipe-tofu-noodles", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Pork Loin with Quinoa",
    [
      item("pork-loin", 180, G),
      item("quinoa", 80, G),
      item("green-beans", 100, G),
      item("mustard", 10, G),
    ],
    { id: "recipe-pork-quinoa", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Keto Chicken & Cauliflower",
    [
      item("chicken-breast", 180, G),
      item("cauliflower", 200, G),
      item("butter", 15, G),
      item("cheese", 30, G),
      item("salt", 1, G),
    ],
    { id: "recipe-keto-chicken", category: RECIPE_CATEGORY.DINNER },
  ),

  // Edge cases: big amounts and a very long title
  createRecipe(
    "Big-Batch Beef Chili",
    [
      item("ground-beef", 500, G),
      item("kidney-beans", 400, G),
      item("black-beans", 300, G),
      item("tomato-sauce", 500, G), // tomato sauce is out of stock in the demo pantry
      item("onion", 200, G),
      item("bell-pepper", 200, G),
      item("garlic", 4, PC),
      item("cumin", 6, G),
      item("paprika", 6, G),
      item("salt", 5, G),
    ],
    { id: "recipe-big-batch-chili", category: RECIPE_CATEGORY.DINNER },
  ),

  createRecipe(
    "Slow-Roasted Mediterranean Chicken with Zucchini, Eggplant and Herbs",
    [
      item("chicken-breast", 200, G),
      item("zucchini", 100, G),
      item("eggplant", 1, PC),
      item("bell-pepper", 80, G),
      item("garlic", 2, PC),
      item("olive-oil", 15, ML),
      item("oregano", 2, G),
      item("balsamic-vinegar", 10, ML),
    ],
    { id: "recipe-med-chicken", category: RECIPE_CATEGORY.DINNER },
  ),

  // ---------- MORE SNACKS ----------

  createRecipe(
    "Apple & Peanut Butter",
    [item("apple", 1, PC), item("peanut-butter", 20, G)],
    { id: "recipe-apple-pb", category: RECIPE_CATEGORY.SNACK },
  ),

  createRecipe(
    "Handful of Almonds",
    [
      item("almonds", 30, G), // single ingredient
    ],
    { id: "recipe-almonds", category: RECIPE_CATEGORY.SNACK },
  ),

  createRecipe(
    "Hummus & Carrot Sticks",
    [item("hummus", 60, G), item("carrots", 100, G)],
    { id: "recipe-hummus-carrots", category: RECIPE_CATEGORY.SNACK },
  ),

  createRecipe(
    "Trail Mix",
    [
      item("almonds", 20, G),
      item("walnuts", 15, G),
      item("cashews", 15, G),
      item("dark-chocolate", 10, G),
    ],
    { id: "recipe-trail-mix", category: RECIPE_CATEGORY.SNACK },
  ),

  // ---------- MORE DESSERT ----------

  createRecipe(
    "Chocolate Banana Bites",
    [
      item("banana", 1, PC),
      item("dark-chocolate", 20, G),
      item("walnuts", 10, G),
    ],
    { id: "recipe-choc-banana", category: RECIPE_CATEGORY.DESSERT },
  ),

  createRecipe(
    "Berry Oat Crumble",
    [
      item("raspberries", 100, G),
      item("blueberries", 50, G),
      item("oats", 40, G),
      item("flour", 20, G),
      item("butter", 20, G),
      item("sugar", 15, G),
      item("cinnamon", 1, G),
    ],
    { id: "recipe-berry-crumble", category: RECIPE_CATEGORY.DESSERT },
  ),

  createRecipe(
    "Mango Coconut Cup",
    [item("mango", 1, PC), item("coconut-milk", 100, ML), item("honey", 10, G)],
    { id: "recipe-mango-coconut", category: RECIPE_CATEGORY.DESSERT },
  ),
];
