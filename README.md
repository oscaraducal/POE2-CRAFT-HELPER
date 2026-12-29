# PoE2 Craft Helper

Paste any Path of Exile 2 item and see what it could sell for, which mods to keep, and what to add next.

**Open it here: https://oscaraducal.github.io/POE2-CRAFT-HELPER/**

![The page rating a magic bow and listing what can still be added](public/preview.png)

## How to use it

1. Hover an item in the game and press `Ctrl` + `C`.
2. Press `Ctrl` + `V` anywhere on the page.

The page detects the item by itself. You get:

- a rating, a price guess and a link to live listings on the official trade site
- a Keep, Fine or Reroll label on every mod
- a list of what you can still add, with the chance and the effect
- numbered crafting steps with cost, odds and what to do if one misses
- ways to reroll a bad mod or a low number: Forgemarks, Chaos Orbs, omens, essences and Divine Orbs, with the chance and cost of each
- a list of mods that sell for divines, and a ranked list of what is worth crafting
- currency prices, updated about once an hour

## Good to know

- **Item prices are guesses.** They come from about 140 searches on the trade site on December 29 and 30, 2026. Single items can still be off by 2 times or more. Tools may not read item listings automatically, so check the live listings before you sell.
- **Crafting odds are estimates.** The game hides the real ones.
- Flasks, charms, waystones, tablets and gems are detected but not rated.
- Nothing you paste leaves your browser.
- Other tools can open an item here with a link: the page address, then `#item=` and the item text (URL-encoded).

## Where the prices come from

A GitHub Action runs every hour. It reads Grinding Gear Games' public [Currency Exchange feed](https://www.pathofexile.com/developer/docs/reference#currencyexchange) and updates the site. It downloads each hour only once.

GitHub pauses scheduled actions after 60 days without changes in the repository. If prices stop updating, open the **Actions** tab and turn the workflow back on.

## Run it on your own computer

You need [Node.js](https://nodejs.org) 20 or newer.

```
node build.mjs
node scripts/update-prices.mjs
npx serve public
```

The code is in `src/`, and `build.mjs` puts it together into one page.

## Credits

Item data comes from [Path of Building for PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2). See [THIRD-PARTY.md](THIRD-PARTY.md).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
