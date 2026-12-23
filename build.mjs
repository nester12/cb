import { writeFileSync, rmSync } from 'node:fs';
import cfg from './site.config.mjs';
import { PLATFORMS, CHECKED, calculate, compare } from './docs/assets/fees.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gbp = (n) => (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2);
const base = { mode: 'price', amount: 20, postage: 0, buyerPaysPostage: true, cost: 0, trade: false, ads: false, category: 'clothes' };
const NAV = [['index.html', 'Compare all'], ['etsy-fee-calculator-uk.html', 'Etsy fees'], ['ebay-fee-calculator-uk.html', 'eBay fees'], ['depop-fee-calculator-uk.html', 'Depop fees'], ['vinted-fee-calculator-uk.html', 'Vinted fees']];

const table = (head, rows) => `<div class="table"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const feeTable = (id, trade = false) => table(['Asking price', 'Fees', 'You keep', 'Buyer pays'], [5, 10, 20, 50, 100].map((amount) => {
  const r = calculate(id, { ...base, amount, trade });
  return [gbp(amount), gbp(r.feeTotal), gbp(r.keep), gbp(r.buyerTotal)];
}));
const src = (id) => `<p class="small">Rates checked ${CHECKED}. <a href="${esc(PLATFORMS[id].source)}">${PLATFORMS[id].name}’s own fee page</a></p>`;

const sameTotal = compare({ ...base, mode: 'total', amount: 25, postage: 3 });
const pages = [
  { file: 'index.html', focus: '', mode: 'total', title: 'Etsy, eBay, Vinted or Depop: where do you keep the most? (UK)', h1: 'Where will you keep the most money?',
    desc: 'Free UK calculator comparing what you keep on Etsy, eBay, Vinted and Depop, including the fees buyers pay.',
    lede: 'Compare Vinted, eBay, Depop and Etsy for one item, with UK fees and the extra charges your buyer sees.',
    body: `<h2>“Free to sell” still costs something</h2><p>Vinted, eBay and Depop add a fee to what the buyer pays. If someone will only spend £25, that fee comes out of the price you can ask. That is why this calculator starts from the buyer’s total.</p>
