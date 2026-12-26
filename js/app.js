import { renderBeverage } from './beverage.js?v=6';
import { venues } from './venues/registry.js?v=6';
import {
  createDirectory, createStudio, validDirectory, groups, ungrouped, dot, dietary, downloadFile,
} from './seating.js?v=6';

const paths = {
  userPlus: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM19 7v6m-3-3h6',
  cube: 'M3 7 12 2l9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  list: 'M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M9 2h6v4H9ZM8 14l3 3 5-6',
  wallet: 'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6m18 6h-5a2 2 0 0 0 0 4h5',
  utensils: 'M3 3v5a4 4 0 0 0 8 0V3M7 3v18M20 21V3c-4 0-5 5-5 10h5',
  wine: 'M7 3h10l1 5a6.1 6.1 0 1 1-12 0ZM6 8c5-3 7 3 12 0M12 15v6m-4 0h8',
  cloud: 'M6 18a5 5 0 0 1-1-9.9A7 7 0 0 1 18.4 10 4.2 4.2 0 0 1 18 18M8 14l3 3 5-6',
  settings: 'M10 2h4l.7 2.6 2.2 1.3 2.7-.7 2 3.5-2 2V13l2 2.2-2 3.5-2.7-.7-2.2 1.3L14 22h-4l-.7-2.7L7 18l-2.6.7-2-3.5 2-2.2v-2.3l-2-2 2-3.5 2.6.7 2.3-1.3ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0',
  move: 'M3 12h18m-3-3 3 3-3 3M6 9l-3 3 3 3M12 3v18m-3-3 3 3 3-3M9 6l3-3 3 3',
  pencil: 'm15 5 4 4M4 16 17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1Z',
  calendar: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM7 2v6m10-6v6M3 11h18',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  users: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 3.3a4 4 0 0 1 0 7.5M22 21v-2a4 4 0 0 0-3.7-4',
  heart: 'M12 21C9 18 2 14 2 8.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 3.5C22 14 15 18 12 21Z',
  star: 'm12 2 3 6.7 7 .9-5 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-.9Z',
  plan: 'M3 3h18v18H3ZM3 12h5m5 0h8M12 3v5m0 8v5',
  camera: 'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  down: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M3 4v6h6M3.4 10A9 9 0 1 1 4 16',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  pointer: 'm4 3 16 7-7 2 6 6-2 2-6-6-2 7Z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4',
  upload: 'M12 15V3m-5 5 5-5 5 5M3 16v4h18v-4',
  copy: 'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2',
  sync: 'M3 5v5h5M21 19v-5h-5M4 9a8.5 8.5 0 0 1 15-3M20 15a8.5 8.5 0 0 1-15 3',
  beer: 'M4 8h12v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM16 10h2a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-2M8 11v6m4-6v6M5 8a3 3 0 0 1 3-5 3.5 3.5 0 0 1 6 0 2.8 2.8 0 0 1 1 5',
  cocktail: 'M3 6h18l-9 9ZM12 15v6m-4 0h8M7 10h10m-6 0 6-8',
  glass: 'M5 6h14l-2 15H7ZM6 11q3-2 6 0t6 0M12 14l3-12h5',
  print: 'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6ZM18 11h.1',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  filter: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12 5 5 9-10',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12h.1',
};

