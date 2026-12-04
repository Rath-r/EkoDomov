# Zadanie: webová hra EkoDomov – Každý watt sa počíta

**Pre Claude Code:** Postav podľa tohto zadania hrateľnú webovú hru **naraz, asi za 20 minút**. Čisté HTML, CSS a JavaScript (ES moduly), bez frameworku, bez buildu, bez externých knižníc a fontov. Čísla ber zo zadania. Kde číslo chýba, daj ho do `js/data.js` s poznámkou `// ODHAD`. Nepýtaj sa, rozhoduj rozumne a na konci napíš, čo si odhadol.

---

## 1. Hra v skratke

- **Hráč 15 rokov vedie domácnosť.** 1 kolo = 1 rok (január – december), spolu **15 kôl**.
- **Bez etáp a bez prehry.** Hráč si na začiatku vyberie bývanie a všetko v obchode je dostupné hneď.
- **Bez CO₂ a bez eko skóre.** Hra sleduje tri hlavné čísla za rok (v kWh) a peniaze:
  1. **Celková spotreba** – koľko energie domácnosť minula.
  2. **Vyrobené doma** – koľko vyrobili vlastné panely.
  3. **Zo siete** – koľko elektriny musela kúpiť.
  - **Účet za elektrinu** (€), **zostatok** (€), prípadne **pôžička** (€).
- **Pre koho:** mladí od 15 rokov aj seniori. Jednoduchý jazyk, veľké písmo, žiadny časový tlak.
- **Prístupnosť:** WCAG 2.2 AA (časť 8).
- **Jazyk:** slovenčina, tykanie, krátke vety (max. asi 15 slov), žiadne anglické slová v rozhraní, čísla vo formáte `Intl.NumberFormat('sk-SK')` (1 240 kWh, 38,80 €).

---

## 2. Začiatok hry – sprievodca v 4 krokoch

Ukazovateľ „Krok 2 zo 4“, tlačidlá **Späť** a **Ďalej**. **Každá otázka má predvolenú (východiskovú) možnosť**, takže hráč môže iba klikať „Ďalej“. Pri návrate späť zostanú odpovede vyplnené. Nad formulárom: „Môžeš zadať skutočné aj vymyslené údaje. Ostanú len v tomto prehliadači.“ Ukladá sa len do `localStorage`, nič sa neodosiela.

### Krok 1 – O tebe

| Otázka | Možnosti (**tučne = predvolená**) | Na čo to hra použije |
|---|---|---|
| Meno v hre (nepovinné) | text, max. 30 znakov | oslovenie |
| Ako ťa máme oslovovať? | ušetril som / ušetrila som / **nechcem uviesť** | rod: ušetril / ušetrila / ušetril(a) – funkcia `g('ušetril','ušetrila')` |
| Koľko máš rokov? | **15 – 19** / 20 – 29 / 30 – 44 / 45 – 61 / 62 a viac | len texty príbehu |
| Aká je tvoja situácia? | študujem / prvá práca / pracujem / na rodičovskej / na dôchodku / **iné** | len texty príbehu |
| Aký je čistý mesačný príjem (plat) domácnosti? | do 700 € / 700 – 1 000 € / **1 000 – 1 500 €** / 1 500 – 2 000 € / 2 000 – 3 000 € / nad 3 000 € | ročný rozpočet (časť 4.2) |
| S kým bývaš? | **sám/sama** / dvaja / traja / štyria a viac | spotreba spotrebičov (časť 4.3) |

### Krok 2 – Bývanie a lokalita

**Aké bývanie chceš mať?** (predvolené: **byt**)

