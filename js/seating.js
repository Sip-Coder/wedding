import { venues, buildVenue } from './venues/registry.js?v=6';
import { preset, rooms, constrain, freeSpot } from './arrangements.js?v=6';

const $ = selector => document.querySelector(selector);
export const groups = [
  ["Groom's Parents' Friends", '#8b5cf6'],
  ["Bride's Parents' Friends", '#db77ac'],
  ["Groom's Family", '#418bbf'],
  ["Bride's Family", '#2a9985'],
  ['Wedding Party', '#bf8a35'],
  ['Friends', '#6764bd'],
  ['Plus-One', '#b16c57'],
  ['No group', '#9690a2'],
];
const chairsOf = tables => tables.flatMap(table =>
  table.chairs.map(chair => Object.assign(chair, { label: table.label + ' · Seat ' + chair.seatNumber })));
const seatLabel = (chair, guest) => (guest?.name || 'Open') + ' · ' + chair.label;
export const dot = index => `<i class="dot" style="--tag:${groups[index][1]}"></i>`;

export const ungrouped = groups.length - 1;
const dietOptions = ['Nut-Free', 'Gluten-Free', 'Dairy-Free', 'Vegetarian', 'Vegan', 'Shellfish'];
export const dietary = guest => [...guest.allergies, guest.allergyNote.trim()].filter(Boolean).join(', ');

