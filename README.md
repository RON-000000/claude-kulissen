# Kulissen

Eine Mod für Claude Code, die der Desktop-App zehn bewegte Hintergründe mit passenden Farben gibt, oder dein eigenes Bild. Mit oder ohne Pixel-Krabbe, als Standard für alle Chats oder nur für einen.

| | |
| --- | --- |
| ![Nachtschicht](docs/nachtschicht.svg) | ![Bergsee](docs/bergsee.svg) |
| ![Weltall mit Krabbe im Raumanzug](docs/weltall-krabbe.svg) | ![Polarlicht mit Krabbe am Campingplatz](docs/polarlicht-krabbe.svg) |
| ![Winter](docs/winter.svg) | ![Ein eigenes Bild](docs/eigenes.svg) |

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

## Mit oder ohne Krabbe

Jede Szene geht mit und ohne Krabbe und merkt sich deine Wahl. Die Krabbe arbeitet, solange Claude arbeitet, und macht danach Pause. In manchen Szenen trägt sie ein Kostüm:

| Szene | Kostüm |
| --- | --- |
| Weltall | Raumanzug |
| Polarlicht | Mütze und Schal, mit Marshmallow am Feuer |
| Unterwasser | Taucherbrille und Schnorchel |
| Bergsee | Strohhut |
| Herbstwald | Herbstblatt und Schal |

Sonst passt ihr Kostüm zum Tag, oder du ziehst sie selbst an.

## Eigenes Bild

Szene «Eigenes Bild» wählen, dann «Bild auswählen», oder `/kulisse bild ~/Pictures/see.jpg`. JPG, PNG, HEIC und was macOS sonst lesen kann. Bis zu sechs Bilder haben Platz.

Claude Code lässt als Hintergrund nur Zeichnungen zu, keine Fotos. Die Mod zeichnet dein Bild deshalb als feines Pixelbild nach, höchstens 240 auf 150 Punkte, scharf oder weich. Die Farben der App richten sich nach dem Bild, und ob es hell oder dunkel ist, entscheidet über den Modus.

Umgewandelt wird auf deinem Mac mit `sips`. Gespeichert wird nur die Zeichnung, das Original bleibt unberührt. Auf Windows und Linux geht das nicht.

## Für alle Chats oder nur für einen

Deine Kulisse ist der Standard: Sie gilt in allen Chats und in jedem neuen. Offene Chats ziehen innert Sekunden nach.

- **Nur diesen Chat ändern** löst einen Chat davon. Er behält seine Kulisse, auch wenn du ihn später wieder öffnest. Festgehalten wird das mit deiner nächsten Nachricht im Chat.
- **Als Standard für alle** macht aus der Kulisse dieses Chats den neuen Standard.
- **Zurück zum Standard** verwirft sie.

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
- `/kulisse winter` wechselt direkt. Möglich sind `nachtschicht`, `winter`, `pixelwelt`, `ruhe`, `werkstatt`, `bergsee`, `polarlicht`, `weltall`, `unterwasser`, `herbstwald`, `eigenes` und `aus`.
- `/kulisse winter chat` wechselt nur in diesem Chat, `/kulisse standard` holt den Standard zurück.
- `/kulisse mit krabbe` und `/kulisse ohne krabbe` gelten für die Szene, die gerade zu sehen ist.
- `/kulisse bild <Pfad>` legt ein eigenes Bild hinter den Chat.

Im Terminal und in Editoren zeichnet Claude Code keine Themes, dort bleibt alles wie gewohnt. Immer nur eine Theme-Mod gleichzeitig einschalten.

Die Mod macht keine KI-Aufrufe, greift nicht aufs Netz zu und liest nur die Lieblingskrabbe und Bilder, die du selbst auswählst.

## Lieblingskrabbe

Im [Krabben-Studio](https://claude.ai/artifact/U2SLPkFUeryKgRmyCkurtN) hat jede Krabbe einen Code. Eine gewählte Lieblingskrabbe gilt in allen Krabben-Mods: mit `/krabben <Code>` in Krabbenteam oder «Überall verwenden» im Konfigurator der Kulissen. Gespeichert wird sie in `~/.claude/krabbe.json`. Ohne Lieblingskrabbe lost die Mod eine aus und zieht sie passend zur Aufgabe an.

## Herkunft

Alle Zeichnungen sind eigene Arbeiten. Die Krabbe ist eine Anlehnung an das Maskottchen von Claude Code, keine Kopie. Das Projekt steht in keiner Verbindung zu Anthropic. `hooks/make-colors.js` stammt aus der Mod-Vorlage von Claude Code.

Der Katalog `ron-mods` in diesem Repo verlinkt auch die anderen Krabben-Mods, dazu Rettungsring, Eselsohr, Leuchtturm, Stapellauf, Karteikarten und Logbuch, und [Cache Tax](https://github.com/karanb192/cache-tax) von Karan Bansal; der Code liegt dort, nicht hier.

Lizenz der eigenen Teile: MIT
