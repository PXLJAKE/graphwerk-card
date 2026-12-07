# Preise und Prognosen

Viele Integrationen legen eine Liste künftiger Werte in ein Attribut: Strompreise für heute und morgen oder eine Solarprognose. `data_path` liest so eine Liste direkt, ohne JavaScript.

```yaml
series:
  - entity: sensor.electricity_price
    data_path:
      attribute: prices
      multiply: 100
```

| Schlüssel | Was er tut |
| --- | --- |
| `attribute` | Das Attribut mit der Liste. Punkte gehen tiefer: `forecast.today`. |
| `time` | Schlüssel der Zeit in jedem Eintrag. Wird automatisch gefunden, wenn er fehlt. |
| `value` | Schlüssel des Werts in jedem Eintrag. Wird automatisch gefunden, wenn er fehlt. |
| `multiply` | Multipliziert jeden Wert, zum Beispiel `100` für EUR zu ct oder `1000` für kW zu W. |

Die Karte erkennt übliche Namen für die Zeit (`start`, `startsAt`, `start_time`, `period_start`, `datetime`, `time`, `from`, `date`, `hour`) und für den Wert (`value`, `price`, `total`, `pv_estimate`, `power`, `energy`).

Die Kopfzeile der Karte zeigt den Wert, der gerade jetzt gilt, nicht den ersten der Liste.

![Beispiel: prices](../../assets/examples/prices.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    span:
      start: day
    now:
      show: true
      label: now
    header:
      show: true
      title: Electricity price
      show_states: true
    lines:
      - value: 30
        label: limit 30 ct
        color: '#ef4444'
    series:
      - entity: sensor.electricity_price
        unit: ct/kWh
        float_precision: 1
        name: Price
        type: column
        color: '#22c55e'
        color_threshold:
          - value: 26
            color: '#f59e0b'
          - value: 30
            color: '#ef4444'
        data_path:
          attribute: prices
          multiply: 100
        group_by:
          func: avg
          duration: 1h
        show:
          in_header: before_now
    ```

## Ein Attribut pro Reihe

`data_path` liest ein Attribut. Wenn eine Integration ihre Werte auf mehrere Attribute verteilt (zum Beispiel `today` und `tomorrow`), nimm entweder eine Reihe pro Attribut oder einen `data_generator` wie in der apexcharts-card:

```yaml
series:
  - entity: sensor.electricity_price
    data_generator: |
      return entity.attributes.today.concat(entity.attributes.tomorrow || [])
        .map((p) => [new Date(p.startsAt).getTime(), p.total * 100]);
```

Ein `data_generator` ist JavaScript, das eine Liste aus `[Zeit, Wert]` zurückgibt. Er bekommt `entity`, `start`, `end` und `hass`.

## Ein Attribut statt des Zustands zeigen

`attribute` an einer Reihe zeichnet den Verlauf eines Attributs statt des Zustands, zum Beispiel die aktuelle Temperatur einer Klima-Entität.
