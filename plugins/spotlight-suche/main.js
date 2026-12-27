const {
  Component,
  Keymap,
  MarkdownRenderer,
  Notice,
  Plugin,
  SuggestModal,
  finishRenderMath,
  getIcon,
  loadMathJax,
  renderMath,
  setIcon,
  setTooltip,
} = require("obsidian");

const EIGENE_SUCHE = "global-search:open"; // Befehl von Obsidian für die Suche in der Seitenleiste
const HOECHSTENS = 30; // Notizen in der Liste
const PAUSE = 120; // ms ohne neue Auswahl, erst dann wird die Vorschau gerendert
const PORTION = 6; // Abschnitte einer Notiz, die auf einmal dazukommen
const VORRAT = 400; // px über und unter dem sichtbaren Teil, die schon gerendert sind

module.exports = class SpotlightSuche extends Plugin {
  onload() {
    // ⌘⇧F gehört sonst Obsidians eigener Suche, und bei gleichem Standardkürzel gewinnt sie.
    // Sie gibt es ab, solange dieses Plugin läuft. Eigene Kürzel aus den Einstellungen gehen vor.
    const { hotkeyManager } = this.app;
    const bisher = hotkeyManager.getDefaultHotkeys(EIGENE_SUCHE);
    if (bisher) {
      hotkeyManager.removeDefaultHotkeys(EIGENE_SUCHE);
      this.register(() => hotkeyManager.addDefaultHotkeys(EIGENE_SUCHE, bisher));
    }

    this.addCommand({
      id: "suchen",
      name: "Notizen durchsuchen",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "F" }],
      callback: () => {
        if (window.omnisearch) new Suche(this.app).open();
        else new Notice("Die Suche braucht das Plugin Omnisearch. Installiere es und schalte es ein.");
      },
    });
  }
};

class Suche extends SuggestModal {
  constructor(app) {
    super(app);
    this.limit = HOECHSTENS;
    this.emptyStateText = "Keine Treffer";
    this.setPlaceholder("Notizen durchsuchen");
    this.modalEl.addClasses(["spotlight-suche", "ist-leer"]);

    const koerper = this.modalEl.createDiv("suche-koerper");
    koerper.append(this.resultContainerEl);
    this.vorschau = new Vorschau(app, koerper.createDiv("suche-vorschau"), this);

    // Ein Klick wählt, ein Doppelklick öffnet. Mit dem Zeiger über der Liste bleibt die
    // Auswahl stehen, sonst wechselt die Vorschau auf dem Weg zu ihr.
    this.chooser.shouldSelectOnHover(false);
    this.resultContainerEl.addEventListener("mousedown", (e) => e.preventDefault()); // Fokus bleibt im Suchfeld
    const tab = (umschalt, schritt) =>
      this.scope.register(umschalt, "Tab", () => {
        this.vorschau.springe(schritt);
        return false; // sonst wandert der Fokus aus dem Suchfeld
      });
    tab([], 1);
    tab(["Shift"], -1);
    // Wie im Quick Switcher: Cmd + Enter öffnet einen neuen Tab, mit Alt daneben.
    for (const tasten of [["Mod"], ["Mod", "Alt"]])
      this.scope.register(tasten, "Enter", (e) => {
        this.selectActiveSuggestion(e);
        return false;
      });

    this.notizen = new Map(); // Datei -> gelesene Notiz, solange das Fenster offen ist
    this.neuSuchen = () => this.inputEl.value.trim() && this.updateSuggestions();
  }

  onOpen() {
    super.onOpen();
    this.mathe = loadMathJax();
    window.omnisearch.registerOnIndexed(this.neuSuchen); // falls Omnisearch noch indexiert
    window.omnisearch.refreshIndex(); // nimmt Notizen auf, die sich geändert haben
  }

  onClose() {
    super.onClose();
    window.omnisearch?.unregisterOnIndexed(this.neuSuchen);
    this.vorschau.schliesse();
  }

