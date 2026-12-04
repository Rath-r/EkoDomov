import {
  AGE, AGE_STORIES, APPLIANCES, COOLING, DEFAULT_PROFILE, EVENTS, FONT_SIZES, GENDER, GREETINGS, HABITS, HEAT, HOME,
  INCOME, LOAN, LOCATION, MONTHS, NAME_LIMIT, PEOPLE, PREFERENCE, PRICE, QUIZZES, SETUP_STEPS, SHOP, SITUATIONS,
  SOURCES, START_MONEY, THEMES, TV, YEARS,
} from './data.js';
import { applianceMonthly, budget, calculateYear, loanQuote, quote, shopItems, yearOptions } from './engine.js';
import { getAdvice } from './advisor.js';
import { availableQuizzes, eventChoices, refundProblem } from './state.js';

const locale = 'sk-SK';
const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
const pricePerUnit = new Intl.NumberFormat(locale, { maximumFractionDigits: 4, minimumFractionDigits: 2 });
export const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const num = n => integer.format(n);
export const dec = n => decimal.format(n);
export const euro = n => currency.format(Math.abs(n) < 0.005 ? 0 : n);
export const kwh = n => num(n) + ' kWh';
export const pct = n => percent.format(n);
export const g = (gender, male, female) => gender === 'male' ? male : gender === 'female' ? female : male + '(a)';
const rate = n => pricePerUnit.format(n) + ' €/kWh';
const yearTitle = year => 'Rok ' + num(year) + ' z ' + num(YEARS);

export const PANELS = {
  temperature: { label: 'Teplota a chladenie', icon: '◔', summary: 'Nastav teplotu na zimu aj leto.' },
  habits: { label: 'Návyky', icon: '✓', summary: 'Používaj drobné zmeny, ktoré šetria energiu.' },
  shop: { label: 'Obchod', icon: '▦', summary: 'Porovnaj vylepšenia domácnosti.' },
  finance: { label: 'Pôžička a rezerva', icon: '€', summary: 'Odlož si peniaze alebo zváž pôžičku.' },
  quiz: { label: 'Mini-úloha', icon: '?', summary: 'Odpovedz na otázku a odomkni odmenu.' },
};

export function button(text, action, { value, style = 'secondary', disabled = false, focus } = {}) {
  return `<button type="button" class="${style}" data-action="${action}"${value === undefined ? '' : ` data-value="${esc(value)}"`}${focus ? ` id="${focus}"` : ''}${disabled ? ' disabled' : ''}>${esc(text)}</button>`;
}

function h1(title) {
  return `<h1 tabindex="-1">${esc(title)}</h1>`;
}

function options(items) {
  return Array.isArray(items) ? items.map((item, index) => [index, item.label ?? item]) : Object.entries(items).map(([id, item]) => [id, item.label ?? item.name ?? item]);
}

