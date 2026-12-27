/*
 * Callout-Stile – Aussehen und Farben von Callouts an einem Ort verwalten.
 *
 * Ein Stil ist ein Stück CSS, das für ein einzelnes Callout geschrieben ist. Jeder
 * Eintrag in der Callout-Liste nennt die Namen, für die er gilt ([!satz], [!lemma] …),
 * seine Farbe und seinen Stil. Daraus schreibt das Plugin die CSS-Regeln: Der Text eines
 * Stils landet unverändert in `.callout:is(…) { … }`, verschachteltes CSS inbegriffen.
 */
'use strict';

const { Plugin, Modal, Notice, PluginSettingTab, Setting, AbstractInputSuggest, getIconIds, setIcon } = require('obsidian');

// Schlüssel → [Name, hell, dunkel kräftig, dunkel sanft]
const COLORS = {
  gruen: ['Grün', '#35794b', '#5fbf82', '#7cc492'],
  salbei: ['Salbei', '#537559', '#8dc29a', '#9dbfa2'],
  petrol: ['Petrol', '#1f7780', '#4db8c0', '#6cbfc4'],
  blau: ['Blau', '#3a6fb5', '#649fee', '#7aa7e0'],
  violett: ['Violett', '#7657b8', '#a588ec', '#b19be4'],
  rosa: ['Rosa', '#b14d74', '#ea7fa8', '#e394b0'],
  rot: ['Rot', '#b04741', '#e5746c', '#e08a84'],
  orange: ['Orange', '#9f5613', '#ea9b4f', '#e3a56a'],
  ocker: ['Ocker', '#866210', '#e0b341', '#dcb766'],
  grau: ['Grau', '#6e6e73', '#a1a1a6', '#a1a1a6'],
  schrift: ['Schriftfarbe', 'var(--text-normal)', 'var(--text-normal)', 'var(--text-normal)'],
};

const DARK_TONES = { strong: 'Kräftig', soft: 'Sanft' };

const DEFAULT_SETTINGS = {
  dark: 'strong',
  styles: [
    {
      id: 'balken',
      name: 'Balken',
      css: `/* Getönte Fläche mit Balken links */
border: none;
border-inline-start: 3px solid var(--callout-color);
border-radius: 3px 8px 8px 3px;
background-color: color-mix(in srgb, var(--callout-color) var(--callout-tint), transparent);

> .callout-title > .callout-title-inner {
  color: var(--callout-color);
}

> .callout-title > .callout-icon {
  display: none;
}`,
    },
    {
      id: 'rahmen',
      name: 'Rahmen',
      css: `/* Rahmen ringsum, keine Fläche */
border: 2px solid color-mix(in srgb, var(--callout-color) 45%, transparent);
border-radius: 8px;
background-color: transparent;

> .callout-title > .callout-title-inner {
  color: var(--callout-color);
}

> .callout-title > .callout-icon {
  display: none;
}`,
    },
    {
      id: 'notiz',
      name: 'Notiz',
      css: `/* Ruhige graue Fläche, nur das Icon ist farbig */
border: none;
border-radius: 10px;
background-color: color-mix(in srgb, var(--text-normal) 5%, transparent);

> .callout-title > .callout-title-inner {
  color: var(--text-normal);
}`,
    },
  ],
  callouts: [
    { names: ['definition'], color: 'gruen', style: 'balken' },
    { names: ['satz', 'theorem', 'lemma', 'korollar', 'corollary', 'axiom'], color: 'orange', style: 'balken' },
    { names: ['beweis', 'proof'], color: 'rot', style: 'rahmen' },
    { names: ['beispiel', 'example', 'aufgabe', 'exercise', 'loesung', 'solution'], color: 'schrift', style: 'rahmen' },
    { names: ['note'], color: 'blau', style: 'notiz' },
    { names: ['info', 'todo', 'abstract', 'summary', 'tldr'], color: 'petrol', style: 'notiz' },
    { names: ['tip', 'hint', 'important'], color: 'salbei', style: 'notiz' },
    { names: ['success', 'check', 'done'], color: 'gruen', style: 'notiz' },
    { names: ['question', 'help', 'faq'], color: 'violett', style: 'notiz' },
    { names: ['warning', 'caution', 'attention'], color: 'ocker', style: 'notiz' },
    { names: ['danger', 'error', 'bug', 'failure', 'fail', 'missing'], color: 'rot', style: 'notiz' },
    { names: ['quote', 'cite'], color: 'grau', style: 'notiz' },
  ],
};

