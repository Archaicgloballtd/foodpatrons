// What kind of food a restaurant mostly serves, worked out from its cuisine
// and name. Drives the map pin emoji and the sample photo.
//
// The photos are free-licence Unsplash pictures of food, NOT pictures of the
// restaurant, so anywhere one is shown large it must be labelled as a sample.

export type FoodKind = { key: string; emoji: string; color: string; match: RegExp | null; photos: string[] };

// Order matters: the first match wins, so specific foods come before broad ones.
const KINDS: FoodKind[] = [
  { key: "buffet", emoji: "🍱", color: "#7c3aed", match: /buffet/, photos: [
    "1555244162-803834f70033", "1767096088534-a000c3501c3a", "1773409414133-9c5d141cb4c5", "1583338917496-7ea264c374ce"] },
  { key: "biryani", emoji: "🍛", color: "#e8590c", match: /biryani|biriyani|kacchi|tehari|polao|pulao|khichuri/, photos: [
    "1589302168068-964664d93dc0", "1631515243349-e0cb75fb8d3a", "1697155406055-2db32d47ca07", "1563379091339-03b21ab4a4f8", "1782541370275-6761522e39d1"] },
  { key: "kebab", emoji: "🍢", color: "#c2410c", match: /kabab|kebab|tandoor/, photos: [
    "1555939594-58d7cb561ad1", "1771285119318-b342c3ecc51c", "1603360946369-dc9bb6258143", "1699728088614-7d1d4277414b"] },
  { key: "pizza", emoji: "🍕", color: "#e11d48", match: /pizza|pizzeria/, photos: [
    "1565299624946-b28f40a0ae38", "1604382354936-07c5d9983bd3", "1574071318508-1cdbab80d002", "1769458313988-2cd932ab2777"] },
  { key: "burger", emoji: "🍔", color: "#d97706", match: /burger|fast ?food|sandwich/, photos: [
    "1568901346375-23c9450c58cd", "1586190848861-99aa4a171e90", "1757834787931-ddd70f3379a5", "1572802419224-296b0aeee0d9", "1607013251379-e6eecfffe234"] },
  { key: "chicken", emoji: "🍗", color: "#ea580c", match: /fried chicken|chicken|broast/, photos: [
    "1569058242253-92a9c755a0ec", "1764018292116-003fd7d1a0ba", "1586793783658-261cddf883ef"] },
  { key: "shawarma", emoji: "🌯", color: "#ca8a04", match: /shawarma|lebanese|arab|turkish|mediterranean|middle east/, photos: [
    "1719282431565-3b30bb7d2658", "1676300187013-7540d4e9440d", "1719282431723-9d0f4370d4bc"] },
  { key: "sushi", emoji: "🍣", color: "#db2777", match: /sushi|japanese/, photos: [
    "1579584425555-c3ce17fd4351", "1579871494447-9811cf80d66c", "1761314025602-d9a27593476f"] },
  { key: "korean", emoji: "🥘", color: "#be123c", match: /korean/, photos: [
    "1498654896293-37aacf113fd9", "1661366394743-fe30fe478ef7", "1761303506087-9788d0a98e87"] },
  { key: "noodles", emoji: "🍜", color: "#0f766e", match: /ramen|noodle/, photos: [
    "1569718212165-3a8278d5f624", "1623341214825-9f4f963727da", "1773817728546-f1a6c392d0f0"] },
  { key: "thai", emoji: "🍤", color: "#0d9488", match: /thai|vietnam/, photos: [
    "1637806930600-37fa8892069d", "1574484284002-952d92456975", "1763647818427-326fa8e6699f", "1627308595186-e6bb36712645"] },
  { key: "chinese", emoji: "🥡", color: "#dc2626", match: /chinese|asian|dim ?sum|hakka|tibetan|momo/, photos: [
    "1585032226651-759b368d7246", "1623689048105-a17b1e1936b8", "1771339140258-17f090ef6007", "1707013533606-62919aa3aa29"] },
  { key: "seafood", emoji: "🐟", color: "#0284c7", match: /sea ?food|fish/, photos: [
    "1519708227418-c8fd9a32b7a2", "1665401015549-712c0dc5ef85", "1580476262798-bddd9f4b7369", "1765265432607-cdc1060294ba"] },
  { key: "steak", emoji: "🥩", color: "#9f1239", match: /steak|bbq|barbec|grill/, photos: [
    "1600891964092-4316c288032e", "1546964124-0cce460f38ef", "1633436375795-12b3b339712f", "1615937657715-bc7b4b7962c1"] },
  { key: "dessert", emoji: "🍰", color: "#c026d3", match: /dessert|cake|bakery|pastry|patisserie|sweet|ice ?cream|chocolate|waffle/, photos: [
    "1660383534593-6b5221ab80d2", "1530648672449-81f6c723e2f1", "1778447964490-8e52582f081c", "1469533778471-92a68acc3633", "1615796701805-2094ac54bbf9"] },
  { key: "cafe", emoji: "☕", color: "#92400e", match: /cafe|café|coffee|espresso|roaster|\btea\b|juice/, photos: [
    "1593443320739-77f74939d0da", "1541167760496-1628856ab772", "1529892485617-25f63cd7b1e9", "1507133750040-4a8f57021571",
    "1592663527359-cf6642f54cff", "1525351484163-7529414344d8", "1759216279330-c5a83a0a1ebe", "1514481538271-cf9f99627ab4"] },
  { key: "pasta", emoji: "🍝", color: "#16a34a", match: /italian|pasta/, photos: [
    "1608897013039-887f21d8c804", "1611270629569-8b357cb88da9", "1621996346565-e3dbc646d9a9", "1546549032-9571cd6b27df"] },
  { key: "curry", emoji: "🍲", color: "#b45309", match: /indian|mughal|curry|punjabi/, photos: [
    "1585937421612-70a008356fbe", "1565557623262-b51c2513a641", "1772730065344-4cf131b39951", "1603894584373-5ac82b2ae398", "1767114915989-c6ab3c8fc42e"] },
  { key: "bangladeshi", emoji: "🍚", color: "#15803d", match: /bangla|bengali|deshi|dhaba|vorta|bhorta/, photos: [
    "1588644525273-f37b60d78512", "1654863404432-cac67587e25d", "1589778655375-3e622a9fc91c", "1743674453123-93356ade2891"] },
];

