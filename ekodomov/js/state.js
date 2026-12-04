import {
  APPLIANCES, EVENTS, DEFAULT_PROFILE, HABITS, LOAN, QUIZZES, SAVE_KEY, SAVE_VERSION, SETTINGS_DEFAULTS, START_MONEY, YEARS,
} from './data.js';
import {
  annualPayment, applianceItem, budget, calculateYear, defaultAppliances, drawEvents, equipment, evaluateItem, grade,
  investmentReturns, loanQuote, shopItems, upgradeItem, yearOptions,
} from './engine.js';
import { newSeed } from './random.js';

export function load(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(SAVE_KEY));
    if (saved?.version === SAVE_VERSION) {
      return { ...saved, settings: { ...SETTINGS_DEFAULTS, ...saved.settings } };
    }
  } catch {
    // Prehliadač môže mať zakázaný prístup k úložisku.
  }
  return { version: SAVE_VERSION, settings: { ...SETTINGS_DEFAULTS }, game: null, draft: null };
}

export function save(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clear(storage = globalThis.localStorage) {
  try {
    storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function newDraft() {
  const profile = { ...DEFAULT_PROFILE };
  return { step: 1, profile: { ...profile, appliances: defaultAppliances(profile) } };
}

export function startGame(profile, seed = newSeed()) {
  return beginYear({
    profile: { ...profile, name: profile.name.trim(), appliances: { ...profile.appliances } },
    seed, year: 0, ...START_MONEY, temperature: profile.temperature, cooling: profile.cooling,
    investments: [], nextInvestment: 1, habits: [], solved: [], history: [], seen: [],
    events: [], aidEnded: false, initialGrid: calculateYear(profile).grid, loan: null,
  });
}

function settle(game, amount) {
  game.balance += amount;
  if (game.balance < 0 && game.reserve > 0) {
    const transfer = Math.min(-game.balance, game.reserve);
    game.reserve -= transfer;
    game.balance += transfer;
  }
}

export function beginYear(game) {
  if (game.year >= YEARS || (game.year && game.phase !== 'result')) return game;
  game.year += 1;
  game.phase = 'year';
  game.quiz = null;
  game.eventCost = 0;
  settle(game, budget(game.profile).annual);
  const draw = drawEvents(game);
  game.seed = draw.seed;
  game.events = draw.ids.map(id => ({ id, choice: null }));
  game.seen.push(...draw.ids.filter(id => EVENTS[id].once));
  if (draw.ids.includes('aidEnds')) game.aidEnded = true;
  return game;
}

function purchase(game, item, source) {
  const { id, name, appliance, tier, price } = item;
  game.investments.push({
    id, name, appliance, tier, price, source, key: game.nextInvestment++, year: game.year, returned: 0,
  });
  settle(game, -price);
}

export function buy(game, id) {
  const item = game.phase === 'year' && shopItems(game).find(item => item.id === id);
  if (!item) return false;
  purchase(game, item, 'shop');
  return true;
}

export function refundProblem(game, item) {
  if (!item || item.source !== 'shop' || game.phase !== 'year' || item.year !== game.year) return 'Tento nákup sa už nedá vrátiť.';
  const rest = game.investments.filter(investment => investment !== item);
  if (item.appliance && rest.some(other => other.appliance === item.appliance && other.key > item.key)) {
    return 'Najskôr vráť novšie vylepšenie tohto spotrebiča.';
  }
  if (item.id === 'rooftop' && rest.some(other => other.id === 'battery') && !rest.some(other => other.id === 'rooftop')) {
    return 'Najskôr vráť batériu. Potrebuje strešné panely.';
  }
  return '';
}

export function refund(game, key) {
  const item = game.investments.find(item => item.key === key);
  if (refundProblem(game, item)) return false;
  game.investments = game.investments.filter(other => other !== item);
  settle(game, item.price);
  return true;
}

export function moveReserve(game, direction, amount) {
  const max = direction === 'deposit' ? game.balance : game.reserve;
  if (game.phase !== 'year' || !Number.isFinite(amount) || amount <= 0 || amount > max + Number.EPSILON) return false;
  const change = direction === 'deposit' ? amount : -amount;
  game.reserve += change;
  game.balance -= change;
  return true;
}

export function borrow(game, amount, years) {
  if (game.phase !== 'year' || game.loan || !Number.isFinite(amount) || amount < LOAN.min || amount > LOAN.max
    || (amount - LOAN.min) % LOAN.step !== 0 || !LOAN.years.includes(years)) return false;
  game.loan = loanQuote(amount, years);
  settle(game, amount);
  return true;
}

export function repay(game) {
  if (game.phase !== 'year' || !game.loan || game.balance + game.reserve < game.loan.principal) return false;
  settle(game, -game.loan.principal);
  game.loan = null;
  return true;
}

export function availableQuizzes(game) {
  return QUIZZES.filter(quiz => !game.solved.includes(quiz.id)
    && (quiz.id !== 'sun' || calculateYear(game.profile, yearOptions(game)).production > 0));
}

export function answerQuiz(game, id, answer) {
  const quiz = availableQuizzes(game).find(quiz => quiz.id === id);
  if (game.phase !== 'year' || game.quiz || !quiz || !Number.isInteger(answer) || !quiz.options[answer]) return false;
  const correct = answer === quiz.answer;
  game.quiz = { id, answer, correct };
  if (correct) game.solved.push(id);
  return true;
}

export function toggleHabit(game, id) {
  if (game.phase !== 'year' || !HABITS[id] || !QUIZZES.some(quiz => quiz.habit === id && game.solved.includes(quiz.id))) return false;
  if (game.habits.includes(id)) game.habits = game.habits.filter(habit => habit !== id);
  else {
    if (id === 'daytime' && !calculateYear(game.profile, yearOptions(game)).production) return false;
    game.habits.push(id);
  }
  return true;
}

export function eventChoices(game, id) {
  const options = Object.keys(APPLIANCES).includes(id) && EVENTS[id].repair
    ? [{ key: 'repair', name: 'Opraviť', cost: EVENTS[id].repair }, ...EVENTS[id].replacements.map(tier => ({
      key: tier, ...applianceItem(id, tier),
    }))]
    : [];
  if (id === 'hot' && !equipment(game.profile, game.investments).upgrades.blinds) {
    options.push({ key: 'blinds', ...upgradeItem(game, 'blinds') }, { key: 'pass', name: 'Pokračovať bez žalúzií', cost: 0 });
  }
  if (id === 'vote') {
    options.push({ key: 'yes', ...upgradeItem(game, 'building'), name: 'Za zateplenie' }, { key: 'no', name: 'Proti zatepleniu', cost: 0 });
  }
  if (id === 'bonus') {
    options.push({ key: 'account', name: 'Na účet', income: EVENTS.bonus.amount }, { key: 'reserve', name: 'Do rezervy', income: EVENTS.bonus.amount });
  }
  if (id === 'grants') options.push({ key: 'wait', name: 'Počkať na dotácie', cost: 0 }, { key: 'without', name: 'Pozrieť ceny bez dotácie', cost: 0 });
  if (!options.length) options.push({ key: 'ok', name: 'Rozumiem' });
  return options.map(option => option.id ? evaluateItem(game, option) : option);
}

export function resolveEvent(game, id, key) {
  const pending = game.events.find(event => event.choice === null);
  const choice = pending?.id === id && eventChoices(game, id).find(option => option.key === key);
  if (game.phase !== 'year' || !choice) return false;
  pending.choice = key;
  pending.description = choice.name;
  if (choice.id) purchase(game, choice, 'event');
  if (choice.cost) {
    game.eventCost += choice.cost;
    settle(game, -choice.cost);
  }
  if (choice.income) {
    if (key === 'reserve') {
      game.reserve += choice.income;
      settle(game, 0);
    } else settle(game, choice.income);
  }
  return true;
}

export function finishYear(game) {
  if (game.phase !== 'year' || game.events.some(event => event.choice === null)) return false;
  const options = yearOptions(game);
  const actual = calculateYear(game.profile, options);
  const unchanged = calculateYear(game.profile, { events: options.events, aidEnded: game.aidEnded });
  const unchangedRepairs = options.events.reduce((sum, id) => sum + (game.profile.appliances[id] === 'old' ? EVENTS[id].repair ?? 0 : 0), 0);
  const installment = annualPayment(game.loan);
  game.loan = installment.loan;
  settle(game, -actual.bill - installment.payment);
  game.investments = investmentReturns(game);
  const purchases = game.investments.filter(item => item.year === game.year).reduce((sum, item) => sum + item.price, 0);
  game.history.push({
    year: game.year, actual, unchanged, grade: grade(actual.grid, game.initialGrid),
    balance: game.balance, reserve: game.reserve, debt: game.loan?.principal ?? 0,
    payments: installment.payment, interest: installment.interest,
    costs: actual.bill + purchases + installment.interest + game.eventCost,
    unchangedCosts: unchanged.bill + unchangedRepairs,
  });
  game.phase = 'result';
  return true;
}

export function finishGame(game) {
  if (game.phase === 'result' && game.year === YEARS) game.phase = 'final';
}
