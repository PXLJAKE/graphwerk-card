# Mitmachen

Graphwerk ist Open Source unter der Apache-2.0-Lizenz. Hilfe ist willkommen.

- **Probleme und Wünsche melden** in den [Issues](https://github.com/PXLJAKE/graphwerk-card/issues). Das YAML der Karte und ein Bild helfen am meisten. Lass private Werte weg.
- **Code**: Die Regeln für Branches, Commits, Tests und Releases stehen in [CONTRIBUTING.md](https://github.com/PXLJAKE/graphwerk-card/blob/main/CONTRIBUTING.md) (englisch).

## Selbst bauen

```bash
npm ci
npm run check   # Typprüfung, Lint, Tests, Build, Paketgröße
npm run watch   # baut bei Änderungen neu
```

`dev/preview.html` zeigt die Karten mit Beispieldaten. Die Bilder und Beispiele der README werden mit `node scripts/readme.cjs` aus `dev/examples.js` erzeugt.

## Diese Website

Die Quellen dieser Website liegen im Ordner `website/` des Repositorys. `website/build.sh` baut sie, `website/check_links.py` prüft jeden Link. Jedes Release enthält die gebaute Website als `graphwerk-docs-<version>.zip`.