| Bývanie | Kúrenie (kWh za mesiac: zima / jar a jeseň / leto) | Chladenie v lete (kWh za mesiac) | Poznámka |
|---|---|---|---|
| **Byt v bytovom dome** | klimatizácia 54 / 27 / 0 | 42 | najľahšie; dotácie nie |
| Starší rodinný dom | elektrický kotol 720 / 360 / 0 | 42 | najväčšie úspory; dotácie áno |
| Väčší rodinný dom so záhradou | elektrický kotol 900 / 450 / 0 | 55 | ostatné zariadenia +14 kWh za mesiac; dotácie áno |
| Nízkoenergetický dom | tepelné čerpadlo 160 / 80 / 0 | 30 | už je zateplený; dotácie áno |

**Lokalita** (predvolená: **Banská Bystrica**)

| Lokalita | Kúrenie | Chladenie | Výroba panelov |
|---|---|---|---|
| Bratislava (juh) | × 0,9 | × 1,3 | × 1,1 |
| **Banská Bystrica (stred)** | × 1,0 | × 1,0 | × 1,0 |
| Orava (sever, hory) | × 1,3 | × 0,5 | × 0,9 |

### Krok 3 – Tvoje preferencie

| Otázka | Možnosti (**predvolená**) | Účinok |
|---|---|---|
| Akú teplotu chceš mať doma v zime? | 18 – 24 °C, **22 °C** (posuvník + tlačidlá − a +) | kúrenie × (1 + 0,06 × (teplota − 22)) |
| Chladíš v lete klimatizáciou? | nechladím / 26 °C / **24 °C** / 22 °C | chladenie × 0 / 0,7 / 1,0 / 1,3 `// ODHAD` |
| Na čom ti pri spotrebičoch najviac záleží? | **nízka cena** / úspora energie / veľkosť a výkon | predvyplní kategórie v kroku 4 (cena → Starší, úspora → Úsporný, výkon → Bežný a veľký televízor) |
| Aký veľký televízor máš? | nemám / malý (do 43″) / **stredný (50 – 55″)** / veľký (65″ a viac) | spotreba televízora × 0 / 0,7 / 1,0 / 1,5 `// ODHAD` |

### Krok 4 – Tvoje spotrebiče podľa efektivity

Pri každom spotrebiči hráč vyberie **kategóriu efektivity**. Predvolená je podľa preferencie z kroku 3. Každá možnosť ukáže štítok, kWh za mesiac a cenu za rok.

| Spotrebič | Starší (štítok E – G) | Bežný (C – D) | Úsporný (A – B) | Iné možnosti | Podľa počtu osôb |
|---|---|---|---|---|---|
| Chladnička | 18 | 14 | 8 | – | nie |
| Televízor (stredný) | 13 | 9 `// ODHAD` | 6 | nemám | áno |
| Umývačka riadu | 10 | 8 `// ODHAD` | 6 | nemám | áno |
| Práčka | 3 | 2,5 `// ODHAD` | 2 | – | áno |
| Rúra | 6 | 5 `// ODHAD` | 4 | – | áno |
| Varenie | elektrický šporák 30 | – | indukcia 24 | plynový šporák 0 (plyn sa neráta) | áno |
| Osvetlenie | žiarovky 8 | – | LED 2 | – | áno |

Vždy navyše: rýchlovarná kanvica 10, mikrovlnka 2, Wi-Fi router 10 (nezávisí od osôb), ostatné zariadenia 30 (kWh za mesiac).

Na konci kroku 4 súhrn: „Tvoja domácnosť spotrebuje asi **X kWh** za rok, to je asi **Y €**. Na energie a domácnosť máš **Z €** za rok. Na začiatku máš na účte 250 € a rezervu 300 €.“ Tlačidlo **Začať hru**.

---

## 3. Jeden rok (jedno kolo)

1. **Príjem:** na účet príde ročný rozpočet (časť 4.2).
2. **Udalosti:** 1 udalosť každý rok, s pravdepodobnosťou 40 % ešte druhá (časť 6). Náhoda so semienkom (mulberry32), semienko sa ukladá.
3. **Rozhodnutia** (všetko nepovinné): teplota a chladenie, návyky, obchod, pôžička, rezerva, jedna mini-úloha.
4. **Vyúčtovanie:** tlačidlo **Ukončiť rok**.
5. **Výsledok roka:** tri hlavné čísla, účet, zostatok, porovnanie s minulým rokom, rady poradcu, energetický štítok domácnosti.