function select(name, label, entries, value, attrs = '') {
  return `<label class="field"><span>${esc(label)}</span><select name="${name}" ${attrs}>${entries.map(([key, text]) =>
    `<option value="${esc(key)}"${String(key) === String(value) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
}

function radios(name, label, entries, value, attrs = '') {
  return `<fieldset class="choices"><legend>${esc(label)}</legend><div class="choice-stack">${entries.map(([key, text, note]) =>
    `<label class="choice"><input type="radio" name="${name}" value="${esc(key)}"${String(key) === String(value) ? ' checked' : ''} ${attrs}><span><strong>${esc(text)}</strong>${note ? `<small>${esc(note)}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
}

function dayEstimate(game) {
  if (game.temperature <= HEAT.min) return 'Zvolil(a) si najnižšiu zimnú teplotu v hre.';
  const saving = quote(game.profile, yearOptions(game), { temperature: game.temperature - HEAT.step });
  return 'O 1 °C menej = asi o ' + kwh(saving.kwh) + ' a ' + euro(saving.euros) + ' menej za rok.';
}

function temperature(value, context, estimate = '') {
  return `<div class="field temp"><label for="${context}-temperature">Akú teplotu chceš mať doma v zime?</label>
    <div class="temp-control">
      ${button('−', 'degree', { value: -HEAT.step, focus: context + '-degree-down' }).replace('type="button"', 'type="button" aria-label="Znížiť teplotu o jeden stupeň"')}
      <input id="${context}-temperature" name="temperature" type="range" min="${HEAT.min}" max="${HEAT.max}" step="${HEAT.step}" value="${value}" aria-valuetext="${value} °C">
      ${button('+', 'degree', { value: HEAT.step, focus: context + '-degree-up' }).replace('type="button"', 'type="button" aria-label="Zvýšiť teplotu o jeden stupeň"')}
      <output for="${context}-temperature" id="degree-value">${num(value)} °C</output>
    </div>
    ${estimate ? `<p id="degree-estimate" class="muted">${esc(estimate)}</p>` : ''}</div>`;
}

export function refreshTemperature(container, context, value, game) {
  const input = container.querySelector('#' + context + '-temperature');
  input.value = value;
  input.setAttribute('aria-valuetext', num(value) + ' °C');
  container.querySelector('#degree-value').value = num(value) + ' °C';
  if (game) container.querySelector('#degree-estimate').textContent = dayEstimate(game);
}

export function homeView(state) {
  const again = state.game || state.draft;
  return `<section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">Hra o energii a rozpočte</p>
      ${h1('Každý watt sa počíta')}
      <p>Vedi domácnosť ${num(YEARS)} rokov.</p>
      <p>Rozhoduj, za čo minieš peniaze a kde ušetríš elektrinu.</p>
      <p>Hraj vlastným tempom a sleduj, ako sa mení tvoj účet.</p>
      <div class="actions">
        ${again ? button('Pokračovať', 'resume', { style: 'primary' }) : ''}
        ${button('Nová hra', 'new', { style: again ? 'secondary' : 'primary' })}
      </div>
    </div>
    <div class="scene" aria-hidden="true"><div class="sun"></div><div class="cloud cloud-a"></div><div class="cloud cloud-b"></div>
      <div class="hill hill-a"></div><div class="hill hill-b"></div><div class="hill hill-c"></div>
      <div class="tree tree-left"></div><div class="tree tree-right"></div>
      <div class="cottage"><div class="chimney"></div><div class="house-roof"></div><div class="solar-grid"></div>
        <div class="facade"><div class="window"></div><div class="door"></div></div></div>
      <div class="path"></div><div class="spark spark-a">✦</div><div class="spark spark-b">✦</div><div class="spark spark-c">✦</div>
    </div>
  </section>
  <div class="home-bottom"><p>◆ <span>Rozhodnutia ostanú v tomto prehliadači.</span></p>${button('Zdroje hry', 'sources', { style: 'quiet' })}</div>`;
}

const setupNames = ['O tebe', 'Bývanie a lokalita', 'Tvoje preferencie', 'Tvoje spotrebiče'];

function setupFields(step, profile) {
  switch (step) {
    case 1:
      return `<div class="field-grid">
        <label class="field"><span>Meno v hre <small>(nepovinné)</small></span><input name="name" maxlength="${NAME_LIMIT}" value="${esc(profile.name)}"></label>
        ${select('gender', 'Ako ťa máme oslovovať?', options(GENDER), profile.gender)}
        ${select('age', 'Koľko máš rokov?', options(AGE), profile.age)}
        ${select('situation', 'Aká je tvoja situácia?', options(SITUATIONS), profile.situation)}
        ${select('income', 'Aký je čistý mesačný príjem domácnosti?', options(INCOME), profile.income)}
        ${select('people', 'S kým bývaš?', options(PEOPLE), profile.people)}
      </div>`;
    case 2:
      return `${radios('home', 'Aké bývanie chceš mať?', Object.entries(HOME).map(([id, item]) => [id, item.name, item.note]), profile.home)}
        ${select('location', 'Lokalita', options(LOCATION), profile.location)}`;
    case 3:
      return `<div class="field-grid">
        ${temperature(profile.temperature, 'setup')}
        ${select('cooling', 'Chladíš v lete klimatizáciou?', options(COOLING), profile.cooling)}
        ${select('preference', 'Na čom ti pri spotrebičoch záleží najviac?', options(PREFERENCE), profile.preference)}
        ${select('tv', 'Aký veľký televízor máš?', options(TV), profile.tv)}
      </div>`;
    case 4:
      return `<div class="field-grid">${Object.entries(APPLIANCES).map(([id, item]) =>
        select('appliance-' + id, item.name, Object.entries(item.tiers).filter(([tier]) => id !== 'tv' || profile.tv !== 'none' || tier === 'none')
          .map(([tier, variant]) => {
            const monthly = applianceMonthly(profile, id, tier);
            const label = variant.grade ? variant.label + ' (' + variant.grade + ')' : variant.label;
            return [tier, label + ' · ' + dec(monthly) + ' kWh/mes. · ' + euro(monthly * MONTHS * PRICE.standard) + '/rok'];
          }), profile.appliances[id])).join('')}</div><div id="setup-summary">${setupSummary(profile)}</div>`;
  }
}

export function setupSummary(profile) {
  const year = calculateYear(profile);
  const funds = budget(profile);
  return `<section class="callout" aria-labelledby="projected"><h2 id="projected">Tvoj ročný odhad</h2>
    <p>Tvoja domácnosť spotrebuje asi <strong>${kwh(year.consumption)}</strong> za rok. To je asi <strong>${euro(year.bill)}</strong>.</p>
    <p>Na energie a domácnosť máš <strong>${euro(funds.annual)}</strong> za rok.</p>
    <p>Z platu platíš aj nájom, jedlo a iné. Na energie a vylepšenia ti zostáva ${euro(funds.monthly)} mesačne.</p>
    <p>Na začiatku máš na účte ${euro(START_MONEY.balance)} a rezervu ${euro(START_MONEY.reserve)}.</p></section>`;
}

export function setupView({ step, profile }) {
  const title = setupNames[step - 1];
  return `<div class="workspace narrow">
    <div class="screen-head"><p class="eyebrow">Krok ${num(step)} zo ${num(SETUP_STEPS)}</p>${h1(title)}
      <progress value="${step}" max="${SETUP_STEPS}" aria-label="Postup sprievodcu"></progress></div>
    <form class="card flow" data-form="setup">
      <p class="privacy">Môžeš zadať skutočné aj vymyslené údaje. Ostanú len v tomto prehliadači.</p>
      ${setupFields(step, profile)}
      <div class="actions between">${button('Späť', 'setup-back')}<button class="primary" type="submit">${step === SETUP_STEPS ? 'Začať hru' : 'Ďalej'}</button></div>
    </form>
  </div>`;
}

function figures(items, className = '') {
  return `<dl class="figures ${className}">${items.map(([label, amount]) =>
    `<div><dt>${esc(label)}</dt><dd>${esc(amount)}</dd></div>`).join('')}</dl>`;
}

function moneyFigures(game) {
  return figures([['Účet domácnosti', euro(game.balance)], ['Rezerva', euro(game.reserve)], ['Pôžička', euro(game.loan?.principal ?? 0)]], 'money');
}

function pendingCount(game) {
  return game.events.filter(event => event.choice === null).length;
}

export function yearView(game) {
  const plan = calculateYear(game.profile, yearOptions(game));
  const pending = pendingCount(game);
  const name = game.profile.name;
  return `<div class="workspace">
    <div class="screen-head">
      <p class="eyebrow">${esc(HOME[game.profile.home].short)} · ${esc(LOCATION[game.profile.location].name)}</p>
      ${h1(yearTitle(game.year))}
      <progress value="${game.year}" max="${YEARS}" aria-label="Postup hry"></progress>
      ${game.year === 1 ? `<p>${name ? 'Tvoj domov, ' + esc(name) + '. ' : ''}${esc(GREETINGS[game.profile.situation])} ${esc(AGE_STORIES[game.profile.age])}</p>` : ''}
    </div>
    ${moneyFigures(game)}
    ${game.balance < 0 ? `<p class="warning"><span aria-hidden="true">⚠</span> Si v mínuse ${euro(-game.balance)}. Hráš ďalej.</p>` : ''}
    <div class="board">
      <section aria-labelledby="decisions">
        <h2 id="decisions">Tvoje rozhodnutia</h2>
        <div class="decision-grid">${Object.entries(PANELS).map(([id, panel]) =>
          `<button type="button" class="decision" data-action="panel" data-value="${id}">
            <span class="tile-icon" aria-hidden="true">${panel.icon}</span><span><strong>${panel.label}</strong><small>${panel.summary}</small></span>
          </button>`).join('')}</div>
      </section>
      <aside class="card flow" aria-labelledby="forecast">
        <h2 id="forecast">Odhad za tento rok</h2>
        ${figures([['Spotreba', kwh(plan.consumption)], ['Zo siete', kwh(plan.grid)], ['Účet za elektrinu', euro(plan.bill)]], 'forecast')}
        <p class="muted">Cena elektriny ${rate(plan.price)}</p>
        <div class="event-stack"><h3>Udalosti roka</h3>
          ${pending ? button('Otvoriť udalosti (' + num(pending) + ')', 'events', { focus: 'open-events' }) :
            `<ul>${game.events.map(event => `<li>${esc(EVENTS[event.id].title)}<small>${esc(event.description)}</small></li>`).join('')}</ul>`}
        </div>
        ${button('Ukončiť rok', 'finish-year', { style: 'primary' })}
      </aside>
    </div>
  </div>`;
}

export function eventView(game, event) {
  const current = EVENTS[event.id];
  const choices = eventChoices(game, event.id);
  const index = game.events.indexOf(event) + 1;
  return `<p class="eyebrow">Rok ${num(game.year)} · Udalosť ${num(index)} z ${num(game.events.length)}</p>
    <p>${esc(current.text)}</p>
    <div class="choice-stack">${choices.map(option => {
      const cost = option.price ?? option.cost;
      const supplementary = option.id ? `Úspora ${kwh(option.kwh)} ročne. Účet klesne o ${euro(option.euros)}.`
        + (option.payback ? ' Návratnosť ' + dec(option.payback) + ' roka.' : '') :
        option.cost !== undefined && event.id !== 'grants' ? 'Bez úspory energie.' : '';
      return `<div class="choice event-option"><div><strong>${esc(option.name)}</strong>
        <small>${cost !== undefined ? 'Cena ' + euro(cost) + '.' : option.income ? 'Príjem ' + euro(option.income) + '.' : ''}
        ${supplementary}</small></div>
        ${button(choices.length === 1 ? option.name : 'Vybrať: ' + option.name, 'event-choice', { value: option.key })}</div>`;
    }).join('')}</div>
    ${choices.some(option => (option.price ?? option.cost) > SHOP.confirmationAbove) ?
      `<div class="actions">${button('Pôžička a rezerva', 'event-finance')}${button('Pozrieť neskôr', 'close-dialog', { style: 'quiet' })}</div>` :
      `<div class="actions">${button('Pozrieť neskôr', 'close-dialog', { style: 'quiet' })}</div>`}`;
}

export function financeView(game, prefix) {
  const loan = game.loan;
  const canDeposit = game.balance >= 0.01;
  const canWithdraw = game.reserve >= 0.01 && game.balance >= 0;
  return `<div class="flow">
    ${moneyFigures(game)}
    <section class="card flow" aria-labelledby="${prefix}-loan-heading">
      <h2 id="${prefix}-loan-heading">Pôžička</h2>
      ${loan ? `<p>Zostáva splatiť <strong>${euro(loan.principal)}</strong>. Ročná splátka je ${euro(loan.payment)}.</p>
        <p>Počet zostávajúcich splátok: ${num(loan.remainingYears)}.</p>
        ${button('Splatiť skôr', 'repay', { disabled: game.balance + game.reserve < loan.principal })}
        ${game.balance + game.reserve < loan.principal ? '<p class="muted">Na splatenie zatiaľ nemáš dosť na účte a v rezerve.</p>' : ''}
      ` : `<p>Úrok je ${pct(LOAN.rate)} ročne. Splátku platíš pri vyúčtovaní roka.</p>
        <form class="flow" data-form="loan">
          <div class="field-grid">
            ${select('amount', 'Koľko si chceš požičať?', Array.from({ length: (LOAN.max - LOAN.min) / LOAN.step + 1 }, (_, index) => {
              const amount = LOAN.min + index * LOAN.step;
              return [amount, euro(amount)];
            }), LOAN.min)}
            ${select('years', 'Na koľko rokov?', LOAN.years.map(years => [years, num(years) + ' rokov']), LOAN.years[0])}
          </div>
          <div id="${prefix}-loan-quote" data-loan-quote role="status">${loanPreview(LOAN.min, LOAN.years[0])}</div>
          <div><button class="primary" type="submit">Skontrolovať pôžičku</button></div>
        </form>`}
    </section>
    <section class="card flow" aria-labelledby="${prefix}-reserve-heading"><h2 id="${prefix}-reserve-heading">Rezerva</h2>
      <p>Ak chýbajú peniaze na účte, hra použije rezervu.</p>
      ${canDeposit || canWithdraw ? `<form class="flow" data-form="reserve" novalidate>
        <div class="field-grid">
          ${select('direction', 'Presun peňazí', [...(canDeposit ? [['deposit', 'Odložiť do rezervy']] : []), ...(canWithdraw ? [['withdraw', 'Vybrať z rezervy']] : [])], canDeposit ? 'deposit' : 'withdraw')}
          <label class="field"><span>Suma v eurách</span><input id="${prefix}-reserve-amount" name="amount" type="text" inputmode="decimal" aria-describedby="${prefix}-reserve-error"></label>
        </div>
        <p class="field-error" id="${prefix}-reserve-error" data-field-error aria-live="polite"></p>
        <div><button class="secondary" type="submit">Presunúť peniaze</button></div>
      </form>` : '<p>Teraz nemáš peniaze na presun.</p>'}
    </section>
  </div>`;
}

export function loanPreview(amount, years) {
  const loan = loanQuote(amount, years);
  return figures([['Ročná splátka', euro(loan.payment)], ['Spolu zaplatíš', euro(loan.total)], ['Z toho úroky', euro(loan.interest)]], 'compact');
}

function shopView(game) {
  const items = shopItems(game);
  const purchased = game.investments.filter(item => item.year === game.year && item.source === 'shop');
  const label = game.solved.includes('label');
  const payback = game.solved.includes('payback');
  const explanation = !label || !payback ? `<p class="callout">Mini-úlohy Štítok a Návratnosť odkryjú ďalšie údaje o nákupoch.</p>` : '';
  return `<div class="flow">
    <div class="card flow">
      <p>Dotácie Zelená domácnostiam platia v hre pre rodinné domy.</p>
      <p>Zateplenie je ako bunda pre dom. Teplo neuniká, stačí menej kúriť.</p>
      ${explanation}
    </div>
    ${purchased.length ? `<section class="card flow"><h2>Vrátenie nákupu</h2><ul class="clean">${purchased.map(item => {
      const problem = refundProblem(game, item);
      return `<li class="split-row"><div><strong>${esc(item.name)}</strong><small>${euro(item.price)}${problem ? ' · ' + esc(problem) : ''}</small></div>
        ${button('Vrátiť: ' + item.name, 'refund', { value: item.key, disabled: Boolean(problem) })}</li>`;
    }).join('')}</ul></section>` : ''}
    <section aria-labelledby="catalog"><h2 id="catalog">Vylepšenia pre tvoje bývanie</h2>
      ${items.length ? `<div class="shop-grid">${items.map(item => `<article class="card product">
        <div class="product-title"><h3>${esc(item.name)}</h3>${item.grade ? `<span class="grade" aria-label="Energetický štítok ${esc(item.grade)}">${esc(item.grade)}</span>` : ''}</div>
        <p class="product-price">${euro(item.price)}</p>
        ${item.grant ? `<p class="muted">Cena po dotácii ${euro(item.grant)}.</p>` : ''}
        ${item.discount ? `<p class="muted">Cena po zľave ${euro(item.discount)}.</p>` : ''}
        ${item.kwp || item.capacity ? `<p class="muted">${item.kwp ? dec(item.kwp) + ' kWp' : dec(item.capacity) + ' kWh'}</p>` : ''}
        <dl class="product-data"><div><dt>Úspora spotreby</dt><dd>${kwh(item.kwh)} ročne</dd></div>
          ${item.kwh !== item.grid ? `<div><dt>Úspora zo siete</dt><dd>${kwh(item.grid)} ročne</dd></div>` : ''}
          ${label ? `<div><dt>Úspora na účte</dt><dd>${euro(item.euros)} ročne</dd></div>
          ${item.appliance ? `<div><dt>Ročné náklady</dt><dd>${euro(applianceMonthly(game.profile, item.appliance, item.tier) * MONTHS * calculateYear(game.profile, yearOptions(game)).price)}</dd></div>` : ''}` : ''}
          ${payback ? `<div><dt>Návratnosť</dt><dd>${item.payback ? dec(item.payback) + ' roka' : 'Bez návratnosti'}</dd></div>` : ''}
        </dl>
        ${button('Kúpiť: ' + item.name, 'buy', { value: item.id })}
      </article>`).join('')}</div>` : '<p>Všetky dostupné vylepšenia už máš.</p>'}
    </section>
  </div>`;
}

function habitsView(game) {
  return `<div class="decision-grid">${Object.entries(HABITS).map(([id, habit]) => {
    const quiz = QUIZZES.find(quiz => quiz.habit === id);
    const active = game.habits.includes(id);
    const production = calculateYear(game.profile, yearOptions(game)).production;
    const unlocked = game.solved.includes(quiz.id);
    const canTurnOn = id !== 'daytime' || production > 0;
    return `<article class="card flow">
      <h2>${esc(habit.label)}</h2><p>${esc(habit.detail)}</p>
      <p class="muted">${!unlocked ? 'Odomkne ho mini-úloha ' + esc(quiz.name) + '.' : active ? 'Zapnuté' : canTurnOn ? 'Vypnuté' : 'Potrebuješ vlastné panely.'}</p>
      ${unlocked ? button(active ? 'Vypnúť návyk' : 'Zapnúť návyk', 'habit', { value: id, disabled: !active && !canTurnOn, focus: 'habit-' + id }) :
        button('Otvoriť mini-úlohy', 'panel', { value: 'quiz' })}
    </article>`;
  }).join('')}</div>`;
}

function quizView(game, selected) {
  const available = availableQuizzes(game);
  if (game.quiz) {
    const quiz = QUIZZES.find(item => item.id === game.quiz.id);
    const habit = HABITS[quiz.habit];
    return `<section class="card flow">
      <h2>${esc(quiz.name)}</h2><p>${esc(quiz.question)}</p>
      <p role="status" class="callout"><strong>${game.quiz.correct ? 'Správne.' : 'Skús to znova o rok.'}</strong><br>
        Správna odpoveď: ${esc(quiz.options[quiz.answer])}.</p>
      <p>${esc(quiz.explanation)}</p>
      ${game.quiz.correct && (habit || quiz.reward) ? `<p>${esc(habit ? 'Odomkol sa návyk: ' + habit.label + '.' : quiz.reward)}</p>` : ''}
      ${game.quiz.correct && habit ? `<div>${button('Otvoriť návyky', 'panel', { value: 'habits' })}</div>` : ''}
    </section>`;
  }
  if (!available.length) return '<div class="card flow"><p>Momentálne už máš vyriešené všetky dostupné otázky.</p></div>';
  const quiz = available.find(item => item.id === selected) ?? available[0];
  return `<section class="card flow">
    <p>Každý rok môžeš odpovedať na jednu otázku.</p>
    ${select('quiz', 'Vyber otázku', available.map(item => [item.id, item.name]), quiz.id, 'data-select-quiz')}
    <form class="flow" data-form="quiz" data-quiz="${quiz.id}" novalidate>
      ${radios('answer', quiz.question, quiz.options.map((answer, index) => [index, answer]), undefined, 'aria-describedby="quiz-error"')}
      <div id="quiz-error" class="field-error" data-field-error aria-live="polite"></div>
      <div><button class="primary" type="submit">Skontrolovať odpoveď</button></div>
    </form>
  </section>`;
}

export function panelView(game, panel, selectedQuiz) {
  const title = PANELS[panel].label;
  const parts = {
    temperature: () => `<div class="card flow" id="temperature-settings">
      ${temperature(game.temperature, 'year', dayEstimate(game))}
      ${select('cooling', 'Chladíš v lete klimatizáciou?', options(COOLING), game.cooling)}
    </div>`,
    habits: () => habitsView(game),
    shop: () => shopView(game),
    finance: () => financeView(game, 'year'),
    quiz: () => quizView(game, selectedQuiz),
  };
  return `<div class="workspace ${panel === 'shop' || panel === 'habits' ? '' : 'narrow'}">
    <div class="screen-head"><p class="eyebrow">${yearTitle(game.year)}</p>${h1(title)}
    ${button('Späť na rok', 'year', { style: 'quiet' })}</div>
    ${parts[panel]()}
  </div>`;
}

const SERIES = [['consumption', 'Celková spotreba'], ['production', 'Vyrobené doma'], ['grid', 'Zo siete']];

function chart(history) {
  const width = 780, height = 300, left = 78, top = 20, right = 26, bottom = 54;
  const peak = Math.max(1000, ...history.flatMap(row => SERIES.map(([key]) => row.actual[key])));
  const step = Math.ceil(peak / 4000) * 1000;
  const max = step * 4;
  const x = index => left + index / Math.max(1, history.length - 1) * (width - left - right);
  const y = value => height - bottom - value / max * (height - top - bottom);
  const description = 'Vývoj spotreby, výroby a odberu zo siete v kWh. Presné údaje sú v tabuľke.';
  return `<figure class="chart">
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="chart-title chart-desc">
      <title id="chart-title">Vývoj v kilowatthodinách</title><desc id="chart-desc">${description}</desc>
      ${Array.from({ length: 5 }, (_, i) => `<text x="${left - 10}" y="${y(i * step) + 5}" text-anchor="end">${num(i * step)}</text>
        <line class="axis" x1="${left}" y1="${y(i * step)}" x2="${width - right}" y2="${y(i * step)}"/>`).join('')}
      ${history.map((row, i) => `<text x="${x(i)}" y="${height - bottom + 24}" text-anchor="middle">${row.year}</text>`).join('')}
      <text x="${width - right}" y="${height - 7}" text-anchor="end">Rok</text>
      ${SERIES.map(([key]) => `<polyline class="line ${key}" points="${history.map((row, i) => x(i) + ',' + y(row.actual[key])).join(' ')}"/>${history.map((row, i) =>
        `<circle class="point ${key}" cx="${x(i)}" cy="${y(row.actual[key])}" r="5"/>`).join('')}`).join('')}
    </svg>
    <figcaption class="chart-legend">${SERIES.map(([key, name]) => `<span class="${key}"><i aria-hidden="true"></i>${name}</span>`).join('')}</figcaption>
  </figure>
  <table><caption>Spotreba, výroba a odber po rokoch (kWh)</caption><thead><tr><th scope="col">Rok</th>
    <th scope="col">Spotreba</th><th scope="col">Výroba</th><th scope="col">Zo siete</th></tr></thead>
  <tbody>${history.map(row => `<tr><th scope="row">${num(row.year)}</th>${SERIES.map(([key]) => `<td>${num(row.actual[key])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function compare(value, previous) {
  if (previous === undefined) return 'Prvý rok';
  if (value === previous) return 'Rovnako ako minulý rok';
  if (previous === 0) return 'Minulý rok: ' + kwh(previous);
  const movement = value / previous - 1;
  return 'O ' + pct(Math.abs(movement)) + (movement < 0 ? ' menej' : ' viac') + ' ako minulý rok';
}

function adviceView(game) {
  return `<div class="tip-grid">${getAdvice(game).map((tip, index) =>
    `<article class="card flow"><h3>${esc(tip.title)}</h3><p>${esc(tip.detail)}</p>
      ${tip.payment ? `<p><strong>Úspora ${euro(tip.euros)} · splátka ${euro(tip.payment)}</strong></p>` :
        tip.euros > 0 ? `<p><strong>${euro(tip.euros)} ročne</strong>${tip.cost ? ' · cena ' + euro(tip.cost) : ''}</p>` : ''}
      <div>${button(game.year < YEARS ? PANELS[tip.panel].label + ' v ďalšom roku' : 'Pozrieť radu', 'advice', { value: index })}</div></article>`).join('')}</div>`;
}

export function resultView(game) {
  const last = game.history.at(-1);
  const previous = game.history.at(-2);
  return `<div class="workspace flow">
    <div class="screen-head"><p class="eyebrow">${yearTitle(game.year)}</p>${h1('Výsledok roka ' + num(game.year))}</div>
    <div class="result-grid">${SERIES.map(([key, label]) => `<div class="card result-stat">
      <p>${label}</p><strong>${kwh(last.actual[key])}</strong><small>${compare(last.actual[key], previous?.actual[key])}</small></div>`).join('')}</div>
    <section class="card flow">
      <div class="split-row"><h2>Vyúčtovanie</h2><span class="grade grade-large">Štítok ${last.grade.label}</span></div>
      ${figures([['Účet za elektrinu', euro(last.actual.bill)], ['Predané do siete', kwh(last.actual.sold)], ['Zostatok', euro(last.balance)],
        ['Rezerva', euro(last.reserve)], ...(last.payments ? [['Splátka', euro(last.payments)], ['Zostatok pôžičky', euro(last.debt)]] : [])])}
    </section>
    <section class="${last.balance < 0 ? 'warning ' : ''}flow" aria-labelledby="advisor">
      <h2 id="advisor">${last.balance < 0 ? '<span aria-hidden="true">⚠</span> Si v mínuse ' + euro(-last.balance) : 'Rady poradcu'}</h2>
      ${last.balance < 0 ? '<p>Nevadí, hráš ďalej. Tu je, kde môžeš ušetriť.</p>' : ''}
      ${adviceView(game)}
    </section>
    <section class="board" aria-label="Podrobnosti spotreby">
      <div class="card flow"><h2>Čo míňa najviac</h2>
        <table><caption>Spotreba za tento rok</caption><thead><tr><th scope="col">Položka</th><th scope="col">kWh</th></tr></thead>
        <tbody>${last.actual.breakdown.map(item => `<tr><th scope="row">${esc(item.name)}</th><td>${num(item.kwh)}</td></tr>`).join('')}</tbody></table>
      </div>
      <div class="card flow"><h2>Vývoj po rokoch</h2>${chart(game.history)}</div>
    </section>
    <div class="actions">${button(game.year === YEARS ? 'Zobraziť certifikát' : 'Začať ďalší rok', 'next-year', { style: 'primary' })}</div>
  </div>`;
}

export function finalView(game) {
  const last = game.history.at(-1);
  const total = (key, measure) => game.history.reduce((sum, year) => sum + (measure ? year[key][measure] : year[key]), 0);
  const rows = [...SERIES.map(([key, label]) => [label, total('actual', key), total('unchanged', key), kwh]),
    ['Účty za elektrinu', total('actual', 'bill'), total('unchanged', 'bill'), euro],
    ['Výdavky vrátane nákupov, opráv a úrokov', total('costs'), total('unchangedCosts'), euro]];
  const saved = total('unchanged', 'grid') - total('actual', 'grid');
  return `<div class="workspace flow">
    <section class="certificate card flow">
      <p class="eyebrow">EkoDomov · ${num(YEARS)} odohraných rokov</p>${h1('Certifikát domácnosti')}
      <div class="certificate-name">${esc(game.profile.name || 'Tvoja domácnosť')}</div>
      <p class="grade grade-large">Energetický štítok ${last.grade.label}</p>
      <p>${saved >= 0 ? g(game.profile.gender, 'Ušetril', 'Ušetrila') + ' si ' + kwh(saved) + ' zo siete.' :
        'Zo siete si minul viac o ' + kwh(-saved) + '.'}</p>
    </section>
    <section class="card flow"><h2>Tvojich ${num(YEARS)} rokov</h2>
      ${figures([['Celková spotreba', kwh(total('actual', 'consumption'))], ['Vyrobené doma', kwh(total('actual', 'production'))],
        ['Zo siete', kwh(total('actual', 'grid'))], ['Účty za elektrinu', euro(total('actual', 'bill'))], ['Predané do siete', kwh(total('actual', 'sold'))],
        ['Konečný zostatok', euro(last.balance)], ['Konečná rezerva', euro(last.reserve)], ['Zostatok pôžičky', euro(last.debt)]])}
    </section>
    <section class="card flow"><h2>Porovnanie s rovnakou domácnosťou</h2>
      <p>Druhá domácnosť mala rovnaké udalosti a pôvodné nastavenia. Pri poruche si vybrala opravu.</p>
      <table><caption>Súčty za ${num(YEARS)} rokov</caption><thead><tr><th scope="col">Ukazovateľ</th><th scope="col">Ty</th><th scope="col">Bez zmien</th></tr></thead>
      <tbody>${rows.map(([label, actual, unchanged, format]) => `<tr><th scope="row">${label}</th><td>${format(actual)}</td><td>${format(unchanged)}</td></tr>`).join('')}</tbody></table>
    </section>
    <section class="card flow"><h2>Tvoje investície</h2>
      ${game.investments.length ? `<p>Úspory rátame od kúpy. Vylepšenia pridávame podľa poradia, v ktorom si ich kúpil(a).</p>
      <table><caption>Nákupy a úspory na účte</caption><thead><tr><th scope="col">Nákup</th><th scope="col">Cena</th><th scope="col">Už vrátil</th></tr></thead>
      <tbody>${game.investments.map(item => `<tr><th scope="row">${esc(item.name)}<small>Rok ${num(item.year)}</small></th><td>${euro(item.price)}</td><td>${euro(item.returned)}</td></tr>`).join('')}</tbody></table>` : '<p>Odohral(a) si hru bez nákupu vylepšení.</p>'}
    </section>
    <div class="actions no-print">${button('Vytlačiť certifikát', 'print', { style: 'primary' })}${button('Hrať znova', 'new')}</div>
  </div>`;
}

export function sourcesView() {
  return `<div class="workspace narrow"><div class="screen-head">${h1('Zdroje hry')}${button('Späť na úvod', 'home', { style: 'quiet' })}</div>
    <section class="card"><ol class="sources">${SOURCES.map(([name, url]) => `<li><a href="${esc(url)}">${esc(name)}</a></li>`).join('')}</ol></section></div>`;
}

export function settingsView(settings) {
  return `<div class="flow">
    <div class="field-grid">
      ${select('font', 'Veľkosť písma', FONT_SIZES.map(size => [size, num(size) + ' px']), settings.font, 'data-setting')}
      ${select('theme', 'Farebný režim', options(THEMES), settings.theme, 'data-setting')}
    </div>
    <label class="check"><input type="checkbox" name="motion" data-setting${settings.motion ? ' checked' : ''}> Menej pohybu</label>
    <p class="muted">Hra aj nastavenia sa ukladajú v tomto prehliadači.</p>
    <div class="actions">${button('Vymazať moje údaje', 'erase')}${button('Zavrieť', 'close-dialog', { style: 'primary' })}</div>
  </div>`;
}
