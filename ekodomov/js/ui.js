import {
  APPLIANCES, DEFAULT_PROFILE, EVENTS, GLOSSARY, HEAT, PREFERENCE, SETUP_STEPS, SETTINGS_DEFAULTS, SHOP, YEARS,
} from './data.js';
import { getAdvice } from './advisor.js';
import { defaultAppliances, shopItems } from './engine.js';
import {
  answerQuiz, beginYear, borrow, buy, clear, eventChoices, finishGame, finishYear, load, moveReserve, newDraft, refund,
  repay, resolveEvent, save, startGame, toggleHabit,
} from './state.js';
import {
  button, esc, euro, eventView, finalView, financeView, homeView, loanPreview, num, PANELS, panelView, refreshTemperature,
  resultView, settingsView, setupSummary, setupView, sourcesView, yearView,
} from './views.js';

const main = document.querySelector('main');
const status = document.querySelector('#status');
const dialog = document.querySelector('#dialog');
const overlay = document.querySelector('#overlay');
let state = load();
let screen = 'home';
let panel = '';
let selectedQuiz = '';
let confirmation = null;
let overlayBack = null;
const game = () => state.game;

function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = state.settings.theme;
  root.dataset.motion = state.settings.motion ? 'less' : 'system';
  root.style.fontSize = state.settings.font + 'px';
}

function announce(message) {
  status.textContent = message;
}

function persist(message) {
  if (save(state)) {
    if (message) announce(message + ' Uložené v tomto prehliadači.');
  } else {
    announce((message ? message + ' ' : '') + 'Prehliadač neumožňuje uložiť hru.');
  }
}

function render(focus = true) {
  const views = {
    home: () => homeView(state),
    setup: () => setupView(state.draft),
    year: () => yearView(game()),
    panel: () => panelView(game(), panel, selectedQuiz),
    result: () => resultView(game()),
    final: () => finalView(game()),
    sources: () => sourcesView(),
  };
  main.innerHTML = views[screen]();
  const heading = main.querySelector('h1');
  document.title = screen === 'home' ? 'EkoDomov – Každý watt sa počíta' : heading.textContent + ' · EkoDomov';
  if (focus) {
    window.scrollTo(0, 0);
    heading.focus();
  }
}

function switchScreen(next) {
  screen = next;
  render();
}

function showModal(target, title, content) {
  target.innerHTML = `<div class="modal-body flow"><h2 tabindex="-1" id="${target.id}-title">${esc(title)}</h2>${content}</div>`;
  if (!target.open) target.showModal();
  target.querySelector('h2').focus();
}

function standardDialog(title, content) {
  showModal(dialog, title, content + `<div>${button('Zavrieť', 'close-dialog', { style: 'primary' })}</div>`);
}

function closeOverlay() {
  if (overlayBack) {
    const back = overlayBack;
    overlayBack = null;
    back();
  } else if (overlay.open) {
    overlay.close();
  }
  confirmation = null;
}

function closeDialogs() {
  overlayBack = null;
  confirmation = null;
  if (overlay.open) overlay.close();
  if (dialog.open) dialog.close();
}

function confirmAction(title, body, label, action, back = null) {
  confirmation = action;
  overlayBack = back;
  showModal(overlay, title, body + `<div class="actions">
    ${button('Späť', 'close-overlay')}${button(label, 'confirm', { style: 'primary' })}</div>`);
}

function newGame() {
  const create = () => {
    closeDialogs();
    state.game = null;
    state.draft = newDraft();
    selectedQuiz = '';
    switchScreen('setup');
    persist('Nová hra je pripravená.');
  };
  const description = state.game || state.draft ? 'Nová hra nahradí uloženú rozohranú hru.' : 'Začneš výberom domácnosti.';
  confirmAction('Začať novú hru?', '<p>' + description + '</p>', 'Nová hra', create);
}

function showEvent() {
  const event = game().events.find(item => item.choice === null);
  if (!event) return;
  showModal(dialog, EVENTS[event.id].title, eventView(game(), event));
}

function goToYear(targetPanel = '') {
  if (targetPanel) {
    panel = targetPanel;
    switchScreen('panel');
  } else switchScreen('year');
  showEvent();
}