Po 15. roku: **koniec hry** (časť 7.5).

---

## 4. Výpočty (`js/engine.js` – čisté funkcie bez DOM)

### 4.1 Základné čísla

| Údaj | Hodnota | Zdroj |
|---|---|---|
| Cena elektriny | **0,20 € za kWh** | SPP, sadzba DD2 od 1. 7. 2026: 0,1975 € s DPH; vláda ohlásila, že ceny pre domácnosti zostanú v roku 2027 na úrovni roka 2026 |
| Cena bez energopomoci | 0,234 € za kWh | ZSD: priemerná cena pre domácnosti bez energopomoci v roku 2026 = 233,9 € za MWh s DPH |
| Výkup prebytku | 0,05 € za kWh | modelová hodnota |
| Zníženie teploty o 1 °C | −6 % kúrenia | TASR 2022 |
| Úrok pôžičky | **9 % ročne** | priemerná sadzba nových spotrebiteľských úverov na Slovensku koncom roka 2025 asi 9 % (ECB, NBS) |

### 4.2 Ročný rozpočet

| Príjem domácnosti | Byt (€ mesačne) | Dom (€ mesačne) |
|---|---|---|
| do 700 € | 100 | 200 |
| 700 – 1 000 € | 130 | 240 |
| 1 000 – 1 500 € | 160 | 280 |
| 1 500 – 2 000 € | 190 | 320 |
| 2 000 – 3 000 € | 220 | 360 |
| nad 3 000 € | 260 | 400 |

Ročný rozpočet = mesačná suma × 12 `// ODHAD`. Hra vysvetlí: „Z platu platíš aj nájom, jedlo a iné. Na energie a vylepšenia ti zostáva X € mesačne.“

### 4.3 Spotreba za rok

Rok má 3 zimné mesiace (dec – feb), 6 mesiacov jar a jeseň, 3 letné mesiace (jún – aug).

```
osoboveFaktor = 1 osoba 1,0 · 2 osoby 1,5 · 3 osoby 1,9 · 4 a viac 2,3        // ODHAD
spotrebice    = 12 × Σ kWh(spotrebič) × (zavisiOdOsob ? osoboveFaktor : 1) × (1 − účinok návykov a vylepšení)
kurenie       = (3 × zima + 6 × jarJesen) × lokalita.kurenie × (1 + 0,06 × (teplota − 22)) × Π(1 − účinky vylepšení)
chladenie     = 3 × leto × lokalita.chladenie × faktorChladenia × Π(1 − účinky vylepšení)
celkovaSpotreba = spotrebice + kurenie + chladenie
```
Účinky vylepšení sa **násobia** (termostat −10 % a okná −10 % = spolu × 0,81).

### 4.4 Vlastná výroba a účet

```
vyroba        = kWp × 1 065 × lokalita.slnko × (balkónové panely ešte × 0,7)      // 1 kWp = 35·3 + 110·3 + 140·3 + 70·3 kWh
vyuziteDoma   = min(vyroba × podiel, celkovaSpotreba)
                podiel: strešné bez batérie 0,40 · s batériou 0,80 · balkónové 0,60 · návyk Spotreba cez deň +0,10
predane       = strešné panely: vyroba − vyuziteDoma (balkónové nepredávajú)
zoSiete       = celkovaSpotreba − vyuziteDoma
ucet          = zoSiete × cena − predane × 0,05
```

### 4.5 Peniaze, mínus a pôžička

