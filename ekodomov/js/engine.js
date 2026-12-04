import {
  APPLIANCES, COOLING, EVENTS, EVENT_RULES, FIXED_APPLIANCES, GRADES, HABITS, HEAT, HOME, INCOME,
  INSULATION_DISCOUNT, LOAN, LOCATION, MONTHS, PEOPLE, PREFERENCE, PRICE, SEASONS, SOLAR, TV, UPGRADES,
} from './data.js';
import { mulberry32 } from './random.js';

export function defaultAppliances(profile) {
  return Object.fromEntries(Object.entries(APPLIANCES).map(([id, appliance]) => {
    const tier = PREFERENCE[profile.preference].tier;
    return [id, id === 'tv' && profile.tv === 'none' ? 'none' : appliance.tiers[tier] ? tier : 'old'];
  }));
}

export function budget(profile) {
  const monthly = INCOME[profile.income][profile.home === 'flat' ? 'flat' : 'house'];
  return { monthly, annual: monthly * MONTHS }; // ODHAD: celý mesačný balík ide do ročného rozpočtu
}

export function applianceMonthly(profile, id, tier) {
  const appliance = APPLIANCES[id] ?? FIXED_APPLIANCES[id];
  const base = (appliance.tiers ? appliance.tiers[tier].kwh : appliance.kwh) + (id === 'other' ? HOME[profile.home].other : 0);
  const size = id === 'tv' ? TV[profile.tv === 'none' && tier !== 'none' ? 'medium' : profile.tv].factor : 1;
  return base * size * (appliance.people ? PEOPLE[profile.people].factor : 1);
}

export function equipment(profile, investments = []) {
  const appliances = { ...profile.appliances };
  const upgrades = {};
  for (const item of investments) {
    if (item.appliance) appliances[item.appliance] = item.tier;
    else upgrades[item.id] = (upgrades[item.id] ?? 0) + 1;
  }
  return { appliances, upgrades };
}

export function calculateYear(profile, options = {}) {
  const {
    temperature = profile.temperature, cooling = profile.cooling, investments = [], habits = [],
    events = [], aidEnded = false,
  } = options;
  const { appliances, upgrades } = equipment(profile, investments);
  const home = HOME[profile.home];
  const location = LOCATION[profile.location];
  const owns = id => Boolean(upgrades[id]);
  const activeUpgrades = Object.keys(upgrades).map(id => UPGRADES[id]);
  const eventProduct = (keys, factor) => keys.reduce((total, key) => total * (events.includes(key) ? factor(key) : 1), 1);
  const applianceEntries = Object.entries({ ...APPLIANCES, ...FIXED_APPLIANCES }).map(([id, item]) => {
    const effects = [...activeUpgrades, ...habits.map(key => HABITS[key])];
    const factor = effects.reduce((total, effect) => total * (1 - (effect.effects?.[id] ?? 0)), 1);
    const kwh = MONTHS * applianceMonthly(profile, id, appliances[id]) * factor * eventProduct(['guests'], key => EVENTS[key].factor);
    return { id, name: item.name, kwh };
  });
  const heating = (SEASONS.winter * home.winter + SEASONS.mild * home.mild) * location.heat
    * (1 + HEAT.perDegree * (temperature - HEAT.normal))
    * activeUpgrades.reduce((total, item) => total * (1 - (item.heat ?? 0)), 1)
    * eventProduct(['cold'], key => EVENTS[key].factor);
  const airConditioning = SEASONS.summer * home.cooling * location.cool * COOLING[cooling].factor
    * activeUpgrades.reduce((total, item) => total * (1 - (item.cool ?? 0)), 1)
    * eventProduct(['hot'], key => owns('blinds') ? EVENTS[key].shaded : EVENTS[key].factor);
  const applianceUse = applianceEntries.reduce((total, item) => total + item.kwh, 0);
  const consumption = applianceUse + heating + airConditioning;
  const sun = SOLAR.perKwp * location.sun * eventProduct(['sunny', 'cloudy'], key => EVENTS[key].factor);
  const roofProduction = (upgrades.rooftop ?? 0) * UPGRADES.rooftop.kwp * sun;
  const balconyProduction = owns('balcony') ? UPGRADES.balcony.kwp * sun * SOLAR.balconyFactor : 0;
  const production = roofProduction + balconyProduction;
  const dayBonus = habits.includes('daytime') ? SOLAR.daytimeBonus : 0;
  const roofPotential = roofProduction * ((owns('battery') ? SOLAR.batteryShare : SOLAR.roofShare) + dayBonus);
  const balconyPotential = balconyProduction * (SOLAR.balconyShare + dayBonus);
  const potential = roofPotential + balconyPotential;
  const used = Math.min(consumption, potential);
  // Ak je výroby priveľa, vlastnú spotrebu rozdelíme medzi oba typy panelov pomerne.
  const sold = roofProduction - (potential ? used * roofPotential / potential : 0);
  const grid = consumption - used;
  const price = (aidEnded || events.includes('aidEnds') ? PRICE.unsupported : PRICE.standard)
    * eventProduct(['market'], key => EVENTS[key].factor);
  return {
    consumption, production, grid, sold, bill: grid * price - sold * PRICE.export, used, price,
    applianceUse, heating, cooling: airConditioning,
    breakdown: [...applianceEntries, { id: 'heat', name: 'Kúrenie', kwh: heating }, { id: 'cool', name: 'Chladenie', kwh: airConditioning }]
      .sort((a, b) => b.kwh - a.kwh),
  };
}

export function quote(profile, options, changes) {
  const before = calculateYear(profile, options);
  const after = calculateYear(profile, { ...options, ...changes });
  return { kwh: before.consumption - after.consumption, euros: before.bill - after.bill, grid: before.grid - after.grid };
}

