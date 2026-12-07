# Installation

Graphwerk braucht Home Assistant 2025.1 oder neuer.

## Mit HACS (Marketplace)

HACS heißt seit Home Assistant 2026.11 **Marketplace** und liegt unter **Einstellungen → Marketplace**.

1. Öffne HACS und wähle im Menü (⋮) **Benutzerdefinierte Repositories**.
2. Füge `https://github.com/PXLJAKE/graphwerk-card` mit dem Typ **Dashboard** hinzu.
3. Suche nach **Graphwerk** und lade es herunter.
4. Lade den Browser neu. Die Karte steht jetzt in der Kartenauswahl als **Graphwerk**.

!!! note "Standardliste"
    Ob Graphwerk auch ohne Schritt 1 und 2 gefunden wird, hängt von der Aufnahme in die HACS-Standardliste ab. Das ist zum Zeitpunkt des Schreibens offen.

## Ohne HACS

1. Lade **alle** `.js`-Dateien des [neuesten Release](https://github.com/PXLJAKE/graphwerk-card/releases/latest) herunter. Die Dateien gehören zusammen: Die Karte lädt ihre Diagrammarten und den Editor aus den anderen Dateien.
2. Kopiere sie nach `config/www/graphwerk/` auf deinem Home Assistant.
3. Trage `/local/graphwerk/graphwerk-card.js` als Dashboard-Ressource vom Typ **JavaScript-Modul** ein (**Einstellungen → Dashboards → ⋮ → Ressourcen**).
4. Lade den Browser neu.

## Aktualisieren

Aktualisiere Graphwerk in HACS wie jeden anderen Download und lade danach den Browser neu. Wenn noch die alte Version erscheint, hat der Browser die alten Dateien zwischengespeichert, siehe [Fehlersuche](troubleshooting.md#die-karte-erscheint-nicht-oder-ist-noch-die-alte-version).

## Entfernen

Entferne die Karten aus deinen Dashboards und danach Graphwerk in HACS. Graphwerk legt keine Entitäten an und speichert in Home Assistant nichts außer der Kartenkonfiguration in deinen Dashboards.