```
zostatok = zostatok + rocnyRozpocet − ucet − nakupy − udalosti − splatkaPozicky
```
- Keď zostatok klesne pod nulu, hra vezme peniaze z **rezervy**.
- Keď sa minie aj rezerva, domácnosť je **v mínuse**. **Nie je to prehra** – hrá sa ďalej a poradca dá rady, kde ušetriť.
- **Pôžička:** hráč si môže kedykoľvek požičať 500 – 15 000 € (po 500 €) na 5 alebo 10 rokov s úrokom 9 % ročne. Ročná splátka (anuita):
  `splatka = P × r ÷ (1 − (1 + r)^−n)`, r = 0,09, n = počet rokov.
  Pred potvrdením hra ukáže ročnú splátku, celkovo zaplatené a koľko zaplatí na úrokoch. Naraz najviac jedna pôžička; dá sa splatiť skôr.
- Pôžička je vhodná na investíciu, ktorá ušetrí viac, ako stoja splátky. Poradca to porovná.

### 4.6 Úspora a energetický štítok domácnosti

Na začiatku engine spočíta **začiatočnú ročnú spotrebu zo siete** (nastavenia zo sprievodcu, bez návykov a vylepšení). Úspora = `1 − zoSiete ÷ začiatočná spotreba zo siete`.

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| ≥ 60 % | 45 – 59 % | 30 – 44 % | 15 – 29 % | 5 – 14 % | 0 – 4 % | horšie ako na začiatku |

Engine zároveň počíta **domácnosť, ktorá nič nezmenila** (rovnaké udalosti), kvôli porovnaniu na konci.

### 4.7 Kontrolné príklady (testy v `tests/engine.test.mjs`, `node --test`)

1. Byt, Banská Bystrica, 1 osoba, staré spotrebiče, 22 °C, chladenie 24 °C: spotrebiče 140 × 12 = 1 680; klimatizácia 54 × 3 + 27 × 6 + 42 × 3 = 450; spolu **2 130 kWh**, účet **426,00 €**.
2. Starší rodinný dom, Banská Bystrica, rovnaké nastavenia: 1 680 + 720 × 3 + 360 × 6 + 42 × 3 = **6 126 kWh**, účet **1 225,20 €**.
3. Teplota 20 °C: kúrenie × 0,88.
4. Strešné panely 3 kWp, Banská Bystrica: výroba **3 195 kWh** za rok.
5. Pôžička 5 000 € na 5 rokov pri 9 %: ročná splátka **1 285,46 €**.

---

## 5. Rozhodnutia v roku

### 5.1 Teplota a chladenie
Dajú sa meniť každý rok. Pri zmene hneď odhad: „O 1 °C menej = asi o X kWh a Y € menej za rok.“

### 5.2 Návyky (zadarmo, odomkne ich správna odpoveď v mini-úlohe)

| Návyk | Účinok | Mini-úloha |
|---|---|---|
| Variť s pokrievkou, v kanvici len potrebnú vodu | šporák −10 %, kanvica −30 % | Varenie |
| Prať na 30 °C, umývačku púšťať plnú v eko režime | práčka −30 %, umývačka −20 % | Pranie |
| Zhasínať a využívať denné svetlo | osvetlenie −25 % | Svetlo |
| Vypínať stand-by a router na noc | router −30 %, ostatné −10 % | Stand-by |
| Spotreba cez deň (len s panelmi) | podiel vlastnej spotreby +0,10 | Slnko |

### 5.3 Obchod (všetko dostupné od 1. roka)

Každá položka má kartu: cena, ušetrené kWh a € za rok, **návratnosť v rokoch**, pri spotrebičoch štítok. Nákup nad 100 € treba potvrdiť a v tom istom roku sa dá vrátiť.

