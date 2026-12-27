const { Keymap, Menu, Notice, Plugin } = require("obsidian");
const { ipcRenderer } = require("electron");
const { basename } = require("path");

module.exports = class VaultAuswahl extends Plugin {
  onload() {
    // Vor Obsidian (capture), das hier sonst das Menü von macOS öffnet. Nur ein eigenes Menü
    // bekommt das Glas des Themes.
    this.registerDomEvent(
      document,
      "click",
      (e) => {
        const name = e.target.closest?.(".workspace-drawer-vault-switcher");
        if (!name) return;
        e.stopPropagation();
        if (name.hasClass("has-active-menu")) this.menu.hide();
        else this.zeige(name);
      },
      { capture: true }
    );
  }

  zeige(name) {
    const hier = ipcRenderer.sendSync("vault").path;
    const vaults = Object.values(ipcRenderer.sendSync("vault-list"))
      .map(({ path }) => ({ path, titel: basename(path) }))
      .sort((a, b) => a.titel.localeCompare(b.titel));

    const menu = (this.menu = new Menu()).setUseNativeMenu(false).setParentElement(name);
    menu.dom.addClass("vault-auswahl");
    for (const { path, titel } of vaults)
      menu.addItem((item) =>
        item
          .setTitle(titel)
          .setIcon(path === hier ? "lucide-check" : null)
          .onClick((e) => path !== hier && oeffne(path, !Keymap.isModifier(e, "Mod")))
      );
    menu.addSeparator();
    menu.addItem((item) =>
      item.setTitle("Vaults verwalten …").onClick(() => this.app.commands.executeCommandById("app:open-vault"))
    );

    const { left, top, width } = name.parentElement.getBoundingClientRect();
    menu.dom.style.width = `${width - 16}px`;
    menu.showAtPosition({ x: left + 8, y: top });
  }
};

// Wie Obsidians Befehl «Vault wechseln»: Der andere Vault geht auf, dieses Fenster zu.
function oeffne(path, wechseln) {
  const ergebnis = ipcRenderer.sendSync("vault-open", path, false);
  if (ergebnis !== true) new Notice(`Der Vault lässt sich nicht öffnen: ${ergebnis}`);
  else if (wechseln) window.close();
}