function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="${name === 'more' ? 3.2 : 1.8}">
    <path d="${paths[name]}"/></svg>`;
}

const $ = selector => document.querySelector(selector);
const escapeHTML = value => String(value).replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

document.querySelectorAll('[data-icon]').forEach(el =>
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));

let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => $('#toast').hidden = true, 3500);
}

const key = 'evermore.planner.v2';
let storageBlocked = false;
const state = {
  groom: 'Alan Soran', bride: 'Hailey Schrimpf', date: '2027-10', guests: 90,
  venue: 'garden', chosen: null, names: true, rooms: {}, planner: {},
};
try {
  // Leave the v1 snapshot untouched for rollback. Only upgrade once.
  const source = localStorage.getItem(key) ?? localStorage.getItem('evermore.planner.v1');
  if (source !== null) {
    const saved = JSON.parse(source);
    if (!validDirectory(saved)) throw Error();
    Object.assign(state, saved);
  }
} catch {
  storageBlocked = true;
}
if (!venues.some(v => v.id === state.venue)) state.venue = 'garden';
if (!venues.some(v => v.id === state.chosen)) state.chosen = null;
const directory = createDirectory(state);

function save() {
  try {
    if (storageBlocked) throw Error();
    localStorage.setItem(key, JSON.stringify(state));
    $('#save-status').innerHTML = icon('cloud') + 'Saved';
    $('#save-status').title = 'Saved to this browser';
    return true;
  } catch {
    $('#save-status').textContent = 'Unsaved';
    $('#save-status').title = 'Browser storage unavailable';
    toast('Unable to save changes. Check your browser storage.');
    return false;
  }
}

function updateGuests(count) {
  state.guests = count;
  $('#guest-count').innerHTML = icon('users') + count + (count === 1 ? ' guest' : ' guests');
  save();
}

function showDetails() {
  state.monogram = [state.groom, state.bride].map(name => Array.from(name)[0].toUpperCase()).join(' & ');
  $('#monogram').textContent = state.monogram;
  document.title = state.groom + ' & ' + state.bride + ' · Sunset Gardens Wedding Planner';
  $('#groom').textContent = state.groom;
  $('#bride').textContent = state.bride;
  const date = new Date(state.date + '-01T12:00:00');
  $('#date').innerHTML = icon('calendar') + date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  updateGuests(state.guests);
}

const settings = $('#settings');
const fields = settings.querySelector('form').elements;
document.querySelectorAll('[data-settings]').forEach(button => {
  button.onclick = () => {
    for (const name of ['groom', 'bride', 'date', 'guests']) fields[name].value = state[name];
    fields.count.value = state.guests;
    settings.showModal();
    if (button.id === 'guest-count') fields.count.focus();
  };
});
fields.guests.oninput = () => fields.count.value = fields.guests.value;
fields.count.oninput = () => fields.guests.value = fields.count.value;
settings.onsubmit = e => {
  e.preventDefault();
  const previous = [state.groom, state.bride];
  state.groom = fields.groom.value.trim();
  state.bride = fields.bride.value.trim();
  state.date = fields.date.value;
  state.guests = fields.count.valueAsNumber;
  settings.close();
  showDetails();
  studio.renameCouple(previous);
  if (active === 'guests') guestList.render();
  else if (active !== 'seating') planner.render(active);
};
$('#location').onclick = $('#contact').onclick = () => $('#venue-info').showModal();
document.querySelectorAll('[data-close]').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});

const planner = createPlanner();
const studio = createStudio({
  state, directory, save, toast, icon, escapeHTML, entrees: planner.entrees,
  onChange: () => { if (active === 'guests') guestList.render(); },
});
const guestList = createGuestList();
let active;
function navigate() {
  if (location.hash === '#menu') history.replaceState(history.state, '', '#food');
  const links = [...document.querySelectorAll('nav a')];
  const link = links.find(a => a.hash === location.hash) || links[0];
  active = link.hash.slice(1);
  links.forEach(a => {
    const id = a.hash.slice(1);
    if (id === active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
    $('#' + id).hidden = id !== active;
  });
  if (active === 'seating') studio.show();
  else if (active === 'guests') {
    guestList.render();
    studio.prepare();
  }
  else planner.render(active);
  link.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  window.scrollTo(0, 0);
}
document.querySelectorAll('nav a, .brand').forEach(a => {
  a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    navigate();
  };
});
window.addEventListener('popstate', navigate);
showDetails();
navigate();

function createGuestList() {
  const quick = $('#quick-add');
  const bulk = $('#bulk form');
  const query = $('#guest-query');
  const group = $('#guest-group');
  const seating = $('#guest-seat');
  const tabs = $('#rsvp-tabs');
  const results = $('#guest-results');
  const flags = $('#guest-flags');
  const statuses = Array.from($('#editor [name=rsvp]').options, option => option.value);
  let status = '', visible = [];

  for (const select of [quick.elements.group, bulk.elements.group, group]) {
    select.add(select === group ? new Option('All groups', '') : new Option('Group', ungrouped));
    groups.forEach(([name], i) => {
      if (i !== ungrouped || select === group) select.add(new Option(name, i));
    });
  }
  const venue = () => venues.find(v => v.id === state.venue).name;
  function matches(guest) {
    const seated = !!directory.seat(guest);
    if (status && status !== guest.rsvp) return false;
    if (group.value && Number(group.value) !== guest.side) return false;
    if (seating.value && (seating.value === 'Seated') !== seated) return false;
    if (flags.querySelector('[value=contact]').checked &&
        [guest.email, guest.phone, guest.address].every(s => s.trim())) return false;
    if (flags.querySelector('[value=diet]').checked && !dietary(guest)) return false;
    if (flags.querySelector('[value=thanks]').checked && (guest.thanked || guest.person)) return false;
    const term = query.value.trim().toLowerCase();
    return !term || [guest.name, guest.email, guest.phone, guest.address, guest.notes, guest.meal,
      dietary(guest), groups[guest.side][0], directory.label(guest)].join(' ').toLowerCase().includes(term);
  }

  function render() {
    const counts = status => state.people.filter(g => g.rsvp === status).length;
    tabs.innerHTML = ['', ...statuses].map(s =>
      `<button data-status="${s}" aria-pressed="${s === status}">${s || 'All guests'}
        <span>${s ? counts(s) : state.people.length}</span></button>`).join('');
    const extra = flags.querySelectorAll('input:checked').length;
    const filtered = !!(status || group.value || seating.value || query.value || extra);
    $('#guest-clear').hidden = !filtered;
    $('#guest-filters').innerHTML = icon('filter') + 'Filters' + (extra ? ' (' + extra + ')' : '');
    $('#guest-room').innerHTML = icon('pin', 15) + venue();
    visible = state.people.filter(matches).reverse();
    $('#guest-result').textContent = `${visible.length}${filtered ? ' of ' + state.people.length : ''} guests · ${visible.filter(g => directory.seat(g)).length} seated`;
    $('#guest-export').disabled = $('#guest-print').disabled = !visible.length;
    $('#guest-print').title = 'Print ' + visible.length + ' displayed guests';
    $('#guest-export').title = 'Export ' + visible.length + ' displayed guests';

    results.innerHTML = visible.map((guest, i) => {
      const name = escapeHTML(guest.name);
      const initials = guest.name.trim().split(/\s+/).slice(0, 2).map(s => Array.from(s)[0]).join('').toUpperCase();
      const label = directory.label(guest);
      const info = [guest.meal, dietary(guest)].filter(Boolean).map(escapeHTML).join(' · ');
      return `<div class="directory-row" data-index="${i}">
        <button class="directory-person" aria-label="Edit ${name}">
          <span class="avatar">${escapeHTML(initials)}</span>
          <span><strong>${name}</strong>
            <small>${dot(guest.side)}${groups[guest.side][0]}${guest.child ? ' · Child ≤4' : ''}</small>
          </span>
        </button>
        <select class="rsvp" data-rsvp="${escapeHTML(guest.rsvp)}" aria-label="RSVP for ${name}">
          ${statuses.map(s => `<option ${s === guest.rsvp ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <span class="directory-dining">${info || 'No meal selected'}</span>
        <button class="seat-link" title="View / Seat in 3D" aria-label="${label ? 'View' : 'Seat'} ${name} in 3D">
          ${label ? `<small>${escapeHTML(label)}</small>` : ''}
          <span>${icon('cube', 16)}${label ? 'View in 3D' : 'Seat in 3D'}</span>
        </button>
        <button class="plain edit-guest" title="Edit details" aria-label="Edit details for ${name}">${icon('pencil', 16)}</button>
      </div>`;
    }).join('') || `<div class="empty">${icon('users', 30)}
      <strong>${filtered ? 'No matching guests' : 'Start your guest list'}</strong>
      ${filtered ? 'Clear a filter or try another name.' : 'Enter a name above or paste a list.'}</div>`;
  }

  function clearFilters() {
    status = query.value = group.value = seating.value = '';
    for (const el of flags.querySelectorAll('input')) el.checked = false;
    render();
  }
  $('#guest-clear').onclick = clearFilters;
  $('#guest-filters').onclick = e => {
    flags.hidden = !flags.hidden;
    e.currentTarget.setAttribute('aria-expanded', !flags.hidden);
  };
  query.oninput = group.onchange = seating.onchange = flags.onchange = render;
  tabs.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    status = button.dataset.status;
    render();
    tabs.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };

  function add(names, form) {
    const side = Number(form.elements.group.value);
    for (const name of names) directory.add(name, side);
    const saved = save();
    if (matches(state.people.at(-1))) render();
    else clearFilters();
    if (saved && form === bulk) toast(names.length + (names.length === 1 ? ' guest added' : ' guests added'));
  }
  quick.onsubmit = e => {
    e.preventDefault();
    const input = quick.elements.fullname;
    if (input.value.trim()) add([input.value.trim()], quick);
    input.value = '';
    input.focus();
  };
  const lines = () => bulk.elements.names.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  function validateBulk() {
    const names = lines();
    const long = names.some(s => s.length > 100);
    const duplicates = new Set(names.map(name => name.toLowerCase())).size < names.length;
    bulk.querySelector('small').textContent = long ? 'Keep each name to 100 characters.' :
      names.length + (names.length === 1 ? ' name' : ' names') + (duplicates ? ' · Repeats kept separately' : '');
    bulk.querySelector('.primary').disabled = long || !names.length;
  }
  $('#bulk-open').onclick = () => {
    bulk.reset();
    bulk.elements.group.value = quick.elements.group.value;
    validateBulk();
    $('#bulk').showModal();
  };
  bulk.elements.names.oninput = validateBulk;
  bulk.onsubmit = e => {
    e.preventDefault();
    add(lines(), bulk);
    $('#bulk').close();
    quick.elements.fullname.focus();
  };

  results.onchange = e => {
    const row = e.target.closest('.directory-row');
    const guest = visible[row.dataset.index];
    guest.rsvp = e.target.value;
    save();
    render();
    const index = visible.indexOf(guest);
    results.querySelector(`[data-index="${index}"] .rsvp`)?.focus({ preventScroll: true });
  };
  results.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const guest = visible[button.closest('.directory-row').dataset.index];
    if (button.matches('.seat-link')) {
      $('nav a[href="#seating"]').click();
      studio.findGuest(guest);
    } else studio.editGuest(guest);
  };
  $('#guest-print').onclick = () => window.print();
  window.addEventListener('beforeprint', () => {
    if ($('#guests').hidden) return;
    const count = visible.length;
    const cell = value => escapeHTML(value || '—');
    $('#guest-paper').innerHTML = `<h1>Guest list</h1>
      <p>${cell(state.groom)} &amp; ${cell(state.bride)} · ${cell($('#date').textContent)} · ${venue()}
        · ${count} of ${state.people.length} guests</p>
      <table>
        <thead><tr><th>Name / Group</th><th>RSVP</th><th>Table &amp; Seat</th>
          <th>Meal / Allergies</th><th>Email / Phone</th><th>Mailing address</th><th>Thank-you</th><th>Notes</th>
        </tr></thead>
        <tbody>${visible.map(g => `<tr>
          <td><strong>${cell(g.name)}</strong><br>${cell(groups[g.side][0])}${g.child ? '<br>Child ≤4' : ''}</td>
          <td>${cell(g.rsvp)}</td><td>${cell(directory.label(g) || 'Unassigned')}</td>
          <td>${cell(g.meal)}${dietary(g) ? '<br><strong>' + cell(dietary(g)) + '</strong>' : ''}</td>
          <td>${cell(g.email)}<br>${cell(g.phone)}</td><td>${cell(g.address)}</td>
          <td>${g.thanked ? 'Sent' : 'Not sent'}</td><td>${cell(g.notes)}</td>
        </tr>`).join('')}</tbody>
      </table>`;
  });
  window.addEventListener('afterprint', () => $('#guest-paper').replaceChildren());
  $('#guest-export').onclick = () => {
    downloadFile('guest-list-' + state.venue + '.csv', [
      ['Full name', 'Group', 'RSVP', 'Child 4 & under', 'Meal', 'Allergies and dietary notes', 'Venue',
        'Table', 'Seat', 'Email', 'Phone', 'Mailing address', 'Thank-you sent', 'Notes'],
      ...visible.map(g => {
        const [table, seat] = directory.label(g).split(' · ');
        return [g.name, groups[g.side][0], g.rsvp, g.child ? 'Yes' : 'No', g.meal, dietary(g), venue(),
          table, seat, g.email, g.phone, g.address, g.thanked ? 'Yes' : 'No', g.notes];
      }),
    ]);
  };
  return { render };
}

