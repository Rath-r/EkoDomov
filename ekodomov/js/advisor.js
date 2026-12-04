import { ADVICE_LIMIT, COOLING, HABITS, HEAT, QUIZZES, SHOP } from './data.js';
import { calculateYear, quote, shopItems, yearOptions } from './engine.js';

export function getAdvice(game) {
  const options = yearOptions(game);
  const { breakdown } = calculateYear(game.profile, options);
  const tips = [];
  if (options.temperature > HEAT.adviceAbove || (game.balance < 0 && options.temperature > HEAT.min)) {
    const saving = quote(game.profile, options, { temperature: options.temperature - HEAT.step });
    tips.push({ title: 'Uber jeden stupeň', detail: 'Menšia teplota doma zníži spotrebu kúrenia.', panel: 'temperature', euros: saving.euros });
  }
  if (options.cooling !== 'off') {
    const warmer = options.cooling === 'cold' ? 'normal' : options.cooling === 'normal' ? 'warm' : 'off';
    const saving = quote(game.profile, options, { cooling: warmer });
    tips.push({ title: warmer === 'off' ? 'Skús leto bez klimatizácie' : 'V lete chlaď o niečo menej',
      detail: 'Zmena nastavenia zníži spotrebu chladenia.', panel: 'temperature', euros: saving.euros });
  }
  for (const [id, habit] of Object.entries(HABITS)) {
    if (options.habits.includes(id)) continue;
    const saving = quote(game.profile, options, { habits: [...options.habits, id] });
    const unlocked = QUIZZES.some(quiz => quiz.habit === id && game.solved.includes(quiz.id));
    if (saving.euros > 0) tips.push({
      title: habit.label, detail: unlocked ? habit.detail : 'Tento návyk odomkneš správnou odpoveďou v mini-úlohe.',
      panel: unlocked ? 'habits' : 'quiz', euros: saving.euros, free: true,
    });
  }
  const shop = shopItems(game);
  const affordable = shop.filter(item => item.payback && item.price <= (game.balance < 0 ? SHOP.cheap : game.balance + game.reserve)
    && (!item.appliance || item.payback <= SHOP.warnAboveYears));
  const best = affordable.sort((a, b) => a.payback - b.payback)[0];
  if (best) tips.push({ title: best.name, detail: 'Táto dostupná kúpa má najkratšiu návratnosť.',
    panel: 'shop', euros: best.euros, cost: best.price, payback: best.payback });
  const long = shop.find(item => item.appliance && item.payback > SHOP.warnAboveYears);
  const top = breakdown[0];
  const topUpgrade = shop.filter(item => item.euros > 0 && (item.appliance === top.id
    || (top.id === 'heat' && ['thermostat', 'pump', 'windows', 'roof', 'facade', 'inverter'].includes(item.id))))
    .sort((a, b) => b.euros - a.euros)[0];
  if (topUpgrade && topUpgrade.id !== best?.id && game.balance >= 0
    && topUpgrade.price <= game.balance + game.reserve && (!topUpgrade.appliance || topUpgrade.payback <= SHOP.warnAboveYears)) {
    tips.push({ title: 'Najviac míňa položka „' + top.name + '“', detail: 'Zváž vylepšenie ' + topUpgrade.name.toLowerCase() + '.',
      panel: 'shop', euros: topUpgrade.euros });
  }
  const prioritized = tips.filter(tip => tip.euros > 0).sort((a, b) => b.euros - a.euros);
  const checks = [];
  if (game.loan || game.history.at(-1)?.payments) {
    const last = game.history.at(-1);
    const annualSavings = last.unchanged.bill - last.actual.bill;
    const payment = last.payments || game.loan.payment;
    checks.push({ title: 'Porovnaj úsporu so splátkou', detail: 'Ročná úspora na účte a splátka pôžičky.',
      panel: 'finance', euros: annualSavings, payment });
  }
  if (long && game.balance >= 0) checks.push({ title: 'Funkčný spotrebič sa oplatí nechať',
    detail: 'Výmena tejto položky sa vráti za viac než 15 rokov. ' + long.name + '.', panel: 'shop', euros: long.euros });
  if (!checks.length && !prioritized.length) checks.push({ title: 'Pozri si najväčšiu spotrebu',
    detail: 'Najviac míňa položka „' + top.name + '“. Prejdi si nastavenia domácnosti.', panel: 'temperature', euros: 0 });
  // V mínuse majú prednosť konkrétne lacné kroky. Inak si ponecháme priestor na kontrolu splátky.
  const selected = game.balance < 0
    ? [...prioritized, ...checks].slice(0, ADVICE_LIMIT)
    : [...prioritized.slice(0, Math.max(1, ADVICE_LIMIT - checks.length)), ...checks].slice(0, ADVICE_LIMIT);
  return selected.sort((a, b) => b.euros - a.euros);
}
