# What You Keep

A free UK calculator that compares what a seller keeps on Vinted, eBay, Depop and Etsy. It can start from the buyer's total spend, so fees charged to buyers count too.

## Put it online

The finished site is the `docs` folder. There is nothing to install and no server to run.

**Cloudflare Pages (use this if you will add affiliate links):** create a Pages project from this repo, leave the build command empty and set the output directory to `docs`.

**GitHub Pages (fine for a free preview):** Settings > Pages > Deploy from a branch > `main` and `/docs`. GitHub doesn't allow Pages to be used as hosting for an online business.

Then put the live address in `baseUrl` in `site.config.mjs` and rebuild, so search engines get a sitemap.

## Earn from it

Join an affiliate programme that suits sellers, such as print-on-demand, packaging, label printers or bookkeeping software. Add your tracking link to `offers` in `site.config.mjs` and rebuild. An ad disclosure appears automatically. Keep it there: undisclosed affiliate links break UK advertising rules.

## Keep it accurate

Fees change, and wrong fees will lose visitors. Check the official pages every month. All rates and source links are in `docs/assets/fees.js`. After a change, update `CHECKED` and run:

    npm test
    npm run build

The HTML files in `docs` are generated. Change page text in `build.mjs`, not in the HTML.

## Known limits

- Sellers are assumed not to be VAT registered.
- Vinted's buyer fee is an estimate (5% + 70p) because Vinted only publishes a range.
- Depop's buyer fee uses the published maximum.
- Etsy's dollar charges are converted at a fixed approximate rate.
- eBay Shop discounts and the lower Etsy ad rate for larger shops are not included.
