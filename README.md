# Check those mountains

The "check out those mountains" meme, drawn from the price of bitcoin (or another coin) since the day you invested.

## Setup

Needs Node 22.17 or newer.

```bash
npm install
npm run dev
```

Prices come from Bitstamp's public API, which needs no key.
To add a coin, add it to `src/lib/coins.ts`. The coin icons other than bitcoin come from
[cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0).

## Deploy

`npm run build` writes the site to `docs/`, which GitHub Pages serves once committed.
