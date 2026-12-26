import { balance, calculate } from './beverage-math.js?v=6';

const categories = ['Wine', 'Beer', 'Spirits', 'Non-Alcoholic'];
const symbols = ['wine', 'beer', 'cocktail', 'glass'];
const wines = ['White', 'Red', 'Rosé or sparkling'];
const presets = [
  ['Balanced', [30, 30, 20, 20]],
  ['Wine-Forward', [50, 15, 20, 15]],
  ['Beer & Cocktails', [10, 40, 35, 15]],
  ['Light / Daytime', [25, 15, 10, 50]],
];
const rules = [
  ['Open bar included', 'You may bring your own alcohol with $0 corkage.'],
  ['No shots', 'All drinks are served on the rocks.'],
  ['Signature drinks welcome', 'Bring specialty mixers and garnishes to rehearsal.'],
];
const quantity = (n, unit) => `${n.toLocaleString('en-US')} ${unit}${n === 1 ? '' : 's'}`;
const validMix = (values, length) => Array.isArray(values) && values.length === length &&
  values.every(n => Number.isInteger(n) && n >= 0) && values.reduce((a, b) => a + b) === 100;

// Share the same quantities and pour assumptions across the screen, paper and clipboard.
function buyingList(settings, result) {
  const { counts, styleCounts, styleBottles, wineBottles, wineCases, beerPacks,
    spiritBottles, softPacks, softLiters, toastBottles } = result;
  const rows = [
    [`${quantity(wineBottles, 'bottle')} or ${quantity(wineCases, 'case')} of 12`,
      '5 pours per 750 ml bottle'],
    [`${quantity(counts[1], 'can')} or ${quantity(beerPacks, 'pack')} of 24`,
      'One 12 oz can or bottle per drink'],
    [quantity(spiritBottles, 'bottle'), 'About 16 drinks per 750 ml bottle at 1.5 oz each · Mixed cocktails or on the rocks, no shots'],
    [`${quantity(softPacks, 'pack')} of 12 or ${quantity(softLiters, 'bottle')} (2 L each)`,
      '12 oz per serving'],
  ].map(([buy, note], i) => ({
    name: categories[i], icon: symbols[i], buy, note,
    amount: `${settings.ratios[i]}% · ${quantity(counts[i], i === 3 ? 'serving' : 'drink')}`,
  }));
  rows[0].details = styleCounts.map((n, i) =>
    `${wines[i]} (${settings.styles[i]}%) · ${quantity(n, 'pour')} · ${quantity(styleBottles[i], 'bottle')}`);
  if (settings.toast) rows.push({
    name: 'Champagne toast', icon: 'wine', amount: quantity(settings.guests, 'flute'),
    buy: quantity(toastBottles, 'additional bottle'), note: '1 flute per guest · About 6 flutes per 750 ml bottle',
  });
  return rows;
}

