# Fehlersuche

## Die Karte erscheint nicht oder ist noch die alte Version

Der Browser behält die alten Dateien. Lade ohne Zwischenspeicher neu: Strg + F5 am Computer. In der Home-Assistant-App setzt du den Frontend-Cache in den Einstellungen der Companion-App zurück (je nach App-Version unter Fehlerbehebung oder Debugging), danach die App neu starten.

Fehlt die Karte ganz, prüfe, ob die Ressource unter **Einstellungen → Dashboards → ⋮ → Ressourcen** eingetragen ist. HACS trägt sie von selbst ein. Nach einer Installation von Hand trägst du `/local/graphwerk/graphwerk-card.js` als **JavaScript-Modul** selbst ein.

## „Custom element doesn't exist: graphwerk-card“

Die Kartendatei wurde nicht geladen. Siehe den Punkt darüber. Nach einer Installation von Hand prüfe außerdem, ob **alle** `.js`-Dateien des Release im Ordner liegen.

## Das Diagramm bleibt leer

- Prüfe die Entitäts-ID und ob der Sensor einen Verlauf hat (öffne den Sensor in Home Assistant und sieh dir seinen Verlauf an).
- Sensoren, die vom Recorder ausgeschlossen sind, haben keinen Verlauf. Graphwerk kann dann nur den aktuellen Wert zeigen.
- Mit `statistics` braucht der Sensor eine Langzeitstatistik. Sensoren ohne Zustandsklasse haben keine.
- Mit `data_path` prüfe den Namen des Attributs in den Entwicklerwerkzeugen unter **Zustände**.

## Eine flache Linie läuft in die Zukunft

Der letzte Wert wird bis zum Ende des Fensters weitergezeichnet. Setze an der Reihe `extend_to: now`, siehe [Zeitraum](data/time-range.md).

## Das Diagramm ist langsam

Lange Zeiträume mit Rohwerten bedeuten Zehntausende Punkte. Ergänze `group_by` oder nutze `statistics`, siehe [Gruppieren und Statistik](data/grouping.md).

## Ein Stil oder eine Palette ändert nichts

Einstellungen an einer Reihe (`color`, `curve`, `stroke_width`) haben Vorrang vor dem Stil. Entferne sie an der Reihe oder aus `all_series_config`.

## Achsen überlappen bei mehreren Feldern

Lass `yaxis` weg, wenn du `panel` verwendest, siehe [Mehrere Diagramme auf einer Zeitachse](display/panels.md).

## In der Karte steht eine Fehlermeldung

Die Karte zeigt Konfigurationsfehler als Text, zum Beispiel ein fehlendes `series`. Meldungen zu `data_generator` oder `transform` kommen aus dem JavaScript in deiner Konfiguration.

## Immer noch ratlos

Öffne ein [Issue auf GitHub](https://github.com/PXLJAKE/graphwerk-card/issues) mit dem YAML der Karte, der Graphwerk-Version und deiner Home-Assistant-Version.