  async getSuggestions(eingabe) {
    const treffer = eingabe.trim() ? await window.omnisearch.search(eingabe) : [];
    await this.mathe;
    const begriffe = falte(eingabe).match(/[\p{L}\p{N}]+/gu) ?? [];
    const liste = await Promise.all(
      treffer
        .filter((t) => t.score > 0) // 0 haben Notizen, die einen Treffer nur einbetten
        .slice(0, HOECHSTENS)
        .map((t) => this.lies(t, begriffe))
    );
    // Eine ältere Suche, die erst jetzt fertig ist, darf die neue Liste nicht ersetzen.
    if (this.inputEl.value !== eingabe) return new Promise(() => {});
    this.modalEl.toggleClass("ist-leer", !eingabe.trim());
    this.modalEl.toggleClass("ohne-treffer", !liste.length);
    if (!liste.length) this.vorschau.schliesse();
    return liste;
  }

  async lies({ path, foundWords, matches }, begriffe) {
    const datei = this.app.vault.getFileByPath(path);
    if (!this.notizen.has(datei)) this.notizen.set(datei, await lies(this.app, datei));
    const notiz = this.notizen.get(datei);
    const muster = suchmuster(foundWords);
    const stellen = datei.extension === "md" ? finde(notiz, muster, matches) : [];
    return { ...notiz, muster, stellen, nr: beste(notiz, stellen, begriffe) };
  }

  renderSuggestion(t, el) {
    el.addClass("mod-complex");
    const { icon, farbe } = symbol(this.app, t.datei);
    const bild = el.createDiv("suche-symbol");
    setIcon(bild, icon);
    bild.style.setProperty("--suche-farbe", farbe);
    const inhalt = el.createDiv("suggestion-content");
    schreibe(inhalt.createDiv("suggestion-title"), titel(t.datei), t.muster);
    auszug(inhalt.createDiv("suggestion-note"), t);
  }

  onSelectedChange(t) {
    this.vorschau.zeige(t);
  }

  selectSuggestion(t, e) {
    if (e.type === "click" && e.detail === 1 && !Keymap.isModEvent(e)) return;
    super.selectSuggestion(t, e);
  }

  onChooseSuggestion({ datei, text, stellen, nr }, e) {
    const stelle = stellen[nr];
    const match = stelle && { content: text, matches: [[stelle.von, stelle.bis]] };
    this.app.workspace.getLeaf(Keymap.isModEvent(e)).openFile(datei, { active: true, eState: { focus: true, match } });
  }
}

// Zeigt die Notiz abschnittsweise: zuerst nur, was um die Fundstelle steht, der Rest kommt
// beim Scrollen oder Springen dazu. Eine lange Notiz ganz zu rendern dauert zu lange, um
// beim Tippen mitzuhalten.
class Vorschau {
  constructor(app, el, fenster) {
    this.app = app;
    this.fenster = fenster;
    this.lauf = 0;

    const kopf = el.createDiv("suche-blatt-kopf");
    const namen = kopf.createDiv("suche-blatt-namen");
    this.titel = namen.createDiv("suche-blatt-titel");
    this.ordner = namen.createDiv("suche-blatt-ordner");
    this.zaehler = kopf.createEl("button", { cls: "suche-zaehler", attr: { tabindex: "-1" } });
    setTooltip(this.zaehler, "Nächste Fundstelle (Tab)");
    this.zaehler.onclick = () => this.springe(1);

    this.rolle = el.createDiv("suche-rolle markdown-rendered");
    this.rolle.addEventListener("scroll", () => this.fuelle(), { passive: true });
    el.addEventListener("click", (e) => this.klick(e));
  }

  async zeige(t) {
    const lauf = ++this.lauf;
    this.t = null;
    await sleep(PAUSE);
    if (lauf !== this.lauf) return;
    this.t = t;
    this.titel.setText(titel(t.datei));
    this.ordner.setText(ordner(t.datei));
    this.teile?.unload();
    this.teile = new Component();
    this.teile.load();
    await this.springe(0);
  }

  schliesse() {
    this.lauf++;
    this.t = null;
    this.teile?.unload();
    this.teile = null;
    this.rolle.empty();
    this.markierungen(true);
  }