const STYLE_HELP = [
  ['var(--callout-color)', 'die Farbe des Callouts'],
  ['var(--callout-tint)', 'Stärke der Tönung, passend zu hell und dunkel'],
  ['> .callout-title { … }', 'die Titelzeile'],
  ['> .callout-title > .callout-icon { … }', 'das Icon'],
  ['> .callout-content { … }', 'der Inhalt, mit color seine Textfarbe'],
];

const PREVIEW_NAME = 'callout-stile-vorschau';

/* ---- CSS-Regeln ---- */

const quote = (text) => `"${text.replace(/["\\]/g, '\\$&')}"`;
const selector = (names) => `.callout:is(${names.map((name) => `[data-callout=${quote(name)}]`).join(', ')})`;

/** Eine Farbe ist ein Schlüssel aus COLORS oder ein eigenes Paar { light, dark }. */
function colorRules(target, color) {
  if (typeof color === 'object') {
    return `.theme-light ${target} { --callout-color: ${color.light}; }\n.theme-dark ${target} { --callout-color: ${color.dark}; }`;
  }
  return `${target}${target} { --callout-color: var(--cs-${color in COLORS ? color : 'grau'}); }`;
}

/** Icon zeigen oder weglassen. Ohne eigene Wahl entscheidet das CSS des Stils. */
function iconRule(target, showIcon) {
  if (showIcon === undefined) return '';
  return `${target}${target} > .callout-title > .callout-icon { display: ${showIcon ? 'flex' : 'none'}; }`;
}

function paletteRules(dark) {
  const palette = (i) => Object.entries(COLORS).map(([key, values]) => `--cs-${key}: ${values[i]};`).join(' ');
  return `.theme-light { ${palette(1)} --callout-tint: 10%; }
.theme-dark { ${palette(dark === 'soft' ? 3 : 2)} --callout-tint: ${dark === 'soft' ? '10%' : '13%'}; }`;
}

/** Was an einem Stil nicht stimmt, oder null. Ein offener Block würde alles danach verschlucken. */
function styleProblem(css) {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1).)*\1/g, '');
  if (bare.includes('/*')) return 'Ein Kommentar ist nicht geschlossen: */ fehlt.';
  let open = 0;
  for (const char of bare) {
    if (char === '{') open++;
    if (char === '}' && --open < 0) return 'Eine } ist zu viel.';
  }
  return open ? 'Eine } fehlt.' : null;
}

function buildCss({ dark, styles, callouts }) {
  const css = [paletteRules(dark)];
  for (const { names, color, icon } of callouts) {
    css.push(colorRules(selector(names), color));
    if (icon) css.push(`${selector(names)} { --callout-icon: ${icon}; }`);
  }
  for (const { names, showIcon } of callouts) css.push(iconRule(selector(names), showIcon));
  for (const style of styles) {
    const names = callouts.filter((callout) => callout.style === style.id).flatMap((callout) => callout.names);
    if (names.length && !styleProblem(style.css)) css.push(`/* ${style.name.replace(/\*\//g, '')} */\n${selector(names)} {\n${style.css}\n}`);
  }
  return css.filter(Boolean).join('\n\n');
}

/* ---- Plugin ---- */

