# Deine erste Karte

## Mit dem visuellen Editor

1. Öffne ein Dashboard, wähle **Dashboard bearbeiten** und **Karte hinzufügen**.
2. Suche nach **Graphwerk**.
3. Der Editor hat vier Reiter:
    - **Daten**: die Sensoren. Füge eine Reihe hinzu, wähle den Sensor und wie er gezeichnet wird (Linie, Fläche oder Balken).
    - **Diagramm**: die Diagrammart, als Galerie mit je einer kurzen Beschreibung.
    - **Zeitraum**: wie viel Zeit das Diagramm zeigt und wo es beginnt.
    - **Aussehen**: Stil, Farben, Kopfzeile, Markierungen und die Knöpfe auf der Karte.
4. Unter jeder Option steht ein Satz, der sagt, was sie tut. Die Vorschau neben dem Editor ändert sich sofort.
5. Speichern.

Wenn du eine apexcharts-card-Konfiguration hast, wähle oben im Editor **Apex-Konfiguration importieren** und füge das YAML ein. Mehr dazu unter [Umstieg von apexcharts-card](migration.md).

## Mit YAML

Die kleinste Karte braucht den Typ und einen Sensor:

```yaml
type: custom:graphwerk-card
series:
  - entity: sensor.living_room_temperature
```

Eine typische Karte mit Titel, aktuellen Werten und zwei Sensoren:

```yaml
type: custom:graphwerk-card
header:
  show: true
  title: Temperaturen
  show_states: true
graph_span: 24h
series:
  - entity: sensor.living_room_temperature
    type: area
  - entity: sensor.outside_temperature
```

![Beispiel: lines](../assets/examples/lines.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    header:
      show: true
      title: Temperatures
      show_states: true
      colorize_states: true
    all_series_config:
      curve: smooth
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
      - entity: sensor.temperature_office
        name: Office
    ```

Ersetze in allen Beispielen die Entitätsnamen durch deine eigenen Sensoren.

## Woher die Karte ihre Daten bekommt

Die Karte liest den Verlauf der Sensoren aus deinem Home Assistant, sobald sie sichtbar wird, und hängt neue Werte an, wenn sie eintreffen. Der ganze Verlauf wird alle 10 Minuten neu geladen (`update_interval`). Für lange Zeiträume lies [Gruppieren und Statistik](data/grouping.md).
