// Pane names and the filter for Go To. Pure (no Herdr runtime), so names.test.mjs runs it under node.
// A pane's name is the pane.name label on its core terminal (written by the pane-rename mod).

const LABEL = "pane.name";

// Case and diacritics fold away (NFD, combining marks dropped): "znacke" finds "značke".
const fold = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const words = (f) => fold(f).split(/\s+/).filter(Boolean);

// Every word of the filter, in any order, somewhere in text; an empty filter matches everything.
export function matches(text, f) {
  const t = fold(text);
  return words(f).every((w) => t.includes(w));
}

// A pane row's hit: every word in its own text (name, title) or around it (space, tab, program),
// at least one in its own, so a filter naming only the tab does not list every pane of it.
function paneHit(own, around, f) {
  const o = fold(own), a = fold(around), ws = words(f);
  return ws.some((w) => o.includes(w)) && ws.every((w) => o.includes(w) || a.includes(w));
}

// For one tab: whether its own text (space, tab, agent programs, terminal titles) matches,
// and the pane rows to show under it, in panes() order, each with its own hit. A row is a named
// pane, or while filtering an unnamed terminal pane whose title matches (e.g. a Claude Code
// session's name), shown by that title. A title that is only the program's name ("Claude
// Code", "zsh") neither adds a row nor makes one hit, or "claude" would list every session.
export function tabMatch({ space, tab, programs, panes, terminals, filter }) {
  const mine = panes.filter((p) => p.tab === tab.id);
  // Titles of terminals only: a mod pane's title is just its mod's name.
  const titles = mine.filter((p) => p.terminal).map((p) => p.title ?? "");
  const hit = matches([space, tab.name, ...programs, ...titles].join(" "), filter);
  const rows = mine
    .filter((p) => p.terminal)
    .map((p) => {
      const program = p.program?.name ?? "";
      const title = String(p.title ?? "").trim();
      const own = fold(title) === fold(program) ? "" : title;
      // Trimmed: a label of only spaces (set with hc label by hand or an agent) counts as no name.
      const name = String(terminals.find((t) => t.address === p.terminal)?.labels?.[LABEL] ?? "").trim();
      const paneHitNow = !!filter && paneHit(`${name} ${own}`, `${space} ${tab.name} ${program}`, filter);
      return { pane: p.pane, name: name || (paneHitNow ? own : ""), program, hit: !filter || paneHitNow };
    })
    .filter((p) => p.name);
  return { hit, panes: hit ? rows : rows.filter((p) => p.hit) };
}

// Row to select while filtering (rows without heads, as main.js shows them): the first row that
// matches by itself; when that is a tab row, its own matching pane right under it wins, since a
// named pane is more specific than the tab its title or name also matched. No match: row 0.
export function firstPick(rows) {
  const i = rows.findIndex((r) => r.hit);
  if (i < 0) return 0;
  if (rows[i].kind !== "ctx") return i;
  for (let k = i + 1; k < rows.length && rows[k].kind === "pane" && rows[k].ctx.id === rows[i].ctx.id; k++) {
    if (rows[k].hit) return k;
  }
  return i;
}

// A row's identity across rebuilds (titles and statuses reorder rows while Go To is open),
// so the selection follows the row, not its index. null for no row.
export function rowKey(r) {
  if (!r) return null;
  if (r.kind === "ctx") return `ctx:${r.ctx.id}`;
  if (r.kind === "pane") return `pane:${r.pane}`;
  if (r.kind === "recent") return `recent:${r.agent.address}`;
  return `${r.kind}:${r.machine ?? ""}`;
}