module.exports = class CalloutStylesPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.defaultIcons = new Map();
    // Andere Fenster (Einstellungen, ausgekoppelte Notizen) übernehmen die Regeln von selbst
    this.styleEl = document.head.createEl('style', { attr: { id: 'callout-stile-regeln' } });
    this.register(() => {
      this.styleEl.remove();
      this.refreshIcons();
    });
    this.updateCss();
    this.app.workspace.onLayoutReady(() => this.refreshIcons());
    this.addSettingTab(new CalloutSettingTab(this.app, this));
  }

  async loadSettings() {
    this.settings = { ...structuredClone(DEFAULT_SETTINGS), ...(await this.loadData()) };
  }

  /** Die Einstellungen kamen über den Sync von einem anderen Gerät. */
  async onExternalSettingsChange() {
    await this.loadSettings();
    this.updateCss();
    this.refreshIcons();
  }

  async saveSettings() {
    this.updateCss();
    await this.saveData(this.settings);
    this.refreshIcons();
  }

  updateCss() {
    this.styleEl.textContent = buildCss(this.settings);
    this.app.workspace.trigger('css-change');
  }

  /** Obsidian zeichnet das Icon nur einmal; offene Notizen bekommen ein geändertes hier. */
  refreshIcons() {
    this.app.workspace.iterateAllLeaves(({ view }) => {
      for (const el of view.containerEl.querySelectorAll('.callout:not([data-callout-icon]) > .callout-title > .callout-icon')) {
        setIcon(el, getComputedStyle(el).getPropertyValue('--callout-icon').trim());
      }
    });
  }

  /** Das Icon, das ein Callout ohne eigene Wahl von Obsidian oder dem Theme bekommt. */
  defaultIcon(name) {
    if (!this.defaultIcons.has(name)) {
      const probe = document.body.createDiv({ cls: 'callout', attr: { 'data-callout': name } });
      this.styleEl.disabled = true;
      this.defaultIcons.set(name, getComputedStyle(probe).getPropertyValue('--callout-icon').trim());
      this.styleEl.disabled = false;
      probe.remove();
    }
    return this.defaultIcons.get(name);
  }
};

/* ---- Vorschau ---- */

/** Ein Callout wie in einer Notiz. */
function drawCallout(parent, name, title, text, icon) {
  const callout = parent.createDiv({ cls: 'callout', attr: { 'data-callout': name } });
  const titleEl = callout.createDiv({ cls: 'callout-title' });
  setIcon(titleEl.createDiv({ cls: 'callout-icon' }), icon);
  titleEl.createDiv({ cls: 'callout-title-inner', text: title });
  callout.createDiv({ cls: 'callout-content' }).createEl('p', { text });
  return callout;
}

/** Ob das Callout sein Icon zeigt, egal ob das ein Stil oder der Knopf entschieden hat. */
const showsIcon = (calloutEl) => getComputedStyle(calloutEl.querySelector('.callout-icon')).display !== 'none';

/** Zeigt einen Entwurf, ohne dass gespeicherte Regeln hineinspielen: eigener Callout-Name, eigene Regeln. */
class Preview {
  constructor(parent, plugin) {
    this.plugin = plugin;
    this.boxEl = parent.createDiv({ cls: 'cs-preview markdown-rendered' });
    this.styleEl = parent.createEl('style');
  }

  show({ name, color, icon, showIcon, css }) {
    const target = selector([PREVIEW_NAME]);
    const rules = [colorRules(target, color)];
    if (css && !styleProblem(css)) rules.push(`${target} {\n${css}\n}`);
    rules.push(iconRule(target, showIcon));
    this.styleEl.textContent = rules.join('\n');
    this.boxEl.empty();
    this.calloutEl = drawCallout(this.boxEl, PREVIEW_NAME, name.charAt(0).toUpperCase() + name.slice(1), 'So sieht der Text in diesem Callout aus.', icon || this.plugin.defaultIcon(name));
  }
}

/* ---- Stil bearbeiten ---- */

class StyleModal extends Modal {
  constructor(plugin, style, onDone) {
    super(plugin.app);
    this.plugin = plugin;
    this.style = style;
    this.draft = { ...style };
    this.onDone = onDone;
  }

