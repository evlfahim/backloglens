import { mergeQueue } from '@backloglens/core/src/merge';
import { rankQueue } from '@backloglens/core/src/rank';
import { snoozeItem, unsnoozeItem, activeQueue } from '@backloglens/core/src/snooze';
import type { BacklogItem, ItemSource, Urgency } from '@backloglens/core/src/types';

const STORAGE_KEY = 'backloglens.items.v1';

function load(): BacklogItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function save(items: BacklogItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

let items: BacklogItem[] = load();
let selectedIndex = 0;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function todayISO(): string { return new Date().toISOString().slice(0, 10); }
function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function filtered(): BacklogItem[] {
  const source = ($('f-source') as HTMLSelectElement).value as ItemSource | '';
  const tag = ($('f-tag') as HTMLInputElement).value.trim().toLowerCase();
  const dueBefore = ($('f-due-before') as HTMLInputElement).value;
  const dueAfter = ($('f-due-after') as HTMLInputElement).value;
  const showSnoozed = ($('f-snoozed') as HTMLInputElement).checked;
  let out = mergeQueue(items).items;
  if (!showSnoozed) out = activeQueue(out);
  if (source) out = out.filter(i => i.source === source);
  if (tag) out = out.filter(i => i.tags.includes(tag));
  if (dueBefore) out = out.filter(i => i.dueDate && i.dueDate.slice(0, 10) <= dueBefore);
  if (dueAfter) out = out.filter(i => i.dueDate && i.dueDate.slice(0, 10) >= dueAfter);
  return out;
}

function render() {
  const list = filtered();
  const ranked = rankQueue(list);
  const active = ranked.filter(r => r.item.status !== 'snoozed');
  const top = active[0] ?? ranked[0];

  const next = $('next-action');
  if (top) {
    next.innerHTML = `
      <p class="next-title">${escapeHtml(top.item.title)}</p>
      <p class="next-reason">Why first: ${escapeHtml(top.reason)}</p>
      <p class="next-reason">Next step: ${escapeHtml(top.item.context || 'Do the work — ' + top.item.title)}</p>`;
  } else {
    next.innerHTML = `<p class="next-empty">Queue is empty — add an item to get started.</p>`;
  }

  const ol = $('queue');
  ol.innerHTML = '';
  if (ranked.length === 0) {
    ol.innerHTML = `<li class="empty">No items match the current filters.</li>`;
    return;
  }
  selectedIndex = Math.min(selectedIndex, ranked.length - 1);
  ranked.forEach((r, idx) => {
    const i = r.item;
    const li = document.createElement('li');
    if (i.status === 'snoozed') li.classList.add('snoozed');
    if (idx === selectedIndex) li.classList.add('selected');
    li.tabIndex = 0;
    li.dataset.id = i.id;
    const due = i.dueDate ? i.dueDate.slice(0, 10) : null;
    const snoozeLabel = i.status === 'snoozed' && i.snoozedUntil ? ` until ${i.snoozedUntil.slice(0, 10)}` : '';
    li.innerHTML = `
      <div class="row-top">
        <span class="row-title">${escapeHtml(i.title)}</span>
        <span class="row-score">${r.score.toFixed(1)}</span>
      </div>
      <div class="row-reason">${escapeHtml(r.reason)}</div>
      <div class="row-meta">
        <span class="badge source">${escapeHtml(i.source)}</span>
        <span class="badge">${escapeHtml(i.urgency)}</span>
        ${due ? `<span class="badge">due ${escapeHtml(due)}</span>` : ''}
        ${i.status === 'snoozed' ? `<span class="badge">snoozed${escapeHtml(snoozeLabel)}</span>` : ''}
        ${i.tags.map(t => `<span class="badge">#${escapeHtml(t)}</span>`).join('')}
      </div>
      <div class="row-actions">
        ${i.status === 'snoozed'
          ? `<button data-act="unsnooze">Unsnooze</button>`
          : `<button data-act="snooze">Snooze</button>`}
        <button data-act="done">Done</button>
      </div>`;
    li.addEventListener('click', () => { selectedIndex = idx; render(); });
    li.querySelector('[data-act="snooze"]')?.addEventListener('click', (e) => { e.stopPropagation(); snooze(i.id); });
    li.querySelector('[data-act="unsnooze"]')?.addEventListener('click', (e) => { e.stopPropagation(); unsnooze(i.id); });
    li.querySelector('[data-act="done"]')?.addEventListener('click', (e) => { e.stopPropagation(); markDone(i.id); });
    ol.appendChild(li);
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

function snooze(id: string) {
  const until = window.prompt('Snooze until (YYYY-MM-DD):', addDays(todayISO(), 1));
  if (!until) return;
  const reason = window.prompt('Reason (optional):') || undefined;
  try {
    items = items.map(i => i.id === id ? snoozeItem(i, until, reason) : i);
    save(items); render();
  } catch (e) { window.alert((e as Error).message); }
}
function unsnooze(id: string) {
  items = items.map(i => i.id === id ? unsnoozeItem(i) : i);
  save(items); render();
}
function markDone(id: string) {
  items = items.map(i => i.id === id ? { ...i, status: 'done' as const, updatedAt: new Date().toISOString() } : i);
  save(items); render();
}

// filters
for (const id of ['f-source', 'f-tag', 'f-due-before', 'f-due-after', 'f-snoozed']) {
  $(id).addEventListener('input', () => { selectedIndex = 0; render(); });
  $(id).addEventListener('change', () => { selectedIndex = 0; render(); });
}

// add form
$('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = ($('a-title') as HTMLInputElement).value.trim();
  if (!title) return;
  const now = new Date().toISOString();
  const item: BacklogItem = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source: ($('a-source') as HTMLSelectElement).value as ItemSource,
    status: 'open',
    urgency: ($('a-urgency') as HTMLSelectElement).value as Urgency,
    dueDate: ($('a-due') as HTMLInputElement).value || undefined,
    tags: ($('a-tags') as HTMLInputElement).value.split(',').map(t => t.trim().toLowerCase()).filter(Boolean),
    createdAt: now, updatedAt: now,
  };
  items.push(item);
  save(items);
  ($('add-form') as HTMLFormElement).reset();
  render();
});

// export / import
$('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(mergeQueue(items), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'backloglens-export.json'; a.click();
  URL.revokeObjectURL(url);
});
$('import-input').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const arr = Array.isArray(parsed) ? parsed : parsed.items;
    if (!Array.isArray(arr)) throw new Error('not a JSON array');
    items = mergeQueue([...items, ...arr]).items;
    save(items); render();
  } catch (err) { window.alert('Import failed: ' + (err as Error).message); }
  (e.target as HTMLInputElement).value = '';
});

// keyboard-first: j/k navigate, s snooze, u unsnooze, d done, / focus tag filter
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  const list = filtered();
  if (e.key === '/') { e.preventDefault(); ($('f-tag') as HTMLInputElement).focus(); return; }
  if (e.key === 'j' || e.key === 'ArrowDown') { selectedIndex = Math.min(selectedIndex + 1, list.length - 1); render(); }
  else if (e.key === 'k' || e.key === 'ArrowUp') { selectedIndex = Math.max(selectedIndex - 1, 0); render(); }
  else if (e.key === 's' && list[selectedIndex]) snooze(list[selectedIndex].id);
  else if (e.key === 'u' && list[selectedIndex]) unsnooze(list[selectedIndex].id);
  else if (e.key === 'd' && list[selectedIndex]) markDone(list[selectedIndex].id);
});

render();