function showPanel(next) {
  panel = next;
  switchScreen('panel');
}

function advance(target = '') {
  if (game().year === YEARS) {
    finishGame(game());
    persist('Certifikát je pripravený.');
    switchScreen('final');
    return;
  }
  beginYear(game());
  selectedQuiz = '';
  persist('Začal sa rok ' + num(game().year) + '.');
  goToYear(target);
}

function resume() {
  if (state.draft) switchScreen('setup');
  else if (game()?.phase === 'year') goToYear();
  else if (game()) switchScreen(game().phase);
}

function setupChange(name, value) {
  const profile = state.draft.profile;
  if (name.startsWith('appliance-')) {
    profile.appliances[name.slice('appliance-'.length)] = value;
    main.querySelector('#setup-summary').innerHTML = setupSummary(profile);
  } else if (name === 'preference' && profile.preference !== value) {
    profile.preference = value;
    if (value === 'performance') profile.tv = 'large';
    else if (profile.tv === 'large') profile.tv = DEFAULT_PROFILE.tv;
    main.querySelector('select[name="tv"]').value = profile.tv;
    profile.appliances = defaultAppliances(profile);
  } else if (name === 'tv' && profile.tv !== value) {
    profile.tv = value;
    if (value === 'none') profile.appliances.tv = 'none';
    else if (profile.appliances.tv === 'none') profile.appliances.tv = PREFERENCE[profile.preference].tier;
  } else {
    profile[name] = ['age', 'people', 'situation', 'income', 'temperature'].includes(name) ? Number(value) : value;
  }
}

function setTemperature(raw) {
  const isSetup = screen === 'setup';
  const value = Math.min(HEAT.max, Math.max(HEAT.min, Number(raw)));
  if (isSetup) setupChange('temperature', value);
  else game().temperature = value;
  refreshTemperature(main, isSetup ? 'setup' : 'year', value, isSetup ? null : game());
  persist();
}

function shopPurchase(id) {
  const item = shopItems(game()).find(item => item.id === id);
  if (!item) return;
  const purchase = () => {
    if (!buy(game(), id)) return;
    closeOverlay();
    render(false);
    document.querySelector('main h1').focus({ preventScroll: true });
    persist('Kúpené: ' + item.name + ' za ' + euro(item.price) + '.');
  };
  if (item.price <= SHOP.confirmationAbove) purchase();
  else {
    const deficit = Math.max(0, item.price - game().balance - game().reserve);
    confirmAction('Potvrdiť nákup?', `<p>${esc(item.name)} stojí ${euro(item.price)}. Nákup môžeš vrátiť tento rok.</p>
      ${deficit ? '<p class="warning">Po nákupe budeš v mínuse ' + euro(deficit) + '.</p>' : ''}`, 'Potvrdiť nákup', purchase);
  }
}

function chooseEvent(key) {
  const event = game().events.find(item => item.choice === null);
  if (!event) return;
  const option = eventChoices(game(), event.id).find(item => item.key === key);
  if (!option) return;
  const resolve = () => {
    if (!resolveEvent(game(), event.id, key)) return;
    closeOverlay();
    persist('Udalosť vybavená. ' + option.name + '.');
    const pending = game().events.some(item => item.choice === null);
    render(false);
    if (pending) showEvent();
    else {
      dialog.close();
      main.querySelector('h1').focus();
    }
  };
  const cost = option.price ?? option.cost;
  if (cost > SHOP.confirmationAbove) {
    const deficit = Math.max(0, cost - game().balance - game().reserve);
    confirmAction('Potvrdiť výdavok?', `<p>${esc(option.name)} bude stáť ${euro(cost)}.</p>
      ${deficit ? '<p class="warning">Po výdavku budeš v mínuse ' + euro(deficit) + '.</p>' : ''}`, 'Potvrdiť výdavok', resolve);
  } else resolve();
}

function showEventFinance() {
  overlayBack = null;
  showModal(overlay, PANELS.finance.label, financeView(game(), 'event') + `<div>${button('Späť k udalosti', 'close-overlay')}</div>`);
}

function financeChanged(fromEvent, message) {
  persist(message);
  if (fromEvent) showEventFinance();
  else render();
}