| Vylepšenie | Pre | Cena | Účinok |
|---|---|---|---|
| Spotrebič o kategóriu lepší | všetci | bežný: chladnička 300 €, TV 250 €, umývačka 350 €, práčka 300 €, rúra 250 € · úsporný: chladnička 550 €, TV 350 €, umývačka 450 €, práčka 400 €, rúra 350 €, indukcia 400 € | spotreba podľa tabuľky v kroku 4 |
| LED osvetlenie | všetci | 40 € | osvetlenie 8 → 2 kWh za mesiac |
| Smart zásuvky | všetci | 40 € | ostatné zariadenia −20 % |
| Inteligentný termostat | všetci | 150 € | kúrenie aj chladenie −10 % |
| Invertorová klimatizácia | byt | 1 000 € | kúrenie aj chladenie −25 % |
| Nové okná | byt / dom | 2 500 € / 6 000 € | kúrenie −10 %, chladenie −5 % |
| Zateplenie strechy | dom | 2 000 € | kúrenie −20 %, chladenie −10 % |
| Zateplenie fasády | dom | 10 000 € | kúrenie −30 %, chladenie −10 % |
| Tepelné čerpadlo | dom s kotlom | 8 000 € − dotácia 4 000 € | kúrenie × 1/3 |
| Strešné panely 3 kWp | dom | 4 000 € − dotácia 1 000 € | výroba podľa 4.4 (najviac 2 × 3 kWp) |
| Balkónové panely 0,8 kWp | všetci | 600 € | výroba podľa 4.4 |
| Batéria 5 kWh | dom so strešnými panelmi | 3 000 € | podiel vlastnej spotreby 0,40 → 0,80 |

Zateplenie vysvetli jednoducho: „Zateplenie je ako bunda pre dom. Teplo neuniká, stačí menej kúriť.“ Dotácie (Zelená domácnostiam) len pre domy.

### 5.4 Mini-úlohy (jedna za rok, nepovinná)

Každá je **otázka s 3 – 4 možnosťami na výber** (prepínače, žiadne ťahanie, žiadny časový limit). Po odpovedi hra vždy ukáže **správnu odpoveď a vysvetlenie**. Pri zlej odpovedi sa dá skúsiť znova o rok.

| Názov | Otázka | Možnosti | Správne | Vysvetlenie | Odmena |
|---|---|---|---|---|---|
| Stand-by | Ktorý spotrebič spotrebuje za mesiac najviac? | chladnička / elektrický šporák / mikrovlnka / osvetlenie | elektrický šporák | Šporák mesačne asi 30 kWh, chladnička 18, osvetlenie 8, mikrovlnka 2. Veľa berú aj prístroje v stand-by. | návyk Stand-by |
| Teplota | Koľko ušetríš na kúrení, keď znížiš teplotu z 22 °C na 20 °C? | 2 % / 6 % / 12 % / 30 % | 12 % | Každý stupeň je asi 6 % kúrenia, dva stupne asi 12 %. | – |
| Varenie | Ako najúspornejšie uvariť cestoviny? | v hrnci bez pokrievky / s pokrievkou a vodou z kanvice / v rúre | s pokrievkou a vodou z kanvice | Pokrievka drží teplo a kanvica ohreje vodu rýchlejšie ako platnička. | návyk Varenie |
| Pranie | Ktorý program je najúspornejší? | 60 °C, polovica bubna / 30 °C, plný bubon / 90 °C | 30 °C, plný bubon | Najviac energie ide na ohrev vody. Plná práčka = menej prania. | návyk Pranie |
| Svetlo | Kedy treba svietiť? | stále, aby bolo útulne / len v izbe, kde som / aj cez deň pri okne | len v izbe, kde som | Svetlo v prázdnej izbe je zbytočný účet. | návyk Svetlo |
| Štítok | Chladnička B minie 96 kWh za rok, chladnička F 216 kWh. Koľko stojí rok prevádzky F? | 19,20 € / 43,20 € / 216 € | 43,20 € | 216 kWh × 0,20 € = 43,20 €. Chladnička B stojí 19,20 €. | obchod ukazuje ročné náklady |
| Návratnosť | LED za 40 € ušetrí 14,40 € za rok. Kedy sa vráti? | o pol roka / asi o 3 roky / o 10 rokov | asi o 3 roky | 40 € ÷ 14,40 € ≈ 2,8 roka. | obchod ukazuje návratnosť |
| Zateplenie | Kam patrí polystyrén? | do podlahy / do drevenej steny / do podkrovia | do podlahy | Znesie váhu a nenasáva vlhkosť zo zeme. Do drevených stien sa hodí vlna, ktorá „dýcha“. | zľava 10 % na zateplenie |
| Slnko | Kedy zapnúť práčku, ak máš panely? | v noci / cez deň, keď svieti slnko / je to jedno | cez deň | Elektrinu z panelov spotrebuješ hneď a nemusíš ju kupovať zo siete. | návyk Spotreba cez deň |

