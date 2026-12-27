const { Plugin } = require("obsidian");

const MAX_WARTEN = 60000; // ms pro Zeichnung

// TikZJax zeichnet nur im Hauptfenster, der Export läuft in einem eigenen.
// Darum hier: im Hauptfenster zeichnen lassen, dann das SVG in den Export setzen.
module.exports = class TikzExport extends Plugin {
  onload() {
    this.registerMarkdownPostProcessor((el) => {
      if (!el.closest(".print")) return;
      const bloecke = [...el.querySelectorAll('script[type="text/tikz"]')];
      if (bloecke.length) return Promise.all(bloecke.map(zeichne));
    }, 1000);
  }
};

async function zeichne(script) {
  const ziel = script.parentElement;
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:-9999px;visibility:hidden";
  let beobachter, frist;
  await new Promise((fertig) => {
    // Nach dem Ereignis färbt TikZJax das SVG noch um, darum setTimeout.
    box.addEventListener("tikzjax-load-finished", () => setTimeout(fertig), { once: true });
    beobachter = new MutationObserver(() => box.querySelector("img") && fertig()); // TeX-Fehler
    beobachter.observe(box, { childList: true, subtree: true });
    frist = setTimeout(fertig, MAX_WARTEN);
    // Erst füllen, dann einhängen: sonst nimmt TikZJax den Block doppelt auf.
    box.appendChild(document.importNode(script, true));
    document.body.appendChild(box);
  });
  clearTimeout(frist);
  beobachter.disconnect();
  if (box.querySelector("img")) ziel.setText("TikZ-Fehler: siehe Entwicklerkonsole");
  else ziel.replaceChildren(...[...box.childNodes].map((n) => ziel.ownerDocument.importNode(n, true)));
  box.remove();
}