function formError(form, field, message) {
  form.querySelector('[data-field-error]').textContent = message;
  const inputs = form.querySelectorAll('[name="' + field + '"]');
  for (const input of inputs) input.setAttribute('aria-invalid', 'true');
  inputs[0]?.focus();
}

function moneyMove(form, values, fromEvent) {
  const raw = String(values.get('amount')).trim();
  const direction = values.get('direction');
  const amount = Number(raw.replace(',', '.'));
  const valid = /^\d+(?:[,.]\d{1,2})?$/.test(raw);
  if (!valid || amount <= 0) {
    formError(form, 'amount', 'Zadaj kladnú sumu v eurách, napríklad 25,50.');
    return;
  }
  if (!moveReserve(game(), direction, amount)) {
    const available = direction === 'deposit' ? game().balance : game().reserve;
    formError(form, 'amount', 'Zadaj najviac ' + euro(available) + '.');
    return;
  }
  financeChanged(fromEvent, 'Presunutá suma: ' + euro(amount) + '.');
}

function takeLoan(values, fromEvent) {
  const amount = Number(values.get('amount'));
  const years = Number(values.get('years'));
  confirmAction('Potvrdiť pôžičku?', `<p>Požičiaš si ${euro(amount)} na ${num(years)} rokov.</p>${loanPreview(amount, years)}`,
    'Vziať pôžičku', () => {
      if (!borrow(game(), amount, years)) return;
      overlayBack = null;
      closeOverlay();
      financeChanged(fromEvent, 'Na účet prišla pôžička ' + euro(amount) + '.');
    }, fromEvent ? showEventFinance : null);
}

function earlyRepay() {
  const principal = game().loan?.principal;
  if (!principal) return;
  const fromEvent = overlay.open;
  confirmAction('Splatiť pôžičku skôr?', `<p>Zaplatíš zostávajúcich ${euro(principal)}. Ďalšie splátky už neplatíš.</p>`,
    'Splatiť pôžičku', () => {
      if (!repay(game())) return;
      overlayBack = null;
      closeOverlay();
      financeChanged(fromEvent, 'Pôžička je splatená.');
    }, fromEvent ? showEventFinance : null);
}

function removeData() {
  confirmAction('Vymazať tvoje údaje?', '<p>Vymaže sa rozohraná hra, výsledky aj nastavenia v tomto prehliadači.</p>',
    'Vymazať moje údaje', () => {
      if (!clear()) {
        closeDialogs();
        announce('Prehliadač neumožňuje vymazať uložené údaje.');
        return;
      }
      state = { ...state, game: null, draft: null, settings: { ...SETTINGS_DEFAULTS } };
      closeDialogs();
      applySettings();
      switchScreen('home');
      announce('Tvoje údaje sú vymazané.');
    });
}

const actions = {
  home: () => switchScreen('home'),
  help: () => standardDialog('Ako hrať', `<ol class="instruction-list">
    <li>Vyber si bývanie, rozpočet, teplotu a spotrebiče.</li>
    <li>Každý rok dostaneš rozpočet a jednu alebo dve udalosti.</li>
    <li>Zmeň nastavenia, nakúp vylepšenia alebo skús mini-úlohu.</li>
    <li>Ukonči rok a pozri si spotrebu, výrobu a účet.</li>
    <li>Po ${num(YEARS)} rokoch dostaneš certifikát. Hráš ďalej, aj keď si v mínuse.</li></ol>`),
  glossary: () => standardDialog('Slovník', `<dl class="glossary">${Object.entries(GLOSSARY).map(([term, definition]) =>
    `<dt>${esc(term)}</dt><dd>${esc(definition)}</dd>`).join('')}</dl>`),
  settings: () => showModal(dialog, 'Nastavenia', settingsView(state.settings)),
  sources: () => switchScreen('sources'),
  new: newGame,
  resume,
  erase: removeData,
  'close-dialog': () => dialog.close(),
  'close-overlay': closeOverlay,
  confirm: () => confirmation?.(),
  'setup-back': () => {
    if (state.draft.step > 1) {
      state.draft.step--;
      persist();
      render();
    } else switchScreen('home');
  },
  degree: step => setTemperature((screen === 'setup' ? state.draft.profile.temperature : game().temperature) + Number(step)),
  panel: showPanel,
  year: () => switchScreen('year'),
  events: showEvent,
  'event-choice': chooseEvent,
  'event-finance': showEventFinance,
  'finish-year': () => {
    if (!finishYear(game())) {
      showEvent();
      return;
    }
    const last = game().history.at(-1);
    persist('Rok ' + num(game().year) + ' je uzavretý. Účet za elektrinu je ' + euro(last.actual.bill) + '.');
    switchScreen('result');
  },
  'next-year': () => advance(),
  advice: index => {
    const tip = getAdvice(game())[Number(index)];
    if (game().year < YEARS) advance(tip.panel);
    else standardDialog(tip.title, '<p>' + esc(tip.detail) + '</p><p>Ročný odhad: ' + euro(tip.euros) + '.</p>');
  },
  buy: shopPurchase,
  refund: key => {
    if (refund(game(), Number(key))) {
      render(false);
      main.querySelector('h1').focus({ preventScroll: true });
      persist('Nákup je vrátený. Peniaze sú späť na účte.');
    }
  },
  habit: id => {
    if (toggleHabit(game(), id)) {
      render(false);
      document.getElementById('habit-' + id)?.focus();
      persist(game().habits.includes(id) ? 'Návyk je zapnutý.' : 'Návyk je vypnutý.');
    }
  },
  repay: earlyRepay,
  print: () => window.print(),
};