export function renderBeverage({ state, save, toast, icon, escapeHTML, venue, month }) {
  const panel = document.getElementById('beverage');
  const find = selector => panel.querySelector(selector);
  const listed = state.people.filter(g => !g.child && g.rsvp !== 'Declined');
  const counts = { attending: listed.filter(g => g.rsvp === 'Attending').length, listed: listed.length };
  const data = state.planner.beverage ??= {};
  if (!validMix(data.ratios, 4)) data.ratios = presets[0][1].slice();
  if (!validMix(data.styles, 3)) data.styles = [50, 30, 20];
  if (!Number.isFinite(data.hours) || !Number.isInteger(data.hours * 2) || data.hours < 1 || data.hours > 8) data.hours = 4;
  if (!Number.isSafeInteger(data.guests) || data.guests < 0) data.guests = null;
  if (!['attending', 'listed'].includes(data.scope)) data.scope = counts.attending ? 'attending' : 'listed';
  const heading = `${state.groom} & ${state.bride} · ${month} · Sunset Gardens · ${venue}`;
  let clipboard;

  function toggle(id, label, note) {
    return `<label class="drink-toggle">
      <span>${label}<small>${note}</small></span>
      <input type="checkbox" name="${id}" ${data[id] ? 'checked' : ''}>
    </label>`;
  }
  function sliders(group, names) {
    return names.map((name, i) => `<div class="drink-slider" data-mix="${group}" data-index="${i}">
      <label for="${group}-${i}">${name}<small></small></label>
      <input type="range" id="${group}-${i}" min="0" max="100" aria-label="${name} share">
      <span class="drink-percent"><input type="number" aria-label="${name} percent" inputmode="numeric" min="0" max="100">%</span>
    </div>`).join('');
  }
  panel.innerHTML = `
    <header class="plan-head drink-head">
      <div><p class="kicker">Sunset Gardens · Reception bar</p>
        <h2>Wedding Beverage Calculator</h2>
        <p class="drink-print-heading">${escapeHTML(heading)}</p>
      </div>
      <div class="directory-actions">
        <button id="copy-drinks">${icon('copy')}Copy Beverage Plan</button>
        <button id="print-drinks">${icon('print')}Print Beverage Plan</button>
      </div>
    </header>
    <div class="drink-grid">
      <div class="drink-controls">
        <div class="plan-card drink-event">
          <div class="drink-heading">
            <h3>${icon('users', 21)}<label for="drink-guests">Guest count</label></h3>
            <input id="drink-guests" type="number" min="0" max="99999" inputmode="numeric">
          </div>
          <div class="drink-sync">
            <select aria-label="Guest List count" id="drink-source">
              <option value="attending">${counts.attending} attending</option>
              <option value="listed">${counts.listed} listed</option>
            </select>
            <button id="sync-drinks">${icon('sync', 16)} Sync from Guest List</button>
          </div>
          <div class="plan-note">Sync includes guests age 5+ who haven’t declined.
            <button id="use-planner">Use planner count (${state.guests})</button>
          </div>
          <div class="drink-heading">
            <h3>${icon('clock', 21)}<label for="drink-hours">Event length</label></h3>
            <output for="drink-hours" id="drink-duration"></output>
          </div>
          <input type="range" id="drink-hours" min="1" max="8" step=".5">
          <div class="drink-pills" role="group" aria-label="Reception hours">
            ${[3, 4, 5, 5.5, 6].map(h => `<button data-hours="${h}">${h} hr</button>`).join('')}
          </div>
        </div>
        <div class="plan-card drink-mix">
          <div class="drink-heading"><h3>Beverage mix</h3><span>${icon('check', 15)} 100%</span></div>
          <div class="drink-pills" role="group" aria-label="Crowd presets">
            ${presets.map(([label], i) => `<button data-preset="${i}">${label}</button>`).join('')}
          </div>
          <p class="plan-note">Change one percentage and the others adjust proportionally.</p>
          ${sliders('ratios', categories)}
          ${toggle('split', 'Split wine by style', 'Round up bottles separately for each style.')}
          <div id="wine-styles" hidden>${sliders('styles', wines)}</div>
          ${toggle('toast', 'Champagne toast', 'Add one flute per guest to the reception estimate.')}
        </div>
      </div>
      <div class="drink-results">
        <div class="plan-card drink-estimate" aria-live="polite"></div>
        <div class="plan-card drink-buy"></div>
      </div>
      <div class="plan-card drink-rules">
        <h3>Sunset Gardens bar rules</h3>
        ${rules.map(([title, text]) => `<div>${icon('check', 16)}<p><strong>${title}.</strong> ${text}</p></div>`).join('')}
      </div>
    </div>
    <div id="drink-copy-fallback" class="plan-card" hidden>
      <label>Copy your beverage plan<textarea readonly rows="10"></textarea></label>
    </div>`;

  const guestInput = find('#drink-guests');
  const hours = find('#drink-hours');
  const source = find('#drink-source');
  source.value = data.scope;
  const slidersByGroup = panel.querySelectorAll('[data-mix]');
  function refresh(active) {
    const guests = data.guests ?? state.guests;
    const settings = { ...data, guests };
    const result = calculate(settings);
    if (active !== guestInput) guestInput.value = guests;
    find('#use-planner').hidden = data.guests === null;
    hours.value = data.hours;
    hours.setAttribute('aria-valuetext', quantity(data.hours, 'hour'));
    hours.style.setProperty('--pct', (data.hours - 1) / 7 * 100 + '%');
    find('#drink-duration').value = quantity(data.hours, 'hour');
    panel.querySelectorAll('[data-hours]').forEach(el =>
      el.setAttribute('aria-pressed', +el.dataset.hours === data.hours));
    panel.querySelectorAll('[data-preset]').forEach(el => {
      const values = presets[el.dataset.preset][1];
      el.setAttribute('aria-pressed', values.every((v, i) => data.ratios[i] === v));
    });
    find('#wine-styles').hidden = !data.split;
    for (const row of slidersByGroup) {
      const { mix, index } = row.dataset;
      const value = data[mix][index];
      const [range, field] = row.querySelectorAll('input');
      range.value = value;
      range.setAttribute('aria-valuetext', value + '%');
      range.style.setProperty('--pct', value + '%');
      if (active !== field) field.value = value;
      const n = mix === 'ratios' ? result.counts[index] : result.styleCounts[index];
      row.querySelector('small').textContent = quantity(n ?? 0, 'pour');
    }
    showPlan(settings, result);
    find('#drink-copy-fallback').hidden = true;
  }

  function showPlan(settings, result) {
    const { guests, hours, ratios } = settings;
    const { perGuest, total } = result;
    let end = 0;
    const ring = ratios.map((value, i) => {
      const start = end;
      end += value;
      return `var(--drink-${i}) ${start}% ${end}%`;
    }).join(', ');
    const pacing = hours === 1 ? '2 drinks per guest in the first hour' :
      `2 drinks in hour 1 + 1/hr × ${quantity(hours - 1, 'more hour')} = ${perGuest} drinks per guest`;
    const exact = guests * perGuest;
    const formula = `${perGuest} × ${quantity(guests, 'guest')} = ${quantity(exact, 'drink')}` +
      (exact === total ? '' : ` · Round up to ${total}`);
    const extra = settings.toast ? `With toast · ${quantity(total + guests, 'drink')} including ${quantity(guests, 'flute')}` : '';
    const plan = buyingList(settings, result);
    find('.drink-estimate').innerHTML = `
      <div class="drink-ring" aria-hidden="true" style="background:conic-gradient(${ring})">
        <div><strong>${total.toLocaleString('en-US')}</strong>${total === 1 ? 'drink' : 'drinks'}</div>
      </div>
      <div><h3>Reception estimate</h3>
        <p class="drink-print-heading">${quantity(guests, 'guest')} · ${quantity(hours, 'hour')}</p>
        <p>${pacing}</p><strong>${formula}</strong>${extra ? `<p>${extra}</p>` : ''}
      </div>`;
    const note = 'Choose one buying option per row. Quantities round up to whole containers.';
    find('.drink-buy').innerHTML = `
      <h3>Buying &amp; pour guide</h3>
      ${plan.map(({ name, amount, icon: symbol, buy, note, details }, i) => `
        <div class="drink-item" data-index="${i % 4}">
          <div class="drink-icon">${icon(symbol, 21)}</div>
          <div>
            <div class="drink-line"><strong>${name}</strong><span>${amount}</span></div>
            <p>${buy}</p><small>${note}</small>
            ${details?.map(line => `<small class="drink-style">${line}</small>`).join('') ?? ''}
          </div>
        </div>`).join('')}
      <p class="plan-note">${note}</p>`;
    clipboard = [
      'Wedding Beverage Plan', heading, `${quantity(guests, 'guest')} · ${quantity(hours, 'hour')}`,
      pacing, formula, ...(extra ? [extra] : []), '', 'Buying & pour guide',
      ...plan.flatMap(row => [`${row.name} · ${row.amount}`, row.buy, row.note, ...(row.details || []), '']),
      note, '', 'Sunset Gardens bar rules', ...rules.map(([title, text]) => title + '. ' + text),
    ].join('\n');
  }

  // Reuse the starting proportions throughout a drag or a multi-digit edit.
  // Rounding the previous step each time would slowly skew the other shares.
  let startingMix, editing;
  panel.oninput = ({ target }) => {
    const row = target.closest('[data-mix]');
    if (row) {
      if (!Number.isFinite(target.valueAsNumber)) return;
      const { mix, index } = row.dataset;
      if (editing !== target) {
        startingMix = data[mix];
        editing = target;
      }
      data[mix] = balance(startingMix, +index, target.valueAsNumber);
      if (target.type === 'number' && target.valueAsNumber !== data[mix][index]) target.value = data[mix][index];
    } else if (target === guestInput) {
      if (!Number.isFinite(target.valueAsNumber)) return;
      data.guests = Math.min(+guestInput.max, Math.max(0, Math.round(target.valueAsNumber)));
      if (target.valueAsNumber !== data.guests) target.value = data.guests;
    } else if (target === hours) data.hours = target.valueAsNumber;
    else if (target === source) data.scope = target.value;
    else if (target.type === 'checkbox') data[target.name] = target.checked;
    else return;
    refresh(target);
    save();
  };
  panel.onchange = () => { editing = null; };
  for (const field of panel.querySelectorAll('input[type=number]')) {
    field.onblur = () => {
      editing = null;
      const row = field.closest('[data-mix]');
      field.value = row ? data[row.dataset.mix][row.dataset.index] : data.guests ?? state.guests;
    };
  }
  panel.onclick = async ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.id === 'print-drinks') return window.print();
    if (button.id === 'copy-drinks') {
      try {
        await navigator.clipboard.writeText(clipboard);
        toast('Beverage plan copied');
      } catch {
        // Some browsers block clipboard access outside a secure context.
        const text = find('#drink-copy-fallback textarea');
        find('#drink-copy-fallback').hidden = false;
        text.value = clipboard;
        text.focus();
        text.select();
        toast('Plan selected. Copy it from the text box.');
      }
      return;
    }
    if (button.hasAttribute('data-hours')) data.hours = +button.dataset.hours;
    else if (button.hasAttribute('data-preset')) data.ratios = presets[button.dataset.preset][1].slice();
    else if (button.id === 'sync-drinks') data.guests = counts[data.scope];
    else if (button.id === 'use-planner') data.guests = null;
    else return;
    refresh();
    if (save() && button.id === 'sync-drinks') toast('Beverage plan updated from the guest list');
  };
  refresh();
}
