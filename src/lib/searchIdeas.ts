// What to suggest eating, in Bangla, by the time of day in Dhaka. Each idea
// carries the English search it runs.

export type FoodIdea = { bn: string; emoji: string; q: string };

export type MealTime = {
  key: "morning" | "noon" | "afternoon" | "night";
  title: string;
  emoji: string;
  ideas: FoodIdea[];
  /** Restaurants whose name or cuisine matches are the ones suggested now. */
  places: RegExp;
};

const idea = (bn: string, emoji: string, q: string): FoodIdea => ({ bn, emoji, q });

const MORNING: MealTime = {
  key: "morning",
  title: "সকালের নাস্তা",
  emoji: "☀️",
  places: /cafe|café|coffee|bakery|tea|sweet|bangladeshi|breakfast|bread|hotel|restora/i,
  ideas: [
    idea("নাস্তা", "🥯", "bakery"),
    idea("চা", "🍵", "tea"),
    idea("কফি", "☕", "coffee"),
    idea("পরোটা-ভাজি", "🫓", "bangladeshi"),
    idea("দেশি নাস্তা", "🍳", "deshi"),
    idea("নিহারি", "🍲", "mughlai"),
    idea("মিষ্টি", "🍮", "sweets"),
    idea("বেকারি", "🥐", "bakery"),
    idea("কেক", "🍰", "cake"),
    idea("ক্যাফে", "🫖", "cafe"),
    idea("স্যান্ডউইচ", "🥪", "sandwich"),
    idea("কন্টিনেন্টাল", "🍽️", "continental"),
  ],
};

const NOON: MealTime = {
  key: "noon",
  title: "দুপুরের খাবার",
  emoji: "🍛",
  places: /bangladeshi|biryani|biriyani|kacchi|thai|chinese|indian|buffet|multi|restaurant|kabab|dine/i,
  ideas: [
    idea("ভাত-মাছ", "🐟", "fish"),
    idea("কাচ্চি", "🍖", "kacchi"),
    idea("বিরিয়ানি", "🍛", "biryani"),
    idea("তেহারি", "🥘", "tehari"),
    idea("বাংলা খাবার", "🍚", "bangladeshi"),
    idea("থাই", "🍤", "thai"),
    idea("চাইনিজ", "🥡", "chinese"),
    idea("ইন্ডিয়ান", "🍲", "indian"),
    idea("বুফে", "🍱", "buffet"),
    idea("সি-ফুড", "🦐", "seafood"),
    idea("প্যান-এশিয়ান", "🥢", "asian"),
    idea("মাল্টি-কুজিন", "🌍", "multi cuisine"),
    idea("পোলাও", "🍗", "polao"),
  ],
};

const AFTERNOON: MealTime = {
  key: "afternoon",
  title: "বিকেলের নাস্তা",
  emoji: "🫖",
  places: /cafe|café|coffee|burger|pizza|fast|bakery|dessert|ice ?cream|juice|tea|snack/i,
  ideas: [
    idea("চা-আড্ডা", "🍵", "tea"),
    idea("কফি", "☕", "coffee"),
    idea("ফুচকা-চটপটি", "🥙", "street food"),
    idea("ভাজাপোড়া", "🍟", "snacks"),
    idea("বার্গার", "🍔", "burger"),
    idea("পিজ্জা", "🍕", "pizza"),
    idea("ফ্রাইড চিকেন", "🍗", "fried chicken"),
    idea("ফাস্ট ফুড", "🌭", "fast food"),
    idea("মোমো", "🥟", "momo"),
    idea("কেক-পেস্ট্রি", "🧁", "pastry"),
    idea("ডেজার্ট", "🍨", "dessert"),
    idea("ক্যাফে", "🫖", "cafe"),
  ],
};

const NIGHT: MealTime = {
  key: "night",
  title: "রাতের খাবার",
  emoji: "🌙",
  places: /kabab|kebab|grill|bbq|steak|japanese|italian|korean|chinese|thai|indian|multi|rooftop|lounge|dine/i,
  ideas: [
    idea("কাবাব-নান", "🍢", "kebab"),
    idea("গ্রিল", "🔥", "grill"),
    idea("বারবিকিউ", "🍖", "bbq"),
    idea("স্টেক", "🥩", "steak"),
    idea("বিরিয়ানি", "🍛", "biryani"),
    idea("জাপানিজ", "🍱", "japanese"),
    idea("সুশি", "🍣", "sushi"),
    idea("কোরিয়ান", "🥘", "korean"),
    idea("ইতালিয়ান", "🍝", "italian"),
    idea("অ্যারাবিয়ান", "🌯", "arabic"),
    idea("ফিউশন", "✨", "fusion"),
    idea("রুফটপ ডিনার", "🌃", "rooftop"),
    idea("চাইনিজ", "🥡", "chinese"),
  ],
};

export const MEAL_TIMES: MealTime[] = [MORNING, NOON, AFTERNOON, NIGHT];

/** 6–12 breakfast, 12–4 lunch, 4–7 snacks, otherwise dinner. */
export function mealTime(now = new Date()): MealTime {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(now));
  if (hour >= 6 && hour < 12) return MORNING;
  if (hour >= 12 && hour < 16) return NOON;
  if (hour >= 16 && hour < 19) return AFTERNOON;
  return NIGHT;
}
