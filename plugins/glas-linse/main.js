const { Plugin } = require("obsidian");

// Was als Glasscheibe über der Notiz schwebt. Das Theme liest dort --lg-lens als
// backdrop-filter und zeichnet Tönung und Lichtkante (src/75-lens.css).
const SCHEIBEN = ".prompt, .modal:not(.mod-settings), .menu, .suggestion-container, .notice, .popover.hover-popover";

const RAND = 20; // px, so breit ist die gewölbte Kante
const ABSTAND = 30; // px zwischen Glas und Notiz, mehr heisst stärkere Brechung
const BRECHZAHL = 1.5;
const FEIN = 2; // Bildpunkte der Karte pro px
const SVG = "http://www.w3.org/2000/svg";

module.exports = class GlasLinse extends Plugin {
  onload() {
    this.formen = new Map();
    this.fenster = new Map();
    const { workspace } = this.app;
    this.starte(document);
    workspace.onLayoutReady(() => workspace.iterateAllLeaves((leaf) => this.starte(leaf.containerEl.doc)));
    this.registerEvent(workspace.on("window-open", (_, win) => this.starte(win.document)));
    this.registerEvent(workspace.on("window-close", (_, win) => this.fenster.delete(win.document)));
  }

  onunload() {
    for (const stoppe of this.fenster.values()) stoppe();
  }

  starte(doc) {
    if (this.fenster.has(doc)) return;
    const win = doc.defaultView;
    const linsen = new Map(); // Scheibe -> Linse
    const frei = []; // Linsen geschlossener Scheiben, ihre Bilder sind schon geladen
    const ablage = doc.createElementNS(SVG, "svg");
    ablage.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
    doc.body.append(ablage);
    doc.body.classList.add("lg-lens");

    // Meldet sich auch gleich nach observe(), also genügt das für neue Scheiben.
    const groesse = new win.ResizeObserver((eintraege) => {
      for (const { target, borderBoxSize } of eintraege) {
        const w = Math.round(borderBoxSize[0].inlineSize);
        const h = Math.round(borderBoxSize[0].blockSize);
        if (!w || !h) continue;
        if (!linsen.has(target)) {
          const form = this.form(win.getComputedStyle(target), doc);
          const i = frei.findIndex((l) => l.form === form);
          const linse = i < 0 ? new Linse(form, ablage) : frei.splice(i, 1)[0];
          linsen.set(target, linse);
          target.style.setProperty("--lg-lens", `url(#${linse.id})`);
        }
        linsen.get(target).setze(w, h);
      }
    });

    const finde = (el) => (el.matches(SCHEIBEN) ? [el] : [...el.querySelectorAll(SCHEIBEN)]);
    const kinder = new win.MutationObserver((aenderungen) => {
      for (const { addedNodes, removedNodes } of aenderungen) {
        for (const el of removedNodes) if (el.nodeType === 1) finde(el).forEach(schliesse);
        for (const el of addedNodes) if (el.nodeType === 1) oeffne(el);
      }
    });
    const oeffne = (el) => {
      finde(el).forEach((scheibe) => groesse.observe(scheibe));
      if (el.matches(".notice-container")) kinder.observe(el, { childList: true });
    };
    const schliesse = (scheibe) => {
      groesse.unobserve(scheibe);
      if (linsen.has(scheibe)) frei.push(linsen.get(scheibe));
      linsen.delete(scheibe);
      scheibe.style.removeProperty("--lg-lens");
    };
    [...doc.body.children].forEach(oeffne);
    kinder.observe(doc.body, { childList: true }); // Scheiben hängen direkt am body

    this.fenster.set(doc, () => {
      kinder.disconnect();
      [...linsen.keys()].forEach(schliesse);
      ablage.remove();
      doc.body.classList.remove("lg-lens");
    });
  }

  // Alle Scheiben mit gleicher Ecke teilen sich dieselben Bilder.
  form(stil, doc) {
    const radius = parseFloat(stil.borderTopLeftRadius) || 0;
    const ecke = parseFloat(stil.cornerTopLeftShape?.match(/superellipse\(([\d.]+)/)?.[1]) || 1;
    const name = `${radius}/${ecke}`;
    if (!this.formen.has(name)) this.formen.set(name, zeichneForm(radius, 2 ** ecke, doc));
    return this.formen.get(name);
  }
};

let nummer = 0;

// Ein SVG-Filter für eine Scheibe. Die Karte besteht aus vier Ecken und vier Kanten, die
// Kanten werden gestreckt. Ändert sich die Grösse (die Befehlspalette bei jedem Buchstaben),
// ändern sich darum nur ein paar Attribute.
class Linse {
  constructor(form, ablage) {
    this.form = form;
    this.id = `glas-linse-${++nummer}`;
    this.filter = ablage.ownerDocument.createElementNS(SVG, "filter");
    this.filter.id = this.id;
    for (const [name, wert] of Object.entries({
      x: 0,
      y: 0,
      filterUnits: "userSpaceOnUse",
      primitiveUnits: "userSpaceOnUse",
      "color-interpolation-filters": "sRGB",
    }))
      this.filter.setAttribute(name, wert);
    // Innen stark weichgezeichnet, damit Text lesbar bleibt, am Rand klar und gebrochen.
    this.filter.innerHTML =
      form.bilder.map((url, i) => `<feImage href="${url}" preserveAspectRatio="none" result="b${i}"/>`).join("") +
      `<feMerge result="karte">${form.bilder.map((_, i) => `<feMergeNode in="b${i}"/>`).join("")}</feMerge>
      <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="innen"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="1.5"/>
      <feDisplacementMap in2="karte" scale="${form.staerke}" xChannelSelector="R" yChannelSelector="G"/>
      <feComposite in2="karte" operator="in" result="rand"/>
      <feMerge><feMergeNode in="innen"/><feMergeNode in="rand"/></feMerge>
      <feColorMatrix type="saturate" values="1.6"/>`;
    this.bilder = [...this.filter.querySelectorAll("feImage")];
    ablage.append(this.filter);
  }

  setze(w, h) {
    const e = Math.min(this.form.ecke, w / 2, h / 2);
    const spalten = [[0, e], [e, w - 2 * e], [w - e, e]];
    const zeilen = [[0, e], [e, h - 2 * e], [h - e, e]];
    setze(this.filter, { width: w, height: h });
    FELDER.forEach(([s, z], i) =>
      setze(this.bilder[i], { x: spalten[s][0], y: zeilen[z][0], width: spalten[s][1], height: zeilen[z][1] })
    );
  }
}

const setze = (el, werte) => Object.entries(werte).forEach(([name, wert]) => el.setAttribute(name, wert));

// [Spalte, Zeile] im 3×3-Raster, ohne die Mitte
const FELDER = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];

