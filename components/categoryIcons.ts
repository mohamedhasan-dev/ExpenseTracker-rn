import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

export type IconGroup = {
  label: string;
  icons: IconName[];
};

/**
 * Curated icon set for custom categories.
 * Every name is checked at build time against MaterialCommunityIcons.glyphMap.
 * Grouped so the user can scan visually without scrolling through hundreds.
 */
export const ICON_GROUPS: IconGroup[] = [
  {
    label: "Food",
    icons: [
      "food-apple-outline",
      "coffee",
      "pizza",
      "silverware-fork-knife",
      "ice-cream",
    ],
  },
  {
    label: "Transport",
    icons: [
      "car-outline",
      "bus",
      "train",
      "gas-station",
      "bicycle",
    ],
  },
  {
    label: "Bills",
    icons: [
      "receipt-text-outline",
      "flash-outline",
      "water-outline",
      "wifi",
      "phone-outline",
    ],
  },
  {
    label: "Health",
    icons: [
      "hospital-box-outline",
      "pill",
      "heart-pulse",
      "medical-bag",
      "stethoscope",
    ],
  },
  {
    label: "Shopping",
    icons: [
      "shopping-outline",
      "cart-outline",
      "tag-outline",
      "tshirt-crew-outline",
      "shoe-sneaker",
    ],
  },
  {
    label: "Work",
    icons: [
      "briefcase-outline",
      "laptop",
      "code-tags",
      "pencil-outline",
      "chart-line",
    ],
  },
  {
    label: "Travel",
    icons: [
      "airplane",
      "bag-suitcase-outline",
      "map-marker-outline",
      "compass-outline",
      "beach",
    ],
  },
  {
    label: "Home",
    icons: [
      "home-outline",
      "sofa-outline",
      "bed-outline",
      "tools",
      "broom",
    ],
  },
  {
    label: "Pets",
    icons: [
      "paw",
      "dog",
      "cat",
      "fishbowl-outline",
      "bone",
    ],
  },
  {
    label: "Fitness",
    icons: [
      "dumbbell",
      "run",
      "yoga",
      "bike",
      "swim",
    ],
  },
  {
    label: "Gifts",
    icons: [
      "gift-outline",
      "party-popper",
      "balloon",
      "cake-variant-outline",
      "flower-outline",
    ],
  },
  {
    label: "Miscellaneous",
    icons: [
      "dots-horizontal-circle-outline",
      "star-outline",
      "camera-outline",
      "book-open-page-variant-outline",
      "help-circle-outline",
    ],
  },
];

/** Flat array of all curated icons (~60 icons) */
export const ALL_CURATED_ICONS: IconName[] = ICON_GROUPS.flatMap((g) => g.icons);

// Array of all valid MaterialCommunityIcons glyph names
const ALL_GLYPH_NAMES = Object.keys(MaterialCommunityIcons.glyphMap) as IconName[];

/**
 * Searches the curated collection first, then falls back to the complete
 * installed MaterialCommunityIcons collection. Only returns verified icon names.
 */
export function searchIcons(query: string): IconName[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const results: IconName[] = [];
  const seen = new Set<string>();

  // 1. Search curated icons first
  for (const icon of ALL_CURATED_ICONS) {
    if (icon.toLowerCase().includes(q)) {
      results.push(icon);
      seen.add(icon);
    }
  }

  // 2. Search fallback against the complete installed glyph collection
  for (const icon of ALL_GLYPH_NAMES) {
    if (!seen.has(icon) && icon.toLowerCase().includes(q)) {
      results.push(icon);
      seen.add(icon);
      if (results.length >= 60) break; // Keep UI responsive
    }
  }

  return results;
}

/**
 * Common keyword hints for automatic icon suggestions based on category name.
 * e.g. Coffee -> coffee, Rent -> home-outline, Fuel -> gas-station
 */
