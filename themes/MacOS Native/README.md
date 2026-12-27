# MacOS Native für Obsidian

Ein Obsidian-Theme für macOS im Liquid-Glass-Design von macOS 27, damit Obsidian möglichst wie eine native Mac-App aussieht. Grundlage sind Apples Human Interface Guidelines (Materials, Sidebars, Color, Typography, Accessibility).

| Hell | Dunkel |
| --- | --- |
| ![Fenster hell](../../screenshots/uebersicht-hell.png) | ![Fenster dunkel](../../screenshots/uebersicht-dunkel.png) |

Installieren: siehe [README des Repos](../../README.md#theme-installieren).

## Was das Theme macht

### Sidebars und Toolbars

- Sidebars reichen randlos bis an den Fensterrand, die Ampel-Buttons sitzen darin. Eine Haarlinie trennt sie vom Editor.
- Eine 52-pt-Toolbar-Reihe wie in macOS 27: Obsidian positioniert die Ampel-Buttons über `--traffic-lights-offset-*`, das Theme zentriert sie auf die Toolbar.
- Runde Liquid-Glass-Buttons wie im Finder: einzelne Aktionen als Kreis, zusammengehörige Aktionen in einer Kapsel, die Auswahl als inneres Pill.
- Editor im Finder-Aufbau: oben die Toolbar mit Zurück | Vor, fettem Titel und Aktionen, darunter eine dünne Tab-Leiste über die ganze Breite mit «+» daneben; die Tabs sitzen darin wie in einem Segmented Control. Die Notiz scrollt unter beiden Reihen durch, ein Scroll-Edge-Effekt zeichnet sie weich und blendet sie aus.
- Die Aktionen des Dateiexplorers (Neue Notiz, Neuer Ordner, Sortieren, Aktive Datei anzeigen, Alle einklappen) sitzen in der Toolbar neben den Ansichts-Aktionen, wie «Neuer Ordner» und «Teilen» im Finder.
- Rechte Sidebar: Die Buttons der offenen Ansicht (Suchen, Einklappen, Sortieren …) stehen in der Toolbar-Reihe neben den Tabs. Passen Tabs und Buttons bei der aktuellen Breite nicht nebeneinander, rutschen die Buttons in eine zweite Reihe.
- Untereinander geteilte Bereiche in einer Sidebar (etwa Dateieigenschaften unter der Gliederung) sind Abschnitte wie in der Finder-Sidebar: eine feine eingerückte Trennlinie, bei einer einzelnen Ansicht nur deren Name klein und grau, bei mehreren eine kompakte Kapsel.
- Dateibaum mit 28-pt-Zeilen und Icons wie in der Finder-Liste: gefüllte Ordner in der Akzentfarbe, Notizen als weisses Blatt mit Textzeilen. Neutrale Auswahl, blaue Auswahl mit weisser Schrift, solange der Baum den Fokus hat.
- Standard-Akzentfarbe ist Systemblau; eine in Obsidian gewählte Akzentfarbe hat Vorrang.
- Reduzierte Transparenz, erhöhter Kontrast und reduzierte Bewegung werden berücksichtigt.

### Menüs und Popover

- Kontextmenüs zeichnet macOS selbst (Obsidians Standard *Native Menüs* auf dem Mac), also mit echtem Liquid Glass. Für alle, die native Menüs ausschalten, sehen die HTML-Menüs gleich aus: Glas-Panel, 13-pt-Zeilen, blaue Hervorhebung mit weisser Schrift, rote Hervorhebung für Löschen.
- Vorschlagslisten (`[[`, Tags, Eigenschaften, Slash-Befehle) im selben Stil.
- Befehlspalette, Schnellwechsler und alle anderen Eingabe-Dialoge wie Spotlight: grosses Suchfeld mit Lupe, blaue Auswahlzeile, Tastenkürzel als schlichter Text, ohne abgedunkelten Hintergrund.
- Link-Vorschauen mit Glas-Kante, Tooltips ohne Pfeil als kleine runde Labels, Hinweise als Banner oben rechts.

### Einstellungen und Dialoge

- Das Einstellungsfenster (in Obsidian 1.14 ein eigenes Fenster) folgt den macOS-Systemeinstellungen: Ohne Titelleiste reicht die Sidebar bis oben, die Ampel-Buttons sitzen darin, das Suchfeld darunter. Der Name des offenen Bereichs steht auf Höhe der Ampel-Buttons, auf Unterseiten mit Zurück-Pfeil.
- Sidebar-Icons in der Akzentfarbe, der gewählte Bereich blau gefüllt. Einstellungen in abgerundeten Gruppen mit 13-pt-Namen und 11-pt-Beschreibungen.
- Buttons überall als Kapseln: die Hauptaktion blau, Löschen rot, alle anderen mit Glas-Füllung.
- Dialoge wie macOS-Alerts: grosser Radius, fetter Titel, Abbrechen links und die Hauptaktion rechts, nur leicht abgedunkelter Hintergrund.

### Statusleiste

- Die Statusleiste ist eine kleine Glas-Kapsel unten rechts im Editor (per CSS-Anker am Editorbereich ausgerichtet, nie über einer Sidebar), wie die Wortzählung in Pages. Bearbeitungsmodus und Anzahl Eigenschaften sind ausgeblendet. Ohne Inhalt verschwindet sie ganz, und die letzten Zeilen einer Notiz lassen sich über sie hinaus scrollen.

### Inhalte

- Apples Systemfarben (Rot, Orange, Gelb, Grün, Cyan, Blau, Lila, Pink) in hell und dunkel für alle Farben in Obsidian.
- Typografie nach Notes: Titel 28 pt fett, Überschrift 22, Unterüberschrift 17; SF Mono für Code.
- Callouts als getönte Flächen mit gleichem Abstand oben und unten, Titel in der Systemfarbe (hell etwas dunkler für den Kontrast), ohne Rahmen beim Überfahren.
- Eigenschaften (in der Notiz und in der Sidebar) als Liste mit Haarlinien; Code-Blöcke und eingebettete Notizen mit feiner Kontur statt grauer Kästen.
- Runde Checklisten-Kreise, Tags als Pillen, Links in der Akzentfarbe ohne Unterstrich, Tabellen mit drei Linien wie im Lehrbuch (oben, unter dem Kopf, unten) in der Mitte der Notiz, Markierungen in Systemgelb.
- Bases: Tabellen mit denselben drei Linien und 36-px-Zeilen, mehr Luft in und zwischen den Karten, in Listen und im Kanban.

### Mobil (iPhone, iPad, Android)

- Das Mac-Layout (Toolbar-Reihe, Tab-Leiste, Seitenleisten, Einstellungsfenster) gilt nur auf dem Desktop. Die App behält ihr eigenes Layout, bekommt aber dasselbe Glas: Navigationsleiste unten, Knöpfe in der Kopfzeile und die Bearbeitungsleiste über der Tastatur.
- Seitenleisten (Drawer) in den iOS-Hintergrundfarben, Dateibaum mit 44-pt-Zeilen, 17-pt-Schrift und denselben gefüllten Ordner- und Notiz-Icons; Datei-Aktionen als Glas-Kapsel.
- iPhone: 20 pt Seitenrand, kleinere Überschriften für die schmale Spalte, Eigenschaften als Haarlinien-Liste, weicher Ausblend-Rand unter der Kopfzeile beim Scrollen.
- iPad: Tab-Leiste als Kapsel mit Pillen-Tabs und runden Glas-Knöpfen wie auf dem Mac; das Seitenpanel schwebt mit Schatten.
- Die Textgrösse folgt der Systemeinstellung (Dynamic Type) und Obsidians Schriftgrösse.

## Anpassen mit Style Settings

![Optionen des Themes in Style Settings](../../screenshots/style-settings.png)

Mit dem Community-Plugin [Style Settings](https://github.com/community-archive/obsidian-style-settings) erscheinen unter *Einstellungen › Style Settings › MacOS Native*:

- **Seitenleisten:** Zeilenhöhe im Dateibaum, Icons ausblenden, graue Ordner, Seitenleisten in der Akzentfarbe tönen, Datei-Aktionen in der Seitenleiste lassen, Buttons der rechten Seitenleiste immer in zweiter Reihe
- **Glas:** deckendes Glas (wie «Transparenz reduzieren»)
- **Statusleiste:** rechts oder mittig, Bearbeitungsmodus und Eigenschaften wieder anzeigen, ganz ausblenden
- **Inhalte:** Eckenradius der Callouts, Tabellen linksbündig, Grösse des Dateinamens, Zeilenabstand
- **Mobil:** Zeilenhöhe im Dateibaum, Seitenrand der Notiz, Grösse des Dateinamens auf dem iPhone

## Empfohlene Obsidian-Einstellungen

- *Darstellung › Werkzeugleiste anzeigen*: aus. Die Aktionen bleiben über die Befehlspalette erreichbar.
- *Darstellung › Farbschema*: System.
- *Darstellung › Transparenzeffekt*: beides geht. Aus: Sidebars in einem ruhigen Grau wie macOS 27. An: In den Sidebars scheint das echte macOS-Material mit dem Schreibtisch durch, leicht getönt; der Editor bleibt deckend.
- *Darstellung › Native Menüs*: an (auf dem Mac Standard).
- Mobil: *Darstellung › Schwebende Navigation* an, damit Navigationsleiste und Kopfzeile als Glas über der Notiz schweben.

## Entwicklung

Die Quellen liegen in `src/`, `build.mjs` setzt sie zu `theme.css` zusammen. `theme.css` nie direkt bearbeiten. Nötig ist nur Node, keine weiteren Pakete:

```bash
node build.mjs           # einmalig bauen
node build.mjs --watch   # bei jeder Änderung in src/ neu bauen
```

Liegt im Ordner des Repos ein Vault namens `Test Obsidian` (Git ignoriert ihn), kopiert der Build das Theme und die eigenen Plugins gleich dorthin. Ist er in Obsidian offen, lädt das Theme beim Speichern automatisch neu.

### Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/01-style-settings.css` | Optionen für das Plugin Style Settings |
| `src/00-tokens.css` | Toolbar-Höhe, Ampel-Position, Label- und Füllfarben, Glas-Rezept für hell und dunkel |
| `src/10-window.css` | Fensterhintergrund, Werkzeugleiste (Ribbon) |
| `src/12-translucency.css` | Sidebars bei eingeschaltetem Transparenzeffekt |
| `src/15-controls.css` | Runde Glas-Buttons und Kapsel-Gruppen für alle Toolbars |
| `src/20-sidebars.css` | Randlose Sidebars, Tab-Umschalter, Toggles, Vault-Umschalter |
| `src/22-right-toolbar.css` | Buttons der rechten Sidebar in der Toolbar-Reihe, mit Umbruch |
| `src/25-editor.css` | Toolbar-Reihe, dünne Tab-Leiste, Scroll-Edge-Effekt |
| `src/27-file-actions.css` | Dateiexplorer-Aktionen per CSS-Anker in der Toolbar |
| `src/30-file-tree.css` | Dateibaum, Gliederung, Lesezeichen, Suchergebnisse |
| `src/40-menus.css` | HTML-Menüs und Vorschlagslisten |
| `src/45-command-palette.css` | Befehlspalette, Schnellwechsler, Eingabe-Dialoge |
| `src/50-popovers.css` | Link-Vorschauen, Tooltips, Hinweise |
| `src/55-status-bar.css` | Statusleiste als Glas-Kapsel unter dem Editor |
| `src/60-settings.css` | Einstellungsfenster im Stil der Systemeinstellungen |
| `src/65-forms.css` | Kapsel-Buttons, Fokusring der Textfelder |
| `src/70-dialogs.css` | Dialoge und Bestätigungen |
| `src/80-content.css` | Systemfarben, Typografie, Callouts, Code, Tabellen, Checklisten |
| `src/85-canvas.css` | Canvas: Text und Bilder in den Karten zentriert |
| `src/87-bases.css` | Bases: Tabellen mit drei Linien, Abstände in Karten, Listen und Kanban |
| `src/90-accessibility.css` | Reduzierte Transparenz, erhöhter Kontrast, reduzierte Bewegung |
| `src/95-mobile.css` | iPhone, iPad und Android: Glas, Seitenleisten, Touch-Grössen, Lesbarkeit |

Dateien mit `@desktop-only:` im Kopfkommentar enthalten das Mac-Layout; `build.mjs` begrenzt jeden ihrer Selektoren auf `body:not(.is-mobile)`.

## Designentscheidungen

- **Glas nur auf der funktionalen Ebene.** Buttons und Toolbars sind Glas, der Notizinhalt bleibt opak (HIG › Materials: "Don't use Liquid Glass in the content layer").
- **Gemessen statt geraten.** Die Glas-Buttons folgen einem Finder-Screenshot aus macOS 27: 36 pt hoch, 8 pt Abstand, rund 12 % Weiss als Füllung im Dark Mode, heller Rand oben und unten, dunkle Haarlinie seitlich.
- **Lesbarer Ruhezustand.** Die Notiz beginnt dort, wo der Scroll-Edge-Effekt endet; verdeckt wird erst beim Scrollen (HIG › Color: "make sure its default or resting state … maintains clear legibility").
- **Datei-Aktionen per CSS-Anker.** Obsidian sperrt Sidebar-Inhalte mit `contain: strict` ein. Das Theme hebt das nur für den Dateiexplorer auf und setzt dessen Buttons mit `position: fixed` und `anchor()` neben die Aktionen des Editors oben rechts. Abgedeckt sind die üblichen Aufteilungen (einfach, nebeneinander, untereinander).
- **Ziehbereich nur um den Titel.** macOS wertet Ziehbereiche in DOM-Reihenfolge aus. Wäre die ganze Toolbar-Reihe ziehbar, würde sie Klicks auf die Sidebar-Schalter und Datei-Aktionen schlucken, die im DOM früher stehen. Darum zieht nur die freie Fläche um den Titel das Fenster.
- **Nur Markdown scrollt unter die Toolbars.** PDF, Canvas, Graph und andere Ansichten bringen oft eine eigene Leiste am oberen Rand mit und bleiben deshalb darunter.
- **Kontrast.** Sekundäre Labels liegen mit 56 % Deckkraft leicht über Apples 50 %, damit sie auf dem Glas 4,5:1 erreichen (4,7:1 hell, 5,4:1 dunkel).
- **Akzentfarbe sparsam.** Nur für den aktiven Sidebar-Tab, Ordner-Glyphen und die fokussierte Auswahl (HIG › Sidebars: "By default, sidebar icons use your app's accent color").