  onOpen() {
    const { contentEl, draft, plugin } = this;
    this.modalEl.addClass('cs-modal');
    this.setTitle(`Stil «${draft.name}»`);

    const preview = new Preview(contentEl, plugin);
    const user = plugin.settings.callouts.find((callout) => callout.style === draft.id);
    const showDraft = () => preview.show({ name: user?.names[0] ?? 'Beispiel', color: user?.color ?? 'blau', icon: user?.icon, showIcon: user?.showIcon, css: draft.css });

    new Setting(contentEl).setName('Name').addText((text) => text.setValue(draft.name).onChange((value) => (draft.name = value)));

    const label = contentEl.createEl('label', { cls: 'cs-label', text: 'CSS' });
    const editor = contentEl.createEl('textarea', { cls: 'cs-editor', attr: { spellcheck: 'false', rows: '12' } });
    label.htmlFor = editor.id = 'cs-editor';
    editor.value = draft.css;
    const problemEl = contentEl.createDiv({ cls: 'cs-problem', attr: { role: 'status' } });
    editor.addEventListener('input', () => {
      draft.css = editor.value;
      problemEl.setText(styleProblem(draft.css) ?? '');
      showDraft();
    });

    const help = contentEl.createEl('details', { cls: 'cs-help' });
    help.createEl('summary', { text: 'Was du verwenden kannst' });
    const list = help.createEl('dl');
    for (const [code, meaning] of STYLE_HELP) {
      list.createEl('dt').createEl('code', { text: code });
      list.createEl('dd', { text: meaning });
    }

    addButtons(this, () => this.save(problemEl));
    showDraft();
  }

  async save(problemEl) {
    const { draft, plugin } = this;
    draft.name = draft.name.trim();
    const problem = draft.name ? styleProblem(draft.css) : 'Der Stil braucht einen Namen.';
    if (problem) return void problemEl.setText(problem);
    Object.assign(this.style, draft);
    if (!plugin.settings.styles.includes(this.style)) plugin.settings.styles.push(this.style);
    await plugin.saveSettings();
    this.close();
    this.onDone();
  }

  onClose() {
    this.contentEl.empty();
  }
}

/* ---- Callout bearbeiten ---- */

class CalloutModal extends Modal {
  constructor(plugin, callout, onDone) {
    super(plugin.app);
    this.plugin = plugin;
    this.callout = callout;
    this.draft = structuredClone(callout);
    this.onDone = onDone;
  }

  onOpen() {
    const { contentEl, draft, plugin } = this;
    this.modalEl.addClass('cs-modal');
    this.setTitle(draft.names.length ? `Callout «${draft.names[0]}»` : 'Neues Callout');
    this.preview = new Preview(contentEl, plugin);

    new Setting(contentEl)
      .setName('Namen')
      .setDesc('Mit Komma getrennt. «satz, lemma» gilt für > [!satz] und > [!lemma].')
      .addText((text) =>
        text
          .setPlaceholder('satz, lemma')
          .setValue(draft.names.join(', '))
          .onChange((value) => {
            draft.names = [...new Set(value.split(',').map((name) => name.trim().toLowerCase()).filter(Boolean))];
            this.update();
          })
      );
    new Setting(contentEl).setName('Stil').addDropdown((dropdown) =>
      dropdown
        .addOptions({ '': 'Wie im Theme', ...Object.fromEntries(plugin.settings.styles.map((style) => [style.id, style.name])) })
        .setValue(draft.style)
        .onChange((value) => {
          draft.style = value;
          this.update();
        })
    );
    new Setting(contentEl)
      .setName('Icon zeigen')
      .addToggle((toggle) => {
        this.iconToggle = toggle;
        toggle.onChange((value) => {
          // Auch update() stellt den Schalter; nur ein Unterschied zur Vorschau ist eine Wahl
          if (value === showsIcon(this.preview.calloutEl)) return;
          draft.showIcon = value;
          this.update();
        });
      });
    this.iconSetting = new Setting(contentEl)
      .setName('Icon')
      .setDesc('Name eines Lucide-Icons, z. B. star. Leer lassen für das übliche.')
      .addText((text) => {
        const change = (value) => {
          draft.icon = value.trim();
          this.update();
        };
        text.setValue(draft.icon ?? '').onChange(change);
        new IconSuggest(this.app, text.inputEl, change);
      });
    this.buildColors();

    this.problemEl = contentEl.createDiv({ cls: 'cs-problem', attr: { role: 'status' } });
    addButtons(this, () => this.save());
    this.update();
  }