const NAME_HINTS: Record<string, IconName> = {
  coffee: "coffee",
  cafe: "coffee",
  tea: "coffee",
  espresso: "coffee",
  latte: "coffee",
  cappuccino: "coffee",
  starbucks: "coffee",

  rent: "home-outline",
  home: "home-outline",
  house: "home-outline",
  apartment: "home-outline",
  flat: "home-outline",
  mortgage: "home-outline",

  fuel: "gas-station",
  petrol: "gas-station",
  diesel: "gas-station",
  gas: "gas-station",
  cng: "gas-station",

  food: "food-apple-outline",
  lunch: "silverware-fork-knife",
  dinner: "silverware-fork-knife",
  breakfast: "silverware-fork-knife",
  meal: "silverware-fork-knife",
  snack: "food-apple-outline",
  restaurant: "silverware-fork-knife",
  dining: "silverware-fork-knife",
  pizza: "pizza",
  burger: "food-apple-outline",
  icecream: "ice-cream",
  dessert: "ice-cream",

  grocery: "cart-outline",
  groceries: "cart-outline",
  supermarket: "cart-outline",
  market: "cart-outline",
  vegetables: "food-apple-outline",
  fruits: "food-apple-outline",

  shopping: "shopping-outline",
  clothes: "tshirt-crew-outline",
  clothing: "tshirt-crew-outline",
  dress: "tshirt-crew-outline",
  shoes: "shoe-sneaker",
  sneakers: "shoe-sneaker",
  amazon: "shopping-outline",

  car: "car-outline",
  taxi: "car-outline",
  cab: "car-outline",
  uber: "car-outline",
  ola: "car-outline",
  bus: "bus",
  train: "train",
  metro: "train",
  subway: "train",
  bike: "bike",
  bicycle: "bicycle",
  cycle: "bicycle",

  travel: "airplane",
  flight: "airplane",
  vacation: "beach",
  trip: "bag-suitcase-outline",
  tour: "compass-outline",
  hotel: "bag-suitcase-outline",

  bills: "receipt-text-outline",
  bill: "receipt-text-outline",
  utility: "receipt-text-outline",
  electricity: "flash-outline",
  power: "flash-outline",
  electric: "flash-outline",
  water: "water-outline",
  wifi: "wifi",
  internet: "wifi",
  broadband: "wifi",
  phone: "phone-outline",
  mobile: "phone-outline",
  recharge: "phone-outline",

  health: "heart-pulse",
  medical: "medical-bag",
  medicine: "pill",
  pharma: "pill",
  pharmacy: "pill",
  doctor: "stethoscope",
  clinic: "hospital-box-outline",
  hospital: "hospital-box-outline",

  gym: "dumbbell",
  workout: "dumbbell",
  fitness: "dumbbell",
  exercise: "dumbbell",
  run: "run",
  running: "run",
  jogging: "run",
  yoga: "yoga",
  swim: "swim",
  swimming: "swim",

  work: "briefcase-outline",
  salary: "briefcase-outline",
  wage: "briefcase-outline",
  job: "briefcase-outline",
  income: "briefcase-outline",
  bonus: "briefcase-outline",
  freelance: "code-tags",
  code: "code-tags",
  coding: "code-tags",
  tech: "laptop",
  laptop: "laptop",
  software: "code-tags",

  pet: "paw",
  pets: "paw",
  dog: "dog",
  cat: "cat",
  puppy: "dog",
  kitten: "cat",
  fish: "fishbowl-outline",
  bone: "bone",

  gift: "gift-outline",
  gifts: "gift-outline",
  present: "gift-outline",
  birthday: "cake-variant-outline",
  party: "party-popper",
  celebration: "party-popper",
  anniversary: "balloon",
  flower: "flower-outline",
  flowers: "flower-outline",

  books: "book-open-page-variant-outline",
  book: "book-open-page-variant-outline",
  school: "pencil-outline",
  college: "pencil-outline",
  tuition: "pencil-outline",
  study: "book-open-page-variant-outline",
  course: "book-open-page-variant-outline",
  education: "book-open-page-variant-outline",

  camera: "camera-outline",
  photo: "camera-outline",
  photography: "camera-outline",
};

/**
 * Returns the best matching icon name for a given category name, or null.
 */
export function suggestIcon(name: string): IconName | null {
  const lower = name.toLowerCase().trim();
  if (!lower) return null;

  // 1. Direct match
  if (NAME_HINTS[lower]) return NAME_HINTS[lower];

  // 2. Word boundary / sub-word match
  const words = lower.split(/[\s-_]+/);
  for (const word of words) {
    if (NAME_HINTS[word]) return NAME_HINTS[word];
  }

  // 3. Substring match
  for (const [keyword, icon] of Object.entries(NAME_HINTS)) {
    if (lower.includes(keyword) || keyword.includes(lower)) {
      return icon;
    }
  }

  return null;
}
