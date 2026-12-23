# Kulissen

Eine Mod für Claude Code, die der Desktop-App zehn bewegte Hintergründe mit passenden Farben gibt, mit oder ohne Pixel-Krabbe, dazu einen Konfigurator.

| | |
| --- | --- |
| ![Nachtschicht](docs/nachtschicht.svg) | ![Bergsee](docs/bergsee.svg) |
| ![Winter](docs/winter.svg) | ![Weltall](docs/weltall.svg) |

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

![Der Konfigurator mit Live-Vorschau](docs/kulissen-konfigurator.svg)

- `/kulisse` öffnet den Konfigurator mit einer Live-Vorschau der fertigen Szene: Szene, Schleier hinter dem Text, Akzentfarbe, Krabbe mit Farbe, Hut und Gesicht, Bewegung.
- `/kulisse winter` wechselt direkt. Möglich sind `nachtschicht`, `winter`, `pixelwelt`, `ruhe`, `werkstatt`, `bergsee`, `polarlicht`, `weltall`, `unterwasser`, `herbstwald` und `aus`.

Die Wahl gilt für alle Sitzungen. Im Terminal und in Editoren zeichnet Claude Code keine Themes, dort bleibt alles wie gewohnt. Immer nur eine Theme-Mod gleichzeitig einschalten.

Die Mod macht keine KI-Aufrufe, greift nicht aufs Netz zu und liest ausser der Lieblingskrabbe keine Dateien.

## Lieblingskrabbe

Im [Krabben-Studio](https://claude.ai/artifact/U2SLPkFUeryKgRmyCkurtN) hat jede Krabbe einen Code. Eine gewählte Lieblingskrabbe gilt in allen Krabben-Mods: mit `/krabben <Code>` in Krabbenteam oder «Überall verwenden» im Konfigurator der Kulissen. Gespeichert wird sie in `~/.claude/krabbe.json`. Ohne Lieblingskrabbe lost die Mod eine aus und zieht sie passend zur Aufgabe an.

## Herkunft

Alle Zeichnungen sind eigene Arbeiten. Die Krabbe ist eine Anlehnung an das Maskottchen von Claude Code, keine Kopie. Das Projekt steht in keiner Verbindung zu Anthropic. `hooks/make-colors.js` stammt aus der Mod-Vorlage von Claude Code.

Der Katalog `ron-mods` in diesem Repo verlinkt auch die anderen Krabben-Mods, dazu Rettungsring, Eselsohr, Leuchtturm und Stapellauf, und [Cache Tax](https://github.com/karanb192/cache-tax) von Karan Bansal; der Code liegt dort, nicht hier.

Lizenz der eigenen Teile: MIT