  buildColors() {
    const { contentEl, draft } = this;
    contentEl.createDiv({ cls: 'cs-label', text: 'Farbe' });
    const list = contentEl.createDiv({ cls: 'cs-colors', attr: { role: 'group', 'aria-label': 'Farbe' } });
    this.swatches = Object.entries(COLORS).map(([key, [label]]) => {
      const button = list.createEl('button', { cls: 'cs-color clickable-icon', attr: { type: 'button', 'aria-label': label } });
      button.style.setProperty('--cs-swatch', `var(--cs-${key})`);
      button.addEventListener('click', () => {
        draft.color = key;
        this.update();
      });
      return { key, button };
    });

    this.customSetting = new Setting(contentEl).setName('Eigene Farbe').setDesc('Links für den hellen, rechts für den dunklen Modus.');
    this.pickers = [['light', 'Eigene Farbe, hell'], ['dark', 'Eigene Farbe, dunkel']].map(([mode, label]) => {
      this.customSetting.addColorPicker((picker) =>
        picker.onChange((value) => {
          draft.color = { ...this.colorPair(), [mode]: value };
          this.update();
        })
      );
      const input = [...this.customSetting.controlEl.querySelectorAll('input[type="color"]')].pop();
      input.setAttribute('aria-label', label);
      return { mode, input };
    });
  }

  /** Die gewählte Farbe als Paar aus hell und dunkel, als Ausgangspunkt für eine eigene. */
  colorPair() {
    const { color } = this.draft;
    if (typeof color === 'object') return color;
    const [, light, strong, soft] = COLORS[color] ?? COLORS.grau;
    if (color === 'schrift') return { light: '#222222', dark: '#dadada' };
    return { light, dark: this.plugin.settings.dark === 'soft' ? soft : strong };
  }

  update() {
    const { draft, plugin } = this;
    const css = plugin.settings.styles.find((style) => style.id === draft.style)?.css;
    this.preview.show({ name: draft.names[0] ?? 'Neues Callout', color: draft.color, icon: draft.icon, showIcon: draft.showIcon, css });
    const visible = showsIcon(this.preview.calloutEl);
    this.iconToggle.setValue(visible);
    this.iconSetting.settingEl.toggle(visible);
    for (const { key, button } of this.swatches) button.setAttribute('aria-pressed', String(key === draft.color));
    for (const { mode, input } of this.pickers) input.value = this.colorPair()[mode];
    this.problemEl.empty();
    this.customSetting.settingEl.toggleClass('is-selected', typeof draft.color === 'object');
  }

  async save() {
    const { draft, plugin } = this;
    const others = plugin.settings.callouts.filter((callout) => callout !== this.callout).flatMap((callout) => callout.names);
    const taken = draft.names.filter((name) => others.includes(name));
    if (!draft.names.length) return void this.problemEl.setText('Das Callout braucht mindestens einen Namen.');
    if (taken.length) return void this.problemEl.setText(`Schon in einem anderen Eintrag: ${taken.join(', ')}.`);
    if (draft.icon && !getIconIds().some((id) => id.replace(/^lucide-/, '') === draft.icon.replace(/^lucide-/, ''))) {
      return void this.problemEl.setText(`Das Icon «${draft.icon}» gibt es nicht.`);
    }
    Object.assign(this.callout, draft);
    if (!draft.icon) delete this.callout.icon;
    if (!plugin.settings.callouts.includes(this.callout)) plugin.settings.callouts.push(this.callout);
    await plugin.saveSettings();
    this.close();
    this.onDone();
  }

  onClose() {
    this.contentEl.empty();
  }
}

class IconSuggest extends AbstractInputSuggest {
  constructor(app, inputEl, onPick) {
    super(app, inputEl);
    this.inputEl = inputEl;
    this.onPick = onPick;
  }

  getSuggestions(query) {
    const word = query.trim().toLowerCase();
    if (!word) return [];
    const ids = getIconIds().map((id) => id.replace(/^lucide-/, ''));
    // Treffer am Anfang des Namens zuerst, kurze Namen vor langen
    const rank = (id) => (id.startsWith(word) ? 0 : 1000) + id.length;
    return ids.filter((id) => id.includes(word)).sort((a, b) => rank(a) - rank(b)).slice(0, 30);
  }

  renderSuggestion(id, el) {
    el.addClass('cs-suggestion');
    setIcon(el.createSpan(), id);
    el.createSpan({ text: id });
  }