Kým hráč nevyrieši „Štítok“ a „Návratnosť“, obchod ukazuje len cenu a kWh – preto ich hra ponúkne ako prvé.

---

## 6. Udalosti (podľa skutočných správ, kde sa dá)

Zobrazia sa v dialógu, nikdy nezmiznú samy a pri voľbe povedia cenu aj úsporu.

| Udalosť | Čo sa stane | Možnosti / poznámka |
|---|---|---|
| **Koniec energopomoci** (raz za hru, najskôr v 3. roku) | cena elektriny od tohto roka **0,234 € za kWh** | Text: „Štát prestal doplácať na cenu elektriny. Priemerná cena pre domácnosti bez energopomoci bola v roku 2026 asi 0,234 € za kWh (ZSD).“ |
| **Drahšia elektrina na burze** | cena na 1 rok +10 % `// ODHAD` | Text: „Cena elektriny na burze stúpla. Úrad pre reguláciu (ÚRSO) varoval, že bez zásahu štátu by základ ceny mohol stúpnuť až o 70 %.“ |
| **Energopomoc pokračuje** | cena ostáva | Text: „Vláda rozhodla, že ceny pre domácnosti ostanú na úrovni minulého roka.“ |
| Pokazila sa chladnička (len kategória Starší) | – | oprava 120 € / bežná 300 € / úsporná 550 € (s návratnosťou) |
| Pokazila sa práčka (len Starší) | – | oprava 120 € / úsporná 400 € |
| Mrazivá zima | kúrenie tento rok +12 % | – |
| Horúce leto | chladenie tento rok +40 % | vonkajšie žalúzie 40 € → odteraz len +10 % |
| Slnečný rok / zamračený rok | výroba panelov +10 % / −15 % | – |
| Návšteva rodiny | spotrebiče tento rok +5 % | – |
| Odmena v práci | +300 € | do rezervy / na účet |
| Dotácie sa skončili | tento rok bez dotácií | počkať / kúpiť bez dotácie |
| Hlasovanie o zateplení (byt, raz) | – | ZA: 2 000 € (aj na pôžičku), kúrenie −30 %, chladenie −15 % / PROTI |

---

## 7. Obrazovky

Každá obrazovka: `h1`, nové `document.title`, zameranie sa presunie na `h1`. V hlavičke **vždy na rovnakom mieste: Ako hrať · Slovník · Nastavenia** (WCAG 3.2.6).

