/*
 * Ordner-Symbole – Symbole und Farben für Ordner und Notizen in der Dateileiste.
 *
 * Das Plugin verändert keine Elemente im Dateibaum. Es schreibt CSS-Regeln, die über
 * das Attribut `data-path` der Zeilen greifen. Obsidian baut die Zeilen beim Scrollen
 * laufend auf und ab; die Regeln treffen trotzdem immer den richtigen Ordner, und
 * Unterordner erben die Farbe über den Anfang ihres Pfads.
 */
'use strict';

const { Plugin, Modal, Platform, PluginSettingTab, Setting, TAbstractFile, TFolder, getIcon, getIconIds, setIcon } = require('obsidian');

const DOT = 'punkt';
const DEFAULT_COLOR = 'grau';
const PAGE_SIZE = 240; // so viele Symbole zeichnet die Auswahl auf einmal

const DEFAULT_SETTINGS = {
  style: 'icon', // icon | text | fill
  fallback: 'dot', // dot | theme
  inherit: true,
  items: {}, // Pfad → { icon, color }
};

const STYLES = {
  icon: 'Nur das Symbol',
  text: 'Symbol und Schrift',
  fill: 'Symbol und Hintergrund',
};

// Schlüssel → [Name, hell, dunkel]. Eine eigene Farbe steht als «#rrggbb» in den Daten.
const COLORS = {
  gruen: ['Grün', '#35794b', '#7cc492'],
  salbei: ['Salbei', '#537559', '#9dbfa2'],
  petrol: ['Petrol', '#1f7780', '#6cbfc4'],
  blau: ['Blau', '#3a6fb5', '#7aa7e0'],
  violett: ['Violett', '#7657b8', '#b19be4'],
  rosa: ['Rosa', '#b14d74', '#e394b0'],
  rot: ['Rot', '#b04741', '#e08a84'],
  orange: ['Orange', '#9f5613', '#e3a56a'],
  ocker: ['Ocker', '#866210', '#dcb766'],
  grau: ['Grau', '#6e6e73', '#a1a1a6'],
};

// Vorschläge, die ohne Suche zuoberst stehen, mit deutschen Suchwörtern: Die Symbole
// (Lucide, in Obsidian enthalten) haben selbst nur englische Namen.
const SUGGESTIONS = {
  folder: 'ordner offen', 'folder-closed': 'ordner', 'file-text': 'notiz datei text', 'book-open': 'buch lesen skript',
  library: 'bibliothek bücher', notebook: 'heft notizbuch', 'graduation-cap': 'studium uni eth abschluss', pencil: 'stift schreiben übung',
  'clipboard-list': 'aufgaben serie übungen', 'circle-check': 'erledigt prüfung', calculator: 'rechnen numerik', sigma: 'summe mathematik analysis',
  pi: 'mathematik kreis', infinity: 'unendlich analysis', radical: 'wurzel mathematik', 'square-function': 'funktion analysis',
  'chart-spline': 'kurve funktion analysis', 'grid-3x-3': 'matrix lineare algebra', 'move-3d': 'vektor koordinaten lineare algebra',
  triangle: 'dreieck geometrie', box: 'würfel geometrie raum', dices: 'würfel wahrscheinlichkeit statistik', 'chart-line': 'diagramm statistik daten',
  atom: 'atom physik quantenmechanik', orbit: 'umlaufbahn planet astrophysik mechanik', telescope: 'teleskop astronomie astrophysik',
  sun: 'sonne', moon: 'mond', star: 'stern favorit', waves: 'wellen physik optik', 'audio-waveform': 'welle signal schwingung',
  magnet: 'magnet elektrodynamik', zap: 'blitz strom elektrodynamik', thermometer: 'temperatur thermodynamik', flame: 'feuer wärme thermodynamik',
  'flask-conical': 'labor praktikum chemie', microscope: 'mikroskop labor biologie', gauge: 'messen mechanik', cog: 'zahnrad technik mechanik',
  cpu: 'computer informatik', code: 'programmieren informatik', terminal: 'programmieren informatik', lightbulb: 'idee ideen',
  target: 'ziel projekt', rocket: 'rakete projekt', hammer: 'werkzeug projekt', layers: 'ebenen vorlagen', archive: 'archiv', inbox: 'eingang',
  calendar: 'kalender termine', 'calendar-days': 'kalender tagebuch täglich', clock: 'uhr zeit', heart: 'herz privat', house: 'haus zuhause privat',
  user: 'person', users: 'personen gruppe', briefcase: 'arbeit beruf', wallet: 'geld finanzen', plane: 'flugzeug reise ferien', 'map-pin': 'ort reise',
  camera: 'foto', image: 'bild', music: 'musik', film: 'film', dumbbell: 'sport training', utensils: 'essen rezepte', leaf: 'blatt natur', tag: 'stichwort',
};