export function grade(grid, initialGrid) {
  const saving = 1 - grid / initialGrid;
  const [label] = GRADES.find(([, threshold]) => saving + Number.EPSILON >= threshold);
  return { label, saving };
}

export function loanQuote(principal, years) {
  const payment = principal * LOAN.rate / (1 - (1 + LOAN.rate) ** -years);
  return { principal, years, remainingYears: years, payment, total: payment * years, interest: payment * years - principal };
}

export function annualPayment(loan) {
  if (!loan) return { loan: null, payment: 0, interest: 0 };
  const interest = loan.principal * LOAN.rate;
  const payment = loan.remainingYears === 1 ? loan.principal + interest : loan.payment;
  return {
    payment, interest,
    loan: loan.remainingYears === 1 ? null : {
      ...loan, principal: loan.principal + interest - payment, remainingYears: loan.remainingYears - 1,
    },
  };
}

export function drawEvents(game) {
  const { upgrades, appliances } = equipment(game.profile, game.investments);
  const choices = Object.keys(EVENTS).filter(id => {
    if (EVENTS[id].once && game.seen.includes(id)) return false;
    switch (id) {
      case 'aidEnds': return game.year >= EVENT_RULES.aidFrom;
      case 'aidStays': return !game.aidEnded;
      case 'fridge':
      case 'washer': return appliances[id] === 'old';
      case 'vote': return game.profile.home === 'flat';
      case 'grants': return game.profile.home !== 'flat';
      default: return true;
    }
  });
  const first = mulberry32(game.seed);
  const selected = choices[Math.floor(first.value * choices.length)];
  const secondRoll = mulberry32(first.seed);
  const ids = [selected];
  let seed = secondRoll.seed;
  if (secondRoll.value < EVENT_RULES.secondChance) {
    const conflicting = [['aidEnds', 'aidStays'], ['hot', 'cold'], ['sunny', 'cloudy']];
    const excluded = conflicting.find(group => group.includes(selected)) ?? [selected];
    const available = choices.filter(id => !excluded.includes(id));
    const second = mulberry32(seed);
    ids.push(available[Math.floor(second.value * available.length)]);
    seed = second.seed;
  }
  return { ids, seed, upgrades };
}

export function yearOptions(game) {
  return {
    temperature: game.temperature, cooling: game.cooling, investments: game.investments,
    habits: game.habits, events: game.events.map(event => event.id), aidEnded: game.aidEnded,
  };
}

export function applianceItem(id, tier) {
  const appliance = APPLIANCES[id];
  const variant = appliance.tiers[tier];
  const name = id === 'lights' ? 'LED osvetlenie' : id === 'cooking' ? variant.label : appliance.name + ' · ' + variant.label.toLowerCase();
  return { id: id + '-' + tier, name, appliance: id, tier, price: variant.price, grade: variant.grade };
}

export function upgradeItem(game, id) {
  const upgrade = UPGRADES[id];
  const price = game.profile.home === 'flat' ? (upgrade.flatPrice ?? upgrade.price) : upgrade.price;
  const grant = game.profile.home !== 'flat' && !game.events.some(event => event.id === 'grants') ? upgrade.grant ?? 0 : 0;
  const discount = upgrade.insulation && game.solved.includes('insulation') ? price * INSULATION_DISCOUNT : 0;
  return { id, name: upgrade.name, price: price - grant - discount, grant, discount, kwp: upgrade.kwp, capacity: upgrade.capacity };
}

export function evaluateItem(game, item) {
  const savings = quote(game.profile, yearOptions(game), { investments: [...game.investments, item] });
  return { ...item, ...savings, payback: savings.euros > 0 ? item.price / savings.euros : null };
}

export function shopItems(game) {
  const { appliances, upgrades } = equipment(game.profile, game.investments);
  const home = game.profile.home;
  const items = Object.entries(APPLIANCES).flatMap(([id, appliance]) => {
    const current = appliances[id];
    const next = current === 'old' && appliance.tiers.regular ? 'regular' : 'efficient';
    return ['old', 'regular'].includes(current) ? [applianceItem(id, next)] : [];
  });
  for (const [id, upgrade] of Object.entries(UPGRADES)) {
    if (upgrade.eventOnly || (upgrades[id] ?? 0) >= (upgrade.limit ?? 1)) continue;
    if (upgrade.for === 'flat' && home !== 'flat') continue;
    if (upgrade.for === 'house' && home === 'flat') continue;
    if (upgrade.for === 'boiler' && !HOME[home].boiler) continue;
    if (upgrade.for === 'rooftop' && !upgrades.rooftop) continue;
    items.push(upgradeItem(game, id));
  }
  return items.map(item => evaluateItem(game, item));
}

export function investmentReturns(game) {
  const options = yearOptions(game);
  const investments = [];
  let previousBill = calculateYear(game.profile, { ...options, investments }).bill;
  return game.investments.map(item => {
    investments.push(item);
    const bill = calculateYear(game.profile, { ...options, investments }).bill;
    const saved = previousBill - bill;
    previousBill = bill;
    return { ...item, returned: item.returned + saved };
  });
}

export function nextQuiz(game) {
  const pending = QUIZ_SEQUENCE.filter(id => !game.solved.includes(id));
  if (pending.length === 0) return null;
  if (pending[0] === 'label' || pending[0] === 'payback') return pending[0];
  const available = pending.filter(id => id !== 'sun' || calculateYear(game.profile, yearOptions(game)).production > 0);
  return available[0] ?? null;
}

import { QUIZZES } from './data.js';
const QUIZ_SEQUENCE = QUIZZES.map(quiz => quiz.id);