const GENERAL: FoodKind = { key: "general", emoji: "🍽️", color: "#4338ca", match: null, photos: [
  "1600891964599-f61ba0e24092", "1544148103-0773bf10d330", "1564759224907-65b945ff0e84", "1574966739987-65e38db0f7ce"] };

export function foodKind(cuisine: string | null, name: string): FoodKind {
  // The cuisine field is the better clue; the name only fills in when it says nothing.
  for (const text of [cuisine ?? "", name]) {
    const lower = text.toLowerCase();
    const kind = KINDS.find((k) => k.match!.test(lower));
    if (kind) return kind;
  }
  return GENERAL;
}

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export type PhotoSubject = {
  id: string;
  name: string;
  cuisine: string | null;
  cover_image_url: string | null;
  image_url: string | null;
};

/** The restaurant's own photo, or a sample photo of its kind of food. */
export function restaurantPhoto(r: PhotoSubject, width = 640): { src: string; isSample: boolean } {
  const own = r.cover_image_url || r.image_url;
  if (own) return { src: own, isSample: false };
  const { photos } = foodKind(r.cuisine, r.name);
  // Picked from the id, so a restaurant keeps the same picture everywhere.
  const photo = photos[hash(r.id) % photos.length];
  return {
    src: `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=${width}&h=${Math.round(width * 0.75)}&q=75`,
    isSample: true,
  };
}