const isCustom = (color) => /^#[0-9a-f]{6}$/i.test(color ?? '');
const cssColor = (color) => (isCustom(color) ? color : `var(--os-${color in COLORS ? color : DEFAULT_COLOR})`);
const simplify = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---- CSS-Regeln ---- */

// Davor gesetzt, damit die Regeln auch gegen die Symbole eines Themes gewinnen
const ROOT = 'body:is(.theme-light, .theme-dark)';

const dotMask = (radius) => `radial-gradient(circle, #000 calc(var(--os-size) * ${radius}), transparent calc(var(--os-size) * ${radius} + 0.5px))`;
const FOLDER_DOT = dotMask(0.29);
const NOTE_DOT = dotMask(0.17);

const iconMasks = new Map();

function iconMask(icon) {
  if (!iconMasks.has(icon)) {
    const svg = getIcon(icon);
    if (!svg) return null;
    svg.removeAttribute('class');
    const source = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#000');
    iconMasks.set(icon, `url("data:image/svg+xml,${encodeURIComponent(source)}")`);
  }
  return iconMasks.get(icon);
}

/** Die Zeilen im Dateibaum mit genau diesem Pfad (`=`) oder diesem Pfadanfang (`^=`). */
function rows(path, operator = '=') {
  const value = path.replace(/["\\]/g, '\\$&').replace(/\n/g, '\\a ');
  return { folder: `.nav-folder-title[data-path${operator}"${value}"]`, note: `.nav-file-title[data-path${operator}"${value}"]` };
}

const symbolRule = (selector, mask) => `${ROOT} ${selector}::before {
  content: ''; display: inline-block; box-sizing: border-box;
  width: var(--os-size); height: var(--os-size); margin-inline-end: calc(var(--os-size) * 0.44); vertical-align: calc(var(--os-size) * -0.2);
  background: var(--os-active, var(--os-color, var(--os-${DEFAULT_COLOR}))); filter: none;
  -webkit-mask: ${mask} center / contain no-repeat; mask: ${mask} center / contain no-repeat;
}`;

/**
 * Eine Fläche hinter dem ganzen Ordner, aufgeklappt also auch hinter seinem Inhalt. Liegt
 * er in einem anderen farbigen Ordner, wird sie zu einer Karte darin: etwas kräftiger und
 * deckend, damit sich die beiden Farben nicht mischen.
 */
function areaRule(path, color, items) {
  const { folder, note } = rows(path);
  const nested = Object.keys(items).some((other) => path.startsWith(`${other}/`));
  const tint = (percent, base = 'transparent') => `color-mix(in srgb, ${color} ${percent}%, ${base})`;
  const area = `:is(.nav-folder:has(> ${folder}), .nav-file:has(> ${note}))`;
  // Obsidian zieht jede Zeile bis an den linken Rand der Seitenleiste, auch in der Karte
  const indent = 'var(--nav-item-children-margin-start) + var(--nav-item-children-padding-start)';
  const depth = path.split('/').length - 1;
  return `${area} {
  --nav-item-background-hover: ${tint(12)}; --nav-item-background-active: ${tint(22)};
  display: flow-root; overflow: clip; margin-block: 6px;${nested ? ' margin-inline-end: 6px;' : ''}
  border-radius: var(--nav-item-radius); corner-shape: var(--corner-shape);
  background-color: ${nested ? tint(24, 'var(--background-primary)') : tint(13)};
}
${nested ? `${area} .tree-item-self:not(.has-focus) { clip-path: inset(0 0 0 calc(${depth} * (${indent})) round var(--nav-item-radius)); }` : ''}`;
}

function buildCss({ items, style, fallback, inherit }) {
  const palette = (i) => Object.entries(COLORS).map(([key, value]) => `--os-${key}: ${value[i]};`).join(' ');
  const css = [`.theme-light { ${palette(1)} }`, `.theme-dark { ${palette(2)} }`];

  // Ohne eigenes Symbol: Ordner mit Punkt, Notizen nur mit ihrem Namen
  if (fallback === 'dot') {
    css.push(symbolRule('.nav-folder .nav-folder-title .nav-folder-title-content', FOLDER_DOT));
    css.push(`${ROOT} .nav-file .nav-file-title .nav-file-title-content::before { display: none; }`);
  }

  // Kürzere Pfade zuerst: So gewinnt ein Unterordner mit eigener Farbe gegen die geerbte
  for (const path of Object.keys(items).sort((a, b) => a.length - b.length)) {
    const { icon, color } = items[path];
    const own = rows(path);
    const both = (part = '') => `${own.folder}${part}, ${own.note}${part}`;

    css.push(`${both()} { --os-color: ${cssColor(color)}; }`);
    const mask = icon === DOT ? null : iconMask(icon);
    css.push(symbolRule(`${own.folder} .nav-folder-title-content`, mask ?? FOLDER_DOT));
    css.push(symbolRule(`${own.note} .nav-file-title-content`, mask ?? NOTE_DOT));

    if (style === 'text') {
      css.push(`${own.folder} .nav-folder-title-content, ${own.note}:not(.is-active) .nav-file-title-content {
  color: color-mix(in oklab, var(--os-color) 88%, var(--text-normal)); font-weight: var(--font-medium);
}`);
    }
    if (style === 'fill') css.push(areaRule(path, cssColor(color), items));

    if (inherit) {
      const { folder } = rows(`${path}/`, '^=');
      css.push(`${folder} { --os-color: ${cssColor(color)}; }`, symbolRule(`${folder} .nav-folder-title-content`, FOLDER_DOT));
    }
  }
  return css.join('\n');
}

/* ---- Plugin ---- */

module.exports = class FolderSymbolsPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.styleEl = document.head.createEl('style', { attr: { id: 'ordner-symbole-regeln' } });
    this.register(() => this.styleEl.remove());
    this.updateCss();

    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (!(file instanceof TAbstractFile) || file.path === '/') return;
        menu.addItem((item) =>
          item
            .setTitle('Symbol und Farbe …')
            .setIcon('palette')
            .onClick(() => new SymbolModal(this, file.path, file instanceof TFolder).open())
        );
      })
    );

    // Beim Umbenennen und Verschieben wandert die Auswahl mit. Beim Löschen bleibt sie
    // stehen: Kommt der Ordner zurück (Papierkorb, Sync), hat er sein Symbol wieder.
    this.registerEvent(this.app.vault.on('rename', (file, oldPath) => this.movePath(oldPath, file.path)));

    this.addSettingTab(new SymbolSettingTab(this.app, this));
  }

  async loadSettings() {
    const saved = await this.loadData();
    this.settings = { ...DEFAULT_SETTINGS, ...saved, items: { ...saved?.items } };
  }

  /** Die Einstellungen kamen über den Sync von einem anderen Gerät. */
  async onExternalSettingsChange() {
    await this.loadSettings();
    this.updateCss();
  }

  async saveSettings() {
    this.updateCss();
    await this.saveData(this.settings);
  }

  updateCss() {
    this.styleEl.textContent = buildCss(this.settings);
  }

  async movePath(oldPath, newPath) {
    const { items } = this.settings;
    const affected = Object.keys(items).filter((path) => path === oldPath || path.startsWith(`${oldPath}/`));
    if (!affected.length) return;
    for (const path of affected) {
      items[newPath + path.slice(oldPath.length)] = items[path];
      delete items[path];
    }
    await this.saveSettings();
  }
};

