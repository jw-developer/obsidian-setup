# Obsidian Setup

Mein [Obsidian](https://obsidian.md) für Mathematik- und Physiknotizen: ein eigenes Theme, das aussieht wie eine native Mac-App, sechs eigene Plugins und meine Einstellungen.

| Hell | Dunkel |
| --- | --- |
| ![Fenster mit Dateibaum, Notiz und Gliederung, hell](screenshots/uebersicht-hell.png) | ![Dasselbe Fenster, dunkel](screenshots/uebersicht-dunkel.png) |

**Inhalt**

- [Theme «MacOS Native»](#theme-macos-native)
- [Eigene Plugins](#eigene-plugins): [Ordner-Symbole](#ordner-symbole), [Callout-Stile](#callout-stile), [TikZ-Export](#tikz-export), [Glas-Linse](#glas-linse), [Tab umbenennen](#tab-umbenennen), [Vault-Auswahl](#vault-auswahl), [Spotlight-Suche](#spotlight-suche)
- [Weitere Plugins, die ich verwende](#weitere-plugins-die-ich-verwende)
- [Meine Einstellungen](#meine-einstellungen)
- [Aufbau des Repos](#aufbau-des-repos)
- [Lizenz](#lizenz)

Die Screenshots stammen aus einem Vault mit Beispielnotizen in Obsidian 1.16.2 unter Linux. Auf dem Mac kommen die Systemschrift und die Ampel-Buttons dazu. Die Scrollbalken sind für die Bilder ausgeblendet.

## Theme «MacOS Native»

Ein Theme im Liquid-Glass-Design von macOS 27, nach Apples Human Interface Guidelines. Es braucht Obsidian 1.14 oder neuer.

- **Sidebars und Toolbars** wie im Finder und in Safari: Sidebars bis an den Fensterrand, runde Glas-Buttons, Tabs in derselben Zeile wie Zurück und Vor. Die Notiz scrollt darunter durch.
- **Befehlspalette, Menüs und Einstellungen** wie Spotlight, Kontextmenüs und Systemeinstellungen auf dem Mac. Mit dem Plugin [Glas-Linse](#glas-linse) bricht das Glas am Rand das Licht.
- **Dateieigenschaften** in der Seitenleiste als Gruppe mit Schaltern, wie in den Systemeinstellungen.
- **Notizen** mit Apples Systemfarben, ruhiger Typografie und Tabellen mit drei Linien wie im Lehrbuch.
- **Hell und dunkel**, dazu reduzierte Transparenz, erhöhter Kontrast und reduzierte Bewegung.
- **iPhone und iPad** mit demselben Glas und Zeilen in Touch-Grösse.
- **Schnell:** Tippen kostet kaum mehr als mit dem Standard-Theme, und beim Scrollen rechnet kein Weichzeichner mit.

Befehlspalette im Stil von Spotlight, mit Glas-Linse:

![Befehlspalette mit Suchfeld und blauer Auswahlzeile](screenshots/befehlspalette.png)

Bases als Tabelle und als Board:

| Tabelle | Board |
| --- | --- |
| ![Base als Tabelle mit drei Linien](screenshots/base-tabelle.png) | ![Base als Board mit drei Spalten](screenshots/base-board.png) |

Canvas mit zentriertem Text und zentrierten Bildern:

![Canvas mit Karten, Formeln und einer Zeichnung](screenshots/canvas.png)

iPhone:

| Hell | Dunkel |
| --- | --- |
| ![Notiz und Dateibaum auf dem iPhone, hell](screenshots/iphone-hell.png) | ![Notiz und Dateibaum auf dem iPhone, dunkel](screenshots/iphone-dunkel.png) |

### Theme installieren

1. Im Vault den Ordner `.obsidian/themes/MacOS Native/` anlegen. Auf dem Mac blendet ⌘⇧. versteckte Ordner im Finder ein.
2. Aus [`themes/MacOS Native/`](themes/MacOS%20Native) die Dateien `theme.css` und `manifest.json` hineinkopieren.
3. Obsidian neu starten und unter *Einstellungen › Darstellung* das Theme «MacOS Native» wählen.

Alle Details, Optionen und die Entwicklung stehen im [README des Themes](themes/MacOS%20Native/README.md).

## Eigene Plugins

Sechs kleine Plugins für das, was ein Theme allein nicht kann. Glas-Linse braucht das Theme «MacOS Native», die anderen laufen auch mit anderen Themes. Ihre Oberfläche ist auf Deutsch.

**Installieren:** Den Ordner des Plugins aus [`plugins/`](plugins) nach `.obsidian/plugins/` im Vault kopieren, Obsidian neu starten und das Plugin unter *Einstellungen › Externe Erweiterungen* einschalten.

### Ordner-Symbole

Eigene Symbole und Farben für Ordner und Notizen im Dateibaum.

| Dateibaum, hell und dunkel | Auswahl |
| --- | --- |
| ![Dateibaum mit farbigen Ordnern](screenshots/ordner-symbole.png) | ![Dialog mit Farben und Symbolen](screenshots/ordner-symbole-dialog.png) |

- **Verwenden:** Rechtsklick auf einen Ordner oder eine Notiz, dann *Symbol und Farbe …* wählen.
- **Symbole:** alle Lucide-Symbole, die in Obsidian stecken, mit Suche. Für häufige Symbole gibt es deutsche Suchwörter.
- **Farben:** zehn abgestimmte Farben, je für hell und dunkel, oder eine eigene.
- **Drei Darstellungen:** nur das Symbol, Symbol und Schrift, oder eine Fläche hinter dem ganzen Ordner.
- **Vererbung:** Unterordner ohne eigenes Symbol bekommen einen Punkt in der Farbe ihres Ordners, abschaltbar.
- Beim Umbenennen und Verschieben wandert die Auswahl mit.

### Callout-Stile

Das Aussehen aller Callouts an einem Ort: Ein Stil wird einmal in CSS geschrieben und mit eigener Farbe auf beliebig viele Callouts angewendet.

| Hell | Dunkel |
| --- | --- |
| ![Callouts von Definition bis Warning, hell](screenshots/callouts-hell.png) | ![Dieselben Callouts, dunkel](screenshots/callouts-dunkel.png) |

Meine Einteilung für Mathematiknotizen:

| Callout | Stil | Farbe |
| --- | --- | --- |
| `definition` | Balken mit Fläche | Grün |
| `satz`, `theorem`, `lemma`, `korollar`, `corollary`, `axiom` | Balken mit Fläche | Orange |
| `beweis`, `proof` | Rahmen | Rot |
| `beispiel`, `aufgabe`, `loesung` und die englischen Namen | Rahmen | Schriftfarbe |
| `note` | Balken mit Fläche | Blau |
| `info`, `tip`, `success`, `question`, `warning`, `quote` und Verwandte | Fläche mit Symbol | je eine eigene |
| `danger`, `error`, `bug` und Verwandte | Balken mit Fläche | Rot |

```markdown
> [!satz] Zwischenwertsatz
> Ist $f: [a, b] \to \mathbb{R}$ stetig und liegt $y$ zwischen $f(a)$ und $f(b)$,
> dann gibt es ein $c \in [a, b]$ mit $f(c) = y$.
```

Stile und Callouts lassen sich in den Einstellungen anlegen und ändern, mit Vorschau:

| Übersicht | Callout bearbeiten |
| --- | --- |
| ![Liste der Stile und Callouts](screenshots/callout-stile.png) | ![Dialog mit Vorschau, Namen, Stil und Farbe](screenshots/callout-stile-dialog.png) |

Ohne weitere Einstellungen bringt das Plugin leicht andere Vorgaben mit. Meine genaue Fassung liegt in [`.obsidian/plugins/callout-stile/data.json`](.obsidian/plugins/callout-stile/data.json).

### TikZ-Export

Zeichnungen von [TikZJax](https://github.com/artisticat1/obsidian-tikzjax) erscheinen auch beim Export als PDF, als Vektorgrafik. TikZJax allein lässt sie dort leer, weil es nur im Hauptfenster zeichnet.

![Exportiertes PDF mit einer TikZ-Zeichnung zwischen Callouts](screenshots/tikz-export.png)

- **Verwenden:** Es gibt nichts einzustellen. TikZJax muss eingeschaltet bleiben, dann wie gewohnt *Als PDF exportieren*.
- Auf iPhone und iPad ist der Export nicht getestet.

### Glas-Linse

Echte Lichtbrechung für das Glas des Themes: Am Rand von Befehlspalette, Vorschlägen, Dialogen, Hinweisen und Link-Vorschauen verzerrt sich die Notiz dahinter wie unter einer gewölbten Scheibe. CSS allein kann den Hintergrund nur weichzeichnen.

- **Verwenden:** Es gibt nichts einzustellen. Ohne das Plugin bleibt das Glas matt.
- Die Leisten bekommen keine Linse, damit das Scrollen flüssig bleibt.
- Mit *Transparenz reduzieren* oder *Kontrast erhöhen* schaltet sich der Effekt aus.
- Kontextmenüs zeichnet macOS selbst, dort ändert das Plugin nichts.
- Nur für den Desktop.

### Tab umbenennen

Ein Klick auf den schon aktiven Tab macht dessen Namen zum Textfeld.

- **Enter** speichert, **Escape** bricht ab, ein Klick daneben speichert auch.
- Links in anderen Notizen passen sich an. Ungültige Zeichen und vergebene Namen meldet Obsidian beim Tippen.
- Zeigt der Tab den Ordnernamen, weil die Notiz zu Folder notes gehört, wird der Ordner umbenannt.
- Nur für den Desktop.

### Vault-Auswahl

Der Klick auf den Vault-Namen unten links öffnet ein Menü im Glas des Themes statt das von macOS.

![Menü mit drei Vaults, hell und dunkel](screenshots/vault-auswahl.png)

- **Klick** wechselt den Vault: Der andere geht auf, dieses Fenster schliesst sich.
- **⌘-Klick** öffnet den anderen Vault zusätzlich, dieses Fenster bleibt offen.
- Nur für den Desktop.

### Spotlight-Suche

Eine Suche über alle Notizen als schwebendes Fenster, wie Spotlight: links die Treffer, rechts die gewählte Notiz, fertig gerendert mit Formeln und Callouts. Im Hintergrund sucht [Omnisearch](https://github.com/scambier/obsidian-omnisearch), das dafür installiert und eingeschaltet sein muss.

- **Verwenden:** ⌘⇧F oder *Notizen durchsuchen* in der Befehlspalette. Obsidians eigene Suche gibt das Kürzel ab, solange das Plugin läuft. Beide Kürzel lassen sich in den Einstellungen ändern.
- **Tab** und **⇧Tab** springen in der Notiz von Fundstelle zu Fundstelle.
- **Enter** öffnet die Notiz an der Fundstelle, **⌘Enter** in einem neuen Tab, **⌘⌥Enter** daneben.
- Nur für den Desktop.

## Weitere Plugins, die ich verwende

Diese Plugins stammen von anderen und liegen nicht in diesem Repo.

| Plugin | Wofür | Meine Einstellungen |
| --- | --- | --- |
| [LaTeX Suite](https://github.com/artisticat1/obsidian-latex-suite) | Formeln so schnell tippen wie von Hand schreiben | [data.json](.obsidian/plugins/obsidian-latex-suite/data.json) |
| [TikZJax](https://github.com/artisticat1/obsidian-tikzjax) | TikZ-Zeichnungen direkt in der Notiz | keine |
| [Better Math in Callouts & Blockquotes](https://github.com/RyotaUshio/obsidian-math-in-callout) | Formeln in Callouts auch beim Bearbeiten anzeigen | [data.json](.obsidian/plugins/math-in-callout/data.json) |
| [Folder notes](https://github.com/lostpaul/obsidian-folder-notes) | Ein Klick auf einen Ordner öffnet dessen Übersichtsnotiz | nicht im Repo |
| [Omnisearch](https://github.com/scambier/obsidian-omnisearch) | sucht im Hintergrund für die [Spotlight-Suche](#spotlight-suche) | nicht im Repo |
| [Style Settings](https://github.com/community-archive/obsidian-style-settings) | Optionen von Themes einstellen | [data.json](.obsidian/plugins/obsidian-style-settings/data.json) |

**Installieren:** in Obsidian unter *Einstellungen › Externe Erweiterungen › Durchsuchen*. Better Math in Callouts & Blockquotes steht dort nicht zur Auswahl (Stand Dezember 2026): `main.js`, `manifest.json` und `styles.css` aus dem [neusten Release](https://github.com/RyotaUshio/obsidian-math-in-callout/releases) nach `.obsidian/plugins/math-in-callout/` kopieren.

### Meine Kürzel in LaTeX Suite

Eine Auswahl. Die Kürzel wandeln sich beim Tippen von selbst um.

| Tippen | Ergibt | | Tippen | Ergibt |
| --- | --- | --- | --- | --- |
| `mk` | `$ $` in der Zeile | | `ket` | `\Ket{}` |
| `dm` | abgesetzte Formel | | `brk` | `\braket{ \| }` |
| `//` | `\frac{}{}` | | `dag` | `^{\dagger}` |
| `sr`, `cb`, `rd` | `^{2}`, `^{3}`, `^{}` | | `msun` | `M_{\odot}` |
| `@a`, `@b`, `@G` | `\alpha`, `\beta`, `\Gamma` | | `kbt` | `k_{B}T` |
| `x,.` | `\mathbf{x}` | | `dint` | `\int_{0}^{1} \, dx` |
| `xhat`, `xdot` | `\hat{x}`, `\dot{x}` | | `pmat` | Matrix mit runden Klammern |
| `RR`, `NN`, `CC` | `\mathbb{R}`, `\mathbb{N}`, `\mathbb{C}` | | `iden3` | 3×3-Einheitsmatrix |

## Meine Einstellungen

[`.obsidian/`](.obsidian) enthält die Einstellungen aus meinem Vault, aber keine Notizen, keine offenen Tabs und keinen Code von Plugins.

| Datei | Inhalt |
| --- | --- |
| `app.json`, `appearance.json` | Editor, Links, PDF-Export, Schrift und Akzentfarbe |
| `core-plugins.json`, `community-plugins.json` | welche Erweiterungen eingeschaltet sind |
| `hotkeys.json` | ⌘⇧L und ⌘⇧R für die Seitenleisten, ⌥⌘← und ⌥⌘→ für Zurück und Vor |
| `snippets/editor.css` | blendet Block-IDs aus und rückt Listen näher an den Absatz |
| `snippets/export.css` | trennt Callouts im PDF nicht über zwei Seiten; `cssclasses: no-sol` lässt Lösungen weg |
| `snippets/images.css` | kehrt Bilder mit «tikz» im Namen im dunklen Modus um |
| `plugins/*/data.json` | Einstellungen einzelner Plugins |

**Übernehmen:** Einzelne Dateien in den Ordner `.obsidian` des eigenen Vaults kopieren, während Obsidian geschlossen ist. Gleichnamige Dateien werden dabei überschrieben, also vorher sichern.

## Aufbau des Repos

```text
themes/MacOS Native/   das Theme: Quellen in src/, daraus gebaut theme.css
plugins/               die eigenen Plugins, je ein Ordner
.obsidian/             meine Einstellungen
screenshots/           Bilder für dieses README
```

## Lizenz

[MIT](LICENSE), © 2026 Janis Wiederkehr. Die Kürzel für LaTeX Suite bauen auf der Vorlage des Plugins auf (MIT, © 2022 artisticat1).

Ein privates Projekt, nicht mit Apple oder Obsidian verbunden.