<p>For a buyer with £25 to spend, including £3 postage, on something you own:</p>
${table(['Platform', 'List it at', 'You keep'], sameTotal.map((r) => [r.name, gbp(r.price), gbp(r.keep)]))}
<p class="small">Vinted’s buyer fee is an estimate, because it publishes a range. Depop’s is its stated maximum.</p>
<h2>Fees aren’t the only thing that matters</h2><p>The cheapest platform is no use if your buyers aren’t there. Everyday clothes suit Vinted and Depop, handmade and vintage goods suit Etsy, and eBay covers almost everything else.</p>` },
  { file: NAV[1][0], focus: 'etsy', mode: 'price', title: 'Etsy fee calculator UK: what you keep after VAT', h1: 'Etsy fee calculator for UK sellers',
    desc: 'Work out UK Etsy fees including the 6.5% transaction fee, processing, the 0.48% regulatory fee and VAT.',
    lede: 'Includes the 0.48% regulatory fee in force since June 2026, and the VAT many calculators leave out.',
    body: `<h2>What Etsy charges in the UK</h2><ul><li>Listing: $0.20 per item, about 16p</li><li>Transaction: 6.5% of the price plus postage</li><li>Payment processing: 4% plus 20p</li><li>Regulatory operating fee: 0.48%</li><li>Offsite Ads: 15% if an Etsy ad led to the sale, or 12% for shops with $10,000 of sales in a year</li></ul><p>Etsy adds 20% VAT to these fees if you haven’t given it a VAT number.</p><h2>Etsy fees at common prices</h2>${feeTable('etsy')}<p>The fixed charges hit cheap items hardest. Selling several small things as one bundle spreads them out.</p>${src('etsy')}` },
  { file: NAV[2][0], focus: 'ebay', mode: 'price', title: 'eBay fee calculator UK: private and business sellers', h1: 'eBay fee calculator for UK sellers',
    desc: 'UK eBay fees for private and business sellers, including the Buyer Protection fee, per-order fee and VAT.',
    lede: 'Private sellers pay nothing, but buyers do. Business sellers pay by category. This covers both.',
    body: `<h2>Selling your own things</h2><p>Private UK sellers pay no selling fee, except on vehicles. The buyer pays 10p, plus 7% of the first £20, 4% from £20 to £300 and 2% from £300 to £4,000.</p>${feeTable('ebay')}<h2>Selling as a business</h2><p>If you make things to sell, or buy them to resell, you need a business account. This is the cost in Clothes &amp; shoes, including VAT on the fees:</p>${feeTable('ebay', true)}${src('ebay')}` },
  { file: NAV[3][0], focus: 'depop', mode: 'price', title: 'Depop fee calculator UK: processing and Boost fees', h1: 'Depop fee calculator for UK sellers',
    desc: 'Work out UK Depop payment processing and Boost fees, and what your buyer pays on top.',
    lede: 'Depop has no selling fee in the UK, but payment processing still comes out of every sale.',
    body: `<h2>What Depop charges in the UK</h2><ul><li>Selling fee: none</li><li>Payment processing: 2.9% plus 30p, on price plus postage</li><li>Boost: 12%, only if you boost the listing and it leads to the sale</li></ul><p>Buyers also pay a marketplace fee of up to 5% plus up to £1. The table uses the maximum.</p><h2>Depop fees at common prices</h2>${feeTable('depop')}${src('depop')}` },
  { file: NAV[4][0], focus: 'vinted', mode: 'price', title: 'Vinted fee calculator UK: what sellers and buyers pay', h1: 'Vinted fee calculator for UK sellers',
    desc: 'Vinted is free for UK sellers. See what the buyer pays on top and how it affects your price.',
    lede: 'You keep your full asking price. The catch is the fee your buyer sees at checkout.',
    body: `<h2>What Vinted charges in the UK</h2><p>Sellers pay nothing to list or sell. Buyers usually pay 3% to 8% plus 30p to 80p, and postage. Vinted doesn’t publish an exact formula, so the table assumes 5% plus 70p.</p>${feeTable('vinted')}<p>On a £5 item, that fee is a big share of the total. Bundles can make cheap items better value for buyers.</p>${src('vinted')}` },
];

const seg = (name, opts, on) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const money = (name, label, val, cls = '', id = '') => `<div class="field"><label class="lab" for="f-${name}"${id ? ` id="${id}"` : ''}>${label}</label><div class="money ${cls}"><span aria-hidden="true">£</span><input id="f-${name}" name="${name}" type="number" inputmode="decimal" min="0" max="100000" step="0.01" value="${val}"></div></div>`;
const tool = (p) => `<div class="tool"><form id="calc" autocomplete="off">
<fieldset><legend>Start from</legend>${seg('mode', [['total', 'What a buyer will spend'], ['price', 'My asking price']], p.mode)}</fieldset>
${money('amount', 'Amount', 25, 'big', 'amount-label')}
<fieldset><legend>What are you selling?</legend>${seg('seller', [['own', 'Things I own'], ['trade', 'Things I make or resell']], 'own')}</fieldset>
<div class="field" id="category-field" hidden><label class="lab" for="f-cat">eBay category</label><select id="f-cat" name="category"></select></div>
<div class="two">${money('postage', 'Postage', 3)}${money('cost', 'Item and packaging', 0)}</div>
<fieldset><legend>Who pays postage?</legend>${seg('payer', [['buyer', 'Buyer'], ['me', 'Me']], 'buyer')}</fieldset>
<label class="check"><input type="checkbox" name="ads"><span>The sale came from a paid ad (Etsy Offsite Ads or Depop Boost)</span></label>
</form><section class="out" aria-label="Results"><p id="headline" aria-live="polite">Loading the calculator…</p><noscript>This calculator needs JavaScript. The fee tables below work without it.</noscript><div id="results"></div><button type="button" id="share">Copy link to this result</button></section></div>`;

const offers = cfg.offers.length ? `<aside class="offers" aria-label="Affiliate links"><p class="small">Ad: we may earn commission if you buy through these links. They don’t affect the results.</p>${cfg.offers.map((o) => `<p><a href="${esc(o.url)}" rel="sponsored nofollow noopener">${esc(o.title)}</a><br>${esc(o.text)}</p>`).join('')}</aside>` : '';

for (const p of pages) {
  const url = cfg.baseUrl && `${cfg.baseUrl}/${p.file === 'index.html' ? '' : p.file}`;
  writeFileSync(`docs/${p.file}`, `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}">
${url ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">\n` : ''}<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230b6b48'/%3E%3Cpath d='M8 21h16M8 15h11M8 9h6' stroke='%23ffd84d' stroke-width='3'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/style.css"><script type="module" src="assets/app.js"></script></head>
<body data-focus="${p.focus}"><header><div class="wrap"><strong><a href="index.html">${esc(cfg.name)}</a></strong><nav aria-label="Calculators">${NAV.map(([f, l]) => `<a href="${f}"${f === p.file ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav></div></header>
<main class="wrap"><h1>${p.h1}</h1><p class="lede">${p.lede}</p>${tool(p)}${offers}<article>${p.body}</article></main>
<footer><div class="wrap"><p>Rates checked ${CHECKED}. These are estimates for UK sales in pounds by sellers who aren’t VAT registered, before any income tax. Check the platform before you list.</p><p>Independent site, not connected to Etsy, eBay, Vinted or Depop. It doesn’t set cookies or save what you type.</p></div></footer></body></html>
`);
}
if (cfg.baseUrl) {
  writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${esc(`${cfg.baseUrl}/${p.file === 'index.html' ? '' : p.file}`)}</loc></url>`).join('')}</urlset>\n`);
  writeFileSync('docs/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.baseUrl}/sitemap.xml\n`);
} else for (const f of ['sitemap.xml', 'robots.txt']) rmSync(`docs/${f}`, { force: true });
writeFileSync('docs/.nojekyll', '');
console.log(`Built ${pages.length} pages`);
console.table(sameTotal.map(({ name, price, keep }) => ({ name, price, keep })));