/* ---- Auswahl ---- */

class SymbolModal extends Modal {
  constructor(plugin, path, isFolder, onDone) {
    super(plugin.app);
    this.plugin = plugin;
    this.path = path;
    this.isFolder = isFolder;
    this.onDone = onDone;
    this.saved = plugin.settings.items[path];
    this.choice = { icon: DOT, color: 'blau', ...this.saved };
    this.style = plugin.settings.style;
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    const name = this.path.split('/').pop().replace(/\.md$/, '');
    modalEl.addClass('os-modal');
    this.setTitle('Symbol und Farbe');

    const preview = contentEl.createDiv({ cls: 'os-preview' });
    this.previewRow = preview.createDiv({ cls: 'os-preview-row' });
    this.previewIcon = this.previewRow.createSpan({ cls: 'os-symbol' });
    this.previewRow.createSpan({ text: name });

    this.buildColors(contentEl);

    new Setting(contentEl)
      .setName('Farbe anwenden auf')
      .setDesc('Gilt für alle Ordner und Notizen mit eigenem Symbol.')
      .addDropdown((dropdown) =>
        dropdown.addOptions(STYLES).setValue(this.style).onChange((value) => {
          this.style = value;
          this.update();
        })
      );

    const search = contentEl.createEl('input', {
      cls: 'os-search',
      attr: { type: 'search', placeholder: 'Symbol suchen, z. B. Atom oder Buch', 'aria-label': 'Symbol suchen' },
    });
    search.addEventListener('input', () => this.showIcons(search.value));
    this.gridEl = contentEl.createDiv({ cls: 'os-grid' });
    this.showIcons('');

    const buttons = new Setting(contentEl).setClass('os-buttons');
    if (this.saved) buttons.addButton((button) => button.setButtonText('Entfernen').setWarning().onClick(() => this.finish(null)));
    buttons
      .addButton((button) => button.setButtonText('Abbrechen').onClick(() => this.close()))
      .addButton((button) => button.setButtonText('Sichern').setCta().onClick(() => this.finish(this.choice)));

    this.update();
    // Obsidian fokussiert nach onOpen das erste Element. Auf dem Handy bleibt es dabei,
    // sonst ginge gleich die Tastatur auf.
    if (!Platform.isMobile) window.setTimeout(() => search.focus());
  }

