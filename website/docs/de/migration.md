# Umstieg von apexcharts-card

Graphwerk liest das Konfigurationsformat der `apexcharts-card` 2.x, du kannst also Karte für Karte umziehen. Optionen, die mit apexcharts-card 3.0 dazukamen, sind noch nicht abgedeckt. Der Übernahme-Bericht im Editor zeigt dir, was nicht übernommen wurde. Beide Karten können nebeneinander installiert bleiben.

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
| `brush`, `layout`, `time_delta`, `header_actions`, `show.datalabels` | Noch nicht unterstützt. Die Karte lädt trotzdem, und der Editor sagt es dir. |

## Lohnt sich von Hand zu ändern

- **Preise und Prognosen.** Ein `data_generator`, der nur eine Liste aus einem Attribut liest, kann zu einem `data_path` werden, siehe [Preise und Prognosen](data/attributes.md).
- **Zwei Achsen für Werte ohne Bezug.** Überlege [mehrere Diagramme auf einer Zeitachse](display/panels.md).
- **Flache Linie in die Zukunft.** Wie die apexcharts-card zeichnet Graphwerk den letzten Wert bis zum Ende des Fensters weiter. In Diagrammen, die in die Zukunft reichen, setze `extend_to: now`.
