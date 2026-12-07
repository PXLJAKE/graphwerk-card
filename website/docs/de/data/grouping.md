# Gruppieren und Statistik

Ein Sensor kann Tausende Werte pro Tag liefern. Bei langen Zeiträumen ist es schneller und besser lesbar, wenn die Werte zusammengefasst werden.

## group_by

`group_by` fasst die Messwerte einer Reihe in gleich lange Schritte zusammen.

```yaml
series:
  - entity: sensor.outside_temperature
    group_by:
      func: avg
      duration: 1h
```

| Schlüssel | Werte |
| --- | --- |
| `func` | `avg` (Durchschnitt), `min`, `max`, `sum`, `first`, `last`, `median`, `delta` (höchster minus tiefster Wert), `diff` (letzter minus erster Wert). Ohne `func` werden die Rohwerte gezeichnet. |
| `duration` | Länge eines Schritts, zum Beispiel `15m`, `1h`, `1d`. Die Schritte richten sich nach der lokalen Mitternacht, `1d` bedeutet also Kalendertage. |
| `fill` | Was ein Schritt ohne Messwerte zeigt: `last` (den vorherigen Wert, Standard), `zero` oder `null` (eine Lücke). |

Schritte, die noch nicht begonnen haben, bleiben leer.

![Beispiel: daily](../../assets/examples/daily.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 14d
    span:
      end: day
    header:
      show: true
      title: 'Outside: highest and lowest per day'
    series:
      - entity: sensor.temperature_outside
        name: Highest
        type: column
        color: '#f97316'
        group_by:
          func: max
          duration: 1d
      - entity: sensor.temperature_outside
        name: Lowest
        type: column
        color: '#3b82f6'
        group_by:
          func: min
          duration: 1d
    ```

## statistics

`statistics` liest die Langzeitstatistik von Home Assistant statt des Verlaufs. Sie wird viel länger aufbewahrt als der Verlauf und ist die beste Wahl für Monate und Jahre.

```yaml
graph_span: 365d
series:
  - entity: sensor.outside_temperature
    statistics:
      type: mean
      period: day
```

| Schlüssel | Werte |
| --- | --- |
| `type` | `mean`, `min`, `max`, `sum`, `state`, `change` |
| `period` | `5minute`, `hour`, `day`, `week`, `month` |

Statistik gibt es nur für Sensoren, für die Home Assistant sie aufzeichnet (Sensoren mit einer Zustandsklasse).

## Band vom tiefsten zum höchsten Wert

`band: true` an einer gruppierten Reihe zeichnet hinter der Linie ein blasses Band vom tiefsten zum höchsten Wert jedes Schritts. Es braucht `group_by` oder `statistics` für die Schrittlänge.

![Beispiel: band](../../assets/examples/band.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 7d
    header:
      show: true
      title: Outside temperature
    series:
      - entity: sensor.temperature_outside
        name: Outside
        band: true
        curve: smooth
        group_by:
          func: avg
          duration: 6h
    ```