// Karte für die kleinste Scheibe mit diesem Radius: Rot und Grün sagen, wie weit ein Punkt
// nach x und y verschoben wird (128 = gar nicht), Alpha blendet den Rand nach innen aus.
function zeichneForm(radius, exponent, doc) {
  const rand = Math.max(Math.min(RAND, radius), 1);
  const ecke = Math.ceil(Math.max(radius, rand)) + 1;
  const seite = 2 * ecke * FEIN;
  const verschiebung = Array.from({ length: 257 }, (_, i) => brechung(i / 256, rand));
  const max = Math.max(...verschiebung);

  const karte = doc.createElement("canvas");
  karte.width = karte.height = seite;
  const ctx = karte.getContext("2d");
  const bild = ctx.createImageData(seite, seite);
  for (let j = 0; j < seite; j++)
    for (let i = 0; i < seite; i++) {
      const x = (i + 0.5) / FEIN - ecke;
      const y = (j + 0.5) / FEIN - ecke;
      const kx = Math.abs(x) - (ecke - radius);
      const ky = Math.abs(y) - (ecke - radius);
      const ax = Math.max(kx, 0);
      const ay = Math.max(ky, 0);
      const abstand = (ax ** exponent + ay ** exponent) ** (1 / exponent);
      const t = (radius - abstand - Math.min(Math.max(kx, ky), 0)) / rand; // 0 aussen, 1 innen
      if (t < 0 || t >= 1) continue;
      let nx = abstand ? ax ** (exponent - 1) : +(kx > ky);
      let ny = abstand ? ay ** (exponent - 1) : +(kx <= ky);
      const s = (127 * verschiebung[Math.round(t * 256)]) / max / Math.hypot(nx, ny);
      const alpha = Math.min(1, (1 - t) / 0.55);
      bild.data.set([128 - Math.sign(x) * nx * s, 128 - Math.sign(y) * ny * s, 128, Math.max(1, 255 * alpha)], (j * seite + i) * 4);
    }
  ctx.putImageData(bild, 0, 0);

  const halb = seite / 2;
  const bilder = FELDER.map(([s, z]) => {
    const teil = doc.createElement("canvas");
    teil.width = s === 1 ? 1 : halb;
    teil.height = z === 1 ? 1 : halb;
    teil.getContext("2d").drawImage(karte, s ? -halb : 0, z ? -halb : 0);
    return teil.toDataURL();
  });
  return { ecke, bilder, staerke: ((2 * max * 255) / 254).toFixed(2) };
}

// Snellius an einer Kante mit Squircle-Profil: So weit wandert ein Lichtstrahl, der senkrecht
// auf das Glas trifft, bis er die Notiz dahinter erreicht.
function brechung(t, rand) {
  const u = 1 - t;
  const basis = Math.max(1 - u ** 4, 1e-3);
  const einfall = Math.atan(u ** 3 * basis ** -0.75);
  const ausfall = Math.asin(Math.sin(einfall) / BRECHZAHL);
  return (basis ** 0.25 * rand + ABSTAND) * Math.tan(einfall - ausfall);
}
