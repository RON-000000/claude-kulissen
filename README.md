# Kulissen

Eine Mod für Claude Code, die der Desktop-App zehn bewegte Hintergründe mit passenden Farben gibt, mit oder ohne Pixel-Krabbe, dazu einen Konfigurator.

![Nachtschicht](docs/nachtschicht.png)
![Winter](docs/winter.png)

| Szene | Was man sieht | Modus |
| --- | --- | --- |
| Nachtschicht | Regen am Fenster, Stadtlichter, Schreibtischlampe | dunkel |
| Winter | Schneefall, Tannenbaum, Geschenke | dunkel |
| Pixel-Welt | Hügel, Wolken, Tag und Nacht | hell und dunkel |
| Bergsee | Alpen, Hütte, Segelboot | hell und dunkel |
| Polarlicht | Nordlicht, Zelt, Feuer | dunkel |
| Weltall | Ringplanet, Mond, Rakete | dunkel |
| Unterwasser | Fische, Seegras, Schatztruhe | dunkel |
| Herbstwald | fallende Blätter, Pilze, ein Fuchs | hell und dunkel |
| Ruhe | feine Flächen, fast keine Bewegung | hell und dunkel |
| Werkstatt | Konstruktionsplan mit Raster | hell und dunkel |

Die Krabbe arbeitet, solange Claude arbeitet, und macht danach Pause. Ihr Kostüm passt zum Tag, oder du ziehst sie selbst an.

## Installieren

Im Terminal, in Claude Code:

```
/plugin install kulissen --marketplace RON-000000/claude-kulissen
```

Aus der Shell:

```bash
claude plugin install kulissen --marketplace RON-000000/claude-kulissen
```

In der Desktop-App: neben dem Eingabefeld auf +, dann Plugins, «Add marketplace» mit `RON-000000/claude-kulissen`, dann «Add plugin».

## Benutzen

- `/kulisse` öffnet den Konfigurator: Szene, Schleier hinter dem Text, Akzentfarbe, Krabbe mit Farbe, Hut und Gesicht, Bewegung.
- `/kulisse winter` wechselt direkt. Möglich sind `nachtschicht`, `winter`, `pixelwelt`, `ruhe`, `werkstatt`, `bergsee`, `polarlicht`, `weltall`, `unterwasser`, `herbstwald` und `aus`.

Die Wahl gilt für alle Sitzungen. Im Terminal und in Editoren zeichnet Claude Code keine Themes, dort bleibt alles wie gewohnt. Immer nur eine Theme-Mod gleichzeitig einschalten.

Die Mod macht keine KI-Aufrufe, greift nicht aufs Netz zu und liest keine Dateien.

## Herkunft

Alle Zeichnungen sind eigene Arbeiten. Die Krabbe ist eine Anlehnung an das Maskottchen von Claude Code, keine Kopie. Das Projekt steht in keiner Verbindung zu Anthropic. `hooks/make-colors.js` stammt aus der Mod-Vorlage von Claude Code.

Der Katalog `ron-mods` in diesem Repo verlinkt zusätzlich [Cache Tax](https://github.com/karanb192/cache-tax) von Karan Bansal; der Code liegt dort, nicht hier.

Lizenz der eigenen Teile: MIT