1. **Úvod:** názov, „Každý watt sa počíta“, 3 vety o hre, tlačidlá **Nová hra**, **Pokračovať** (ak je uložená).
2. **Sprievodca** (časť 2).
3. **Rok:** stavový pruh „Rok 3 z 15“, účet, rezerva, pôžička, prípadný mínus (ikona + slovo). Karty: Teplota · Návyky · Obchod · Pôžička a rezerva · Mini-úloha. Hlavné tlačidlo **Ukončiť rok**.
4. **Výsledok roka:** tri hlavné čísla veľkým písmom, porovnanie s minulým rokom slovami („o 12 % menej“), účet, predané, zostatok, štítok domácnosti, zoznam spotreby od najväčšej položky, graf rokov (SVG) **a pod ním tabuľka s rovnakými číslami**, rady poradcu. Hlásenie pre čítačku cez `role="status"`.
5. **V mínuse:** rámik s ikonou: „Si v mínuse 45,60 €. Nevadí, hráš ďalej. Tu je, kde môžeš ušetriť:“ + 3 rady so sumou. Žiadne „prehral si“.
6. **Koniec hry:** certifikát s menom a štítkom, súčty za 15 rokov, porovnanie s domácnosťou, ktorá nič nezmenila (kWh a €), pri každej investícii „stála / už vrátila“, tlač (`@media print`), **Hrať znova**.
7. **Slovník** (dialóg): kWh („toľko minie kanvica za pol hodiny varenia; v hre stojí 20 centov“), kWp, sieť, prebytok, energetický štítok, návratnosť, tepelné čerpadlo, zateplenie, stand-by, dotácia, rezerva, pôžička, úrok, splátka.
8. **Nastavenia** (dialóg): písmo 18 / 22 / 26 px, svetlý / tmavý / vysoký kontrast (predvolené podľa systému), menej pohybu, **Vymazať moje údaje**.
9. **Zdroje** (z úvodu): zoznam z časti 10.

**Poradca** (`js/advisor.js`, pravidlá, bez internetu) – po každom roku najviac 3 rady zoradené podľa ušetrených eur: najväčší žrúti, vypnutý návyk, teplota nad 21 °C, najlepšia investícia s najkratšou návratnosťou, ktorú si hráč môže dovoliť, varovanie pred výmenou funkčného spotrebiča s návratnosťou nad 15 rokov, pri mínuse najprv veci zadarmo a do 50 €, pri pôžičke porovnanie splátky a ročnej úspory. Každá rada má tlačidlo, ktoré danú vec otvorí.

---

## 8. Prístupnosť – WCAG 2.2 AA (povinné)

- Sémantické HTML: `header`, `nav`, `main`, nadpisy bez preskakovania, `fieldset` + `legend` pre skupiny prepínačov, `label` pri každom poli, tabuľky s `th` a `caption`, `<dialog>` pre dialógy. `<html lang="sk">`.
- Odkaz **Preskočiť na hlavný obsah** ako prvý prvok.
- Celá hra sa dá hrať **len klávesnicou**; viditeľný obrys zamerania 3 px s odsadením, nikdy `outline: none`. Dialóg drží zameranie a po zatvorení ho vráti. Pevné panely nesmú zakryť zameraný prvok (`scroll-padding`).
- **Kontrast:** text ≥ 4,5 : 1, ovládacie prvky, okraje polí, ikony a grafy ≥ 3 : 1, vo všetkých režimoch. Farba nikdy nie je jediná informácia (štítky majú písmeno, mínus ikonu a slovo, graf popisy).
- **Ciele aspoň 44 × 44 px** (viac ako AA kvôli seniorom), medzery aspoň 8 px.
- **Žiadne ťahanie** (posuvníky majú aj tlačidlá − a +), žiadne časové limity, hlásenia nemiznú samy, žiadne skratky z jedného písmena.
- Funguje pri **zväčšení 200 %** a pri **šírke 320 px** bez vodorovného posúvania; písmo v `rem`; zvládne zväčšené rozostupy textu.
- Obrázky majú `alt`, ikony `aria-hidden="true"`, grafy textové zhrnutie a tabuľku.
- Chyby pri poli (`aria-invalid`, `aria-describedby`) s návodom na opravu. Potvrdenie pred nákupom nad 100 €, pôžičkou, novou hrou a vymazaním údajov.
- Hra sa nikdy znova nepýta na to, čo už hráč zadal. Žiadne prihlásenie.
- `prefers-reduced-motion`, animácie do 5 s, nič nebliká.
- Stav (výsledky, uloženie, nákup) cez `role="status"`.

