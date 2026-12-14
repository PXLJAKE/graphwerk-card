# Graphwerk

**Eine moderne Diagramm-Karte für Home-Assistant-Dashboards, gebaut auf Apache ECharts.**

Graphwerk zeichnet deine Sensoren als Linien, Flächen, Balken, Donuts, Tachos, Heatmaps, Punktwolken und Energieflüsse. Die Karte ist eine Alternative zur `apexcharts-card` und liest deren Konfigurationsformat: vorhandenes YAML funktioniert weiter, wenn du den Kartentyp änderst, und alles lässt sich auch in einem visuellen Editor einstellen.

![Graphwerk-Karten im hellen Design](../assets/overview-light.png)

*Alle Bilder auf dieser Website sind mit Beispieldaten gezeichnet, nicht mit Daten aus einem echten Zuhause. Die Beschriftungen in den Bildern sind englisch.*

## Was du bekommst

- **Viele Diagrammarten in einer Karte**: Zeitverlauf (Linien, Flächen, Balken, gestapelt, gespiegelt), Donut und Torte, Tacho und Ringe, Rangliste, Heatmap, Histogramm, Punktwolke und Energiefluss als Bänder oder Kreise.
- **Vergangenheit und Zukunft in einem Diagramm**: Strompreise und Solarprognosen kommen direkt aus einer Attribut-Liste, ohne JavaScript.
- **Berechnungen ohne Code**: gleitender Durchschnitt, Änderung pro Stunde, laufende Summe, Leistung zu Energie, Trendlinie, Band vom tiefsten zum höchsten Wert.
- **Markierungen und Vergleich**: höchster und tiefster Wert, Durchschnitt, Grenzlinien, eine „Jetzt“-Linie, dieselbe Reihe von gestern oder letzter Woche.
- **Bedienung auf der Karte**: zu früheren Zeiträumen blättern, Zeitraum umschalten, zoomen, als Bild speichern.
- **Ein visueller Editor** auf Deutsch und Englisch, der jede Option in einem einfachen Satz erklärt.
- **Übernimmt apexcharts-card-Konfigurationen** und sagt dir, was angepasst wurde.

## Sparsam

Die Karte selbst ist etwa 25 KB groß (gzip). Apache ECharts und jede Diagrammart werden erst geladen, wenn eine sichtbare Karte sie braucht. Diagramme außerhalb des Bildschirms werden nicht gezeichnet, und Karten mit demselben Sensor teilen sich eine Abfrage. Die Karte spricht nur mit deinem eigenen Home Assistant.

## Wie es weitergeht

- [Installation](installation.md)
- [Deine erste Karte](first-card.md)
- [Diagrammarten](charts/time.md)
- [Alle Optionen](reference.md)
- [Umstieg von apexcharts-card](migration.md)
