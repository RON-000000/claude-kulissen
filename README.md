# Kulissen

Eine Mod für Claude Code, die der Desktop-App fünf bewegte Hintergründe mit passenden Farben gibt, dazu eine kleine Pixel-Krabbe mit Hüten und einen Konfigurator.

![Nachtschicht](docs/nachtschicht.png)
![Winter](docs/winter.png)

| Szene | Was man sieht | Modus |
| --- | --- | --- |
| Nachtschicht | Regen am Fenster, Stadtlichter, Schreibtischlampe | dunkel |
| Winter | Schneefall, Tannenbaum, Geschenke | dunkel |
| Pixel-Welt | Hügel, Wolken, Tag und Nacht | hell und dunkel |
| Ruhe | feine Flächen, fast keine Bewegung | hell und dunkel |
| Werkstatt | Konstruktionsplan mit Raster | hell und dunkel |

Die Krabbe wippt, solange Claude arbeitet. Ist Claude fertig, hält sie still und zeigt ein Ausrufezeichen.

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

- `/kulisse` öffnet den Konfigurator: Szene, Akzentfarbe, Flächen, Form, Hut und Farbe der Krabbe, Bewegung.
- `/kulisse winter` wechselt direkt. Möglich sind `nachtschicht`, `winter`, `pixelwelt`, `ruhe`, `werkstatt` und `aus`.

Die Wahl gilt für alle Sitzungen. Im Terminal und in Editoren zeichnet Claude Code keine Themes, dort bleibt alles wie gewohnt. Immer nur eine Theme-Mod gleichzeitig einschalten.

Die Mod macht keine KI-Aufrufe, greift nicht aufs Netz zu und liest keine Dateien.

## Herkunft

Alle Zeichnungen sind eigene Arbeiten. Die Krabbe ist eine Anlehnung an das Maskottchen von Claude Code, keine Kopie. Das Projekt steht in keiner Verbindung zu Anthropic. `hooks/make-colors.js` stammt aus der Mod-Vorlage von Claude Code.

Der Katalog `ron-mods` in diesem Repo verlinkt zusätzlich [Cache Tax](https://github.com/karanb192/cache-tax) von Karan Bansal; der Code liegt dort, nicht hier.

Lizenz der eigenen Teile: MIT