**Farby** (ako prezentácia tímu, overené): pozadie `#E9FDFF`, karty biele, text `#1F2A1F` (14,2 : 1), nadpisy a hlavné tlačidlá `#2E7D32` (biely text 5,1 : 1), okraje polí `#5F6B5F` (5,6 : 1), odkazy a zameranie `#1565C0` (5,8 : 1). Písmo `system-ui, "Segoe UI", Roboto, Arial, sans-serif`, základ 18 px, riadkovanie 1,5.

---

## 9. Súbory a overenie

```
index.html · css/styles.css · js/data.js · js/engine.js · js/advisor.js · js/state.js · js/random.js · js/ui.js · tests/engine.test.mjs · README.md
```
- Všetky čísla len v `data.js`. Stav hry v `localStorage` s číslom verzie.
- Spustenie: `python3 -m http.server 8000` → http://localhost:8000.
- **Overenie pred koncom:** `node --test tests/` (príklady z 4.7) a rýchla kontrola: prejdi sprievodcu a jeden rok len klávesnicou. Ak ostane čas, spusti axe-core (`npx @axe-core/cli http://localhost:8000`) a oprav nájdené chyby.
- V `README.md` (po slovensky): ako spustiť, čo je hotové, čo je `// ODHAD`.

---

## 10. Zdroje (aj do obrazovky Zdroje)

1. SPP: Koncová cena elektriny pre domácnosti od 1. 7. 2026 (DD2 0,1975 €/kWh s DPH) – https://www.spp.sk/wp-content/uploads/2026/07/Koncova-cena-dodavky-EE-pre-domacnosti-od-1.7.2026.pdf
2. Noviny.sk, 25. 11. 2026: Energopomoc bude pokračovať aj v roku 2027, ceny ostanú na úrovni 2026 – https://www.noviny.sk/slovensko/1291729-sakova-energopomoc-bude-pokracovat-aj-v-roku-2027-stat-meni-pravidla-pri-poukazkach
3. Noviny.sk, 12. 7. 2026: ÚRSO – bez zásahu štátu by základ ceny elektriny stúpol o viac ako 70 % – https://www.noviny.sk/slovensko/1136992-drahsie-energie-od-noveho-roka-urso-navrhuje-skokovy-narast-ceny-elektriny
4. ZSD: Ceny do vrecka 2026 (priemerná cena bez energopomoci 233,9 €/MWh s DPH) – https://www.zsdis.sk/documents/96765/ZSD_Ceny-do-vrecka.pdf
5. Startitup.sk: priemerný úrok spotrebiteľských úverov na Slovensku koncom 2025 asi 9 % – https://www.startitup.sk/?p=1216364
6. Startitup.sk, 2. 11. 2026: Zelená domácnostiam 2026 – 2029 – https://www.startitup.sk/?p=1251926
7. TASR, 29. 9. 2022: zníženie teploty o 1 °C ušetrí asi 6 % – https://www.teraz.sk/ekonomika/znizenie-teploty-o-jeden-stupen-uspor/663664-clanok.html
8. ENTSO-E Transparency Platform – výroba elektriny na Slovensku podľa zdrojov – https://transparency.entsoe.eu/generation/actual/perType/generation?appState={%22sa%22%3A[%22BZN|10YSK-SEPS-----K%22]%2C%22st%22%3A%22BZN%22%2C%22mm%22%3Atrue%2C%22ma%22%3Afalse%2C%22sp%22%3A%22HALF%22%2C%22dt%22%3A%22CHART%22%2C%22df%22%3A[%222026-12-04%22%2C%222026-12-04%22]%2C%22ii%22%3Anull%2C%22ps%22%3Anull%2C%22tz%22%3A%22CET%22}
9. ENTSO-E – o platforme – https://www.entsoe.eu/data/transparency-platform/
10. IPCC Emission Factor Database – https://www.ipcc-nggip.iges.or.jp/efdb/
11. W3C: WCAG 2.2 – https://www.w3.org/TR/WCAG22/
