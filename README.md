# Check those mountains

The "check out those mountains" meme, drawn from the bitcoin price since the day you invested.

## Setup

Needs Node 22.17 or newer and a [CoinCap v3](https://pro.coincap.io) API key in `.env`:

```bash
echo "COINCAP_API_KEY=<your key>" > .env
npm install
npm run dev
```

The key ends up in the JavaScript sent to every visitor, so use one you can afford to have copied.

## Deploy

`npm run build` writes the site to `docs/`, which GitHub Pages serves once committed.
