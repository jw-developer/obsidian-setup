// Concatenates src/*.css (sorted by file name) into theme.css. If the folder of this repo
// holds a vault "Test Obsidian" (ignored by git), the theme and the plugins in plugins/ go in
// there too; a plugin's settings (data.json) stay as they are. Needs only Node, from any folder:
//
//   node build.mjs            build once
//   node build.mjs --watch    rebuild on every change in src/
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, cpSync, existsSync, watch } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const themeDir = dirname(fileURLToPath(import.meta.url));
const root = join(themeDir, '..', '..');
const srcDir = join(themeDir, 'src');
const manifest = JSON.parse(readFileSync(join(themeDir, 'manifest.json'), 'utf8'));
const testConfig = join(root, 'Test Obsidian', '.obsidian');

// Files whose header comment contains `@desktop-only` hold the macOS window layout
// (toolbar, tab bar, sidebars, settings window). The mobile app builds its own layout
// from different elements, so every selector in those files gets limited to
// body:not(.is-mobile): a leading body-level compound (body, .theme-*, .mod-macos,
// .is-*) gets the :not() appended, any other selector gets it as an ancestor.
const BODY_COMPOUND = /^(body|\.theme-|\.mod-macos|\.is-)/;

function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function scopeSelector(selector) {
  const sel = selector.trim();
  if (!BODY_COMPOUND.test(sel)) return `body:not(.is-mobile) ${sel}`;
  // End of the first compound: the first whitespace or combinator outside parentheses
  let depth = 0;
  let end = sel.length;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && /[\s>+~]/.test(c)) {
      end = i;
      break;
    }
  }
  return `${sel.slice(0, end)}:not(.is-mobile)${sel.slice(end)}`;
}

function scopeToDesktop(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    if (css.startsWith('/*', i)) {
      const end = css.indexOf('*/', i + 2) + 2;
      out += css.slice(i, end);
      i = end;
      continue;
    }
    const brace = css.indexOf('{', i);
    const close = css.indexOf('}', i);
    const comment = css.indexOf('/*', i);
    if (brace === -1 || (close !== -1 && close < brace)) {
      // End of the enclosing block, or trailing whitespace
      const end = close === -1 ? css.length : close + 1;
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (comment !== -1 && comment < brace) {
      out += css.slice(i, comment);
      i = comment;
      continue;
    }
    const prelude = css.slice(i, brace);
    const leading = prelude.match(/^\s*/)[0];
    const head = prelude.trim();
    // Find the matching closing brace of this block
    let depth = 1;
    let j = brace + 1;
    while (depth > 0) {
      if (css.startsWith('/*', j)) j = css.indexOf('*/', j + 2) + 2;
      else {
        if (css[j] === '{') depth++;
        else if (css[j] === '}') depth--;
        j++;
      }
    }
    const body = css.slice(brace + 1, j - 1);
    if (head.startsWith('@')) {
      const nested = /^@(media|container|supports|layer|scope)\b/.test(head);
      out += `${leading}${head} {${nested ? scopeToDesktop(body) : body}}`;
    } else {
      const selectors = splitTopLevel(head, ',').map(scopeSelector).join(',\n');
      out += `${leading}${selectors} {${body}}`;
    }
    i = j;
  }
  return out;
}

function build() {
  const parts = readdirSync(srcDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => {
      let css = readFileSync(join(srcDir, f), 'utf8').trim();
      if (/^ \* @desktop-only:/m.test(css.slice(0, css.indexOf('*/')))) css = scopeToDesktop(css);
      return `/* ---- ${f} ---- */\n${css}\n`;
    });

  const header = `/*\n * ${manifest.name} ${manifest.version} for Obsidian\n * by ${manifest.author}\n * Generated from src/ by build.mjs — edit the sources, not this file.\n */\n\n`;
  writeFileSync(join(themeDir, 'theme.css'), header + parts.join('\n'));

  if (existsSync(testConfig)) {
    const target = join(testConfig, 'themes', manifest.name);
    mkdirSync(target, { recursive: true });
    for (const file of ['theme.css', 'manifest.json']) copyFileSync(join(themeDir, file), join(target, file));
    cpSync(join(root, 'plugins'), join(testConfig, 'plugins'), {
      recursive: true,
      filter: (path) => !path.endsWith('.DS_Store'),
    });
  }
  console.log(`[${new Date().toLocaleTimeString()}] built theme.css from ${parts.length} files`);
}

build();

if (process.argv.includes('--watch')) {
  let timer;
  watch(srcDir, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 50);
  });
  console.log('watching src/ …');
}
