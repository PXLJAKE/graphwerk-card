# Umstieg von apexcharts-card

Graphwerk liest das Konfigurationsformat der `apexcharts-card`, du kannst also Karte für Karte umziehen. Das gilt auch für die Optionen aus apexcharts-card 3.0, soweit Graphwerk ein Gegenstück hat. Der Übernahme-Bericht im Editor zeigt dir, was angepasst und was nicht übernommen wurde. Beide Karten können nebeneinander installiert bleiben.

## Zwei Wege

1. **Typ ändern.** Ersetze im YAML der Karte `type: custom:apexcharts-card` durch `type: custom:graphwerk-card`.
2. **Im Editor importieren.** Füge eine Graphwerk-Karte hinzu, wähle oben im Editor **Apex-Konfiguration importieren** und füge dein YAML ein. Der Editor listet dann auf, was unverändert übernommen wurde, was angepasst wurde und was nicht unterstützt wird.

## Funktioniert unverändert

Bei Reihen: `entity`, `attribute`, `type`, `color`, `curve`, `stroke_width`, `opacity`, `group_by`, `statistics`, `offset`, `invert`, `extend_to`, `float_precision`, `yaxis_id`, `transform`, `data_generator`, `show.extremas`.

Bei der Karte: `graph_span`, `span`, `yaxis`, `now`, `header`, `all_series_config`, `color_list`, `update_interval`, `stacked` und die Diagrammarten `line`, `pie` und `donut`.

## Anders behandelt

| apexcharts-card | Graphwerk |
| --- | --- |
| `chart_type: radialBar` | Wird zu `chart_type: gauge`. |
| `color_threshold` | Die Farben wechseln in Stufen an den Schwellen statt als weicher Verlauf. |
| `apex_config` | Höhe, Legende, Stapeln, Achsengrenzen und Strichmuster werden übernommen. Optionen, die nur ApexCharts gestalten, werden ignoriert. |
| `fill_raw` | Lücken bleiben Lücken. `group_by.fill` füllt sie. |
| `cache`, `update_delay`, `section_mode` | Nicht nötig, das macht Graphwerk von selbst. |
| `range_selector` (3.0) | Wird zu `range_buttons` mit Vor- und Zurück-Pfeilen. Vorgaben wie `last_7d` werden übernommen, Kalender-Zeiträume wie `this_week` werden zu gleitenden Zeiträumen (`7d`). |
| `compare` (3.0) | Es wird ein früherer Zeitraum gezeichnet: `true` wird zum `graph_span` der Karte, `-1y` zu `1y`, bei einer Liste zählt der erste Eintrag. |
| `type: rangeArea` (3.0) | Mit `statistics` oder `group_by` wird daraus eine Linie mit Band zwischen kleinstem und größtem Wert (`band: true`). Ein Band aus zwei Quellen (`range`) wird noch nicht unterstützt. |
| `show.chart_stats` (3.0) | `avg` wird zu `show.average`, `min` und `max` werden zu `show.extremas`. Andere Kennzahlen werden nicht gezeichnet. |
| `curve: monotoneCubic` (3.0) | Wird zu `curve: smooth`. |
| `layout`, `modern_tooltip`, `downsample`, im Kopf `icon`, `mode`, `position`, `size` (3.0) | Werden ignoriert. Graphwerk hat ein eigenes Aussehen (`style`), zeigt im Tooltip immer alle Reihen und dünnt lange Reihen selbst aus. |
| JavaScript in Optionen: `[[[ ... ]]]`, `EVAL:` | Wird nicht ausgeführt. Die Option fällt auf ihren Standardwert zurück und der Editor nennt sie. `transform` und `data_generator` funktionieren weiter. |
| `brush`, `time_delta`, `header_actions`, `show.datalabels` und aus 3.0 `sync`, `energy_date_selection`, `chart_id`, `config_templates`, `show.header_stats`, `stack_group`, die Diagrammart `timeline` und die Reihenart `candlestick` | Noch nicht unterstützt. Die Karte lädt trotzdem, und der Editor sagt es dir. |

## Lohnt sich von Hand zu ändern

- **Preise und Prognosen.** Ein `data_generator`, der nur eine Liste aus einem Attribut liest, kann zu einem `data_path` werden, siehe [Preise und Prognosen](data/attributes.md).
- **Zwei Achsen für Werte ohne Bezug.** Überlege [mehrere Diagramme auf einer Zeitachse](display/panels.md).
- **Flache Linie in die Zukunft.** Wie die apexcharts-card zeichnet Graphwerk den letzten Wert bis zum Ende des Fensters weiter. In Diagrammen, die in die Zukunft reichen, setze `extend_to: now`.