// A spray of wisteria. Reuse the same petals, buds and leaf veins at
// different scales so the header stays sharp even on large displays.
function wisteria() {
  let seed = 5;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sprig = (kind, x, y, angle, scale, opacity) => `<use href="#${kind}" opacity="${opacity}"
    transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;
  let art = `<defs>
    <linearGradient id="leaf-paint" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#736581"/><stop offset="1" stop-color="#bab0ce"/>
    </linearGradient>
    <linearGradient id="petal-paint" x1="0" y1="0" x2=".5" y2="1">
      <stop stop-color="#7650ae"/><stop offset=".46" stop-color="#ac84e0"/><stop offset="1" stop-color="#e0cafc"/>
    </linearGradient>
    <g id="leaf">
      <path d="M0 0Q21 -16 49 6C29 4 12 23 0 0" fill="url(#leaf-paint)"/>
      <path d="M0 0Q21 0 48 6M11 1l12-6M19 2l13-4M8 1l12 7m-3-6 10 4" fill="none" stroke="white" stroke-width=".6" opacity=".8"/>
    </g>
    <g id="bloom">
      <path d="M0 0C-1 5-13 0-16 9S-6 18 1 11C7 16 14 15 13 10S4 3 0 0" fill="url(#petal-paint)"/>
      <path d="M-6 10Q-3 4 0 8Q4 5 8 9Q3 8 1 16Z" fill="#fff" opacity=".74"/>
      <path d="M0 9Q-10 18-2 22Q3 25 6 17Q5 11 0 9" fill="url(#petal-paint)" />
      <path d="M-6 17Q-2 7 0 10L0 18Q-1 11-6 17" fill="#7742ac" opacity=".7"/>
    </g>
    <filter id="wash"><feTurbulence baseFrequency=".085" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
  </defs><g filter="url(#wash)">`;
  for (const [x, y, a, size] of [[275,-35,155,.8],[446,-34,161,1.1],[550,-26,146,1.2],[636,0,138,1.2],[692,17,107,1.1],[404,-72,140,.87]]) {
    art += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${size})"><path d="M0 0Q70 2 172 11" stroke="#817296" fill="none"/>`;
    for (let i = 0; i < 13; i++) {
      art += sprig('leaf', 9 + i * 12, i * .8, (i % 2 ? -1 : 1) * (22 + random() * 44),
        1.42 - i / 20, .35 + random() * .5);
    }
    art += '</g>';
  }
  for (const [x, y, scale, angle] of [[135,-13,.5,18],[215,-37,.77,13],[264,-22,.7,15],
    [338,-4,.92,10],[399,-34,.78,4],[482,-15,1.13,12],[590,-14,.76,-5],[297,-14,.62,10],
    [438,-12,.8,-4],[537,2,.92,8],[642,-4,1.2,5]]) {
    art += `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <path d="M0 0Q-9 67 4 132" stroke="#8d8297" fill="none"/>`;
    for (let i = 0; i < 36; i++) {
      const size = 1.16 - i / 42;
      art += sprig('bloom', (random() - .5) * 44 * size, i * 3.85 - 7,
        random() * 110 - 55, size, .5 + random() * .5);
    }
    art += '</g>';
  }
  $('#flowers').innerHTML = art + '</g>';
}
wisteria();