  // Zur nächsten (1) oder vorherigen (-1) Fundstelle, nach der letzten wieder zur ersten.
  async springe(schritt) {
    const { t } = this;
    if (!t) return;
    const anzahl = t.stellen.length;
    if (anzahl) t.nr = (t.nr + schritt + anzahl) % anzahl;
    this.zaehler.toggle(anzahl > 0);
    this.zaehler.toggleClass("ist-einzige", anzahl === 1);
    this.zaehler.setText(anzahl === 1 ? "1 Fundstelle" : `${t.nr + 1} von ${anzahl}`);

    const lauf = schritt ? ++this.lauf : this.lauf;
    const stelle = t.stellen[t.nr];
    const i = stelle?.abschnitt ?? 0;
    if (!schritt || !(i >= this.von && i < this.bis)) {
      this.von = this.bis = NaN; // hält fuelle() an, bis der neue Teil steht
      const von = Math.max(0, i - 2);
      const bis = Math.min(t.abschnitte.length, i + PORTION);
      const neu = await this.rendere(von, bis);
      if (lauf !== this.lauf) return;
      this.rolle.replaceChildren(...neu);
      this.rolle.scrollTop = 0;
      [this.von, this.bis] = [von, bis];
    }
    this.markiere(stelle);
    await this.fuelle();
  }

  rendere(von, bis) {
    const { t, teile } = this;
    return Promise.all(
      t.abschnitte.slice(von, bis).map(async (abschnitt, i) => {
        const el = createDiv("suche-abschnitt");
        let text = t.text.slice(abschnitt.von, abschnitt.bis);
        // Zugeklappte Callouts mit einer Fundstelle stehen offen da.
        if (t.stellen.some((s) => s.abschnitt === von + i)) text = text.replace(/(\[![^\]\n]*\])-/g, "$1+");
        await MarkdownRenderer.render(this.app, text, el, t.datei.path, teile);
        return el;
      })
    );
  }

  async fuelle() {
    if (this.fuellt || !this.t) return;
    this.fuellt = true;
    const { rolle, lauf } = this;
    while (lauf === this.lauf && this.t) {
      const unten = rolle.scrollHeight - rolle.scrollTop - rolle.clientHeight < VORRAT && this.bis < this.t.abschnitte.length;
      const oben = !unten && rolle.scrollTop < VORRAT && this.von > 0;
      if (!unten && !oben) break;
      const von = unten ? this.bis : Math.max(0, this.von - PORTION);
      const bis = unten ? Math.min(this.t.abschnitte.length, this.bis + PORTION) : this.von;
      const neu = await this.rendere(von, bis);
      if (lauf !== this.lauf) break;
      if (unten) {
        rolle.append(...neu);
        this.bis = bis;
      } else {
        // Was oben dazukommt, soll den sichtbaren Teil nicht verschieben.
        const vorher = rolle.scrollHeight - rolle.scrollTop;
        rolle.style.overflowAnchor = "none";
        rolle.prepend(...neu);
        rolle.scrollTop = rolle.scrollHeight - vorher;
        rolle.style.overflowAnchor = "";
        this.von = von;
      }
      this.markiere();
    }
    this.fuellt = false;
    if (lauf !== this.lauf) this.fuelle();
  }

  // Färbt alle Fundstellen im gerenderten Teil, ohne die Notiz zu verändern. Mit einer
  // Stelle wird diese hervorgehoben und in die Mitte geholt.
  markiere(stelle) {
    const { alle, aktiv } = this.markierungen();
    alle.clear();
    const funde = [...this.rolle.children].map((el) => bereiche(el, this.t.muster));
    funde.flat().forEach((r) => alle.add(r));
    if (!stelle) return;

    aktiv.clear();
    const el = this.rolle.children[stelle.abschnitt - this.von];
    const imAbschnitt = funde[stelle.abschnitt - this.von];
    const fund = stelle.nummer === undefined ? null : imAbschnitt[Math.min(stelle.nummer, imAbschnitt.length - 1)];
    if (fund) aktiv.add(fund);
    const ziel = (fund ?? el).getBoundingClientRect();
    const rolle = this.rolle.getBoundingClientRect();
    this.rolle.scrollTop += ziel.top - rolle.top - rolle.height * 0.3;
  }

  markierungen(weg) {
    const { CSS, Highlight } = this.rolle.win;
    for (const name of ["suche-fund", "suche-fund-aktiv"]) {
      if (weg) CSS.highlights.delete(name);
      else if (!CSS.highlights.has(name)) CSS.highlights.set(name, new Highlight());
    }
    const [alle, aktiv] = [CSS.highlights.get("suche-fund"), CSS.highlights.get("suche-fund-aktiv")];
    if (aktiv) aktiv.priority = 1;
    return { alle, aktiv };
  }

  klick(e) {
    const link = e.target.closest("a.internal-link");
    if (link) {
      e.preventDefault();
      const { path } = this.t.datei;
      this.fenster.close();
      this.app.workspace.openLinkText(link.dataset.href, path, Keymap.isModEvent(e));
    } else if (this.rolle.win.getSelection().isCollapsed) this.fenster.inputEl.focus();
  }
}