  selectSuggestion(id) {
    this.inputEl.value = id;
    this.onPick(id);
    this.close();
  }
}

function addButtons(modal, onSave) {
  new Setting(modal.contentEl)
    .setClass('cs-buttons')
    .addButton((button) => button.setButtonText('Abbrechen').onClick(() => modal.close()))
    .addButton((button) => button.setButtonText('Sichern').setCta().onClick(onSave));
}

/* ---- Einstellungen ---- */

class CalloutSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl, plugin } = this;
    const { settings } = plugin;
    const redraw = () => this.display();
    const scrollTop = containerEl.scrollTop;
    containerEl.empty();
    containerEl.addClass('cs-settings');

    new Setting(containerEl)
      .setName('Farben im dunklen Modus')
      .addDropdown((dropdown) =>
        dropdown
          .addOptions(DARK_TONES)
          .setValue(settings.dark)
          .onChange(async (value) => {
            settings.dark = value;
            await plugin.saveSettings();
            redraw();
          })
      );

    new Setting(containerEl)
      .setName('Stile')
      .setDesc('Ein Stil ist CSS, das du einmal schreibst und auf mehrere Callouts anwendest.')
      .setHeading()
      .addButton((button) =>
        button.setButtonText('Neuer Stil').onClick(() => this.editStyle({ id: `stil-${Date.now()}`, name: 'Neuer Stil', css: settings.styles[0]?.css ?? '' }))
      );
    for (const style of settings.styles) this.styleRow(style);

    new Setting(containerEl)
      .setName('Callouts')
      .setDesc('Welche Farbe und welchen Stil die einzelnen Callouts haben.')
      .setHeading()
      .addButton((button) =>
        button.setButtonText('Neues Callout').onClick(() => this.editCallout({ names: [], color: 'blau', style: settings.styles[0]?.id ?? '' }))
      );
    for (const callout of settings.callouts) this.calloutRow(callout);
    containerEl.scrollTop = scrollTop;
  }

  editStyle(style) {
    new StyleModal(this.plugin, style, () => this.display()).open();
  }

  editCallout(callout) {
    new CalloutModal(this.plugin, callout, () => this.display()).open();
  }

  styleRow(style) {
    const { plugin } = this;
    const { callouts, styles } = plugin.settings;
    const users = callouts.filter((callout) => callout.style === style.id).map((callout) => callout.names[0]);
    new Setting(this.containerEl)
      .setName(style.name)
      .setDesc(users.length ? users.join(', ') : 'Noch nicht verwendet')
      .addExtraButton((button) => button.setIcon('pencil').setTooltip('Bearbeiten').onClick(() => this.editStyle(style)))
      .addExtraButton((button) =>
        button
          .setIcon('copy')
          .setTooltip('Duplizieren')
          .onClick(() => this.editStyle({ ...style, id: `stil-${Date.now()}`, name: `${style.name} Kopie` }))
      )
      .addExtraButton((button) =>
        button
          .setIcon('trash-2')
          .setTooltip('Löschen')
          .onClick(async () => {
            if (users.length) return void new Notice(`«${style.name}» wird noch verwendet: ${users.join(', ')}.`);
            styles.remove(style);
            await plugin.saveSettings();
            this.display();
          })
      );
  }

  calloutRow(callout) {
    const { plugin } = this;
    const row = new Setting(this.containerEl).setClass('cs-callout-row');
    const [first, ...others] = callout.names;
    const preview = row.infoEl.createDiv({ cls: 'cs-row-preview markdown-rendered' });
    const text = others.length ? `Auch für ${others.join(', ')}` : 'Nur für diesen Namen';
    drawCallout(preview, first, first.charAt(0).toUpperCase() + first.slice(1), text, callout.icon || plugin.defaultIcon(first));
    row
      .addExtraButton((button) => button.setIcon('pencil').setTooltip('Bearbeiten').onClick(() => this.editCallout(callout)))
      .addExtraButton((button) =>
        button
          .setIcon('trash-2')
          .setTooltip('Entfernen')
          .onClick(async () => {
            plugin.settings.callouts.remove(callout);
            await plugin.saveSettings();
            this.display();
          })
      );
  }
}
