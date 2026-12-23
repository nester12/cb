// Every fee rate used on the site lives here. When a platform changes a fee,
// edit this file, update CHECKED, then run: npm test && npm run build
export const CHECKED = '23 December 2026';

const VAT = 0.2; // eBay and Etsy quote fees without VAT; assumes seller is not VAT registered
export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// eBay business final value fees: [rate, up to £], [rate above that]
export const CATEGORIES = {
  clothes: ['Clothes & shoes', [[0.119, Infinity]]],
  trainers: ['Trainers', null], // price-dependent, see ebayRate
  handbags: ["Women's handbags", [[0.129, 800], [0.07, Infinity]]],
  jewellery: ['Jewellery', [[0.149, 1000], [0.04, Infinity]]],
  home: ['Home (general)', [[0.119, 500], [0.079, Infinity]]],
  crafts: ['Crafts', [[0.129, Infinity]]],
  art: ['Art', [[0.109, Infinity]]],
  toys: ['Toys & games', [[0.109, Infinity]]],
  books: ['Books & comics', [[0.099, Infinity]]],
  phones: ['Mobile phones', [[0.069, 1000], [0.03, Infinity]]],
  consoles: ['Game consoles', [[0.069, 400], [0.02, Infinity]]],
  beauty: ['Health & beauty', [[0.109, Infinity]]],
  other: ['Everything else', [[0.129, Infinity]]],
};

export function tiered(amount, tiers) {
  let prev = 0, sum = 0;
  for (const [rate, cap] of tiers) {
    if (amount > prev) sum += (Math.min(amount, cap) - prev) * rate;
    prev = cap;
  }
  return sum;
}

function ebayTiers(category, price) {
  if (category === 'trainers') return [[price >= 100 ? 0.07 : 0.119, Infinity]];
  return (CATEGORIES[category] || CATEGORIES.other)[1];
}

const withVat = (fees) => {
  const vat = round(fees.reduce((s, f) => s + f[1], 0) * VAT);
  return [...fees, ['VAT on fees (20%)', vat]];
};

// fees(price, postagePaidByBuyer, options) -> [label, pounds] taken from the seller
// buyerFee(price, options) -> extra the buyer pays the platform
export const PLATFORMS = {
  vinted: {
    name: 'Vinted',
    buyerAlwaysPaysPostage: true,
    fees: () => [],
    buyerFee: (p) => round(p * 0.05 + 0.7), // mid-range estimate: published as 3–8% + £0.30–£0.80
    buyerNote: 'estimated',
    note: (o) => o.trade ? 'Businesses must use a Vinted Pro account.' : 'Buyer pays postage at checkout.',
    source: 'https://www.vinted.co.uk/pricelist',
  },
  ebay: {
    name: 'eBay',
    fees: (p, post, o) => {
      if (!o.trade) return [];
      const total = p + post;
      return withVat([
        ['Final value fee', round(tiered(total, ebayTiers(o.category, p)))],
        ['Per-order fee', total > 10 ? 0.4 : 0.3],
        ['Regulatory fee (0.35%)', round(total * 0.0035)],
      ]);
    },
    buyerFee: (p, o) => o.trade ? 0 : round(0.1 + tiered(p, [[0.07, 20], [0.04, 300], [0.02, 4000]])),
    note: (o) => o.trade ? 'Business seller rates, no Shop subscription.' : 'Free for private sellers, except vehicles.',
    source: 'https://www.ebay.co.uk/help/selling/fees-credits-invoices/store-selling-fees?id=4809',
  },
  depop: {
    name: 'Depop',
    fees: (p, post, o) => {
      const f = [['Payment processing (2.9% + 30p)', round((p + post) * 0.029 + 0.3)]];
      if (o.ads) f.push(['Boost fee (12%)', round((p + post) * 0.12)]);
      return f;
    },
    buyerFee: (p) => round(p * 0.05 + 1), // published as "up to" 5% + £1
    buyerNote: 'at most',
    note: () => 'Best suited to fashion.',
    source: 'https://depophelp.zendesk.com/hc/en-gb/articles/360001791127',
  },
  etsy: {
    name: 'Etsy',
    fees: (p, post, o) => {
      const total = p + post;
      const f = [
        ['Listing fee ($0.20, about 16p)', 0.16],
        ['Transaction fee (6.5%)', round(total * 0.065)],
        ['Payment processing (4% + 20p)', round(total * 0.04 + 0.2)],
        ['Regulatory fee (0.48%)', round(total * 0.0048)],
      ];
      if (o.ads) f.push(['Offsite Ads (15%)', round(Math.min(total * 0.15, 75))]); // cap is $100
      return withVat(f);
    },
    buyerFee: () => 0,
    note: () => 'Only handmade, vintage (20+ years) or craft supplies.',
    source: 'https://www.etsy.com/uk/legal/fees/',
  },
};

// input: { mode:'price'|'total', amount, postage, buyerPaysPostage, cost, trade, ads, category }
export function calculate(id, input) {
  const pf = PLATFORMS[id];
  const buyerPays = pf.buyerAlwaysPaysPostage || input.buyerPaysPostage;
  const post = buyerPays ? input.postage : 0;
  const buyerTotal = (p) => round(p + post + pf.buyerFee(p, input));

  let price = input.amount;
  if (input.mode === 'total') {
    // Highest whole-pence price that keeps the buyer within their total.
    let lo = 0, hi = Math.round(input.amount * 100);
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (buyerTotal(mid / 100) <= input.amount) lo = mid; else hi = mid - 1;
    }
    price = lo / 100;
  }
  if (!(price > 0)) return { id, name: pf.name, possible: false };

  // Vinted hands the seller a prepaid label, so postage never touches the payout.
  const postIn = pf.buyerAlwaysPaysPostage ? 0 : post;
  const postOut = pf.buyerAlwaysPaysPostage ? 0 : input.postage;
  const fees = pf.fees(price, postIn, input);
  const feeTotal = round(fees.reduce((s, f) => s + f[1], 0));
  return {
    id, name: pf.name, possible: true, price, fees, feeTotal,
    postageCost: round(postOut - postIn),
    buyerFee: pf.buyerFee(price, input), buyerNote: pf.buyerNote || '',
    buyerTotal: buyerTotal(price),
    keep: round(price + postIn - postOut - feeTotal - input.cost),
    note: pf.note(input),
  };
}

export const compare = (input) => Object.keys(PLATFORMS)
  .map((id) => calculate(id, input))
  .sort((a, b) => (b.possible - a.possible) || (b.keep - a.keep));
