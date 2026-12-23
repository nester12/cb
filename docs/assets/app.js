import { compare, CATEGORIES } from './fees.js';
const form = document.querySelector('#calc');
const out = document.querySelector('#results');
const headline = document.querySelector('#headline');
const focus = document.body.dataset.focus || '';
const gbp = (n) => (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

for (const [id, [label]] of Object.entries(CATEGORIES)) form.category.add(new Option(label, id));

// Restore a shared calculation from the address (#amount=25&trade=1...)
for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
  const f = form.elements[k];
  if (!f) continue;
  if (f.type === 'checkbox') f.checked = v === '1';
  else if (f.type === 'number') { if (Number.isFinite(+v)) f.value = v; }
  else if (f instanceof RadioNodeList || [...(f.options || [])].some((o) => o.value === v)) f.value = v;
}

const num = (f) => Math.min(100000, Math.max(0, Number(f.value) || 0));
function read() {
  const f = form.elements;
  return {
    mode: f.mode.value, amount: num(f.amount), postage: num(f.postage), cost: num(f.cost),
    buyerPaysPostage: f.payer.value === 'buyer', trade: f.seller.value === 'trade',
    ads: f.ads.checked, category: f.category.value,
  };
}
const line = (label, value) => { const r = el('div', 'line'); r.append(el('span', '', label), el('span', '', value)); return r; };

function render() {
  const input = read();
  document.querySelector('#amount-label').textContent = input.mode === 'total' ? 'Most a buyer would pay, including postage' : 'Your asking price';
  document.querySelector('#category-field').hidden = !input.trade;
  const open = new Set([...out.querySelectorAll('details[open]')].map((d) => d.dataset.id));
  const first = !out.children.length;
  const rows = compare(input);
  out.replaceChildren();
  if (!input.amount) { headline.textContent = 'Enter an amount to compare.'; return; }

  const ok = rows.filter((r) => r.possible);
  const best = ok[0];
  if (!best) headline.textContent = 'Postage and buyer fees use up that whole amount.';
  else if (best.keep <= 0) headline.textContent = 'You would not make money on any of these.';
  else {
    const ties = ok.filter((r) => r.keep === best.keep).map((r) => r.name);
    // Vinted only publishes a fee range, so don't name a winner inside that margin.
    const v = ok.find((r) => r.id === 'vinted');
    const rival = ok.find((r) => r.id !== 'vinted');
    const gap = v && rival ? v.keep - rival.keep : NaN;
    const close = input.mode === 'total' && (gap < 0 ? -gap < v.price * 0.02 + 0.4 : gap < v.price * 0.03 + 0.1);
    headline.textContent = close
      ? `Vinted and ${rival.name} are too close to call: about ${gbp(best.keep)}`
      : `You keep the most on ${ties.join(' and ')}: ${gbp(best.keep)}`;
  }

  const max = Math.max(1, ...ok.map((r) => r.keep));
  rows.forEach((r, i) => {
    const d = el('details', 'row' + (r.possible && r.keep === best?.keep && r.keep > 0 ? ' best' : ''));
    d.dataset.id = r.id;
    d.open = open.has(r.id) || (first && (focus ? r.id === focus : i === 0));
    const s = el('summary');
    s.append(el('span', 'name', r.name), el('span', 'keep', r.possible ? gbp(r.keep) : 'Not possible'));
    const bar = el('span', 'bar'), fill = el('i');
    fill.style.width = r.possible ? Math.max(0, (r.keep / max) * 100) + '%' : '0';
    bar.append(fill); s.append(bar); d.append(s);
    const b = el('div', 'receipt');
    if (r.possible) {
      b.append(line(input.mode === 'total' ? 'List it at' : 'Asking price', gbp(r.price)));
      for (const [label, v] of r.fees) b.append(line(label, '−' + gbp(v)));
      if (!r.fees.length) b.append(line('Selling fees', gbp(0)));
      if (r.postageCost) b.append(line('Postage you pay', '−' + gbp(r.postageCost)));
      if (input.cost) b.append(line('Item and packaging cost', '−' + gbp(input.cost)));
      const t = line('You keep', gbp(r.keep)); t.classList.add('total'); b.append(t);
      b.append(el('p', 'small', `Buyer pays ${gbp(r.buyerTotal)} in total` + (r.buyerFee ? `, including a ${gbp(r.buyerFee)} platform fee${r.buyerNote ? ` (${r.buyerNote})` : ''}.` : '.')));
      b.append(el('p', 'small', r.note));
    } else b.append(el('p', 'small', 'Postage and the buyer fee come to more than this buyer would pay.'));
    d.append(b); out.append(d);
  });
}
form.addEventListener('input', render);
form.addEventListener('submit', (e) => e.preventDefault());
document.querySelector('#share').addEventListener('click', async (e) => {
  const f = form.elements;
  const q = new URLSearchParams({ mode: f.mode.value, amount: f.amount.value, postage: f.postage.value, payer: f.payer.value, cost: f.cost.value, seller: f.seller.value, category: f.category.value, ads: f.ads.checked ? '1' : '0' });
  history.replaceState(null, '', '#' + q);
  try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Link copied'; }
  catch { e.target.textContent = 'Link is in the address bar'; }
  setTimeout(() => { e.target.textContent = 'Copy link to this result'; }, 2500);
});
render();