/* ---- Notiz lesen, Fundstellen suchen ---- */

// Steht im Quelltext, aber nicht als Text in der gerenderten Notiz: Eigenschaften, TikZ,
// Formeln, Kommentare, eingebettete Dateien, Linkziele, Callout-Typen mit eigenem Titel, Block-IDs.
const UNSICHTBAR =
  /(?<![^])---\n[^]*?\n---(?=\n|$)|```tikz[^]*?```|\$\$[^]*?\$\$|\$[^$\n]+\$|%%[^]*?%%|<!--[^]*?-->|!\[\[[^\]]*\]\]|\[\[[^\]|]*\||\]\([^)\n]*\)|\[![^\]\n]*\](?=[-+]? *\S)|\s\^[\w-]+$/gm;

// Klein und ohne Akzente wie bei Omnisearch, aber gleich lang wie der Text.
const falte = (text) => text.replace(/[^\0-\x7f]/g, (z) => z.normalize("NFD")[0]).toLowerCase();

async function lies(app, datei) {
  if (datei.extension !== "md") {
    const text = `![[${datei.path}]]`;
    return { datei, text, sichtbar: "", abschnitte: [{ von: 0, bis: text.length }] };
  }
  const text = await app.vault.cachedRead(datei);
  const sections = app.metadataCache.getFileCache(datei)?.sections ?? [];
  const abschnitte = sections
    .filter(({ type }) => type !== "yaml" && type !== "footnoteDefinition")
    .map(({ type, position: { start, end } }) => ({ type, von: start.offset, bis: end.offset }));
  return { datei, text, abschnitte, sichtbar: falte(text.replace(UNSICHTBAR, (s) => " ".repeat(s.length))) };
}

