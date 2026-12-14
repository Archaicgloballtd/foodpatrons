// What kind of food a restaurant mostly serves, worked out from its cuisine
// and name. Drives the map pin emoji and the sample photo.
//
// The photos are free-licence Unsplash pictures of food, NOT pictures of the
// restaurant, so anywhere one is shown large it must be labelled as a sample.

export type FoodKind = { key: string; emoji: string; color: string; match: RegExp | null; photos: string[] };

// Order matters: the first match wins, so specific foods come before broad ones.
const KINDS: FoodKind[] = [
  { key: "street", emoji: "🥙", color: "#b25c00", match: /street food|fuchka|chotpoti/, photos: [
    "1781243680771-1fea4521e196", "1760263051323-fcd7da7040b0", "1679934408676-73b4896063b7", "1769019401093-38f564d6408a"] },
  { key: "buffet", emoji: "🍱", color: "#7a43e3", match: /buffet/, photos: [
    "1555244162-803834f70033", "1767096088534-a000c3501c3a", "1773409414133-9c5d141cb4c5", "1583338917496-7ea264c374ce"] },
  { key: "biryani", emoji: "🍛", color: "#e26025", match: /biryani|biriyani|kacchi|tehari|polao|pulao|khichuri/, photos: [
    "1589302168068-964664d93dc0", "1631515243349-e0cb75fb8d3a", "1697155406055-2db32d47ca07", "1563379091339-03b21ab4a4f8", "1782541370275-6761522e39d1",
    "1787555220215-44df44188c07", "1633945274405-b6c8069047b0", "1633945274309-2c16c9682a8c", "1630851840633-f96999247032", "1599043513900-ed6fe01d3833"] },
  { key: "kebab", emoji: "🍢", color: "#bd471e", match: /kabab|kebab|tandoor/, photos: [
    "1555939594-58d7cb561ad1", "1771285119318-b342c3ecc51c", "1603360946369-dc9bb6258143", "1699728088614-7d1d4277414b",
    "1599487488170-d11ec9c172f0"] },
  { key: "pizza", emoji: "🍕", color: "#da304d", match: /pizza|pizzeria/, photos: [
    "1565299624946-b28f40a0ae38", "1604382354936-07c5d9983bd3", "1574071318508-1cdbab80d002", "1769458313988-2cd932ab2777",
    "1513104890138-7c749659a591", "1534308983496-4fabb1a015ee", "1579751626657-72bc17010498", "1611915365928-565c527a0590"] },
  { key: "burger", emoji: "🍔", color: "#d47a25", match: /burger|sandwich/, photos: [
    "1568901346375-23c9450c58cd", "1586190848861-99aa4a171e90", "1757834787931-ddd70f3379a5", "1572802419224-296b0aeee0d9", "1607013251379-e6eecfffe234"] },
  { key: "fastfood", emoji: "🍟", color: "#c2570c", match: /fast ?food/, photos: [
    "1630384060421-cb20d0e0649d", "1518013431117-eb1465fa5752", "1541592106381-b31e9677c0e5", "1661081090290-9b66fd49d882", "1568901346375-23c9450c58cd", "1586190848861-99aa4a171e90"] },
  { key: "chicken", emoji: "🍗", color: "#e45f25", match: /fried chicken|chicken|broast/, photos: [
    "1569058242253-92a9c755a0ec", "1764018292116-003fd7d1a0ba", "1586793783658-261cddf883ef",
    "1426869981800-95ebf51ce900", "1652545296821-09a023a9fd08", "1588923930957-81c81fd6262b", "1647724394693-2c93af726785", "1655463485347-f3dd84fead5b", "1594254916028-742dedb72062"] },
  { key: "shawarma", emoji: "🌯", color: "#c68c26", match: /shawarma|lebanese|arab|turkish|mediterranean|middle east/, photos: [
    "1719282431565-3b30bb7d2658", "1676300187013-7540d4e9440d", "1719282431723-9d0f4370d4bc"] },
  { key: "sushi", emoji: "🍣", color: "#d53678", match: /sushi|japanese/, photos: [
    "1579584425555-c3ce17fd4351", "1579871494447-9811cf80d66c", "1761314025602-d9a27593476f"] },
  { key: "korean", emoji: "🥘", color: "#b82440", match: /korean/, photos: [
    "1498654896293-37aacf113fd9", "1661366394743-fe30fe478ef7", "1761303506087-9788d0a98e87"] },
  { key: "noodles", emoji: "🍜", color: "#20756d", match: /ramen|noodle/, photos: [
    "1569718212165-3a8278d5f624", "1623341214825-9f4f963727da", "1773817728546-f1a6c392d0f0"] },
  { key: "thai", emoji: "🍤", color: "#279387", match: /thai|vietnam/, photos: [
    "1637806930600-37fa8892069d", "1574484284002-952d92456975", "1763647818427-326fa8e6699f", "1627308595186-e6bb36712645"] },
  { key: "chinese", emoji: "🥡", color: "#d53530", match: /chinese|asian|dim ?sum|hakka|tibetan|momo/, photos: [
    "1585032226651-759b368d7246", "1623689048105-a17b1e1936b8", "1771339140258-17f090ef6007", "1707013533606-62919aa3aa29",
    "1622643944007-450264a5f9a9", "1755742319537-449f661a3190", "1632022777952-0e4e0baf636d", "1566749006386-4cfc0d44f733"] },
  { key: "seafood", emoji: "🐟", color: "#2084c1", match: /sea ?food|fish/, photos: [
    "1519708227418-c8fd9a32b7a2", "1665401015549-712c0dc5ef85", "1580476262798-bddd9f4b7369", "1765265432607-cdc1060294ba"] },
  { key: "steak", emoji: "🥩", color: "#9a1f3c", match: /steak|bbq|barbec|grill/, photos: [
    "1600891964092-4316c288032e", "1546964124-0cce460f38ef", "1633436375795-12b3b339712f", "1615937657715-bc7b4b7962c1"] },
  { key: "mishti", emoji: "🍮", color: "#c2410c", match: /mishti|mishtanno|mithai|sweets|jilapi/, photos: [
    "1714799263412-2e0c1f875959", "1666190092159-3171cf0fbb12", "1593701461250-d7b22dfd3a77", "1646578515903-67873a5398f9", "1778448806852-db6a837fa98f", "1782033032439-a2c656ca2f59"] },
  { key: "icecream", emoji: "🍨", color: "#c0267a", match: /ice ?cream|gelat|frozen yog|kulfi|creamery/, photos: [
    "1629385701021-fcd568a743e8", "1761281116743-f5112b4c5219", "1629385697093-57be2cc97fa6", "1629385744299-74b9cf013f52", "1589378884250-431463f05637", "1629385742818-32909d7b45a2"] },
  { key: "bakery", emoji: "🥐", color: "#a05a12", match: /bakery|bread/, photos: [
    "1608198093002-ad4e005484ec", "1568254183919-78a4f43a2877", "1587241321921-91a834d6d191", "1483695028939-5bb13f8648b0", "1597528662465-55ece5734101", "1579697096985-41fe1430e5df", "1643944471768-2d2eac3afb6d"] },
  { key: "dessert", emoji: "🍰", color: "#bb36cc", match: /dessert|cake|pastry|patisserie|sweet|chocolate|waffle/, photos: [
    "1660383534593-6b5221ab80d2", "1530648672449-81f6c723e2f1", "1778447964490-8e52582f081c", "1469533778471-92a68acc3633", "1615796701805-2094ac54bbf9"] },
  { key: "juice", emoji: "🧃", color: "#c2620a", match: /juice|smoothie/, photos: [
    "1603569283847-aa295f0d016a", "1622597467821-df79dcb4f94d", "1583577612013-4fecf7bf8f13", "1613478223719-2ab802602423", "1647275485937-890ba327b0ae", "1595981267035-7b04ca84a82d"] },
  { key: "tea", emoji: "🫖", color: "#8a5a14", match: /\btea\b|\bchai\b|\bcha\b/, photos: [
    "1634299406775-90f32b656536", "1683533699004-7f6b9e5a073f", "1555251415-4716d9d0b8af", "1646294567230-b56cb0cd1f5b", "1720875733075-fd8494df7908"] },
  { key: "cafe", emoji: "☕", color: "#8e431a", match: /cafe|café|coffee|espresso|roaster/, photos: [
    "1593443320739-77f74939d0da", "1541167760496-1628856ab772", "1529892485617-25f63cd7b1e9", "1507133750040-4a8f57021571",
    "1592663527359-cf6642f54cff", "1525351484163-7529414344d8", "1759216279330-c5a83a0a1ebe", "1514481538271-cf9f99627ab4"] },
  { key: "pasta", emoji: "🍝", color: "#2da150", match: /italian|pasta/, photos: [
    "1608897013039-887f21d8c804", "1611270629569-8b357cb88da9", "1621996346565-e3dbc646d9a9", "1546549032-9571cd6b27df"] },
  { key: "curry", emoji: "🍲", color: "#af571d", match: /indian|mughal|curry|punjabi/, photos: [
    "1585937421612-70a008356fbe", "1565557623262-b51c2513a641", "1772730065344-4cf131b39951", "1603894584373-5ac82b2ae398", "1767114915989-c6ab3c8fc42e"] },
  { key: "bangladeshi", emoji: "🍚", color: "#247f41", match: /bangla|bengali|deshi|dhaba|vorta|bhorta/, photos: [
    "1588644525273-f37b60d78512", "1654863404432-cac67587e25d", "1589778655375-3e622a9fc91c", "1743674453123-93356ade2891",
    "1593252719532-53f183016149", "1631515242808-497c3fbd3972", "1707387312030-22c774ecfe96"] },
];

const GENERAL: FoodKind = { key: "general", emoji: "🍽️", color: "#433ec1", match: null, photos: [
  "1600891964599-f61ba0e24092", "1544148103-0773bf10d330", "1564759224907-65b945ff0e84", "1574966739987-65e38db0f7ce",
  "1517248135467-4c7edcad34c4", "1551632436-cbf8dd35adfa", "1560053608-13721e0d69e8", "1538334421852-687c439c92f4", "1547573854-74d2a71d0826", "1592417817038-d13fd7342605",
  "1577303935007-0d306ee638cf", "1466978913421-dad2ebd01d17", "1589010588553-46e8e7c21788", "1533143708019-ea5cfa80213e", "1606836576983-8b458e75221d", "1565895405140-6b9830a88c19"] };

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