document.addEventListener('click', event => {
  const trigger = event.target.closest('button[data-action]');
  if (trigger) actions[trigger.dataset.action]?.(trigger.dataset.value);
});

overlay.addEventListener('cancel', event => {
  event.preventDefault();
  closeOverlay();
});

document.addEventListener('input', ({ target }) => {
  if (target.name === 'temperature') setTemperature(target.value);
  if (screen === 'setup' && target.name === 'name') {
    setupChange('name', target.value);
    persist();
  }
});

document.addEventListener('change', ({ target }) => {
  if (target.hasAttribute('data-setting')) {
    state.settings[target.name] = target.name === 'font' ? Number(target.value) : target.name === 'motion' ? target.checked : target.value;
    applySettings();
    persist('Nastavenie je zmenené.');
  } else if (main.contains(target) && screen === 'setup' && target.name && target.name !== 'temperature') {
    setupChange(target.name, target.value);
    persist();
  } else if (main.contains(target) && screen === 'panel' && panel === 'temperature' && target.name === 'cooling') {
    game().cooling = target.value;
    refreshTemperature(main, 'year', game().temperature, game());
    persist('Chladenie je nastavené.');
  } else if (target.hasAttribute('data-select-quiz')) {
    selectedQuiz = target.value;
    render(false);
    main.querySelector('[data-select-quiz]').focus();
  } else if (target.form?.dataset.form === 'loan') {
    const values = new FormData(target.form);
    target.form.querySelector('[data-loan-quote]').innerHTML = loanPreview(Number(values.get('amount')), Number(values.get('years')));
  } else if (target.form?.dataset.form === 'quiz' && target.name === 'answer') {
    for (const radio of target.form.elements.answer) radio.removeAttribute('aria-invalid');
    target.form.querySelector('[data-field-error]').textContent = '';
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  const kind = form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  const values = new FormData(form);
  const fromEvent = overlay.contains(form);
  switch (kind) {
    case 'setup':
      for (const [name, value] of values) setupChange(name, value);
      if (state.draft.step === SETUP_STEPS) {
        state.game = startGame(state.draft.profile);
        state.draft = null;
        persist('Domácnosť je pripravená.');
        goToYear();
      } else {
        state.draft.step++;
        persist();
        render();
      }
      break;
    case 'loan': takeLoan(values, fromEvent); break;
    case 'reserve': moneyMove(form, values, fromEvent); break;
    case 'quiz': {
      if (!values.has('answer')) {
        formError(form, 'answer', 'Vyber jednu odpoveď a potom ju skontroluj.');
        return;
      }
      if (answerQuiz(game(), form.dataset.quiz, Number(values.get('answer')))) {
        persist(game().quiz.correct ? 'Správna odpoveď.' : 'Odpoveď je zaznamenaná.');
        render();
      }
      break;
    }
  }
});

applySettings();
render();