// The planner shares the wedding month, venue and count with the seating studio.
function createPlanner() {
  const phases = ['12+ Months', '6–9 Months', '3–6 Months', '30 Days Out', 'Rehearsal', 'Wedding Day'];
  const packages = [
    // Stable key, name, included guests, base price, day restriction (if specified).
    ['forward', 'From This Day Forward', 30, 4995],
    ['say', 'Say I Do', 50, 7995],
    ['hold', 'To Have & To Hold', 75, 9995],
    ['happy100', 'Happily Ever After', 100, 12495, 'Sun–Thu'],
    ['happy125', 'Happily Ever After', 125, 13995],
    ['happy175', 'Happily Ever After', 175, 17995],
    ['love', 'All You Need Is Love', 75, 12995, 'Fri–Sat'],
    ['elegant100', 'Elegant Evening', 100, 17995],
    ['elegant200', 'Elegant Evening', 200, 29995],
  ];

  // Sunset Gardens, March 2026. Only fixed per-guest upgrades go in the third column.
  const dishes = {
    'Beef & Pork': [
      ['Prime Rib', 'Carving station with natural au jus and creamy horseradish', 4],
      ['Braised Beef Short Ribs', 'Braised in herbs, vegetables and red wine', 4],
      ['Grilled Skirt Steak with Chimichurri', 'Marinated, sliced and topped with house-made chimichurri'],
      ['Beef Stroganoff', 'Tender strips in brown cream sauce with egg noodles or rice'],
      ['Grilled Tri-Tip', 'Herb and spice rub with demi-glace'],
      ['Pork Loin Roulade', 'Marinated pork with sage and apple stuffing'],
      ['Glazed Ham', 'Roasted with pineapple and cherry glaze'],
    ],
    Poultry: [
      ['Chicken Piccata', 'Egg-battered breast, capers and white wine lemon butter'],
      ['Chicken Marsala', 'Sautéed breast in a mushroom and Marsala wine sauce'],
      ['Sicilian Chicken', 'Creamy Romano and Parmesan sauce'],
      ['Tuscan Chicken', 'Roasted tomato, spinach and Parmesan in a light cream sauce'],
      ['Herb Roasted Chicken Breast', 'Marinated, sliced and served with natural chicken jus'],
      ['Honey Soy Orange Chicken', 'Honey soy glaze over stir-fried vegetables'],
      ['Herb Roasted Turkey Breast', 'Slow roasted with homemade pan gravy'],
    ],
    Seafood: [
      ['Maple Bourbon Salmon', 'Seared with a maple bourbon glaze', 2],
      ['Citrus Grilled Shrimp', 'Jumbo shrimp marinated in citrus and spices'],
      ['Shrimp Scampi', 'Lemon garlic butter with linguine or rice'],
      ['Shrimp with Lobster Cream Sauce', 'Sautéed shrimp in a creamy lobster sauce'],
      ['Honey Garlic Shrimp', 'Soy, honey, garlic and stir-fried vegetables'],
    ],
    'Vegetarian & Vegan': [
      ['Portabella Ratatouille', 'Mushrooms, eggplant, peppers, onion and garlic in tomato sauce'],
      ['Vegetable Harvest Pyramids', 'Curried vegetables in a tortilla with red curry sauce'],
      ['Pasta Primavera', 'Penne, roasted tomatoes, asparagus and Italian vegetables with marinara or garlic oil'],
    ],
    Pasta: [
      ['Penne alla Vodka', 'Pink sauce and sweet green peas'],
      ['Tricolor Cheese Tortellini', 'Alfredo, marinara, Bolognese, pink or Tuscan sauce. Gluten-free subject to availability.'],
      ['Baked Rigatoni & Bolognese', 'Mozzarella, ricotta and beef Bolognese. Chicken, vegetables, Alfredo or Tuscan sauce on request.'],
      ['Spinach & Mushroom Rollatini', 'Ricotta, Parmesan, mozzarella, spinach and mushrooms with a choice of sauce'],
      ['Mac N Cheese', 'Cavatappi and three cheeses. Optional pancetta +$2 or lobster +$4 per guest.'],
    ],
    Sides: [
      ['Red Roasted Potatoes', 'Paprika, salt, pepper and oil'],
      ['Mashed Potatoes', 'Yukon gold potatoes, butter, garlic, parsley and demi-glace'],
      ['Potatoes Au Gratin', 'Russets baked with three cheeses. Optional pancetta +$2 per guest.'],
      ['Rosemary Parmesan Potatoes', 'Yukon gold potatoes roasted with rosemary, Parmesan and garlic'],
      ['Wild Rice Pilaf', 'Long-grain wild rice, herbs and seasonal vegetables'],
      ['White Rice', 'Parsley and butter'],
      ['Vegetable Lo Mein', 'Asian vegetables and soy sauce. Optional beef, chicken or shrimp +$2 per guest.'],
    ],
    Vegetables: [
      ['Grilled Asparagus', 'Fresh garlic and olive oil'],
      ['Garlic Green Beans', 'Roasted with garlic and olive oil'],
      ['Glazed Carrots & Green Peas', 'Honey, brown sugar and butter glaze'],
      ['Roasted Root Vegetables', 'Purple and gold potatoes, carrots, sweet potatoes and yuca'],
      ['Roasted Zucchini & Squash', 'Garlic and olive oil'],
      ['Broccoli & Cauliflower Florets', 'Roasted and lightly seasoned'],
      ['Creamy Spinach & Wild Mushrooms', 'Sautéed in a light Parmesan cream sauce'],
    ],
    Salads: [
      ['Mixed Green Leaf Salad', 'Tender greens, romaine, cucumber, tomato, red onion and a choice of dressing'],
      ['Caesar', 'Romaine, shaved Parmesan, croutons and Caesar dressing'],
      ['Harvest Salad', 'Greens, cranberries, sunflower seeds, feta, avocado, cucumber, red onion and balsamic vinaigrette'],
      ['Southwest Chopped Salad', 'Romaine, cheese, tomatoes, onions, corn, beans, peppers, tortilla strips and chipotle ranch'],
      ['Greek Salad', 'Romaine, cucumber, red onion, olives, tomato, feta, pepperoncini and Greek dressing'],
      ['Caprese Salad', 'Fresh mozzarella, grape tomato, basil, olive oil and balsamic glaze'],
      ['Asian Chopped Salad', 'Shaved vegetables, mandarin oranges, almonds and sesame dressing'],
      ['Seasonal Fruit Salad', 'Melons, pineapple, strawberries and grapes'],
    ],
    Appetizers: [
      ['Quesadilla Cones', 'Cheese or chicken with jalapeño, mixed cheese, cilantro and salsa'],
      ['Potato Pancakes with Pancetta Crema', 'Sour cream, pancetta, honey and chives'],
      ['Mini Italian Meatballs', 'Beef, garlic, basil, Parmesan, mozzarella and marinara'],
      ['Mini Egg Rolls', 'Vegetable or pork with Thai chili sauce'],
      ['Boom Boom Shrimp', 'Beer-battered shrimp with boom boom sauce'],
      ['Crab Rangoon Empanadas', 'Surimi and cream cheese with sweet and sour sauce'],
      ['Sausage Stuffed Mushrooms', 'Sausage, Parmesan and Alfredo'],
      ['Garlic Shrimp Skewers', 'Garlic, soy, sweet Thai chili and olive oil'],
      ['Sesame Chicken Satay', 'Chicken skewers in citrus, soy and garlic'],
      ['Jalapeño Cilantro Hummus Cup', 'Hummus and tri-color bell peppers'],
      ['Bacon Wrapped Scallop Skewer', 'Scallop wrapped in hickory-smoked bacon'],
      ['Baby Beef Wellington', 'Puff pastry, beef tenderloin and mushroom duxelles'],
      ['Mini Chicken Cordon Bleu', 'Chicken, Swiss cheese, ham and Dijon cream sauce'],
      ['Crispy Asiago Asparagus', 'Asparagus and Asiago wrapped in phyllo'],
      ['Buffalo Chicken Spring Rolls', 'Chicken, carrots, celery, Buffalo sauce and Buffalo ranch'],
      ['Goat Cheese & Honey Crisp', 'Phyllo with goat cheese, honey and brown sugar'],
      ['Edamame Potsticker', 'Edamame, Napa cabbage, scallions, carrots and corn'],
      ['Greek Skewers', 'Olives, cucumber, roasted tomatoes, red onion and feta dressing'],
      ['Spankies', 'Baked phyllo with spinach, feta, onion and dill'],
      ['Caprese Skewers', 'Mozzarella, tomato, basil and balsamic reduction'],
      ['Bruschetta', 'Tomato, red onion, garlic, basil and balsamic on a Parmesan baguette'],
    ],
    'Late Night Snacks': [
      ['Sunset Street Tacos', 'Choose two fillings. Corn tortillas, salsa verde and roja, cilantro, limes and onions.', 8],
      ['Fast Food Fun', 'Smash burger, hot dog and crispy chicken sliders with chips and condiments', 8],
      ['Wings N Things', 'Buffalo wings, onion rings, smoked gouda mac and cheese bites and mozzarella sticks', 8],
      ['Happily Ever After-nadas', 'Choose two empanadas from beef, poblano chicken, Philly, shrimp or mushroom and Gruyère.', 8],
      ['Til Death Do Us Ramen', 'Assorted ramen with chicken, pork, eggs and condiments', 6],
    ],
  };
  const categories = Object.keys(dishes);
  const menu = Object.values(dishes).flat();
  const entrees = ['Beef & Pork', 'Poultry', 'Seafood', 'Vegetarian & Vegan', 'Pasta']
    .flatMap(category => dishes[category].map(([name]) => name));
  const styles = [
    ['five', '5-item buffet', 0], ['seven', '7-item buffet', 0],
    ['plated', 'Sit-down dinner (+$15)', 15], ['custom', 'Custom menu (+$10)', 10],
    ['vegan', 'Full vegan menu (request quote)', 0],
  ];

  const data = state.planner;
  data.done ??= {};
  data.custom ??= [];
  data.vendors ??= ['Florals', 'Attire', 'Favors'].map(name => ({ name, amount: 0 }));
  data.packageId ??= 'happy100';
  data.day ??= 'weekday';
  data.deposit ??= 2000;
  data.children ??= 0;
  data.picks ??= [];
  data.service ??= 'five';
  data.extraEntrees ??= 0;
  data.extraSides ??= 0;

  const money = value => value.toLocaleString('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });
  const month = offset => {
    const [year, number] = state.date.split('-').map(Number);
    return new Date(year, number - 1 + offset, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
  };
  const venue = () => venues.find(v => v.id === (state.chosen || state.venue));
  const attending = () => state.people.filter(g => g.rsvp === 'Attending');
  const paying = () => state.guests - Math.min(data.children, state.guests);
  const selectedDishes = () => menu.filter(([name]) => data.picks.includes(name));
  const upgrades = () => styles.find(([id]) => id === data.service)[2]
    + selectedDishes().reduce((total, [, , price = 0]) => total + price, 0)
    + data.extraEntrees * 5 + data.extraSides * 4;

  function layout(panel, kicker, title, main, side) {
    panel.innerHTML = `
      <header class="plan-head">
        <p class="kicker">${kicker}</p><h2>${title}</h2>
        <p>${state.chosen ? 'Our chosen venue' : 'Exploring'} · ${venue().name} ·
          <span data-plan-guests>${state.guests}</span> guests · ${month(0)}</p>
      </header>
      <div class="plan-grid">
        <div class="plan-main">${main}</div>
        <aside class="plan-side">${side}</aside>
      </div>`;
  }

  function filters(label, items, current) {
    return `<div class="plan-filters" role="group" aria-label="${label}">${items.map((item, index) =>
      `<button data-filter="${index}" aria-pressed="${current === index}">${item}</button>`).join('')}</div>`;
  }

  function option(attrs, checked, title, note = '', end = '') {
    return `<label class="plan-option">
      <input ${attrs} ${checked ? 'checked' : ''}>
      <span><strong>${title}</strong>${note ? `<small>${note}</small>` : ''}</span>${end}
    </label>`;
  }

  function removeButton(attrs, title) {
    return `<button class="plan-remove" type="button" ${attrs} aria-label="Remove ${escapeHTML(title)}">${icon('x', 16)}</button>`;
  }

  function choices(items, value) {
    return items.map(([id, name]) => `<option value="${id}" ${id === value ? 'selected' : ''}>${name}</option>`).join('');
  }

  function line(label, value) {
    return `<div class="plan-line"><span>${label}</span><strong>${value}</strong></div>`;
  }

  let phase = 0;
  function checklist() {
    const panel = document.getElementById('checklist');
    const dates = [
      `By ${month(-12)}`, `${month(-9)} – ${month(-6)}`, `${month(-6)} – ${month(-3)}`,
      month(-1), month(0), month(0),
    ];
    const tasks = [
      ['book', 0, `Reserve ${venue().name} for ${month(0)}`,
        'Lock the date and room with a $2,000–$3,000 non-refundable deposit.'],
      ['count', 0, `Start the guest list for ${state.groom} & ${state.bride}`, `Plan for ${state.guests} guests. Ask both families for names and confirm the room minimum for your day.`],
      ['coordinator', 1, 'Meet the day-of coordinator', 'Required consultation to review the venue, timeline and ceremony details.'],
      ['dj', 1, 'Meet the DJ and emcee', 'Required consultation to plan introductions, first dances and music cues.'],
      ['bakery', 1, 'Meet the custom wedding cake bakery', 'Required consultation to choose flavors and design.'],
      ['attire', 1, 'Arrange attire and fittings', 'Say I Do and above include a $200 Bowties Boutique dress credit and a free groom’s tux with four Bowties Tux rentals.'],
      ['flowers', 2, 'Book personal flowers and custom décor', 'Budget separately with Petals Flowers & Events or outside vendors. Floating candle centerpieces are included.'],
      ['dinner', 2, 'Choose the reception menu', 'Select a 5- or 7-item buffet, or request a plated dinner. Share dietary and allergy needs with Sunset Gardens.'],
      ['bar', 2, 'Plan the bar and signature drinks', 'Bring your own alcohol with $0 corkage. Drinks are served on the rocks. No shots.'],
      ['final', 3, 'Confirm the final guest count', 'Children age 4 and under are free. Confirm seating and meal notes for everyone.'],
      ['balance', 3, 'Pay the final balance', `Due 30 days before the wedding. Plan for ${month(-1)} and confirm the exact date with the coordinator.`],
      ['supplies', 4, 'Deliver bar supplies at rehearsal', 'Bring signature-drink ingredients, garnishes and nonalcoholic mixers.'],
      ['walkthrough', 4, `Walk through ${venue().name}`, 'Review the seating chart, entrances and timing with the wedding party.'],
      ['handoff', 5, 'Give the coordinator the final seating chart', 'Point out dietary needs and any last-minute changes.'],
    ].map(([id, phase, title, note]) => ({ id, phase, title, note })).concat(data.custom);

    layout(panel, 'Wedding timeline', 'Planning checklist', `
      ${filters('Filter by phase', ['All phases', ...phases], phase)}
      <div class="plan-main" data-phases></div>`, `
      <div class="plan-card" aria-live="polite" data-progress></div>
      <div class="plan-card" data-readiness>
        <h3>Guest list readiness</h3>
        ${line('Guests listed', state.people.length)}
        ${line('Seated', state.people.filter(g => directory.seat(g, venue().id)).length)}
        ${line('RSVPs confirmed · attending', attending().length)}
        ${line('Dietary notes logged', state.people.filter(g => dietary(g)).length)}
        ${line('Mailing addresses collected', state.people.filter(g => g.address?.trim()).length)}
        <p class="plan-note">Seating reflects ${venue().name}. Collect mailing addresses for invitations and thank-you cards.</p>
      </div>
      <form class="plan-card plan-form">
        <h3>Add a task</h3>
        <label>Task<input name="task" placeholder="Send invitations" required maxlength="160"></label>
        <label>Phase<select name="phase">${choices(phases.map((name, i) => [i, name]), Math.max(0, phase - 1))}</select></label>
        <button class="primary">${icon('plus')} Add task</button>
      </form>`);

    function progress() {
      const done = tasks.filter(t => data.done[t.id]).length;
      panel.querySelector('[data-progress]').innerHTML = `
        <h3>Your progress</h3>
        ${line(`${done} of ${tasks.length} complete`, Math.round(100 * done / tasks.length) + '%')}
        <progress value="${done}" max="${tasks.length}" aria-label="Tasks complete"></progress>
        <p class="plan-note">Final balance due 30 days before your wedding · ${month(-1)}</p>`;
    }

    function showTasks() {
      panel.querySelector('[data-phases]').innerHTML = phases.map((name, i) => {
        if (phase && phase !== i + 1) return '';
        const rows = tasks.filter(t => t.phase === i).map(task => {
          const check = option(`type="checkbox" data-task="${task.id}"`, data.done[task.id], escapeHTML(task.title), task.note);
          return task.note ? check :
            `<div class="plan-line">${check}${removeButton(`data-task-remove="${task.id}"`, task.title)}</div>`;
        });
        return `<div class="plan-card"><p class="kicker">${dates[i]}</p><h3>${name}</h3>${rows.join('')}</div>`;
      }).join('');
    }
    progress();
    showTasks();
    const form = panel.querySelector('form');
    form.onsubmit = event => {
      event.preventDefault();
      const title = form.elements.task.value.trim();
      if (!title) return form.elements.task.focus();
      const index = Number(form.elements.phase.value);
      data.custom.push({ id: `task-${Date.now()}`, phase: index, title });
      if (phase) phase = index + 1;
      save();
      checklist();
      panel.querySelector('[name=task]').focus({ preventScroll: true });
      toast('Task added');
    };
    panel.onchange = ({ target }) => {
      if (target.dataset.task) {
        data.done[target.dataset.task] = target.checked;
        save();
        progress();
      }
    };
    panel.onclick = ({ target }) => {
      const button = target.closest('button');
      if (!button) return;
      const { filter, taskRemove } = button.dataset;
      if (filter !== undefined) {
        phase = Number(filter);
        form.elements.phase.value = Math.max(0, phase - 1);
        panel.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === button));
        showTasks();
      } else if (taskRemove) {
        data.custom = data.custom.filter(t => t.id !== taskRemove);
        delete data.done[taskRemove];
        save();
        checklist();
      }
    };
  }


  // Calculate venue fees in cents. The deposit applies to the venue bill only.
  function estimate() {
    const [, name, included, base, days] = packages.find(([id]) => data.packageId === id);
    const extras = Math.max(0, paying() - included);
    const rate = data.packageId === 'love' ? 125 : 100;
    const saturday = data.day === 'saturday' ? 500 : 0;
    const prime = data.prime ? 500 : 0;
    const menuCost = upgrades() * paying();
    const subtotal = base + extras * rate + saturday + prime + menuCost;
    const serviceCents = subtotal * 7;
    const balanceCents = (subtotal - data.deposit) * 100 + serviceCents;
    const cardCents = data.card ? Math.round(balanceCents * 0.03) : 0;
    const vendorCents = data.vendors.reduce((sum, item) => sum + Math.round(item.amount * 100), 0);
    const totalCents = balanceCents + data.deposit * 100 + cardCents + vendorCents;

    const room = venue();
    const weekend = data.day !== 'weekday';
    const minimum = weekend ? room.minWeekend : room.min;
    const warnings = [];
    if (state.guests > room.max) warnings.push(`${room.name} holds up to ${room.max} guests.`);
    if (state.guests < minimum) warnings.push(`${room.name} has a ${minimum}-guest minimum for this day.`);
    if ((days === 'Sun–Thu' && weekend) || (days === 'Fri–Sat' && !weekend)) {
      warnings.push(`This package price applies ${days} only. Change the day or package.`);
    }
    return `
      <h3>Estimated total</h3>
      <p class="plan-total">${money(totalCents / 100)}</p>
      <p class="plan-note">${room.name} · ${paying()} paying guests</p>
      ${warnings.map(text => `<p class="plan-warning">${text}</p>`).join('')}
      ${line(name, money(base))}
      ${line(`${extras} extra × $${rate}`, money(extras * rate))}
      ${saturday ? line('Saturday', money(saturday)) : ''}
      ${prime ? line('Prime date / holiday', money(prime)) : ''}
      ${line('Food upgrades', money(menuCost))}
      ${line('Service fee · 7%', money(serviceCents / 100))}
      ${data.card ? line('Card fee · 3%', money(cardCents / 100)) : ''}
      ${line('Outside vendors', money(vendorCents / 100))}
      <h4>Venue payments</h4>
      ${line('Deposit', money(data.deposit))}
      ${line(`Balance · ${month(-1)}`, money((balanceCents + cardCents) / 100))}
      <p class="plan-note">The 7% fee applies to venue charges. The card fee applies to the remaining venue balance after the deposit. Pay vendors separately.</p>`;
  }

  function numberField(label, name, value, min, max) {
    return `<label>${label}<input type="number" name="${name}" min="${min}" max="${max}" value="${value}"></label>`;
  }

  function bounded(input) {
    return Math.max(Number(input.min), Math.min(Number(input.max), Math.round(input.valueAsNumber || 0)));
  }

  function budget() {
    const panel = document.getElementById('budget');
    const confirmed = attending();
    const children = confirmed.filter(g => g.child).length;
    const issue = !confirmed.length ? 'Mark guests as attending before syncing.'
      : confirmed.length > 280 ? 'This estimate supports up to 280 guests. Check your RSVPs before syncing.' : '';
    data.children = Math.min(data.children, state.guests);
    layout(panel, '2026 all-inclusive packages', 'Wedding budget', `
      <div class="plan-card plan-form" data-rsvps>
        <h3>Guest list</h3>
        ${line('Attending adults', confirmed.length - children)}
        ${line('Attending children ≤4 · Free', children)}
        <p class="plan-note">Syncing uses confirmed attendance only and keeps your chosen package.</p>
        ${issue ? `<p class="plan-warning">${issue}</p>` : ''}
        <button class="primary" data-sync-guests ${issue ? 'disabled' : ''}>Sync from Guest List</button>
      </div>
      <div class="plan-card plan-form">
        <h3>Celebration details</h3>
        <label>Guests · <output data-count>${state.guests}</output> · Target 80–100
          <input name="guests" type="range" min="1" max="280" value="${state.guests}">
        </label>
        ${numberField('Children age 4 and under · Free', 'children', data.children, 0, state.guests)}
        <label>Day of the week<select name="day">${choices([
          ['weekday', 'Sunday–Thursday'], ['friday', 'Friday'], ['saturday', 'Saturday (+$500)'],
        ], data.day)}</select></label>
        ${option('type="checkbox" name="prime"', data.prime, 'Prime date or holiday', '', '<b>+$500</b>')}
      </div>
      <div class="plan-card">
        <h3>Choose a package</h3>
        <p class="plan-note">Rates effective January 1, 2026. Confirm pricing and availability for ${month(0)} with Sunset Gardens.</p>
        ${packages.map(([id, name, guests, price, days]) => option(
          `type="radio" name="packageId" value="${id}"`, id === data.packageId, name,
          `Up to ${guests} guests${days ? ' · ' + days : ''} · $${id === 'love' ? 125 : 100} per extra guest`,
          `<b>${money(price)}</b>`)).join('')}
      </div>
      <div class="plan-card plan-form">
        <h3>Payment details</h3>
        ${numberField('Non-refundable deposit ($2,000–$3,000)', 'deposit', data.deposit, 2000, 3000)}
        ${option('type="checkbox" name="card"', data.card, 'Pay balance by credit card', '3% on venue payments after the deposit')}
      </div>
      <div class="plan-card plan-form">
        <h3>Outside vendors</h3>
        <div data-vendors></div>
        <button data-add-vendor>${icon('plus')} Add vendor</button>
      </div>`, `
      <div class="plan-card" data-estimate aria-live="polite"></div>
      <div class="plan-card">
        <h3>Food upgrades</h3>
        <p class="plan-note">Your selections on the Food tab add ${money(upgrades())} per paying guest. Ask the venue to confirm optional add-ons and market prices.</p>
      </div>`);

    function vendors() {
      panel.querySelector('[data-vendors]').innerHTML = data.vendors.map(({ name, amount }, i) => `
        <div class="plan-vendor" data-row="${i}">
          <input name="name" aria-label="Vendor ${i + 1}" placeholder="Vendor" maxlength="80" value="${escapeHTML(name)}">
          <input name="amount" aria-label="Vendor ${i + 1} cost in dollars" type="number" min="0" max="1000000" step="0.01" value="${amount}">
          ${removeButton('data-remove-vendor', `vendor ${i + 1}`)}
        </div>`).join('');
    }
    const refresh = () => { panel.querySelector('[data-estimate]').innerHTML = estimate(); };
    function setCount(count, free) {
      data.children = Math.min(count, free);
      const field = panel.querySelector('[name=children]');
      field.max = count;
      field.value = data.children;
      panel.querySelector('[name=guests]').value = count;
      panel.querySelector('[data-plan-guests]').textContent = count;
      panel.querySelector('[data-count]').textContent = count;
      updateGuests(count);
      refresh();
    }
    vendors();
    refresh();
    panel.oninput = ({ target }) => {
      const row = target.closest('[data-row]');
      if (row) {
        const vendor = data.vendors[row.dataset.row];
        if (target.name === 'name') vendor.name = target.value;
        else vendor.amount = Math.round(Math.max(0, Math.min(1e6, target.valueAsNumber || 0)) * 100) / 100;
      } else if (target.name === 'guests') {
        return setCount(target.valueAsNumber, data.children);
      } else if (target.type === 'number') {
        data[target.name] = bounded(target);
      } else {
        data[target.name] = target.type === 'checkbox' ? target.checked : target.value;
      }
      save();
      refresh();
    };
    panel.onchange = ({ target }) => {
      if (target.type !== 'number') return;
      const row = target.closest('[data-row]');
      target.value = row ? data.vendors[row.dataset.row].amount : data[target.name];
    };
    panel.onclick = ({ target }) => {
      if (target.closest('[data-sync-guests]') && !issue) {
        setCount(confirmed.length, children);
        toast('Estimate updated from confirmed RSVPs');
        return;
      }
      if (target.closest('[data-add-vendor]')) {
        data.vendors.push({ name: '', amount: 0 });
        vendors();
        panel.querySelector('[data-row]:last-child input').focus();
      } else if (target.closest('[data-remove-vendor]')) {
        data.vendors.splice(Number(target.closest('[data-row]').dataset.row), 1);
        vendors();
        refresh();
      } else return;
      save();
    };
  }


  function guestMeals() {
    const totals = new Map();
    for (const guest of state.people) {
      const meal = guest.meal?.trim() || '';
      if (!totals.has(meal)) totals.set(meal, { listed: 0, attending: 0 });
      const count = totals.get(meal);
      count.listed++;
      if (guest.rsvp === 'Attending') count.attending++;
    }
    const notes = state.people.filter(g => dietary(g)).sort((a, b) =>
      (b.rsvp === 'Attending') - (a.rsvp === 'Attending') || a.name.localeCompare(b.name));
    return `<div class="plan-card" data-guest-meals>
      <h3>Guest Meal &amp; Allergy Summary</h3>
      <p class="plan-note">${escapeHTML(state.groom)} &amp; ${escapeHTML(state.bride)} · Sunset Gardens · ${venue().name} · ${month(0)}</p>
      <p>${state.people.length} listed · ${attending().length} attending · ${notes.length} with dietary notes</p>
      <div class="meal-rollup">
        ${totals.size ? `<table aria-label="Guest entrée totals">
          <thead><tr><th scope="col">Entrée</th><th scope="col">Listed</th><th scope="col">Attending</th></tr></thead>
          <tbody>${[...totals].map(([meal, count]) => `<tr>
            <td>${escapeHTML(meal || 'No selection')}</td><td>${count.listed}</td><td>${count.attending}</td>
          </tr>`).join('')}</tbody>
        </table>` : '<p class="plan-note">Choose entrées in Guests to see meal totals here.</p>'}
        <h4>Allergies &amp; dietary notes</h4>
        ${notes.map(g => `<div class="meal-guest">
          <strong>${escapeHTML(g.name)}</strong> · ${escapeHTML(g.rsvp)}
          <div>${escapeHTML(directory.label(g, venue().id) || 'Unseated')} · ${escapeHTML(g.meal || 'No entrée selected')}</div>
          <div>${escapeHTML(dietary(g))}</div>
        </div>`).join('') || '<p class="plan-note">No dietary notes recorded.</p>'}
      </div>
      <button class="primary" data-print-meals>${icon('print')} Print guest summary</button>
    </div>`;
  }

  let category = 0;
  function reception() {
    const panel = document.getElementById('food');
    layout(panel, 'March 2026 reception menu', 'Food', `
      ${guestMeals()}
      <div class="plan-card plan-form">
        <h3>Dinner service</h3>
        <label>Style<select name="service">${choices(styles, data.service)}</select></label>
        <p class="plan-note">All dinners include artisan rolls with butter and fresh-brewed coffee. Request plated, custom or full vegan menus in advance. Prices may vary with availability.</p>
      </div>
      ${filters('Menu category', categories, category)}
      <div class="plan-card" data-dishes></div>
      <div class="plan-card plan-form">
        <h3>Additional dishes</h3>
        <p class="plan-note">Confirm how many selections exceed your package allowance. Enter the extras here to include them in your budget.</p>
        ${numberField('Extra entrées · $5 per guest each', 'extraEntrees', data.extraEntrees, 0, menu.length)}
        ${numberField('Extra appetizers, sides or salads · $4 per guest each', 'extraSides', data.extraSides, 0, menu.length)}
      </div>`, `
      <div class="plan-card" aria-live="polite" data-menu-summary></div>
      <div class="plan-card">
        <h3>Allergy guidance</h3>
        <p>All dishes share a kitchen and may come into contact with allergens. Tell Sunset Gardens about allergies and confirm dietary accommodations before ordering.</p>
      </div>`);

    function showDishes() {
      const name = categories[category];
      panel.querySelector('[data-dishes]').innerHTML = `<h3>${name}</h3>
        ${dishes[name].map(([title, note, price]) => option(
          `type="checkbox" name="dish" value="${escapeHTML(title)}"`,
          data.picks.includes(title), title, note, price ? `<b>+$${price}/guest</b>` : '',
        )).join('')}`;
    }

    function summary() {
      const picks = selectedDishes();
      const dinner = picks.filter(item => !dishes['Late Night Snacks'].includes(item));
      const allowance = { five: 5, seven: 7 }[data.service];
      const count = allowance ? `${dinner.length} of ${allowance} buffet items` : `${dinner.length} dinner items`;
      panel.querySelector('[data-menu-summary]').innerHTML = `
        <h3>Our menu</h3>
        <p class="plan-note">${count} · ${picks.length - dinner.length} late night</p>
        ${picks.length ? `<ul class="plan-picks">${picks.map(([title], i) => `
          <li class="plan-line"><span>${title}</span>${removeButton(`data-delete="${i}"`, title)}</li>`).join('')}</ul>`
          : '<p>Select dishes to build your menu.</p>'}
        ${allowance && dinner.length > allowance ? '<p class="plan-warning">Over the buffet count. Review additional dishes below.</p>' : ''}
        ${line(`Upgrades · ${money(upgrades())} × ${paying()}`, money(upgrades() * paying()))}
        <p class="plan-note">Your budget includes service upgrades, fixed dish charges, snacks and entered extras. Confirm optional ingredients and market rates separately.</p>`;
    }
    showDishes();
    summary();
    panel.onclick = ({ target }) => {
      const button = target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-print-meals')) {
        document.body.classList.add('print-meals');
        window.addEventListener('afterprint', () => document.body.classList.remove('print-meals'), { once: true });
        window.print();
        return;
      }
      if (button.hasAttribute('data-filter')) {
        category = Number(button.dataset.filter);
        panel.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === button));
      } else if (button.hasAttribute('data-delete')) {
        const [name] = selectedDishes()[button.dataset.delete];
        data.picks = data.picks.filter(dish => dish !== name);
        save();
        summary();
      }
      showDishes();
    };
    panel.oninput = ({ target }) => {
      if (target.name === 'dish') {
        if (target.checked) data.picks.push(target.value);
        else data.picks = data.picks.filter(dish => dish !== target.value);
      } else if (target.name === 'service') data.service = target.value;
      else data[target.name] = bounded(target);
      save();
      summary();
    };
    panel.onchange = ({ target }) => {
      if (target.type === 'number') target.value = data[target.name];
    };
  }

  return {
    entrees,
    render(tab) {
      if (tab === 'checklist') checklist();
      if (tab === 'budget') budget();
      if (tab === 'food') reception();
      if (tab === 'beverage') renderBeverage({
        state, save, toast, icon, escapeHTML, venue: venue().name, month: month(0),
      });
    },
  };
}