export function downloadFile(name, data) {
  // Escape separators, embedded newlines and spreadsheet formula prefixes.
  const csv = value => {
    const s = String(value ?? '').replaceAll('"', '""');
    return '"' + (/^\s*[=+@-]/.test(s) ? "'" : '') + s + '"';
  };
  const json = name.endsWith('.json');
  const text = json ? JSON.stringify(data, null, 2) :
    '\ufeff' + data.map(row => row.map(csv).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: json ? 'application/json' : 'text/csv;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function newGuest(name, side = ungrouped) {
  return {
    id: crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-'),
    name, side, rsvp: 'Pending', child: false,
    email: '', phone: '', address: '', thanked: false, meal: '', allergies: [],
    allergyNote: '', notes: '', placements: {},
  };
}

function validProfile(g, legacy) {
  if (typeof g?.name !== 'string' || !g.name.trim() || g.name.length > 100 ||
      !Number.isInteger(g.side) || !groups[g.side] || typeof g.meal !== 'string' || g.meal.length > 160 ||
      typeof g.notes !== 'string' || g.notes.length > 8500 ||
      (g.person !== undefined && !['groom', 'bride'].includes(g.person))) return false;
  return legacy || (typeof g.id === 'string' && g.id && g.id.length <= 100 &&
    ['Pending', 'Invited', 'Attending', 'Declined'].includes(g.rsvp) &&
    Array.isArray(g.allergies) && g.allergies.every(a => dietOptions.includes(a)) &&
    ['email', 'phone', 'address', 'allergyNote'].every(k => typeof g[k] === 'string' && g[k].length <= 1500) &&
    typeof g.child === 'boolean' && typeof g.thanked === 'boolean');
}

// Check before the initial render can write defaults over an unreadable plan.
export function validDirectory(saved) {
  const record = obj => obj && typeof obj === 'object' && !Array.isArray(obj);
  if (!record(saved?.planner)) return false;
  if (saved.arrangements !== undefined) {
    if (!record(saved.arrangements)) return false;
    for (const [id, config] of Object.entries(saved.arrangements)) {
      if (!Object.hasOwn(rooms, id) || !record(config?.plans) ||
          !Object.hasOwn(config.plans, config.selected)) return false;
      for (const [key, plan] of Object.entries(config.plans)) {
        if (!layouts.some(([name]) => name === key) || !validPlan(plan)) return false;
      }
    }
  }
  if (!saved.people) {
    return record(saved.rooms) && Object.values(saved.rooms).every(room =>
      record(room?.seats) && Array.isArray(room.pool) &&
      [...Object.values(room.seats), ...room.pool].every(g => validProfile(g, true)));
  }
  return Array.isArray(saved.people) && new Set(saved.people.map(g => g?.id)).size === saved.people.length &&
    saved.people.every(g =>
    validProfile(g, false) && record(g.placements) &&
    Object.values(g.placements).every(p => record(p) && typeof p.seat === 'string' &&
      (p.ceremony === undefined || typeof p.ceremony === 'string')));
}

function legacyGuest({ name, side, meal, notes, person }) {
  return {
    ...newGuest(name, side), meal, notes, person, rsvp: person ? 'Attending' : 'Pending',
    child: meal === 'Kids ≤4 Free', allergyNote: meal === 'Vegan/GF' ? meal : '',
  };
}

// The old format has no IDs. Match identical records across different rooms,
// never two guests from the same chart. Names alone don't establish identity.
function sameProfile(a, b) {
  return ['name', 'side', 'meal', 'notes', 'person'].every(key => a[key] === b[key]);
}

function migrateRooms(state) {
  const people = [];
  const rooms = Object.entries(state.rooms || {});
  for (const [venue, { seats, pool }] of rooms) {
    const used = new Set();
    for (const [seat, old] of [...Object.entries(seats), ...pool.map(g => ['', g])]) {
      // Early editors retained the couple flag when replacing a sweetheart guest.
      const record = old.person && old.name !== state[old.person] ? { ...old, person: undefined } : old;
      let guest = people.find(g => !used.has(g) && sameProfile(g, record));
      if (!guest && record.person) {
        guest = people.find(g => !used.has(g) && g.person === record.person);
        if (guest) {
          const alternate = record.meal && guest.meal && record.meal !== guest.meal ? record.meal : '';
          guest.meal ||= record.meal;
          guest.child ||= record.meal === 'Kids ≤4 Free';
          if (record.meal === 'Vegan/GF') guest.allergyNote = record.meal;
          guest.notes = [...new Set([guest.notes, record.notes, alternate].filter(Boolean))].join('\n');
        }
      }
      if (!guest) {
        guest = legacyGuest(record);
        people.push(guest);
      }
      used.add(guest);
      guest.placements[venue] = { seat, ceremony: record.ceremony || '' };
    }
  }
  if (!rooms.length) {
    for (const person of ['groom', 'bride']) {
      people.push({ ...newGuest(state[person], 4), person, rsvp: 'Attending' });
    }
  }
  // Default sweetheart seats only in rooms that have never been edited.
  for (const { id } of venues) {
    if (state.rooms?.[id]) continue;
    for (const [i, person] of ['groom', 'bride'].entries()) {
      const guest = people.find(g => g.person === person && g.name === state[person]);
      if (guest) guest.placements[id] = { seat: id + '-sweetheart-c' + (i + 1) };
    }
  }
  return people;
}

// One profile per person. Reception and ceremony assignments belong to a venue.
export function createDirectory(state) {
  state.people ??= migrateRooms(state);
  delete state.rooms;
  const seat = (guest, venue = state.venue) => guest.placements[venue]?.seat || '';
  const ceremony = guest => guest?.placements[state.venue]?.ceremony || '';
  const labels = new Map();
  function label(guest, venue = state.venue) {
    const id = seat(guest, venue);
    if (!id) return '';
    if (labels.has(id)) return labels.get(id);
    const parts = id.match(/-(sweetheart|t(\d+))-c(\d+)$/);
    if (!parts) return id;
    const table = parts[2] ? (venue === 'cellar' && +parts[2] <= 2 ? 'Farm Table ' : 'Table ') + parts[2] : 'Sweetheart Table';
    return table + ' · Seat ' + parts[3];
  }
  function add(name, side) {
    const guest = newGuest(name, side);
    state.people.push(guest);
    return guest;
  }
  function place(guest, chair, row) {
    const previous = guest.placements[state.venue];
    if (previous && previous.seat === chair) previous.ceremony = row;
    else guest.placements[state.venue] = { seat: chair, ceremony: row };
  }
  function current(chairs) {
    const seats = {}, pool = [];
    for (const guest of state.people) {
      const id = seat(guest);
      if (chairs.has(id)) seats[id] = guest;
      else pool.push(guest);
    }
    return { seats, pool };
  }
  return { seat, ceremony, label, labels, add, place, current };
}

const layouts = [
  ['classic', 'Classic Wings', 'Matching rows on either side of the dance floor'],
  ['perimeter', 'Perimeter Lounge', 'An open center with tables along the walls'],
  ['clusters', 'Family Clusters', 'Separate pods for parents’ friends, family and the wedding party'],
  ['banquet', 'Grand Banquet', 'Staggered rows facing the sweetheart table'],
  ['custom', 'Custom', 'Copy a preset or build your own seating plan'],
];

function validPlan(plan) {
  const count = n => Number.isInteger(n) && n >= 1 && n <= 12;
  if (!Array.isArray(plan?.tables) || !count(plan.defaultSeats)) return false;
  const used = new Set();
  for (const t of plan.tables) {
    if (!Number.isSafeInteger(t?.number) || t.number <= 0 || used.has(t.number) ||
        !Number.isFinite(t.x) || !Number.isFinite(t.z) ||
        !['round', 'rect'].includes(t.shape) || !count(t.seats)) return false;
    used.add(t.number);
  }
  return plan.nextNumber === undefined ||
    (Number.isSafeInteger(plan.nextNumber) && plan.nextNumber > Math.max(0, ...used));
}

// Only the plain table data belongs in storage. The venue packs turn it into
// furniture, and dragging updates that furniture without rebuilding the room.
function createArrangements({ state, directory, icon, save, toast, confirmAction, reload, onSelect, onMove }) {
  const tabs = $('#layouts'), edit = $('#edit-tables');
  const allSeats = $('#all-seats'), tableSelect = $('#selected-table'), tableSeats = $('#table-seats');
  const start = $('#start-preset'), reset = $('#layout-reset');
  let config, plan, tables, selected, editing = false;
  state.arrangements ??= {};
  const options = Array.from({ length: 12 }, (_, i) => `<option>${i + 1}</option>`).join('');
  allSeats.innerHTML = '<option value="" disabled>Mixed</option>' + options;
  tableSeats.innerHTML = options;
  for (const [key, name] of layouts) if (key !== 'custom') start.add(new Option(name, key));

  function diagram(key) {
    if (key === 'custom') return icon('pencil', 21);
    const dots = preset('garden', key).map(t => `<circle cx="${t.x}" cy="${t.z}" r="1.06"/>`).join('');
    return `<svg viewBox="-11 -10 22 20" width="33" height="30" fill="currentColor" aria-hidden="true">
      <rect x="-3" y="-3" width="6" height="6" rx=".6" opacity=".24"/>${dots}</svg>`;
  }
  tabs.innerHTML = layouts.map(([key, name, hint]) =>
    `<button data-layout="${key}" title="${hint}">${diagram(key)}<span>${name}</span></button>`).join('');

  function select(number) {
    selected = tables.find(t => t.number === number) ?? tables[0];
    tableSelect.value = selected?.number ?? '';
    tableSeats.value = selected?.seats ?? '';
    onSelect();
  }

  function updateTools() {
    const custom = config.selected === 'custom';
    $('#table-tools').hidden = !editing;
    edit.setAttribute('aria-pressed', editing);
    edit.setAttribute('aria-expanded', editing);
    edit.innerHTML = editing ? icon('check') + 'Done' : icon('move') + 'Edit tables';
    $('#layout-hint').textContent = editing ? 'Drag a tabletop or use the arrow keys in 2D' :
      layouts.find(([key]) => key === config.selected)[2];
    start.hidden = !custom;
    reset.innerHTML = icon('reset') + (custom ? 'Reset Custom' : 'Reset layout');
  }
  edit.onclick = () => {
    editing = !editing;
    updateTools();
    onSelect();
  };

  function open(id) {
    const previous = config;
    config = state.arrangements[id] ??= { selected: 'classic', plans: {} };
    const key = config.selected;
    if (previous !== config) editing = key === 'custom';
    plan = config.plans[key] ??= { tables: preset(id, key), defaultSeats: 8 };
    tables = plan.tables;
    updateTools();
    tabs.querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', button.dataset.layout === config.selected));
    const count = tables.length;
    const uniform = count && tables.every(t => t.seats === tables[0].seats);
    const summary = uniform ? tables[0].seats + ' per table' : tables.reduce((n, t) => n + t.seats, 0) + ' seats';
    $('#table-summary').textContent = count + (count === 1 ? ' table' : ' tables') + ' · ' + summary;
    if (uniform) plan.defaultSeats = tables[0].seats;
    allSeats.value = uniform || !count ? plan.defaultSeats : '';
    tableSelect.replaceChildren(...tables.map(t =>
      new Option((t.shape === 'rect' ? 'Farm Table ' : 'Table ') + t.number, t.number)));
    tableSeats.disabled = tableSelect.disabled = $('#table-remove').disabled = !count;
    select(config === previous ? selected?.number : null);
    return tables;
  }

  // Temporarily park unmatched assignments while comparing layouts.
  // Explicit removal of a table or chair leaves the guest unassigned.
  function reconcile(comparing) {
    const chairs = new Set();
    for (const table of tables) {
      for (let i = 1; i <= table.seats; i++) chairs.add(state.venue + '-t' + table.number + '-c' + i);
    }
    const taken = new Set(state.people.map(g => directory.seat(g)));
    let released = 0;
    for (const guest of state.people) {
      const place = guest.placements[state.venue];
      if (!place) continue;
      if (place.seat.startsWith(state.venue + '-t') && !chairs.has(place.seat)) {
        if (comparing) place.previousSeat = place.seat;
        place.seat = '';
        released++;
      } else if (!place.seat && chairs.has(place.previousSeat)) {
        if (!taken.has(place.previousSeat)) {
          place.seat = place.previousSeat;
          taken.add(place.seat);
        }
        delete place.previousSeat;
      }
    }
    if (released) toast(released + (released === 1 ? ' guest is' : ' guests are') + ' now unassigned');
  }

  tabs.onclick = event => {
    const key = event.target.closest('button')?.dataset.layout;
    if (!key || config.selected === key) return;
    const startInPlan = key === 'custom' && !editing;
    if (key === 'custom') {
      // Copy the visible layout on first use only. Each tab owns its edits.
      config.plans.custom ??= structuredClone(plan);
      editing = true;
    }
    config.selected = key;
    reload(true, startInPlan);
  };
  tableSelect.onchange = () => select(+tableSelect.value);
  allSeats.onchange = () => {
    plan.defaultSeats = +allSeats.value;
    for (const table of tables) table.seats = plan.defaultSeats;
    reload();
  };
  tableSeats.onchange = () => {
    selected.seats = +tableSeats.value;
    reload();
  };
  $('#table-add').onclick = () => {
    const point = freeSpot(state.venue, tables);
    if (!point) return toast('No open space for a table. Move a table to make room.');
    plan.nextNumber ??= preset(state.venue, 'classic').length + 1;
    selected = { ...point, number: plan.nextNumber++, seats: plan.defaultSeats, shape: 'round' };
    tables.push(selected);
    reload();
  };
  $('#table-remove').onclick = () => {
    tables.splice(tables.indexOf(selected), 1);
    reload();
  };
  function replace(key, title, action) {
    confirmAction(title, 'This replaces the tables in this layout only. Guests keep matching seats and stay on the guest list.', action, () => {
      plan.tables = preset(state.venue, key);
      plan.defaultSeats = 8;
      delete plan.nextNumber;
      selected = null;
      reload();
    });
  }
  start.onchange = () => {
    replace(start.value, 'Start from ' + start.selectedOptions[0].text + '?', 'Use preset');
    start.value = '';
  };
  reset.onclick = () => {
    if (config.selected === 'custom') replace('classic', 'Reset Custom to Classic Wings?', 'Reset Custom');
    else {
      const name = layouts.find(([key]) => key === config.selected)[1];
      replace(config.selected, 'Reset ' + name + '?', 'Reset layout');
    }
  };

  return {
    open, reconcile, select, save,
    get editing() { return editing; },
    finish() {
      if (editing) {
        editing = false;
        updateTools();
        onSelect();
      }
    },
    get custom() { return config.selected === 'custom'; },
    get selected() { return selected?.number; },
    move(table, x, z) {
      const target = tables.find(t => t.number === table.number);
      if (!target) return;
      const next = constrain(state.venue, tables, target, x, z);
      if (next.x === target.x && next.z === target.z) return;
      Object.assign(target, next);
      table.moveTo(next.x, next.z);
      onMove(table);
    },
  };
}

export function createStudio({ state, directory, save, toast, icon, escapeHTML, entrees, onChange }) {
  const editor = $('#editor');
  const form = editor.querySelector('form');
  const fields = form.elements;
  const list = $('#roster');
  let room, chairs, ceremony, seating, view, rendering, pending, search = '', side = -1, poolOnly = false;
  let highlighted = null, waitingForSeat = null, loadingRoom;
  const chairIds = new Set();
  const guestFields = ['meal', 'notes', 'email', 'phone', 'address', 'allergyNote', 'rsvp'];
  const dietChips = $('#allergies');
  dietChips.innerHTML = dietOptions.map(name =>
    `<label><input type="checkbox" value="${name}"><span>${name}</span></label>`).join('');
  const roomInfo = () => venues.find(v => v.id === state.venue);

  $('#venues').innerHTML = venues.map(({ id, fit, name, capacityLabel, subtitle }) => {
    const best = fit.startsWith('Best');
    const tag = best ? icon('star', 12) + fit : id === 'garden' ? '125+ Weekend Min' : 'Intimate';
    return `<button class="venue ${id}" data-venue="${id}" title="${fit} · ${subtitle}"
        aria-label="${name}, ${capacityLabel} guests, ${fit}">
      <span class="photo"></span>
      <span class="fit">${tag}</span><span class="active-check">${icon('check', 15)}</span>
      <strong>${name}</strong>
      <small>${icon('users', 14)}${capacityLabel} guests ${icon('heart', 14)}</small>
    </button>`;
  }).join('');
  function describe() {
    document.querySelectorAll('.venue').forEach(el => {
      el.setAttribute('aria-pressed', el.dataset.venue === state.venue);
      el.classList.toggle('chosen', el.dataset.venue === state.chosen);
    });
    const info = roomInfo();
    $('#room').textContent = info.name;
    const chosen = state.chosen === state.venue;
    $('#choose').innerHTML = icon('heart', 16) + (chosen ? 'Our Chosen Venue' : 'Choose venue');
    $('#choose').setAttribute('aria-pressed', chosen);
    const min = info.minWeekend ? ' · Weekend minimum ' + info.minWeekend : '';
    $('#room-details').innerHTML = `<strong>${info.fit}</strong><span>${info.subtitle}${min}</span>
      <span>${chairs?.length ?? '…'} seats in this layout · ${info.capacityLabel} guests</span>`;
  }
  $('#choose').onclick = () => {
    state.chosen = state.chosen === state.venue ? null : state.venue;
    describe();
    save();
    toast(state.chosen ? roomInfo().name + ' selected for your plans' : 'Venue choice cleared');
  };

  function groupPills() {
    const names = [state.groom, state.bride];
    const pill = index => {
      const label = groups[index][0];
      const owner = index < 4 ? names[index % 2] + ' · ' : '';
      return `<span title="${escapeHTML(owner + label)}">${dot(index)}${label}</span>`;
    };
    $('#groups').innerHTML = `<button data-side="-1">All groups</button>` +
      groups.map((_, i) => `<button data-side="${i}">${pill(i)}</button>`).join('');
    $('#sides').innerHTML = groups.map((_, i) =>
      `<label><input type="radio" name="side" value="${i}">${pill(i)}</label>`).join('');
    updateFilter();
  }
  groupPills();
  const ceremonySeat = guest => ceremony.find(c => c.id === directory.ceremony(guest));
  function assignments() {
    const assigned = { ...seating.seats };
    for (const g of state.people) {
      const row = directory.ceremony(g);
      if (row) assigned[row] = g;
    }
    return assigned;
  }

  function refresh() {
    if (!room) return;
    seating = directory.current(chairIds);
    const count = Object.keys(seating.seats).length;
    $('#seated').textContent = count;
    $('#open').textContent = chairs.length - count;
    $('#unassigned').textContent = seating.pool.length;
    const rows = [];
    if (!poolOnly) {
      for (const chair of chairs) {
        const guest = seating.seats[chair.id];
        if (guest) rows.push({ guest, chair });
      }
    }
    for (const guest of seating.pool) rows.push({ guest });
    const results = rows.filter(({ guest }) =>
      (side < 0 || guest.side === side) && guest.name.toLowerCase().includes(search));
    list.replaceChildren();
    if (!results.length) {
      list.innerHTML = `<div class="empty">${icon('users', 26)}<strong>${search || side >= 0
        ? 'No matching guests' : poolOnly ? 'No unassigned guests' : 'Your guest list is empty'}</strong>
        ${search || side >= 0 ? 'Try another name or group.' : 'Use Add guest to plan a seat later.'}</div>`;
    }
    for (const { guest, chair } of results) {
      const row = document.createElement('div');
      row.className = 'guest';
      const name = escapeHTML(guest.name);
      const initials = guest.name.split(/\s+/).slice(0, 2).map(s => Array.from(s)[0]).join('').toUpperCase();
      row.innerHTML = `<button class="person" title="Edit guest">
        <span class="avatar">${escapeHTML(initials)}</span>
        <span><strong>${name}</strong>
        <small>${chair ? escapeHTML(chair.label) : 'Unassigned'}</small>
        ${ceremonySeat(guest) ? '<small>' + escapeHTML(ceremonySeat(guest).label) + '</small>' : ''}
        <small>${dot(guest.side)}${groups[guest.side][0]}</small>
        ${guest.meal ? `<small class="meal-tag">${escapeHTML(guest.meal)}</small>` : ''}
        ${dietary(guest) ? `<small class="allergy-tag">${escapeHTML(dietary(guest))}</small>` : ''}
        </span></button>
        <button class="plain" aria-label="${chair ? 'Locate' : 'Assign'} ${name}" title="${chair ? 'Locate guest' : 'Assign seat'}">
          ${icon(chair ? 'target' : 'plan')}</button>`;
      row.firstElementChild.onclick = () => edit(chair, guest);
      row.lastElementChild.onclick = () => {
        if (!chair) {
          edit(null, guest);
          fields.seat.focus();
        } else {
          locate(chair);
          $('#stage').scrollIntoView({ block: 'nearest' });
        }
      };
      row.classList.toggle('located', !!chair && chair.id === highlighted);
      list.append(row);
    }
    view?.update(assignments(), state.names, highlighted);
    return results;
  }

  function locate(chair) {
    highlighted = chair?.id;
    refresh();
    if (chair) view?.focus(chair);
  }
  function searchGuests() {
    highlighted = null;
    const hits = refresh();
    if (search && hits?.length) locate(hits[0].chair || ceremonySeat(hits[0].guest));
  }
  $('#search').oninput = e => {
    search = e.target.value.trim().toLowerCase();
    searchGuests();
  };
  function updateFilter() {
    $('#filter').setAttribute('aria-pressed', side >= 0);
    for (const button of $('#groups').children) {
      button.setAttribute('aria-pressed', Number(button.dataset.side) === side);
    }
  }
  $('#groups').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    side = Number(button.dataset.side);
    $('#groups').hidePopover();
    updateFilter();
    searchGuests();
  };
  function selectList(pool) {
    poolOnly = pool;
    document.querySelectorAll('[data-list]').forEach(el =>
      el.setAttribute('aria-pressed', pool === (el.dataset.list === 'pool')));
    searchGuests();
  }
  document.querySelectorAll('[data-list]').forEach(el =>
    el.onclick = () => selectList(el.dataset.list === 'pool'));

  function confirmAction(title, text, action, callback) {
    const dialog = $('#confirm');
    $('#confirm-title').textContent = title;
    $('#confirm p').textContent = text;
    $('#confirm .primary').textContent = action;
    dialog.returnValue = '';
    dialog.onclose = () => {
      if (dialog.returnValue === 'yes') callback();
    };
    dialog.showModal();
  }

  function promptSeat(guest) {
    waitingForSeat = guest;
    $('#seat-prompt').hidden = !guest;
    $('#seat-prompt span').textContent = guest ? 'Select an open reception chair for ' + guest.name : '';
  }
  $('#seat-prompt button').onclick = () => promptSeat(null);

  function pickChair(chair) {
    if (!waitingForSeat) return edit(chair);
    if (!chairIds.has(chair.id)) return toast('Select a reception chair.');
    if (seating.seats[chair.id]) return toast('That chair is occupied. Choose an open chair.');
    directory.place(waitingForSeat, chair.id, directory.ceremony(waitingForSeat));
    const name = waitingForSeat.name;
    promptSeat(null);
    save();
    locate(chair);
    toast(name + ' · ' + chair.label);
  }

  function edit(chair, guest) {
    if (!room) return;
    promptSeat(null);
    const assigned = assignments();
    const row = ceremony.includes(chair) ? chair : null;
    guest ??= chair && assigned[chair.id];
    if (row) chair = guest && chairs.find(c => assigned[c.id] === guest);
    const picker = $('#pool-choices');
    const choices = row ? state.people.filter(g => !ceremonySeat(g)) : seating.pool;
    $('#pool-label').hidden = !!guest || !(chair || row) || !choices.length;
    $('#pool-label span').textContent = row ? 'Assign from guest list' : 'Assign from unassigned guests';
    picker.replaceChildren(new Option('New guest', ''));
    choices.forEach((g, i) => {
      const duplicate = choices.some(other => other !== g && other.name === g.name);
      const hint = g.email || g.phone || groups[g.side][0];
      picker.add(new Option(duplicate ? g.name + ' · ' + hint : g.name, String(i)));
    });
    function showSide() {
      const index = Number(fields.side.value);
      $('#owner').textContent = index < 4 ? '· ' + (index % 2 ? state.bride : state.groom) : '';
    }
    function seatChoices(select, options, current) {
      select.replaceChildren(new Option('Unassigned', ''));
      for (const seat of options) {
        if (!assigned[seat.id] || assigned[seat.id] === guest) select.add(new Option(seat.label, seat.id));
      }
      // Keep stored assignments intact if only the offline layout is available.
      if (current && !options.some(c => c.id === current)) select.add(new Option(current + ' (unavailable)', current));
      select.value = current || '';
    }
    function fill() {
      const ceremonyId = row?.id || directory.ceremony(guest);
      $('#ceremony-label').hidden = !ceremony.length && !ceremonyId;
      seatChoices(fields.ceremony, ceremony, ceremonyId);
      seatChoices(fields.seat, chairs, chair?.id || (guest && directory.seat(guest)));
      $('#editor .kicker').textContent = roomInfo().name;
      $('#editor-title').textContent = row?.label || chair?.label || (guest ? 'Edit guest' : 'Add guest');
      fields.guest.value = guest?.name || '';
      fields.meal.replaceChildren(new Option('Not selected', ''));
      const picks = state.planner.picks;
      for (const selected of [true, false]) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = selected ? 'On our menu' : 'Reception entrées';
        for (const meal of entrees) if (picks.includes(meal) === selected) optgroup.append(new Option(meal, meal));
        if (optgroup.children.length) fields.meal.append(optgroup);
      }
      if (guest?.meal && !entrees.includes(guest.meal)) fields.meal.add(new Option(guest.meal, guest.meal));
      for (const key of guestFields) fields[key].value = guest?.[key] ?? (key === 'rsvp' ? 'Pending' : '');
      for (const key of ['child', 'thanked']) fields[key].checked = !!guest?.[key];
      for (const input of dietChips.querySelectorAll('input')) input.checked = !!guest?.allergies.includes(input.value);
      fields.side.value = String(guest?.side ?? (side < 0 ? ungrouped : side));
      showSide();
      $('#remove').hidden = !guest;
      $('#guest-save').textContent = '';
    }
    fill();
    function commit() {
      const name = fields.guest.value.trim();
      if (!name) {
        $('#guest-save').textContent = 'Name required';
        return;
      }
      guest ??= directory.add(name);
      guest.name = name;
      guest.side = Number(fields.side.value);
      for (const key of guestFields) guest[key] = fields[key].value;
      for (const key of ['child', 'thanked']) guest[key] = fields[key].checked;
      guest.allergies = Array.from(dietChips.querySelectorAll(':checked'), el => el.value);
      const oldRow = directory.ceremony(guest);
      if (chair && highlighted === chair.id) highlighted = fields.seat.value;
      if (oldRow && oldRow === highlighted) highlighted = fields.ceremony.value;
      directory.place(guest, fields.seat.value, fields.ceremony.value);
      chair = chairs.find(c => c.id === fields.seat.value);
      $('#editor-title').textContent = (row && ceremonySeat(guest)?.label) || chair?.label || 'Edit guest';
      $('#pool-label').hidden = true;
      $('#remove').hidden = false;
      $('#guest-save').textContent = save() ? 'Saved' : 'Unable to save';
    }
    form.oninput = e => {
      if (e.target.name === 'side') showSide();
      if (e.target !== picker) commit();
    };
    picker.onchange = () => {
      if (picker.value === '') return;
      guest = choices[Number(picker.value)];
      if (row) chair = chairs.find(c => assigned[c.id] === guest);
      fill();
      commit();
    };
    form.onsubmit = e => {
      e.preventDefault();
      commit();
      editor.close();
    };
    $('#remove').onclick = () => confirmAction('Remove guest?', guest.name + ' will be removed from the guest list and all venue seating plans.',
      'Remove', () => {
        state.people = state.people.filter(g => g !== guest);
        highlighted = null;
        save();
        editor.close();
      });
    editor.onclose = () => {
      refresh();
      onChange();
    };
    editor.showModal();
    editor.scrollTop = 0;
    fields.guest.focus({ preventScroll: true });
  }
  $('#add-guest').onclick = () => edit();

  function preparePrint() {
    if (!room || $('#seating').hidden) return;
    const paper = $('#paper');
    const heading = `<h1>${escapeHTML(state.groom)} &amp; ${escapeHTML(state.bride)}</h1>
      <h2>${roomInfo().name} · ${$('#date').textContent}</h2>`;
    const entry = g => g ? `<strong>${escapeHTML(g.name)}</strong> · ${groups[g.side][0]}
      ${escapeHTML(ceremonySeat(g)?.label ?? '')}
      ${escapeHTML([g.meal, dietary(g), g.notes].filter(Boolean).join(' · '))}` : 'Open';
    paper.innerHTML = heading + view.planForPrint() + room.tables.map(t =>
      `<article><h3>${escapeHTML(t.label)}</h3><ol>${t.chairs.map(c =>
        `<li value="${c.seatNumber}">${entry(seating.seats[c.id])}</li>`).join('')}</ol></article>`).join('') +
      (seating.pool.length ? `<h3>Unassigned</h3>${seating.pool.map(g => `<p>${entry(g)}</p>`).join('')}` : '');
  }
  window.addEventListener('beforeprint', preparePrint);

  function download(type) {
    const filename = state.venue + '-seating.' + type;
    if (type === 'json') {
      const guests = state.people.map(({ placements, ...profile }) => ({
        ...profile, ...placements[state.venue],
      }));
      downloadFile(filename, { version: 2, venue: state.venue, guests });
      return;
    }
    function csvFields(g) {
      return g ? [g.name, groups[g.side][0], g.meal, dietary(g), g.notes, ceremonySeat(g)?.label] : Array(6).fill('');
    }
    downloadFile(filename, [
      ['Room', 'Chair ID', 'Seat', 'Guest', 'Group', 'Meal', 'Allergies', 'Notes', 'Ceremony seat'],
      ...chairs.map(c => [room.name, c.id, c.label, ...csvFields(seating.seats[c.id])]),
      ...seating.pool.map(g => [room.name, '', 'Unassigned', ...csvFields(g)]),
    ]);
  }
  $('#files').onclick = e => {
    const action = e.target.closest('button')?.dataset.action;
    if (!action || !room) return;
    $('#files').hidePopover();
    if (action === 'print') window.print();
    else if (action === 'import') $('#file').click();
    else download(action);
  };
  $('#file').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 5000000) throw Error();
      const data = JSON.parse(await file.text());
      if (data.venue !== state.venue) return toast('Switch to the matching room before importing its chart.');
      const incoming = readChart(data);
      confirmAction('Import seating?', 'Replace seating in ' + room.name +
        ' and add new guests? Existing guest details and other rooms will stay unchanged.', 'Import', () => {
        for (const guest of state.people) delete guest.placements[state.venue];
        for (const { guest, seat, row } of incoming) {
          if (!state.people.includes(guest)) state.people.push(guest);
          directory.place(guest, seat, row);
        }
        arrangements.reconcile(true);
        promptSeat(null);
        save();
        clearFilters();
        toast('Seating imported');
      });
    } catch {
      toast('Choose a valid seating JSON file exported from this planner.');
    }
  };

  // Validate the complete chart before changing any existing placements.
  function readChart(data) {
    const legacy = data.version === 1;
    let records;
    if (legacy && Array.isArray(data.pool) && data.seats && typeof data.seats === 'object' && !Array.isArray(data.seats)) {
      records = [...Object.entries(data.seats).map(([seat, g]) => ({ ...g, seat })), ...data.pool];
    } else if (data.version === 2 && Array.isArray(data.guests)) records = data.guests;
    else throw Error();

    const used = new Set(), taken = new Set();
    return records.map(g => {
      if (!validProfile(g, legacy)) throw Error();
      const seat = g.seat ?? '', row = g.ceremony ?? '';
      for (const id of [seat, row]) {
        if (id === '') continue;
        if (typeof id !== 'string' || !id.startsWith(data.venue + '-') || id.length > 160 || taken.has(id)) throw Error();
        taken.add(id);
      }
      if (seat && !/-(t\d+|sweetheart)-c\d+$/.test(seat)) throw Error();
      if (row && !/-(row|chapel-r)\d+-c\d+$/.test(row)) throw Error();
      let guest;
      if (legacy) {
        const matches = state.people.filter(p => !used.has(p.id) && p.name === g.name);
        guest = matches.find(p => sameProfile(p, g)) || (matches.length === 1 ? matches[0] : legacyGuest(g));
      } else {
        const profile = newGuest(g.name, g.side);
        for (const key of guestFields) profile[key] = g[key];
        // Each browser seeds the couple with its own IDs.
        const existing = state.people.find(p => p.id === g.id) ??
          (g.person && state.people.find(p => p.person === g.person && p.name === g.name));
        guest = existing ?? {
          ...profile, id: g.id, child: g.child, thanked: g.thanked, allergies: g.allergies, person: g.person,
        };
      }
      if (used.has(guest.id)) throw Error();
      used.add(guest.id);
      return { guest, seat, row };
    });
  }
  for (const popup of [$('#files'), $('#groups')]) {
    popup.ontoggle = () => {
      if (!popup.matches(':popover-open')) return;
      const rect = popup.previousElementSibling.getBoundingClientRect();
      popup.style.left = Math.max(6, rect.right - popup.offsetWidth) + 'px';
      popup.style.top = (rect.bottom + popup.offsetHeight < innerHeight - 10
        ? rect.bottom + 5 : Math.max(6, rect.top - popup.offsetHeight - 5)) + 'px';
    };
  }
  function clearFilters() {
    search = $('#search').value = '';
    side = -1;
    updateFilter();
    selectList(false);
  }
  $('#names').onclick = () => {
    state.names = !state.names;
    save();
    $('#names').setAttribute('aria-pressed', state.names);
    refresh();
  };
  $('#names').setAttribute('aria-pressed', state.names);

  const arrangements = createArrangements({
    state, directory, icon, save, toast, confirmAction,
    onSelect: () => { if (room && !pending) view.selectTable(); },
    onMove: table => view.moveTable(table),
    reload: (comparing = false, showPlan = false) => { loadingRoom = load(state.venue, comparing, showPlan); },
  });

  async function load(id, comparing = true, showPlan) {
    const request = Symbol(id);
    pending = request;
    state.venue = id;
    const tablePlan = arrangements.open(id);
    arrangements.reconcile(comparing);
    room = seating = chairs = null;
    $('#loading').hidden = false;
    $('.studio').inert = true;
    describe();
    save();
    rendering ??= createView(pickChair, arrangements);
    view = await rendering;
    if (pending !== request) return;
    // Request a landscape preset. The renderer adapts it to the live canvas,
    // including portrait phones. Keep seating stable as estimates change.
    const next = await buildVenue(id, view.THREE, {
      monogram: state.monogram, aspect: 1.86, fov: 42, tablePlan,
    });
    if (pending !== request) return disposeRoom(next);
    pending = null;
    room = next;
    chairs = chairsOf(room.tables);
    ceremony = chairsOf(room.ceremonyRows ?? []);
    chairIds.clear();
    for (const chair of chairs) {
      chairIds.add(chair.id);
      directory.labels.set(chair.id, chair.label);
    }
    view.setRoom(room, chairs, ceremony, showPlan ?? arrangements.custom);
    describe();
    clearFilters();
    $('#loading').hidden = true;
    $('.studio').inert = false;
    save();
    onChange();
  }
  function prepare() {
    if (!room && !pending) loadingRoom = load(state.venue);
    return loadingRoom;
  }
  $('#venues').onclick = e => {
    const button = e.target.closest('[data-venue]');
    if (!button) return;
    if (button.dataset.venue !== state.venue) {
      promptSeat(null);
      loadingRoom = load(button.dataset.venue);
    }
    button.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  };
  return {
    prepare,
    show() {
      promptSeat(null);
      prepare();
      if (room) {
        view.resize();
        clearFilters();
      }
      $('#venues [aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    },
    async editGuest(guest) {
      await prepare();
      if (!room || $('#guests').hidden || editor.open) return;
      seating = directory.current(chairIds);
      edit(chairs.find(c => c.id === directory.seat(guest)), guest);
    },
    async findGuest(guest) {
      await prepare();
      if (!room || $('#seating').hidden) return;
      arrangements.finish();
      if (!$('#mode3d').disabled) $('#mode3d').click();
      const chair = chairs.find(c => c.id === directory.seat(guest));
      if (chair) locate(chair);
      else {
        $('#reset').click();
        promptSeat(guest);
      }
      $('.viewer').scrollIntoView({ block: 'center' });
    },
    renameCouple(previous) {
      for (const guest of state.people) {
        if (guest.person && guest.name === previous[guest.person === 'bride' ? 1 : 0]) guest.name = state[guest.person];
      }
      groupPills();
      save();
      if ((room || pending) && (state.groom !== previous[0] || state.bride !== previous[1])) loadingRoom = load(state.venue);
      else refresh();
    },
  };
}

// Render from the venue contract in both views. A browser without WebGL can
// still edit, import and print the same seats using the floor plan.
async function createView(edit, arrangements) {
  const stage = $('#stage'), canvas = $('#scene'), map = $('#map'), badges = $('#badges');
  const mode2 = $('#mode2d'), mode3 = $('#mode3d'), cameras = $('#cameras');
  const select = cameras.querySelector('select');
  const tip = $('#tip');
  const rows = $('#rows');
  let receptionPlan, ceremonyPlan;
  let room, chairs, seats, names, highlighted, scene, plan, use3D, THREE, mapZoom = 1;
  try {
    const [T, { OrbitControls }] = await Promise.all([
      import('three'), import('three/addons/controls/OrbitControls.js'),
    ]);
    THREE = T;
    if (canvas.getContext('webgl2', { antialias: true, alpha: true })) {
      scene = createScene(T, OrbitControls, canvas, drawBadges, pick, arrangements);
    }
  } catch {
    // The 2D plan has no external dependencies.
  }
  if (!scene) {
    mode3.disabled = true;
    mode3.title = '3D requires WebGL 2 and a connection to the Three.js library.';
    $('#help').textContent = '3D unavailable · Select a chair in the floor plan';
  }

  const defaultHelp = $('#help').innerHTML;
  function showHelp() {
    const text = use3D ? 'Drag a table number to move it. Drag the floor to orbit.' : 'Drag a table to move it';
    $('#help').innerHTML = arrangements.editing ? text : defaultHelp;
  }

  function pick(chair, point) {
    tip.hidden = !chair;
    if (!chair) return;
    if (!point) {
      tip.hidden = true;
      return edit(chair);
    }
    tip.textContent = seatLabel(chair, seats[chair.id]);
    const rect = stage.getBoundingClientRect();
    tip.style.left = Math.max(5, Math.min(stage.clientWidth - tip.offsetWidth - 5,
      point.clientX - rect.left + 10)) + 'px';
    tip.style.top = Math.max(5, point.clientY - rect.top - tip.offsetHeight - 10) + 'px';
  }
  function drawBadges() {
    if (!room || !names) return;
    const bounds = stage.getBoundingClientRect();
    const placed = [];
    for (const tag of badges.children) {
      const chair = chairs.find(c => c.id === tag.dataset.id);
      if (!use3D && !plan.includes(chair)) {
        tag.style.visibility = 'hidden';
        continue;
      }
      const center = use3D ? scene.project(chair) : plan.project(chair, bounds);
      const { x, y } = center;
      const width = tag.offsetWidth;
      // Anchor paired tags at their inside edges to keep both names legible.
      const offset = tag.classList.contains('pair') ? (x < bounds.width / 2 ? width : 0) : width / 2;
      const left = Math.max(4, Math.min(bounds.width - width - 4, x - offset));
      let top = Math.max(3, y - 28);
      const occupied = () => placed.some(box =>
        left < box.right && left + width > box.left && Math.abs(box.top - top) < 25);
      for (let row = 0; row < 3 && occupied(); row++) top -= 25;
      const visible = center.visible && top >= 0 && y > 0 && !occupied() && y <= bounds.height && x > 0 && x < bounds.width;
      tag.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) continue;
      tag.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
      placed.push({ left, right: left + width + 3, top });
    }
  }

  function resize() {
    if (!room || !stage.clientWidth) return;
    if (use3D) scene.resize();
    else drawBadges();
  }
  new ResizeObserver(resize).observe(stage);
  map.onscroll = drawBadges;

  function viewMode(three) {
    use3D = three;
    showHelp();
    $('#table-labels').hidden = !three || !arrangements.editing;
    canvas.hidden = cameras.hidden = !three;
    map.hidden = three;
    rows.hidden = three || !ceremonyPlan;
    mode2.setAttribute('aria-pressed', !three);
    mode3.setAttribute('aria-pressed', three);
    tip.hidden = true;
    resize();
  }
  function setPlan(next) {
    plan = next;
    rows.textContent = next === ceremonyPlan ? 'Show reception' : 'Show ceremony';
    map.replaceChildren(plan.svg);
    mapZoom = 1;
    plan.svg.removeAttribute('style');
    drawBadges();
  }
  rows.onclick = () => {
    arrangements.finish();
    setPlan(plan === receptionPlan ? ceremonyPlan : receptionPlan);
  };
  mode3.onclick = () => {
    viewMode(true);
    scene.update(seats, highlighted);
  };
  mode2.onclick = () => viewMode(false);
  function preset(name) {
    select.value = name;
    cameras.querySelector('span').textContent = select.selectedOptions[0].textContent;
    scene?.go(name);
  }
  select.onchange = () => preset(select.value);
  function scaleMap(factor, chair) {
    const x = (map.scrollLeft + map.clientWidth / 2) / map.scrollWidth;
    const y = (map.scrollTop + map.clientHeight / 2) / map.scrollHeight;
    mapZoom = Math.max(1, Math.min(6, factor));
    plan.svg.style.width = plan.svg.style.height = mapZoom * 100 + '%';
    if (chair) {
      const pos = plan.project(chair, stage.getBoundingClientRect());
      map.scrollBy(pos.x - map.clientWidth / 2, pos.y - map.clientHeight / 2);
    } else {
      map.scrollTo(x * map.scrollWidth - map.clientWidth / 2, y * map.scrollHeight - map.clientHeight / 2);
    }
    drawBadges();
  }
  for (const [id, factor] of [['in', 1.4], ['out', 1 / 1.4]]) {
    $('#zoom-' + id).onclick = () => use3D ? scene.zoom(factor) : scaleMap(mapZoom * factor);
  }
  $('#reset').onclick = () => use3D ? preset('overview') : scaleMap(1);
  const expand = $('.expand');
  function toggleExpanded() {
    const expanded = stage.classList.toggle('expanded');
    document.body.classList.toggle('expanded', expanded);
    expand.title = expanded ? 'Exit expanded view' : 'Expand view';
    expand.setAttribute('aria-label', expand.title);
    resize();
  }
  expand.onclick = toggleExpanded;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && stage.classList.contains('expanded') && !document.querySelector('dialog[open]')) {
      toggleExpanded();
    }
  });
  viewMode(!!scene);

  return {
    THREE,
    resize,
    selectTable() {
      if (arrangements.editing && plan === ceremonyPlan) setPlan(receptionPlan);
      receptionPlan.selectTable();
      showHelp();
      $('#table-labels').hidden = !use3D || !arrangements.editing;
      scene?.selectTable();
    },
    moveTable(table) {
      receptionPlan.moveTable(table);
      if (use3D) scene.moveTable();
      else drawBadges();
    },
    setRoom(next, dining, ceremony, showPlan) {
      disposeRoom(room);
      room = next;
      chairs = [...dining, ...ceremony];
      names = false;
      receptionPlan = floorPlan(room, dining, pick, false, arrangements);
      ceremonyPlan = ceremony.length ? floorPlan(room, ceremony, pick, true) : null;
      setPlan(receptionPlan);
      rows.hidden = use3D || !ceremonyPlan;
      select.querySelector('[value=ceremony]').hidden = !ceremonyPlan;
      if (showPlan) viewMode(false);
      scene?.setRoom(room, chairs);
      this.selectTable();
      select.value = 'overview';
      cameras.querySelector('span').textContent = 'Overview';
      tip.hidden = true;
    },
    update(assigned, showNames, focus) {
      seats = assigned;
      names = showNames;
      highlighted = focus;
      badges.replaceChildren();
      if (names) {
        const ordered = highlighted ? [...chairs].sort((a, b) => (b.id === highlighted) - (a.id === highlighted)) : chairs;
        for (const chair of ordered) {
          const guest = seats[chair.id];
          if (!guest) continue;
          const tag = document.createElement('span');
          tag.dataset.id = chair.id;
          tag.textContent = guest.name;
          if (chair.id === highlighted) tag.className = 'focus';
          if (/sweetheart/i.test(chair.label)) tag.classList.add('pair');
          badges.append(tag);
        }
      }
      receptionPlan.update(seats, highlighted);
      ceremonyPlan?.update(seats, highlighted);
      scene?.update(seats, highlighted);
      drawBadges();
    },
    focus(chair) {
      if (use3D) scene.go('chair', chair);
      else {
        if (!plan.includes(chair)) rows.click();
        scaleMap(2.8, chair);
      }
    },
    planForPrint() {
      const svg = receptionPlan.svg.cloneNode(true);
      svg.removeAttribute('style');
      return svg.outerHTML;
    },
  };
}

