export const YEARS = 15;
export const MONTHS = 12;
export const SEASONS = { winter: 3, mild: 6, summer: 3 };
export const START_MONEY = { balance: 250, reserve: 300 };
export const PRICE = { standard: 0.20, unsupported: 0.234, export: 0.05 };
export const HEAT = { min: 18, max: 24, normal: 22, step: 1, perDegree: 0.06, adviceAbove: 21 };
export const SOLAR = {
  perKwp: 1065, balconyFactor: 0.7, roofShare: 0.40, batteryShare: 0.80, balconyShare: 0.60, daytimeBonus: 0.10,
};
export const LOAN = { min: 500, max: 15000, step: 500, years: [5, 10], rate: 0.09 };
export const SHOP = { confirmationAbove: 100, cheap: 50, warnAboveYears: 15 };
export const ADVICE_LIMIT = 3;
export const SETUP_STEPS = 4;
export const NAME_LIMIT = 30;
export const SAVE_VERSION = 1;
export const SAVE_KEY = 'ekodomov';
export const FONT_SIZES = [18, 22, 26];
export const THEMES = { system: 'Podľa systému', light: 'Svetlý', dark: 'Tmavý', contrast: 'Vysoký kontrast' };
export const SETTINGS_DEFAULTS = { font: FONT_SIZES[0], theme: 'system', motion: false };

