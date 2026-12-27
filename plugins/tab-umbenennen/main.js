const { EditableFileView, Plugin } = require("obsidian");

const NICHT = ".workspace-tab-header-inner-close-button, .workspace-tab-header-status-icon";
const WACKELN = 10; // px, so weit darf der Zeiger bei einem Klick rutschen

module.exports = class TabUmbenennen extends Plugin {
  onload() {
    const { workspace } = this.app;
    this.fenster = new WeakSet();
    this.starte(document);
    workspace.onLayoutReady(() => workspace.iterateAllLeaves((leaf) => this.starte(leaf.containerEl.doc)));
    this.registerEvent(workspace.on("window-open", (_, win) => this.starte(win.document)));
  }

  starte(doc) {
    if (this.fenster.has(doc)) return;
    this.fenster.add(doc);
    let druck = null; // der Tab unter dem Zeiger, falls er schon vor dem Klick aktiv war
    // Vor Obsidian (capture), sonst springt der Fokus bei jedem Klick auf den Tab in die Notiz.
    const hoere = (typ, fn) => this.registerDomEvent(doc, typ, fn, { capture: true });

    hoere("mousedown", (e) => {
      const leaf = !imTextfeld(e) && this.aktiverTab(e);
      druck = leaf ? { leaf, x: e.clientX, y: e.clientY } : null;
      if (imTextfeld(e)) e.stopPropagation();
    });

    hoere("click", (e) => {
      const leaf = druck?.leaf;
      druck = null;
      if (imTextfeld(e)) e.stopPropagation();
      else if (leaf && leaf === this.aktiverTab(e)) {
        e.stopPropagation();
        bearbeite(leaf);
      }
    });

    // Rutscht der Zeiger beim Klick ein paar Pixel, beginnt der Browser den Tab zu ziehen, und
    // der Klick fällt aus. Landet der Tab gleich wieder am selben Ort, war es doch ein Klick.
    hoere("dragend", (e) => {
      if (!druck) return;
      const { leaf, x, y } = druck;
      druck = null;
      if (Math.hypot(e.clientX - x, e.clientY - y) > WACKELN) return;
      doc.win.setTimeout(() => this.istAktiv(leaf) && bearbeite(leaf)); // nach Obsidians drop
    });
  }

  aktiverTab(e) {
    const tab = e.target.closest?.(".mod-root .workspace-tab-header.is-active");
    if (!tab || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.target.closest(NICHT)) return null;
    let leaf = null;
    this.app.workspace.iterateAllLeaves((l) => void (l.tabHeaderEl === tab && (leaf = l)));
    return leaf && this.istAktiv(leaf) ? leaf : null;
  }

  istAktiv(leaf) {
    if (leaf !== this.app.workspace.getMostRecentLeaf(leaf.getRoot())) return false;
    return leaf.view instanceof EditableFileView && !!leaf.view.file;
  }
};

const imTextfeld = (e) => e.target.isContentEditable && e.target.closest(".workspace-tab-header");

// Obsidian ändert Dateinamen schon im Titel über der Notiz. Der Tab bekommt dieselben Funktionen:
// onTitleChange meldet ungültige Zeichen, saveTitle speichert und passt Links in anderen Notizen an.
function bearbeite({ view, tabHeaderEl: tab, tabHeaderInnerTitleEl: titel }) {
  if (titel.isContentEditable) return;
  const { app, file } = view;
  // Folder notes zeigt im Tab einer Ordnernotiz den Namen des Ordners, also wird der Ordner umbenannt.
  const ordner = file.parent;
  const istOrdner = titel.getText() !== file.basename && titel.getText() === ordner?.name;
  const ziel = istOrdner ? ordner : file;
  const name = () => (istOrdner ? ordner.name : file.basename);
  const umbenennung = { app, file: ziel, fileBeingRenamed: ziel };

  const pruefe = () => view.onTitleChange.call(umbenennung, titel);
  const speichere = () => view.saveTitle.call(umbenennung, titel);
  let erledigt = false; // nach Enter oder Escape: beim Verlassen nicht noch einmal speichern
  const fertig = () => {
    erledigt = true;
    titel.blur();
    view.setEphemeralState({ focus: true });
  };
  const taste = async (e) => {
    e.stopPropagation(); // keine Tastenkürzel, solange der Name offen ist
    if (e.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      fertig();
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      if (await speichere()) fertig();
    }
  };
  const ende = async () => {
    titel.removeEventListener("input", pruefe);
    titel.removeEventListener("keydown", taste);
    titel.removeAttribute("contenteditable");
    titel.scrollLeft = 0;
    tab.draggable = true;
    if (!erledigt) await speichere();
    if (view.file !== file) return;
    titel.setText(name());
    pruefe(); // blendet eine Fehlermeldung aus
  };

  titel.setText(name());
  titel.contentEditable = "plaintext-only";
  tab.draggable = false; // sonst zieht das Markieren mit der Maus den Tab weg
  titel.addEventListener("input", pruefe);
  titel.addEventListener("keydown", taste);
  titel.addEventListener("blur", ende, { once: true });
  titel.focus();
  titel.win.getSelection().selectAllChildren(titel);
}