function floorPlan(room, chairs, pick, ceremony = false, arrangements) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const { halfWidth, halfDepth, obstacles } = rooms[room.id];
  const xs = chairs.map(c => c.x), zs = chairs.map(c => c.z);
  const radius = ceremony ? .64 : .762;
  const left = ceremony ? Math.min(...xs) - 1 : -halfWidth - .25;
  const top = ceremony ? Math.min(...zs) - 1 : -halfDepth - .25;
  const width = ceremony ? Math.max(...xs) + 1 - left : -2 * left;
  const height = ceremony ? Math.max(...zs) + 1 - top : -2 * top;
  svg.setAttribute('viewBox', [left, top, width, height].join(' '));
  function shape(kind, attrs, parent = svg) {
    const el = document.createElementNS(svg.namespaceURI, kind);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  }
  function text(x, z, label, size, parent) {
    const el = shape('text', { x, y: z, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, parent);
    el.textContent = label;
    el.style.fontSize = size + 'px';
    el.style.fontWeight = 600;
    return el;
  }
  shape('rect', { x: left + .25, y: top + .25, width: width - .5, height: height - .5,
    rx: .25, class: 'boundary' });
  if (ceremony) text(left + width / 2, top + .53, 'Ceremony', .28);
  else for (const { id, label, x, z, width: w, depth: d } of obstacles) {
    if (id === 'sweetheart') continue;
    const zone = shape('g', { class: 'landmark ' + id, transform: `translate(${x} ${z})` });
    shape('rect', { x: -w / 2, y: -d / 2, width: w, height: d, rx: id === 'cake' ? w / 2 : .13 }, zone);
    if (id === 'dance') {
      shape('rect', { x: .16 - w / 2, y: .16 - d / 2, width: w - .32, height: d - .32, rx: .07 }, zone);
      text(0, -.35, $('#monogram').textContent, .89, zone);
      text(0, .49, label.toUpperCase(), .36, zone);
    } else if (label) {
      const caption = text(0, 0, label, id === 'cake' ? .32 : .4, zone);
      if (w < d) caption.setAttribute('transform', 'rotate(-90)');
    }
  }
  const nodes = new Map(), tableNodes = new Map();
  const translate = ({ x, z }) => `translate(${x} ${z})`;
  for (const table of ceremony ? [] : room.tables) {
    const { width: w, depth } = table;
    const { number } = table;
    const tableNode = shape('g', { transform: translate(table) });
    if (table.shape === 'round') {
      shape('circle', { r: table.radius || radius, class: 'table' }, tableNode);
      text(0, 0, number, .64, tableNode);
    } else {
      shape('rect', { x: -w / 2, y: -depth / 2, width: w, height: depth, rx: .12, class: 'table' }, tableNode);
      text(0, 0, table.label.replace(/sweetheart table/i, 'Sweetheart'), w < 2.5 ? .3 : .43, tableNode);
    }
    if (!number) continue;
    tableNodes.set(table, tableNode);
    tableNode.dataset.table = number;
    tableNode.setAttribute('aria-label', table.label + ', ' + table.chairs.length + ' seats. Drag or use arrow keys to move.');

    // Use the inverse SVG transform so the grab offset stays fixed through
    // zoom, scrolling, expanded view and touch input.
    const point = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    let drag;
    // Mobile browsers can ignore touch-action on SVG shapes. Suppress native
    // panning only on the tabletop so the rest of the plan stays scrollable.
    tableNode.addEventListener('touchstart', e => {
      if (arrangements.editing && e.cancelable) e.preventDefault();
    }, { passive: false });
    tableNode.onpointerdown = e => {
      if (!arrangements.editing || !e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      arrangements.select(number);
      const start = point(e);
      drag = { id: e.pointerId, dx: start.x - table.x, dz: start.y - table.z };
      tableNode.setPointerCapture(e.pointerId);
      tableNode.classList.add('moving');
    };
    tableNode.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const { x, y } = point(e);
      arrangements.move(table, x - drag.dx, y - drag.dz);
    };
    tableNode.onpointerup = tableNode.onpointercancel = tableNode.onlostpointercapture = e => {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      tableNode.classList.remove('moving');
      arrangements.save();
    };
    tableNode.onclick = () => { if (arrangements.editing) arrangements.select(number); };
    tableNode.onkeydown = e => {
      if (!arrangements.editing) return;
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const step = directions[e.key];
      if (!step && !['Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      arrangements.select(number);
      if (step) {
        arrangements.move(table, table.x + step[0] * .15, table.z + step[1] * .15);
        arrangements.save();
      }
    };
  }
  for (const chair of chairs) {
    const node = shape('g', {
      role: 'button', tabindex: 0, 'data-chair': chair.id, transform: `translate(${chair.x} ${chair.z})`,
    });
    const r = radius * .315;
    shape('circle', { r: r * 1.22, class: 'hit' }, node);
    shape('circle', { r, class: 'chair' }, node);
    const num = shape('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, node);
    num.style.fontSize = radius * .35 + 'px';
    num.textContent = chair.seatNumber;
    const tag = shape('circle', { r: .14 * radius, cx: r * .73, cy: -r * .73 }, node);
    nodes.set(chair, { node, tag });
    node.onclick = () => pick(chair);
    node.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick(chair);
      }
    };
    node.onpointermove = e => { if (e.pointerType === 'mouse') pick(chair, e); };
    node.onpointerleave = () => pick(null);
  }
  return {
    svg,
    includes: chair => nodes.has(chair),
    selectTable() {
      svg.classList.toggle('editing', arrangements.editing);
      for (const [table, node] of tableNodes) {
        if (arrangements.editing) {
          node.setAttribute('aria-pressed', table.number === arrangements.selected);
          node.setAttribute('role', 'button');
          node.setAttribute('tabindex', 0);
        } else {
          for (const attr of ['aria-pressed', 'role', 'tabindex']) node.removeAttribute(attr);
        }
      }
    },
    moveTable(table) {
      tableNodes.get(table).setAttribute('transform', translate(table));
      for (const chair of table.chairs) nodes.get(chair).node.setAttribute('transform', translate(chair));
    },
    project(chair, rect) {
      const bounds = nodes.get(chair).node.getBoundingClientRect();
      return { x: bounds.left + bounds.width / 2 - rect.left, y: bounds.top - rect.top, visible: true };
    },
    update(seats, highlighted) {
      for (const [chair, { node, tag }] of nodes) {
        const guest = seats[chair.id];
        node.setAttribute('aria-label', seatLabel(chair, guest));
        node.classList.toggle('assigned', !!guest);
        node.classList.toggle('focus', chair.id === highlighted);
        tag.setAttribute('fill', guest ? groups[guest.side][1] : 'none');
      }
    },
  };
}

function disposeRoom(room) {
  const resources = new Set();
  room?.group?.traverse(object => {
    if (object.isInstancedMesh) resources.add(object);
    if (object.geometry) resources.add(object.geometry);
    if (!object.material) return;
    for (const material of [object.material].flat()) {
      resources.add(material);
      for (const field of Object.values(material)) if (field?.isTexture) resources.add(field);
    }
  });
  resources.forEach(resource => resource.dispose());
}

function createScene(T, OrbitControls, canvas, drawBadges, pick, arrangements) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const camera = new T.PerspectiveCamera(42, 1, .05, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = Math.PI * .49;
  controls.minDistance = 1.5;
  controls.maxDistance = 100;
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xfff7ef, 1.6);
  sun.position.set(5, 10, 6);
  const sky = new T.HemisphereLight(0xfffaff, 0xd9c8d2, 1.85);
  scene.add(sky, sun);

  // Replace materials on the selected chair only. Packs may share a single
  // material across hundreds of chairs, or use nested groups and meshes.
  const colors = {
    assigned: new T.MeshBasicMaterial({ color: '#7C3AED' }),
    hover: new T.MeshBasicMaterial({ color: '#A78BFA' }),
    focus: new T.MeshBasicMaterial({ color: '#4C1D95' }),
  };
  const marker = new T.Mesh(new T.RingGeometry(.42, .53, 48), colors.assigned);
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  const ray = new T.Raycaster(), pointer = new T.Vector2();
  const originals = new Map();
  let room, chairs, meshes, seats = {}, hover, highlighted, flight, overview = true;
  function render() {
    if (!room || canvas.hidden || !canvas.clientWidth) return;
    renderer.render(scene, camera);
    positionLabels();
    drawBadges();
  }
  controls.addEventListener('change', render);
  controls.addEventListener('start', () => { cancelAnimationFrame(flight); overview = false; });
  function paint(chair) {
    if (!chair) return;
    const color = hover === chair ? colors.hover : chair.id === highlighted ? colors.focus :
      seats[chair.id] ? colors.assigned : null;
    for (const [mesh, material] of originals.get(chair)) {
      mesh.material = color ? (Array.isArray(material) ? material.map(() => color) : color) : material;
    }
  }
  function hoverChair(chair, event) {
    if (chair !== hover) {
      const prev = hover;
      hover = chair;
      canvas.style.cursor = chair ? 'pointer' : 'grab';
      paint(prev);
      paint(chair);
      render();
    }
    pick(chair, event);
  }
  // A numbered handle sits on each tabletop when editing. Projecting onto
  // the same horizontal plane for the entire gesture avoids camera-angle drift.
  const labels = $('#table-labels');
  const tabletop = new T.Plane(new T.Vector3(0, 1, 0), -.78);
  const center = new T.Vector3();
  let handles = [], drag;
  function positionLabels() {
    if (labels.hidden) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    for (const handle of handles) {
      const { table, tag } = handle;
      center.set(table.x, .78, table.z).project(camera);
      handle.x = (1 + center.x) * width / 2;
      handle.y = (1 - center.y) * height / 2;
      tag.hidden = Math.abs(center.z) > 1;
      tag.style.transform = `translate(${handle.x}px,${handle.y}px) translate(-50%,-50%)`;
    }
  }
  function selectTable() {
    for (const { table, tag } of handles) tag.classList.toggle('selected', table.number === arrangements.selected);
    positionLabels();
  }
  function setRay(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    return bounds;
  }
  function startMove(event) {
    if (!arrangements.editing || !event.isPrimary || event.button !== 0) return;
    const bounds = setRay(event);
    const point = ray.ray.intersectPlane(tabletop, new T.Vector3());
    if (!point) return;
    let match, nearest = Infinity;
    for (const { table, x, y, tag } of handles) {
      if (tag.hidden) continue;
      const distance = Math.hypot(event.clientX - bounds.left - x, event.clientY - bounds.top - y);
      const dx = point.x - table.x, dz = point.z - table.z;
      const inside = table.radius ? Math.hypot(dx, dz) <= table.radius :
        Math.abs(dx) <= table.width / 2 && Math.abs(dz) <= table.depth / 2;
      if (distance < nearest && (inside || distance <= (event.pointerType === 'touch' ? 18 : 13))) {
        match = { table, dx, dz, id: event.pointerId };
        nearest = distance;
      }
    }
    if (!match) return;
    // Intercept the down event before OrbitControls captures this pointer.
    event.stopImmediatePropagation();
    event.preventDefault();
    cancelAnimationFrame(flight);
    down = null;
    controls.enabled = false;
    canvas.setPointerCapture(event.pointerId);
    drag = match;
    hoverChair(null);
    canvas.style.cursor = 'grabbing';
    arrangements.select(drag.table.number);
  }
  function endMove(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    event?.stopImmediatePropagation();
    const id = drag.id;
    drag = null;
    controls.enabled = true;
    canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    arrangements.save();
  }
  canvas.addEventListener('pointerdown', startMove, true);
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    event.stopImmediatePropagation();
    setRay(event);
    const point = ray.ray.intersectPlane(tabletop, new T.Vector3());
    if (point) arrangements.move(drag.table, point.x - drag.dx, point.z - drag.dz);
  }, true);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, endMove, true);
  }
  function find(event) {
    setRay(event);
    const hit = ray.intersectObjects(meshes, true)[0];
    for (let object = hit?.object; object; object = object.parent) {
      if (object.userData.chairId) return chairs.find(c => c.id === object.userData.chairId);
    }
  }
  let down;
  canvas.onpointerdown = e => {
    down = e.isPrimary ? [e.clientX, e.clientY] : null;
    hoverChair(null);
  };
  canvas.onpointermove = e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) down = null;
    if (!e.buttons && e.pointerType === 'mouse') hoverChair(find(e), e);
  };
  canvas.onpointerleave = () => hoverChair(null);
  canvas.onpointercancel = () => down = null;
  canvas.onpointerup = e => {
    if (down && e.button === 0) pick(find(e));
    down = null;
  };

  function fly(pos, target, instant = false) {
    cancelAnimationFrame(flight);
    const start = performance.now();
    const from = camera.position.clone(), center = controls.target.clone();
    const to = new T.Vector3(...pos), look = new T.Vector3(...target);
    const reduced = instant || matchMedia('(prefers-reduced-motion: reduce)').matches;
    function step(now) {
      const t = reduced ? 1 : Math.min(1, (now - start) / 540);
      const f = t * t * (3 - 2 * t);
      camera.position.lerpVectors(from, to, f);
      controls.target.lerpVectors(center, look, f);
      controls.update();
      if (t < 1) flight = requestAnimationFrame(step);
      else render();
    }
    step(start);
  }
  function go(name, chair, instant) {
    overview = name === 'overview';
    const { pos, target } = room.cameraPreset;
    if (overview) {
      const scale = Math.min(1.65, Math.max(1, (room.ceremonyRows ? 1.34 : 1.62) / camera.aspect));
      fly(pos.map((v, i) => target[i] + (v - target[i]) * scale), target, instant);
    } else if (name === 'ceremony') {
      const rows = room.ceremonyRows.flatMap(r => r.chairs);
      const center = key => (Math.max(...rows.map(c => c[key])) + Math.min(...rows.map(c => c[key]))) / 2;
      const x = center('x'), z = center('z');
      const height = Math.max(10, 2.6 * Math.abs(z - rows[0].z) + 4, 12 / camera.aspect);
      fly([x, height, z + height * .6], [x, 0, z]);
    } else if (name === 'top') {
      const dining = room.tables.flatMap(t => t.chairs);
      const span = key => Math.max(...dining.map(c => c[key])) - Math.min(...dining.map(c => c[key]));
      const distance = Math.max(span('z') + 3, (span('x') + 3) / camera.aspect) / .75;
      const x = Math.min(...dining.map(c => c.x)) + span('x') / 2;
      const z = Math.min(...dining.map(c => c.z)) + span('z') / 2;
      fly([x, distance, z + .01], [x, 0, z]);
    } else if (chair) {
      fly([chair.x, 5, chair.z + 3.1], [chair.x, .6, chair.z]);
    } else {
      const match = name === 'dance' ? /dance/i : /sweetheart|altar/i;
      const zone = room.zones.find(z => match.test(z.id + z.label));
      const table = room.tables.find(t => match.test(t.label));
      const [x, , z] = zone?.pos ?? [table?.x ?? target[0], 0, table?.z ?? target[2]];
      fly([x, name === 'dance' ? 4.6 : 2.6, z + (name === 'dance' ? 6.2 : 5)], [x, .8, z]);
    }
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    if (overview) go('overview', null, true);
    else render();
  }
  return {
    go, resize, selectTable,
    moveTable() {
      const current = chairs.find(c => c.id === highlighted);
      if (current) marker.position.set(current.x, .07, current.z);
      render();
    },
    zoom(factor) {
      overview = false;
      const offset = camera.position.clone().sub(controls.target).divideScalar(factor);
      fly(offset.add(controls.target).toArray(), controls.target.toArray());
    },
    setRoom(next, nextChairs) {
      endMove();
      cancelAnimationFrame(flight);
      handles = next.tables.filter(t => t.number).map(table => {
        const tag = document.createElement('span');
        tag.textContent = table.number;
        return { table, tag };
      });
      labels.replaceChildren(...handles.map(h => h.tag));
      if (room) scene.remove(room.group);
      room = next;
      chairs = nextChairs;
      meshes = chairs.map(c => c.mesh);
      scene.add(room.group);
      sky.visible = !room.group.getObjectByProperty('isHemisphereLight', true);
      sun.visible = !room.group.getObjectByProperty('isDirectionalLight', true);
      hover = null;
      originals.clear();
      for (const chair of chairs) {
        const pieces = [];
        chair.mesh.traverse(object => {
          if (object.isMesh) pieces.push([object, object.material]);
        });
        const cushions = pieces.filter(([o]) => /cushion|seat|pad/i.test(o.name + ' ' + o.material.name));
        originals.set(chair, cushions.length ? cushions : pieces);
      }
      overview = true;
      resize();
    },
    project(chair) {
      const p = new T.Vector3(chair.x, 1.04, chair.z).project(camera);
      return { x: (1 + p.x) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight, visible: Math.abs(p.z) < 1 };
    },
    update(nextSeats, focus) {
      seats = nextSeats;
      highlighted = focus;
      const current = chairs.find(c => c.id === focus);
      marker.visible = !!current;
      if (current) marker.position.set(current.x, .07, current.z);
      chairs.forEach(paint);
      render();
    },
  };
}