export const HOME = {
  flat: { name: 'Byt v bytovom dome', short: 'Byt', note: 'Kúriš klimatizáciou. Jednoduchý štart.', winter: 54, mild: 27, cooling: 42, other: 0, boiler: false },
  old: { name: 'Starší rodinný dom', short: 'Starší dom', note: 'Máš elektrický kotol. Je tu veľa možností, ako ušetriť.', winter: 720, mild: 360, cooling: 42, other: 0, boiler: true },
  large: { name: 'Väčší rodinný dom so záhradou', short: 'Dom so záhradou', note: 'Máš elektrický kotol a viac zariadení.', winter: 900, mild: 450, cooling: 55, other: 14, boiler: true },
  low: { name: 'Nízkoenergetický dom', short: 'Nízkoenergetický dom', note: 'Dom už je zateplený. Kúriš tepelným čerpadlom.', winter: 160, mild: 80, cooling: 30, other: 0, boiler: false },
};
export const LOCATION = {
  ba: { name: 'Bratislava (juh)', heat: 0.9, cool: 1.3, sun: 1.1 },
  bb: { name: 'Banská Bystrica (stred)', heat: 1, cool: 1, sun: 1 },
  or: { name: 'Orava (sever, hory)', heat: 1.3, cool: 0.5, sun: 0.9 },
};
export const INCOME = [
  { label: 'do 700 €', flat: 100, house: 200 },
  { label: '700 – 1 000 €', flat: 130, house: 240 },
  { label: '1 000 – 1 500 €', flat: 160, house: 280 },
  { label: '1 500 – 2 000 €', flat: 190, house: 320 },
  { label: '2 000 – 3 000 €', flat: 220, house: 360 },
  { label: 'nad 3 000 €', flat: 260, house: 400 },
];
export const PEOPLE = [
  { label: 'sám/sama', factor: 1 }, // ODHAD: faktory podľa počtu osôb
  { label: 'dvaja', factor: 1.5 },
  { label: 'traja', factor: 1.9 },
  { label: 'štyria a viac', factor: 2.3 },
];
export const AGE = ['15 – 19', '20 – 29', '30 – 44', '45 – 61', '62 a viac'];
export const SITUATIONS = ['študujem', 'prvá práca', 'pracujem', 'na rodičovskej', 'na dôchodku', 'iné'];
export const GREETINGS = ['Školu aj domácnosť zvládneš krok po kroku.', 'V prvej práci sa hodí poznať svoj rozpočet.', 'Pozri sa, koľko z rozpočtu zhltne elektrina.', 'Aj drobné zmeny doma vedia pomôcť.', 'S elektrinou môžeš šetriť vlastným tempom.', 'Domácnosť si zariadiš po svojom.'];
export const AGE_STORIES = [
  'Skús si viesť vlastnú domácnosť.', 'Doma môžeš vyskúšať nové návyky.',
  'Aj malé rozhodnutia ovplyvňujú rodinný rozpočet.', 'Pri plánovaní pomôže poznať svoj účet.',
  'Vyskúšaj úpravy, ktoré spríjemnia bývanie.',
];
export const GENDER = { neutral: 'nechcem uviesť', male: 'ušetril som', female: 'ušetrila som' };
export const COOLING = {
  off: { label: 'nechladím', factor: 0 }, // ODHAD: faktory podľa nastavenia chladenia
  warm: { label: '26 °C', factor: 0.7 },
  normal: { label: '24 °C', factor: 1 },
  cold: { label: '22 °C', factor: 1.3 },
};
export const TV = {
  none: { label: 'nemám', factor: 0 }, // ODHAD: faktory podľa veľkosti televízora
  small: { label: 'malý (do 43″)', factor: 0.7 },
  medium: { label: 'stredný (50 – 55″)', factor: 1 },
  large: { label: 'veľký (65″ a viac)', factor: 1.5 },
};
export const PREFERENCE = {
  price: { label: 'nízka cena', tier: 'old' },
  saving: { label: 'úspora energie', tier: 'efficient' },
  performance: { label: 'veľkosť a výkon', tier: 'regular' },
};
const old = (kwh, label = 'Starší', grade = 'E – G') => ({ kwh, label, grade });
const regular = (kwh, price) => ({ kwh, price, label: 'Bežný', grade: 'C – D' });
const efficient = (kwh, price, label = 'Úsporný') => ({ kwh, price, label, grade: 'A – B' });
const none = { kwh: 0, label: 'Nemám' };
export const APPLIANCES = {
  fridge: { name: 'Chladnička', people: false, tiers: {
    old: old(18), regular: regular(14, 300), efficient: efficient(8, 550),
  } },
  tv: { name: 'Televízor', people: true, tiers: {
    old: old(13), regular: regular(9, 250), efficient: efficient(6, 350), none, // ODHAD: bežný TV 9 kWh
  } },
  dishwasher: { name: 'Umývačka riadu', people: true, tiers: {
    old: old(10), regular: regular(8, 350), efficient: efficient(6, 450), none, // ODHAD: bežná umývačka 8 kWh
  } },
  washer: { name: 'Práčka', people: true, tiers: {
    old: old(3), regular: regular(2.5, 300), efficient: efficient(2, 400), // ODHAD: bežná práčka 2,5 kWh
  } },
  oven: { name: 'Rúra', people: true, tiers: {
    old: old(6), regular: regular(5, 250), efficient: efficient(4, 350), // ODHAD: bežná rúra 5 kWh
  } },
  cooking: { name: 'Varenie', people: true, tiers: {
    old: old(30, 'Elektrický šporák', ''), efficient: efficient(24, 400, 'Indukcia'), gas: { kwh: 0, label: 'Plynový šporák' },
  } },
  lights: { name: 'Osvetlenie', people: true, tiers: {
    old: old(8, 'Žiarovky', ''), efficient: efficient(2, 40, 'LED'),
  } },
};
export const FIXED_APPLIANCES = {
  kettle: { name: 'Rýchlovarná kanvica', kwh: 10, people: true },
  microwave: { name: 'Mikrovlnka', kwh: 2, people: true },
  router: { name: 'Smerovač (Wi-Fi)', kwh: 10, people: false },
  other: { name: 'Ostatné zariadenia', kwh: 30, people: true },
};
export const HABITS = {
  cooking: { label: 'Var s pokrievkou', detail: 'V kanvici zohrej len toľko vody, koľko potrebuješ.', effects: { cooking: 0.10, kettle: 0.30 } },
  washing: { label: 'Per pri 30 °C', detail: 'Zapínaj plnú umývačku v úspornom režime.', effects: { washer: 0.30, dishwasher: 0.20 } },
  lights: { label: 'Zhasínaj v prázdnej izbe', detail: 'Cez deň využi svetlo z okna.', effects: { lights: 0.25 } },
  standby: { label: 'Vypínaj pohotovostný režim', detail: 'Na noc vypni aj smerovač.', effects: { router: 0.30, other: 0.10 } },
  daytime: { label: 'Spotreba cez deň', detail: 'Zariadenia zapínaj, keď panely vyrábajú elektrinu.', effects: {} },
};
export const UPGRADES = {
  plugs: { name: 'Inteligentné zásuvky', price: 40, effects: { other: 0.20 } },
  thermostat: { name: 'Inteligentný termostat', price: 150, heat: 0.10, cool: 0.10 },
  inverter: { name: 'Invertorová klimatizácia', price: 1000, heat: 0.25, cool: 0.25, for: 'flat' },
  windows: { name: 'Nové okná', flatPrice: 2500, price: 6000, heat: 0.10, cool: 0.05 },
  roof: { name: 'Zateplenie strechy', price: 2000, heat: 0.20, cool: 0.10, for: 'house', insulation: true },
  facade: { name: 'Zateplenie fasády', price: 10000, heat: 0.30, cool: 0.10, for: 'house', insulation: true },
  pump: { name: 'Tepelné čerpadlo', price: 8000, grant: 4000, heat: 1 - 1 / 3, for: 'boiler' },
  rooftop: { name: 'Strešné panely', price: 4000, grant: 1000, kwp: 3, limit: 2, for: 'house' },
  balcony: { name: 'Balkónové panely', price: 600, kwp: 0.8 },
  battery: { name: 'Batéria', price: 3000, capacity: 5, for: 'rooftop' },
  blinds: { name: 'Vonkajšie žalúzie', price: 40, eventOnly: true },
  building: { name: 'Zateplenie bytového domu', price: 2000, heat: 0.30, cool: 0.15, eventOnly: true },
};
export const QUIZZES = [
  { id: 'label', name: 'Štítok', question: 'Chladnička B minie 96 kWh za rok. Chladnička F minie 216 kWh. Koľko stojí rok prevádzky F?', options: ['19,20 €', '43,20 €', '216 €'], answer: 1, explanation: 'Pri 20 centoch za kWh stojí prevádzka F 43,20 € ročne. Chladnička B stojí 19,20 €.', reward: 'V obchode uvidíš ročné náklady a úsporu v eurách.' },
  { id: 'payback', name: 'Návratnosť', question: 'LED za 40 € ušetrí 14,40 € za rok. Kedy sa vráti?', options: ['o pol roka', 'asi o 3 roky', 'o 10 rokov'], answer: 1, explanation: 'Keď 40 € vydelíš 14,40 €, vyjde približne 2,8 roka.', reward: 'V obchode uvidíš dobu návratnosti.' },
  { id: 'standby', name: 'Pohotovostný režim', question: 'Ktorý spotrebič spotrebuje za mesiac najviac?', options: ['chladnička', 'elektrický šporák', 'mikrovlnka', 'osvetlenie'], answer: 1, explanation: 'Šporák minie asi 30 kWh. Chladnička 18 kWh, osvetlenie 8 kWh a mikrovlnka 2 kWh. Aj pohotovostný režim niečo stojí.', habit: 'standby' },
  { id: 'temperature', name: 'Teplota', question: 'Koľko ušetríš na kúrení pri znížení teploty z 22 °C na 20 °C?', options: ['2 %', '6 %', '12 %', '30 %'], answer: 2, explanation: 'Každý stupeň predstavuje asi 6 % kúrenia. Dva stupne teda ušetria asi 12 %.' },
  { id: 'cooking', name: 'Varenie', question: 'Ako najúspornejšie uvariť cestoviny?', options: ['v hrnci bez pokrievky', 's pokrievkou a vodou z kanvice', 'v rúre'], answer: 1, explanation: 'Pokrievka drží teplo. Kanvica ohreje vodu rýchlejšie ako platnička.', habit: 'cooking' },
  { id: 'washing', name: 'Pranie', question: 'Ktorý program je najúspornejší?', options: ['60 °C, polovica bubna', '30 °C, plný bubon', '90 °C'], answer: 1, explanation: 'Najviac energie ide na ohrev vody. S plnou práčkou perieš menej často.', habit: 'washing' },
  { id: 'lights', name: 'Svetlo', question: 'Kedy treba svietiť?', options: ['stále, aby bolo útulne', 'len v izbe, kde som', 'aj cez deň pri okne'], answer: 1, explanation: 'Svetlo v prázdnej izbe zbytočne zvyšuje účet.', habit: 'lights' },
  { id: 'insulation', name: 'Zateplenie', question: 'Kam patrí polystyrén?', options: ['do podlahy', 'do drevenej steny', 'do podkrovia'], answer: 0, explanation: 'Znesie váhu a nenasáva vlhkosť zo zeme. Do drevených stien sa hodí vlna.', reward: 'Získaš zľavu 10 % na zateplenie.' },
  { id: 'sun', name: 'Slnko', question: 'Kedy zapnúť práčku, ak máš panely?', options: ['v noci', 'cez deň, keď svieti slnko', 'je to jedno'], answer: 1, explanation: 'Elektrinu z panelov spotrebuješ hneď a ušetríš na nákupe zo siete.', habit: 'daytime' },
];
export const INSULATION_DISCOUNT = 0.10;
export const EVENT_RULES = { secondChance: 0.40, aidFrom: 3 };
export const EVENTS = {
  aidEnds: { title: 'Koniec energopomoci', text: 'Štát prestal doplácať na elektrinu. Bez energopomoci stála v roku 2026 asi 0,234 € za kWh (ZSD).', once: true },
  market: { title: 'Drahšia elektrina na burze', text: 'Cena elektriny na burze stúpla. ÚRSO varoval pred rastom základu ceny až o 70 % bez pomoci štátu.', factor: 1.10 }, // ODHAD: +10 % na tento rok
  aidStays: { title: 'Energopomoc pokračuje', text: 'Vláda rozhodla, že ceny pre domácnosti ostanú na úrovni minulého roka.' },
  fridge: { title: 'Pokazila sa chladnička', text: 'Môžeš ju opraviť alebo vymeniť.', repair: 120, replacements: ['regular', 'efficient'] },
  washer: { title: 'Pokazila sa práčka', text: 'Môžeš ju opraviť alebo vymeniť.', repair: 120, replacements: ['efficient'] },
  cold: { title: 'Mrazivá zima', text: 'Kúrenie tento rok spotrebuje o 12 % viac.', factor: 1.12 },
  hot: { title: 'Horúce leto', text: 'Chladenie tento rok spotrebuje o 40 % viac. So žalúziami je to len o 10 % viac.', factor: 1.40, shaded: 1.10 },
  sunny: { title: 'Slnečný rok', text: 'Panely tento rok vyrobia o 10 % viac.', factor: 1.10 },
  cloudy: { title: 'Zamračený rok', text: 'Panely tento rok vyrobia o 15 % menej.', factor: 0.85 },
  guests: { title: 'Návšteva rodiny', text: 'Spotrebiče tento rok minú o 5 % viac.', factor: 1.05 },
  bonus: { title: 'Odmena v práci', text: 'Dostávaš odmenu. Rozhodni, kam ju vložíš.', amount: 300 },
  grants: { title: 'Dotácie sa skončili', text: 'Tento rok nájdeš v obchode ceny bez dotácie. Môžeš počkať do ďalšieho roka.' },
  vote: { title: 'Hlasovanie o zateplení', text: 'Susedia chcú zatepliť bytový dom. Rozhodni, či na zateplenie prispeješ.', once: true },
};
export const GRADES = [['A', 0.60], ['B', 0.45], ['C', 0.30], ['D', 0.15], ['E', 0.05], ['F', 0], ['G', -Infinity]];
export const DEFAULT_PROFILE = {
  name: '', gender: 'neutral', age: 0, situation: SITUATIONS.length - 1, income: 2, people: 0,
  home: 'flat', location: 'bb', temperature: HEAT.normal, cooling: 'normal', preference: 'price', tv: 'medium',
};
export const GLOSSARY = {
  'kWh (kilowatthodina)': 'Toľko minie kanvica za pol hodiny varenia. V hre stojí bežne 20 centov.',
  'kWp (kilowatt špičkového výkonu)': 'Udáva najvyšší výkon panelov v skúšobných podmienkach.',
  'Sieť': 'Elektrina, ktorú domácnosť nakupuje cez elektrické vedenie.',
  'Prebytok': 'Elektrina z panelov, ktorú doma nespotrebuješ.',
  'Energetický štítok': 'Písmeno ukazuje úspornosť. V hre hodnotí, o koľko menej berieš zo siete.',
  'Návratnosť': 'Čas, za ktorý úspory pokryjú cenu vylepšenia.',
  'Tepelné čerpadlo': 'Prenáša teplo z okolia do domu. Potrebuje na to elektrinu.',
  'Zateplenie': 'Zateplenie je ako bunda pre dom. Teplo neuniká, stačí menej kúriť.',
  'Pohotovostný režim (stand-by)': 'Zariadenie čaká na zapnutie a pritom stále berie trochu elektriny.',
  'Dotácia': 'Príspevok, ktorý znižuje cenu vylepšenia.',
  'Rezerva': 'Odložené peniaze na nečakaný výdavok.',
  'Pôžička': 'Peniaze, ktoré si požičiaš a postupne vrátiš.',
  'Úrok': 'Cena za požičané peniaze.',
  'Splátka': 'Suma, ktorú každý rok použiješ na úrok a časť dlhu.',
};
export const SOURCES = [
  ['SPP – Ceny dodávky elektriny pre domácnosti, júl 2026', 'https://www.spp.sk/wp-content/uploads/2026/07/Koncova-cena-dodavky-EE-pre-domacnosti-od-1.7.2026.pdf'],
  ['Noviny.sk – Energopomoc v roku 2027', 'https://www.noviny.sk/slovensko/1291729-sakova-energopomoc-bude-pokracovat-aj-v-roku-2027-stat-meni-pravidla-pri-poukazkach'],
  ['Noviny.sk – Návrh ÚRSO na zvýšenie cien', 'https://www.noviny.sk/slovensko/1136992-drahsie-energie-od-noveho-roka-urso-navrhuje-skokovy-narast-ceny-elektriny'],
  ['ZSD – Ceny do vrecka 2026', 'https://www.zsdis.sk/documents/96765/ZSD_Ceny-do-vrecka.pdf'],
  ['Startitup.sk – Úroky spotrebiteľských úverov', 'https://www.startitup.sk/?p=1216364'],
  ['Startitup.sk – Zelená domácnostiam 2026 – 2029', 'https://www.startitup.sk/?p=1251926'],
  ['TASR – Úspora pri znížení teploty o jeden stupeň', 'https://www.teraz.sk/ekonomika/znizenie-teploty-o-jeden-stupen-uspor/663664-clanok.html'],
  ['ENTSO-E – Výroba elektriny na Slovensku podľa zdrojov', 'https://transparency.entsoe.eu/generation/actual/perType/generation?appState={%22sa%22%3A[%22BZN|10YSK-SEPS-----K%22]%2C%22st%22%3A%22BZN%22%2C%22mm%22%3Atrue%2C%22ma%22%3Afalse%2C%22sp%22%3A%22HALF%22%2C%22dt%22%3A%22CHART%22%2C%22df%22%3A[%222026-12-04%22%2C%222026-12-04%22]%2C%22ii%22%3Anull%2C%22ps%22%3Anull%2C%22tz%22%3A%22CET%22}'],
  ['ENTSO-E – O platforme', 'https://www.entsoe.eu/data/transparency-platform/'],
  ['IPCC – Databáza emisných faktorov', 'https://www.ipcc-nggip.iges.or.jp/efdb/'],
  ['W3C – WCAG 2.2', 'https://www.w3.org/TR/WCAG22/'],
];
