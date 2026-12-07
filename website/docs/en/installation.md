# Installation

Graphwerk needs Home Assistant 2025.1 or newer.

## With HACS (Marketplace)

HACS is called **Marketplace** since Home Assistant 2026.11 and is found under **Settings → Marketplace**.

1. Open HACS and choose **Custom repositories** in the menu (⋮).
2. Add `https://github.com/PXLJAKE/graphwerk-card` with the type **Dashboard**.
3. Search for **Graphwerk** and download it.
4. Reload the browser. The card is now in the card picker as **Graphwerk**.

!!! note "Default list"
    Whether Graphwerk can be found without step 1 and 2 depends on its inclusion in the HACS default list. This is open at the time of writing.

## Without HACS

1. Download **all** `.js` files of the [latest release](https://github.com/PXLJAKE/graphwerk-card/releases/latest). The files belong together: the card loads its chart types and the editor from the other files.
2. Copy them to `config/www/graphwerk/` on your Home Assistant.
3. Add `/local/graphwerk/graphwerk-card.js` as a dashboard resource of the type **JavaScript module** (**Settings → Dashboards → ⋮ → Resources**).
4. Reload the browser.

## Updating

Update Graphwerk in HACS like any other download, then reload the browser. If the old version still shows, the browser has cached the old files, see [Troubleshooting](troubleshooting.md#the-card-does-not-show-up-or-is-still-the-old-version).

## Removing

Remove the cards from your dashboards, then remove Graphwerk in HACS. Graphwerk creates no entities and stores nothing in Home Assistant besides the card configuration in your dashboards.