  onClose() {
    this.observer?.disconnect();
    this.contentEl.empty();
  }

  buildColors(parent) {
    const list = parent.createDiv({ cls: 'os-colors', attr: { role: 'group', 'aria-label': 'Farbe' } });
    this.colorButtons = Object.entries(COLORS).map(([key, [label]]) => {
      const button = list.createEl('button', { cls: 'os-color clickable-icon', attr: { type: 'button', 'aria-label': label } });
      button.style.setProperty('--os-color', cssColor(key));
      button.addEventListener('click', () => this.setColor(key));
      return { key, button };
    });
    this.customColor = list.createEl('input', { cls: 'os-color-custom', attr: { type: 'color', 'aria-label': 'Eigene Farbe' } });
    this.customColor.value = isCustom(this.choice.color) ? this.choice.color : '#8e8e93';
    this.customColor.addEventListener('input', () => this.setColor(this.customColor.value));
  }

  setColor(color) {
    this.choice.color = color;
    this.update();
  }

  /** Treffer in Portionen zeichnen: Es gibt rund 2000 Symbole. */
  showIcons(query) {
    const words = simplify(query).split(/\s+/).filter(Boolean);
    const available = new Set(getIconIds().map((id) => id.replace(/^lucide-/, '')));
    const suggested = Object.keys(SUGGESTIONS).filter((id) => available.has(id));
    const others = [...available].filter((id) => !(id in SUGGESTIONS)).sort();
    const matches = [DOT, ...suggested, ...others].filter((id) => {
      const text = `${id} ${simplify(SUGGESTIONS[id] ?? '')}`;
      return words.every((word) => text.includes(word));
    });

    this.observer?.disconnect();
    this.gridEl.empty();
    this.gridEl.scrollTop = 0;
    if (!matches.length) {
      this.gridEl.createDiv({ cls: 'os-empty', text: 'Kein Symbol gefunden. Englische Begriffe treffen oft besser.' });
      return;
    }

    let shown = 0;
    const end = createDiv({ cls: 'os-grid-end' });
    const showMore = () => {
      for (const id of matches.slice(shown, shown + PAGE_SIZE)) this.gridEl.append(this.iconButton(id));
      shown += PAGE_SIZE;
      if (shown < matches.length) this.gridEl.append(end);
      else end.remove();
    };
    showMore();
    this.observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && showMore(), {
      root: this.gridEl,
      rootMargin: '200px',
    });
    this.observer.observe(end);
  }

  iconButton(id) {
    const button = createEl('button', { cls: 'os-icon clickable-icon', attr: { type: 'button', 'aria-label': id === DOT ? 'Punkt' : id, 'data-icon': id } });
    if (id === DOT) button.createSpan({ cls: 'os-dot' });
    else setIcon(button, id);
    button.setAttribute('aria-pressed', String(id === this.choice.icon));
    button.addEventListener('click', () => {
      this.choice.icon = id;
      this.update();
    });
    return button;
  }

  update() {
    const { icon, color } = this.choice;
    this.modalEl.style.setProperty('--os-color', cssColor(color));
    this.previewRow.dataset.style = this.style;
    this.previewIcon.empty();
    if (icon === DOT) this.previewIcon.createSpan({ cls: this.isFolder ? 'os-dot' : 'os-dot os-dot-small' });
    else setIcon(this.previewIcon, icon);
    for (const { key, button } of this.colorButtons) button.setAttribute('aria-pressed', String(key === color));
    this.customColor.toggleClass('is-selected', isCustom(color));
    for (const button of this.gridEl.querySelectorAll('.os-icon')) button.setAttribute('aria-pressed', String(button.dataset.icon === icon));
  }

  async finish(choice) {
    const { settings } = this.plugin;
    if (choice) {
      settings.items[this.path] = { ...choice };
      settings.style = this.style;
    } else {
      delete settings.items[this.path];
    }
    this.close();
    await this.plugin.saveSettings();
    this.onDone?.();
  }
}

