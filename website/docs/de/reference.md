# Alle Optionen

Alles lässt sich im visuellen Editor einstellen. Für YAML sind das die Optionen. Optionen, die es auch in der apexcharts-card gibt, behalten ihre Bedeutung.

## Karte

| Option | Was sie tut | Standard |
| --- | --- | --- |
| `series` | Die Liste der Sensoren, siehe unten. | Pflicht |
| `chart_type` | `line`, `mirror`, `donut`, `pie`, `gauge`, `ranking`, `histogram`, `heatmap`, `xy` oder `flow`. | `line` |
| `graph_span` | Wie viel Zeit das Diagramm zeigt, z. B. `6h`, `24h`, `7d`. | `24h` |
| `span.start` / `span.end` | Beginnt am Anfang (oder endet am Ende) des aktuellen Tags (`day`), der Woche (`week`), des Monats (`month`), … statt von jetzt zurückzuzählen. |  |
| `span.offset` | Verschiebt das Fenster, z. B. `-1d` für gestern. |  |
| `header.show`, `header.title`, `header.show_states`, `header.colorize_states` | Titel und aktuelle Werte über dem Diagramm. |  |
| `style` | Gesamtes Aussehen: `modern`, `minimal` oder `energy`. | `modern` |
| `palette` | Farbsatz: `modern`, `energy`, `muted`, `ocean`, `sunset`, `forest`, `pastel`, `accessible`. | vom Stil |
| `color_list` | Eigene Farben in Reihenfolge. |  |
| `stacked` | Setzt die Reihen aufeinander. | `false` |
| `yaxis` | Liste der Achsen mit `id`, `min`, `max`, `decimals`, `opposite` (rechte Seite), `show`. `min: ~0` ist eine weiche Grenze: mindestens dieser Bereich, mehr, wenn die Daten es brauchen. | eine Achse |
| `now.show`, `now.label`, `now.color` | Senkrechte Linie an der aktuellen Uhrzeit. |  |
| `lines` | Waagrechte Grenzlinien: `value`, `label`, `color`, `yaxis_id`. |  |
| `zoom` | Strg + Mausrad oder zwei Finger zoomen, Ziehen verschiebt, Doppelklick setzt zurück. | `false` |
| `toolbar` | Knöpfe für Vergrößern, Verkleinern, Zurücksetzen und als Bild speichern. | `false` |
| `range_buttons` | `true` für Pfeile zu früheren Zeiträumen, oder eine Liste wie `[24h, 7d, 30d]`, um auch den Zeitraum umzuschalten. |  |
| `legend.show` | Legende ein- oder ausblenden. | automatisch |
| `height` | Feste Diagrammhöhe in Pixeln. | füllt die Karte |
| `update_interval` | Wie oft der Verlauf komplett neu geladen wird. Neue Werte kommen ohnehin sofort an. | `10min` |
| `all_series_config` | Optionen, die für jede Reihe gelten. Eine Reihe kann sie überschreiben. |  |
| `flow_style` | Für `flow`: `bands` (Bänder) oder `circles` (Kreise). | `bands` |
| `flow_hub`, `flow_rest` | Für `flow`: die Beschriftung der Mitte und die des nicht aufgeführten Rests. |  |
| `flow_animation` | Für `flow` mit Kreisen: `false` hält die bewegten Punkte an. | `true` |
| `flow_threshold` | Für `flow`: Werte bis zu dieser Größe gelten als „nichts fließt“. | `0` |
| `xy_histograms`, `xy_density` | Für `xy`: Verteilung an den Rändern, farbige Dichte. | `false` |
| `locale` | Sprache für Zahlen und Datum. | Sprache von Home Assistant |

## Reihe

| Option | Was sie tut | Standard |
| --- | --- | --- |
| `entity` | Der Sensor. | Pflicht |
| `attribute` | Ein Attribut statt des Zustands zeigen. |  |
| `name`, `color`, `unit` | Name, Farbe und Einheit. | aus Home Assistant |
| `type` | `line` (Linie), `area` (Fläche) oder `column` (Balken). | `line` |
| `curve` | `straight` (gerade), `smooth` (geglättet) oder `stepline` (Stufen). | vom Stil |
| `line_style` | `solid`, `dashed` oder `dotted`. | `solid` |
| `stroke_width`, `opacity` | Linienbreite und Stärke der Flächenfüllung. | vom Stil |
| `yaxis_id` | Die Achse, zu der die Reihe gehört. | erste Achse |
| `panel` | Diagrammfeld: `1` ist das oberste, `2` das darunter und so weiter. | `1` |
| `group_by` | Messwerte zusammenfassen: `func`, `duration`, `fill`. Siehe [Gruppieren und Statistik](data/grouping.md). | Rohwerte |
| `statistics` | Langzeitstatistik verwenden: `type`, `period`. |  |
| `data_path` | Werte aus einer Attribut-Liste: `attribute`, wahlweise `time`, `value`, `multiply`. |  |
| `calc` | `moving_average`, `change`, `sum`, `integral`, `delta`, `trend` oder eine Liste davon. |  |
| `band` | Blasses Band vom tiefsten zum höchsten Wert jedes Zeitschritts. | `false` |
| `compare` | Dieselbe Reihe von früher mitzeichnen: `1d`, `7d`, `30d`, `365d`. |  |
| `offset` | Ältere Daten im aktuellen Fenster zeichnen, z. B. `-1d`. |  |
| `color_threshold` | Liste aus `value` und `color`: Die Farbe wechselt, wenn der Wert eine Schwelle erreicht. |  |
| `show.extremas` | Höchsten und tiefsten Wert markieren: `true`, `min` oder `max`. | `false` |
| `show.average` | Dünne Linie am Durchschnitt. | `false` |
| `show.in_header`, `show.in_legend`, `show.in_chart`, `show.hidden_by_default` | Wo die Reihe erscheint. |  |
| `extend_to` | Den letzten Wert bis zum Ende (`end`), bis jetzt (`now`) oder gar nicht (`false`) weiterzeichnen. | `end` |
| `float_precision` | Nachkommastellen. | automatisch |
| `invert` | Vorzeichen umdrehen. | `false` |
| `side` | Für `mirror`: `top` (oben) oder `bottom` (unten). |  |
| `min`, `max` | Für `gauge`: Anfang und Ende des Rings. | 0 bis 100 % oder die nächste runde Zahl |
| `flow` | Für `flow`: `in` (Quelle) oder `out` (Verbraucher). | nach Vorzeichen |
| `flow_extra` | Für `flow` mit Kreisen: weitere Werte im Kreis. Entitäts-IDs oder Objekte mit `entity`, `attribute`, `label`, `unit`, `float_precision`. |  |
| `transform`, `data_generator` | JavaScript wie in der apexcharts-card, für Fälle, die Code brauchen. |  |

## Zeitangaben

Zeitangaben werden als Zahl und Einheit geschrieben, zum Beispiel `30min`, `15m`, `6h`, `1d`, `7d`.
