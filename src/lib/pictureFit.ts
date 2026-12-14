// Many restaurants' own pictures are logos or banners. Cropping one to fill a
// card cuts the name in half, so these are shown whole, on their own colour.
const WHOLE: Record<string, string> = {
  "3-food.jpg": "#ffffff",
  "alfresco-dhanmondi.jpg": "#faf2e7",
  "barcode-cafe-2.jpg": "#ffffff",
  "bistro-e.png": "#1f1a17",
  "butlers-chocolate-cafe.png": "#ffffff",
  "c-house-milano-2.png": "#ffffff",
  "cafe-euphoria-dhanmondi.jpg": "#000000",
  "cheong-shing-restaurant-2.png": "#ffffff",
  "coffee-world.jpg": "#231a13",
  "deck-13.png": "#ffffff",
  "dhaba-banani-2.png": "#000000",
  "farzi-cafe.png": "#ffffff",
  "four-seasons-restaurant.jpg": "#ffffff",
  "garlic-n-ginger.jpg": "#08090a",
  "gloria-jeans.svg": "#4a2c1f",
  "handi.png": "#ffffff",
  "kabab-factory-uttara.gif": "#f90606",
  "khazana-2.jpg": "#0f5c66",
  "la-marisco-2.jpg": "#000000",
  "manhattan-fish-market.jpg": "#1c1d1e",
  "pinewood-cafe-n-restaurant.jpg": "#000000",
  "pizza-guy.png": "#ffffff",
  "ritz-by-seeds-scions-2.jpg": "#0b1222",
  "sajna-restaurant-2.png": "#8e2e35",
  "secret-recipe-2.png": "#ffffff",
  "star-kabab-restaurant.jpg": "#dedede",
  "steakout.jpg": "#000000",
  "sultan-s-dine.png": "#ffffff",
  "takumi-2.jpg": "#000000",
  "urban-spoon.jpg": "#9f2524",
  "woodhouse-grill.jpg": "#ffffff",
  "yum-cha.png": "#1f1a17",
};

/** Classes and background for an <img>: cropped to fill, or whole if it's a logo. */
export function pictureFit(src: string | null | undefined): { className: string; style?: { backgroundColor: string } } {
  const file = src?.match(/\/restaurants\/([^/?#]+)$/)?.[1];
  const colour = file ? WHOLE[file] : undefined;
  return colour ? { className: "object-contain p-1.5", style: { backgroundColor: colour } } : { className: "bg-muted object-cover" };
}
