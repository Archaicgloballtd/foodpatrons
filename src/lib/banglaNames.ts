// Restaurant names written in Bangla letters. Names are built from a small set of
// words, so each word is spelled out once here. A name with a word that isn't
// listed yet (a newly added place) returns null and simply isn't shown.

const WORDS = `
urban=আরবান spoon=স্পুন cafe=ক্যাফে euphoria=ইউফোরিয়া banani=বনানী crimsoncup=ক্রিমসনকাপ dhanmondi=ধানমন্ডি
coffee=কফি world=ওয়ার্ল্ড eden=ইডেন bbq=বারবিকিউ bangladesh=বাংলাদেশ creme=ক্রেম de=দ্য la=লা bistro=বিস্ত্রো e=ই
sparrows=স্প্যারোস butlers=বাটলার্স chocolate=চকলেট farzi=ফার্জি east=ইস্ট bella=বেলা italia=ইতালিয়া pizza=পিজ্জা
guy=গাই jatra=যাত্রা biroti=বিরতি hexa=হেক্সা dine=ডাইন yumi=ইউমি yum=ইয়াম cha=চা steakout=স্টেকআউট hakka=হাক্কা
dhaka=ঢাকা the=দ্য great=গ্রেট kabab=কাবাব factory=ফ্যাক্টরি alfresco=আলফ্রেস্কো deck=ডেক mirchi=মির্চি eatery=ইটারি
uttara=উত্তরা rainy=রেইনি roof=রুফ restaurant=রেস্তোরাঁ bru=ব্রু town=টাউন bunka=বুনকা gloria=গ্লোরিয়া jeans=জিন্স
spaghetti=স্প্যাগেটি jaz=জ্যাজ arabika=অ্যারাবিকা izumi=ইজুমি japanese=জাপানিজ kitchen=কিচেন manhattan=ম্যানহাটন
fish=ফিশ market=মার্কেট garlic=গার্লিক n=অ্যান্ড ginger=জিঞ্জার sao=সাও baan=বান busaba=বুসাবা khazana=খাজানা
hebaang=হেবাং takumi=তাকুমি ritz=রিটজ by=বাই seeds=সিডস scions=সায়ন্স marisco=মারিস্কো barcode=বারকোড
bhagyakul=ভাগ্যকুল kacchi=কাচ্চি ghor=ঘর bay=বে be=বি que=কিউ boomers=বুমার্স dhaba=ধাবা bakehouse=বেকহাউস
dental=ডেন্টাল cafeteria=ক্যাফেটেরিয়া woodhouse=উডহাউস grill=গ্রিল four=ফোর seasons=সিজনস thai=থাই garden=গার্ডেন
bagan=বাগান secret=সিক্রেট recipe=রেসিপি bhai=ভাই xindian=শিনডিয়ান star=স্টার lailaty=লায়লাতি artisan=আর্টিজান
xiamen=শিয়ামেন chinese=চাইনিজ abacus=অ্যাবাকাস hello=হ্যালো green=গ্রিন veil=ভেইল lounge=লাউঞ্জ lake=লেক
house=হাউস triangle=ট্রায়াঙ্গল cakery=কেকারি chillox=চিলক্স sultans=সুলতানস burger=বার্গার king=কিং
takeout=টেকআউট north=নর্থ end=এন্ড roasters=রোস্টার্স grove=গ্রোভ chilling=চিলিং emerald=এমারেল্ড segreto=সেগ্রেতো
pavilion=প্যাভিলিয়ন rain=রেইন sea=সি shell=শেল party=পার্টি palace=প্যালেস xinxian=শিনশিয়ান izakaya=ইজাকায়া
jalapeno=হালাপিনিও lebanese=লেবানিজ grab=গ্র্যাব a=এ cuppa=কাপা cielo=সিয়েলো rooftop=রুফটপ savor=সেভার
flambe=ফ্লাম্বে adda=আড্ডা multi=মাল্টি cuisine=কুজিন koolcha=কুলচা yenzo=ইয়েনজো bread=ব্রেড beyond=বিয়ন্ড
royal=রয়্যাল buffet=বুফে stories=স্টোরিজ white=হোয়াইট hall=হল rio=রিও sector=সেক্টর center=সেন্টার terra=টেরা
chao=চাও tarragon=ট্যারাগন mughal=মুঘল aroma=অ্যারোমা ratatouille=রাতাতুই well=ওয়েল food=ফুড bonjour=বঁজুর
dominos=ডমিনোজ handi=হান্ডি pitstop=পিটস্টপ milano=মিলানো ambrosia=অ্যামব্রোসিয়া ltd=লিমিটেড meridian=মেরিডিয়ান
hotel=হোটেল kfc=কেএফসি hut=হাট tai=তাই wah=ওয়াহ tava=তাওয়া golden=গোল্ডেন kuisine=কুজিন korea=কোরিয়া
errante=এরান্তে grand=গ্র্যান্ড wind=উইন্ড of=অফ change=চেঞ্জ krave=ক্রেভ arrosto=অ্যারোস্তো gharana=ঘরানা
shangri=শাংরি mallika=মল্লিকা bir=বীর chattala=চট্টলা mezzan=মেজ্জান haile=হাইলে ayun=আয়ুন little=লিটল
lobster=লবস্টার coastal=কোস্টাল mermaid=মারমেইড quarter=কোয়ার্টার captains=ক্যাপ্টেনস chin=চিন lung=লাং
wabi=ওয়াবি sabi=সাবি lamp=ল্যাম্প beach=বিচ salt=সল্ট shawarma=শর্মা sugar=সুগার boulangerie=বুলাঁজেরি
patisserie=প্যাটিসেরি allegro=অ্যালেগ্রো art=আর্ট gallery=গ্যালারি ruposhi=রূপসী bangla=বাংলা taranga=তরঙ্গ
courtyard=কোর্টইয়ার্ড koyla=কয়লা kasundi=কাসুন্দি restora=রেস্তোরাঁ laboni=লাবণী point=পয়েন্ট niribili=নিরিবিলি
orchid=অর্কিড club=ক্লাব sweetopia=সুইটোপিয়া days=ডেজ week=উইক poushee=পৌষী shalik=শালিক biriyani=বিরিয়ানি
jhawban=ঝাউবন al=আল goni=গনি sun=সান dancer=ড্যান্সার salsa=সালসা sampan=সাম্পান stone=স্টোন coral=কোরাল
station=স্টেশন palongki=পালংকি inani=ইনানী mount=মাউন্ট casablanca=ক্যাসাব্লাঙ্কা curry=কারি leaf=লিফ
skybar=স্কাইবার seafood=সিফুড and=অ্যান্ড cozy=কোজি khanas=খানাস dining=ডাইনিং burg=বার্গ alkaderia=আলকাদেরিয়া
express=এক্সপ্রেস venetia=ভেনেশিয়া kavan=কাভান basilico=বাসিলিকো mukta=মুক্তা rahmania=রহমানিয়া biryani=বিরিয়ানি
kebab=কাবাব nalli=নল্লি almond=আমন্ড appeliano=অ্যাপেলিয়ানো churrasco=চুরাস্কো sbarro=স্বারো china=চায়না
park=পার্ক delhi=দিল্লি darbar=দরবার karak=কড়ক bd=বিডি chatime=চাটাইম super=সুপার gossip=গসিপ nanna=নান্না
prince=প্রিন্স madchef=ম্যাডশেফ rave=রেভ aamal=আমাল best=বেস্ট fried=ফ্রায়েড chicken=চিকেন melting=মেল্টিং
pot=পট romancia=রোমান্সিয়া banolata=বনলতা shop=শপ habit=হ্যাবিট street=স্ট্রিট oven=ওভেন
breadsmith=ব্রেডস্মিথ taste=টেস্ট harbor=হারবার orenda=ওরেন্ডা beans=বিনস mist=মিস্ট chef=শেফ chefs=শেফস
otithi=অতিথি safe=সেফ savory=সেভরি hungry=হাংরি eyes=আইজ six=সিক্স kazi=কাজী asparagus=অ্যাসপারাগাস
island=আইল্যান্ড foodnest=ফুডনেস্ট sushi=সুশি yaki=ইয়াকি london=লন্ডন two=টু spoons=স্পুনস blossom=ব্লসম
ajo=আজো idea=আইডিয়া space=স্পেস ghore=ঘরে cafecino=ক্যাফেচিনো central=সেন্ট্রাল jail=জেল twelve30=টুয়েলভ-থার্টি
tbc=টিবিসি zodiac=জোডিয়াক wayback=ওয়েব্যাক burgers=বার্গার্স madina=মদিনা beef=বিফ mutton=মাটন
palaces=প্যালেসেস memoire=মেমোয়ার z=জেড texas=টেক্সাস terrace=টেরেস view=ভিউ pro=প্রো nanking=নানকিং
hideout=হাইডআউট heroes=হিরোজ backyard=ব্যাকইয়ার্ড rajshahi=রাজশাহী callisto=ক্যালিস্টো yatai=ইয়াতাই
simante=সীমান্তে obokash=অবকাশ pizzaburg=পিজ্জাবার্গ foodify=ফুডিফাই akbaria=আকবরিয়া tasty=টেস্টি treat=ট্রিট
vodra=ভদ্রা mor=মোড় talaimari=তালাইমারী chalk=চক silsila=সিলসিলা city=সিটি chilis=চিলিস twist=টুইস্ট
moments=মোমেন্টস shahi=শাহী bhoj=ভোজ panshi=পানসী pach=পাঁচ woondaal=উনদাল mad=ম্যাড palki=পালকি
spicy=স্পাইসি saffron=স্যাফরন kutum=কুটুম bari=বাড়ি sylhet=সিলেট platinum=প্লাটিনাম eatopia=ইটোপিয়া
bhujon=ভোজন meatup=মিটআপ yokoso=ইয়োকোসো cottage=কটেজ chaat=চাট buzz=বাজ inn=ইন latte=লাতে velora=ভেলোরা
cafein=ক্যাফেইন antalya=আন্তালিয়া nirala=নিরালা bhavan=ভবন dingi=ডিঙি sarinda=সারিন্দা nirob=নীরব himu=হিমু
avanti=অবন্তী dhansiri=ধানসিঁড়ি spice=স্পাইস klub=ক্লাব amigos=অ্যামিগোস durgabari=দুর্গাবাড়ি nababi=নবাবী
mymensingh=ময়মনসিংহ luminous=লুমিনাস eat=ইট mood=মুড on=অন barbie=বার্বি lohori=লহরী mensa=মেনসা
kababji=কাবাবজি msr=এমএসআর bypass=বাইপাস sweetmeet=সুইটমিট pulp=পাল্প rangpur=রংপুর sultan=সুলতান twin=টুইন
castle=ক্যাসল black=ব্ল্যাক chillis=চিলিস cicily=সিসিলি resorts=রিসোর্টস wow=ওয়াও foods=ফুডস mouban=মৌবন
resturent=রেস্টুরেন্ট lokman=লোকমান mamas=মামাস ghar=ঘর malancha=মালঞ্চ budget=বাজেট singara=সিঙাড়া
western=ওয়েস্টার্ন me=মি foodies=ফুডিস goodies=গুডিস pastry=পেস্ট্রি mehtap=মেহতাপ ahar=আহার karai=কড়াই
zafran=জাফরান barishal=বরিশাল barisal=বরিশাল grassroots=গ্রাসরুটস sub=সাব zero=জিরো nabab=নবাব
arabella=অ্যারাবেলা chuijhal=চুইঝাল pizzaiolo=পিজ্জাইওলো eastern=ইস্টার্ন muslim=মুসলিম sweet=সুইট
citylight=সিটিলাইট khulna=খুলনা kudos=কুডোস gesco=জেসকো new=নিউ kaifeng=কাইফেং hot=হট plate=প্লেট
nazems=নাজিমস matir=মাটির sanj=সাঁঝ rovers=রোভার্স c=সি abbas=আব্বাস deshi=দেশি helium=হিলিয়াম south=সাউথ
gate=গেট salam=সালাম guhaa=গুহা cheez=চিজ firefly=ফায়ারফ্লাই arafa=আরাফা we=উই sonadanga=সোনাডাঙ্গা
aloka=আলোকা top=টপ ten=টেন wood=উড pizzaology=পিজ্জাওলজি tawa=তাওয়া bakery=বেকারি tao=তাও istanbul=ইস্তাম্বুল
chilekotha=চিলেকোঠা cilantro=সিলান্ট্রো indulge=ইনডাল্জ ting=টিং mama=মামা prego=প্রেগো pinewood=পাইনউড
love=লাভ leen=লিন entro=এন্ট্রো sajna=সজনা cheong=চিয়ং shing=শিং oro=ওরো manzo=মানজো ruyi=রুয়ি
barbecue=বারবিকিউ hongbao=হংবাও brio=ব্রিও italian=ইতালিয়ান da=দা wali=ওয়ালি paris=প্যারিস bamboo=ব্যাম্বু
shoot=শুট samdado=সামদাদো vinnoshaad=ভিন্নস্বাদ red=রেড chamber=চেম্বার majlis=মজলিস arabian=অ্যারাবিয়ান
sukumvit=সুখুমভিত laam=লাম laughing=লাফিং buddha=বুদ্ধ hua=হুয়া ichi=ইচি tibet=তিব্বত basmati=বাসমতী
espresso=এসপ্রেসো nation=নেশন tudo=তুদো boithok=বৈঠক kareems=করিমস absolute=অ্যাবসলিউট dune=ডিউন
turkish=টার্কিশ bazaar=বাজার paturi=পাতুরি peyala=পেয়ালা aaheli=আহেলী at=অ্যাট sheraton=শেরাটন
zephyr=জেফার o=ও play=প্লে wheels=হুইলস azuki=আজুকি assurance=অ্যাশিওরেন্স farm=ফার্ম sky=স্কাই room=রুম
tastebud=টেস্টবাড lanka=লঙ্কা time=টাইম out=আউট nori=নোরি goat=গোট pan=প্যান roll=রোল xpress=এক্সপ্রেস
salams=সালামস shehnai=শেহনাই tajine=তাজিন travel=ট্রাভেল yoshi=ইয়োশি dragons=ড্রাগনস pearl=পার্ল
kiva=কিভা han=হান samarkand=সমরকন্দ convention=কনভেনশন khushboo=খুশবু amar=আমার shiraz=শিরাজ
tarka=তড়কা lavender=ল্যাভেন্ডার mamagocho=মামাগোচো ycd=ওয়াইসিডি galitos=গ্যালিতোস gulshan=গুলশান
plaza=প্লাজা soi=সই arirang=আরিরাং hiroshi=হিরোশি ramen=রামেন meraki=মেরাকি taqueria=টাকেরিয়া
lola=লোলা lovers=লাভার্স way=ওয়ে midori=মিদোরি lakeshore=লেকশোর aaiun=আইয়ুন polao=পোলাও table=টেবিল
spitfire=স্পিটফায়ার kingfisher=কিংফিশার bar=বার mango=ম্যাঙ্গো one=ওয়ান terraco=টেরাকো b=বি q=কিউ
tonight=টুনাইট meadow=মেডো baily=বেইলি pitha=পিঠা goong=গুং cricketers=ক্রিকেটার্স farmhouse=ফার্মহাউস
koreana=কোরিয়ানা colombia=কলম্বিয়া holey=হোলি sol=সোল moja=মজা korean=কোরিয়ান fusion=ফিউশন baton=ব্যাটন
rouge=রুজ iceland=আইসল্যান্ড sura=সুরা happy=হ্যাপি tea=টি paulo=পাওলো pitzo=পিৎজো barrista=বারিস্তা
seaside=সিসাইড co=কোং atithi=অতিথি pure=পিওর veg=ভেজ in=ইন calgary=ক্যালগারি oldetradition=ওল্ডট্র্যাডিশন
barock=বারোক westine=ওয়েস্টিন steak=স্টেক republic=রিপাবলিক biancaffe=বিয়ানক্যাফে slider=স্লাইডার
mandarian=ম্যান্ডারিন baoxi=বাওশি kafei=কাফেই kosturi=কস্তুরি bean=বিন canary=ক্যানারি preetom=প্রীতম
cold=কোল্ড creamery=ক্রিমারি village=ভিলেজ bosphorus=বসফরাস santorini=সান্তোরিনি ikitchen=আইকিচেন
classy=ক্লাসি fat=ফ্যাট fools=ফুলস diner=ডাইনার rush=রাশ butternote=বাটারনোট alif=আলিফ juice=জুস
savoy=স্যাভয় sumis=সুমিস cake=কেক muri=মুড়ি vorta=ভর্তা pohelika=পহেলিকা kings=কিংস cookspace=কুকস্পেস
italiana=ইতালিয়ানা charcoal=চারকোল kasturi=কস্তুরি ginza=গিনজা menchies=মেনচিস frozen=ফ্রোজেন
yogurt=ইয়োগার্ট gelatissimo=জেলাতিসিমো crimson=ক্রিমসন cup=কাপ tuktuk=টুকটুক 4cheez=ফোরচিজ cparis=সিপ্যারিস oplay=ওপ্লে
`;

const BANGLA = new Map(WORDS.trim().split(/\s+/).map((pair) => pair.split("=") as [string, string]));
const toBanglaDigits = (text: string) => text.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

/** "Sultan's Dine (Gulshan)" -> "সুলতানস ডাইন", without the branch in brackets. */
export function banglaName(name: string): string | null {
  const words = name
    .replace(/\(.*?\)/g, " ")
    .replace(/\s+[-–|:].*$/, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const spelled: string[] = [];
  for (const word of words) {
    const known = BANGLA.get(word) ?? (/^\d+$/.test(word) ? toBanglaDigits(word) : null);
    if (!known) return null;
    spelled.push(known);
  }
  return spelled.length ? spelled.join(" ") : null;
}