function suchmuster(worte) {
  const sauber = worte.map((w) => falte(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter(Boolean);
  if (!sauber.length) return null;
  const teile = [...new Set(sauber)].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${teile.join("|")})`, "gu");
}

// Jede Fundstelle kennt ihren Abschnitt und die wievielte sie darin ist, so findet sie sich
// in der gerenderten Notiz wieder.
function finde({ sichtbar, abschnitte }, muster, matches) {
  const stellen = [];
  const suche = (von) => abschnitte.findIndex((a) => a.von <= von && von < a.bis);
  if (muster)
    for (const { index: von, 0: wort } of sichtbar.matchAll(muster)) {
      const abschnitt = suche(von);
      const letzte = stellen.at(-1);
      const nummer = letzte?.abschnitt === abschnitt ? letzte.nummer + 1 : 0;
      if (abschnitt >= 0) stellen.push({ von, bis: von + wort.length, abschnitt, nummer });
    }
  if (stellen.length) return stellen;
  // Nur in Formeln oder TikZ gefunden: Dann führt jede Fundstelle zu ihrem Abschnitt.
  for (const { offset: von, match } of matches) {
    const abschnitt = suche(von);
    if (abschnitt >= 0 && stellen.at(-1)?.abschnitt !== abschnitt) stellen.push({ von, bis: von + match.length, abschnitt });
  }
  return stellen;
}

// Bei mehreren Suchwörtern beginnt die Vorschau dort, wo die meisten zusammen stehen.
function beste({ sichtbar, abschnitte }, stellen, begriffe) {
  let nr = 0;
  let punkte = 0;
  if (begriffe.length > 1)
    stellen.forEach(({ abschnitt, nummer }, i) => {
      if (nummer) return;
      const text = sichtbar.slice(abschnitte[abschnitt].von, abschnitte[abschnitt].bis);
      const neu = begriffe.filter((b) => text.includes(b)).length;
      if (neu > punkte) [nr, punkte] = [i, neu];
    });
  return nr;
}

function bereiche(el, muster) {
  if (!muster) return [];
  const funde = [];
  const texte = el.doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, (n) =>
    n.parentElement.closest("mjx-container, svg, style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  );
  for (let n; (n = texte.nextNode()); )
    for (const { index, 0: wort } of falte(n.data).matchAll(muster)) {
      const r = el.doc.createRange();
      r.setStart(n, index);
      r.setEnd(n, index + wort.length);
      funde.push(r);
    }
  return funde;
}

/* ---- Liste ---- */

const istOrdnernotiz = ({ basename, parent }) => basename === "index" && !parent.isRoot();
const titel = (datei) => (istOrdnernotiz(datei) ? datei.parent.name : datei.extension === "md" ? datei.basename : datei.name);
const ordner = (datei) => {
  const { parent } = istOrdnernotiz(datei) ? datei.parent : datei;
  return parent.isRoot() ? "" : parent.path.replaceAll("/", " › ");
};

const DATEIARTEN = { canvas: "layout-dashboard", base: "table", pdf: "file-type", png: "image", jpg: "image", jpeg: "image", svg: "image", webp: "image", gif: "image" };

// Symbol und Farbe des Ordners aus dem Plugin Ordner-Symbole, falls es läuft.
function symbol(app, datei) {
  const items = app.plugins.plugins["ordner-symbole"]?.settings.items ?? {};
  let pfad = datei.path;
  while (pfad && !items[pfad]) pfad = pfad.slice(0, Math.max(0, pfad.lastIndexOf("/")));
  const { icon, color } = items[pfad] ?? {};
  return {
    icon: DATEIARTEN[datei.extension] ?? (icon && getIcon(icon) ? icon : "file-text"),
    farbe: !color ? "" : color.startsWith("#") ? color : `var(--os-${color})`,
  };
}

function schreibe(el, text, muster) {
  let ende = 0;
  for (const { index, 0: wort } of muster ? falte(text).matchAll(muster) : []) {
    el.appendText(text.slice(ende, index));
    ende = index + wort.length;
    el.createSpan({ cls: "suggestion-highlight", text: text.slice(index, ende) });
  }
  el.appendText(text.slice(ende));
}

// Eine Zeile aus dem Abschnitt der Fundstelle, Formeln gerendert.
function auszug(el, { datei, text, abschnitte, stellen, nr, muster }) {
  const abschnitt = abschnitte[stellen[nr]?.abschnitt] ?? abschnitte.find((a) => a.type === "paragraph");
  if (datei.extension !== "md" || !abschnitt) return el.setText(ordner(datei));

  // Abwechselnd Text und Formel
  const teile = text
    .slice(abschnitt.von, abschnitt.bis)
    .replace(/^[ \t>]+/gm, "")
    .replace(/^\[!.*?\][-+]? *(.*)$/gm, (_, name) => name && `${name} · `)
    .split(/\$\$([^]*?)\$\$|\$([^$\n]+)\$/)
    .reduce((liste, teil, i) => (i % 3 === 0 ? liste.push(klartext(teil)) : teil !== undefined && liste.push(teil.trim()), liste), []);

  // Vor der Fundstelle bleiben nur ein paar Wörter stehen, sonst liegt sie ausserhalb der Zeile.
  let erster = teile.findIndex((teil, i) => i % 2 === 0 && muster && falte(teil).search(muster) >= 0);
  if (erster >= 0) {
    const ab = teile[erster].lastIndexOf(" ", falte(teile[erster]).search(muster) - 14);
    if (ab > 0 || erster) teile[erster] = `… ${teile[erster].slice(Math.max(ab, 0)).trimStart()}`;
  } else erster = 0;

  let laenge = 0;
  for (let i = erster; i < teile.length && laenge < 80; i++) {
    laenge += teile[i].length;
    if (i % 2 === 0) schreibe(el, teile[i], muster);
    else el.append(teile[i].includes("\\begin") ? " … " : renderMath(teile[i], false));
  }
  finishRenderMath();
}

const klartext = (md) =>
  md
    .replace(/%%[^]*?%%|<[^>\n]+>|```.*/g, "")
    .replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]|!?\[([^\]]*)\]\([^)]*\)/g, "$1$2")
    .replace(/^(?:#+|[-*+]|\d+\.)\s+(?:\[.\] )?/gm, "")
    .replace(/\*+|==|~~|`|\[\^[^\]]+\]/g, "")
    .replace(/\s*\|[\s|:-]*/g, " · ")
    .replace(/\s+/g, " ");