/* ---- Einstellungen ---- */

class SymbolSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl, plugin } = this;
    const { settings } = plugin;
    const change = (key) => async (value) => {
      settings[key] = value;
      await plugin.saveSettings();
    };
    containerEl.empty();

    new Setting(containerEl)
      .setName('Farbe anwenden auf')
      .addDropdown((dropdown) => dropdown.addOptions(STYLES).setValue(settings.style).onChange(change('style')));
    new Setting(containerEl)
      .setName('Farbe vererben')
      .setDesc('Unterordner ohne eigenes Symbol bekommen einen Punkt in der Farbe ihres Ordners.')
      .addToggle((toggle) => toggle.setValue(settings.inherit).onChange(change('inherit')));
    new Setting(containerEl)
      .setName('Ohne eigene Auswahl')
      .setDesc('Ordner und Notizen, für die du nichts gewählt hast.')
      .addDropdown((dropdown) =>
        dropdown.addOptions({ dot: 'Punkt, Notizen nur mit Namen', theme: 'Symbole des Themes' }).setValue(settings.fallback).onChange(change('fallback'))
      );

    new Setting(containerEl).setName('Eigene Symbole').setHeading();
    const paths = Object.keys(settings.items).sort((a, b) => a.localeCompare(b, 'de'));
    if (!paths.length) {
      new Setting(containerEl).setDesc('Noch keine. Rechtsklick auf einen Ordner oder eine Notiz, dann «Symbol und Farbe …».');
    }
    for (const path of paths) {
      const file = this.app.vault.getAbstractFileByPath(path);
      const { icon, color } = settings.items[path];
      const row = new Setting(containerEl).setName(path);
      if (!file) row.setDesc('Nicht im Vault gefunden');
      const symbol = createSpan({ cls: 'os-symbol' });
      symbol.style.setProperty('--os-color', cssColor(color));
      if (icon === DOT) symbol.createSpan({ cls: 'os-dot' });
      else setIcon(symbol, icon);
      row.nameEl.prepend(symbol);
      row
        .addExtraButton((button) =>
          button
            .setIcon('pencil')
            .setTooltip('Ändern')
            .onClick(() => new SymbolModal(plugin, path, !file || file instanceof TFolder, () => this.display()).open())
        )
        .addExtraButton((button) =>
          button
            .setIcon('trash-2')
            .setTooltip('Entfernen')
            .onClick(async () => {
              delete settings.items[path];
              await plugin.saveSettings();
              this.display();
            })
        );
    }
  }
}
