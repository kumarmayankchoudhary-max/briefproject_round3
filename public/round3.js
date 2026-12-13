"use strict";
// Round 3 add-ons. Classic script loaded after app.js, so it shares app.js globals
// (S, SL, scan, mk, st, un, qs, cp, note, render, rq, cnt, ACT). No dependencies.
const R3 = { REPLY_MAX: 3000, TOTAL_MAX: 12000 };
const DISC = "Draft for your review. Not a contract or legal advice.";

// 1. Messy pastes: strip email and chat furniture only where it clearly is furniture, and name what was removed.
const DATE_OK = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\d{1,2}[:\/]\d|\b(?:19|20)\d{2}\b/i,
  ADDR_OK = /@|<[^>]+>/,
  PROSE = /\b(?:we|i|need|want|please|must|should|by|our|my)\b/i,
  HDR = /^\s*(from|to|cc|bcc|sent|date|subject):\s*(.*)$/i,
  CONTACT = /[\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d\s()-]{7,}\d|https?:\/\/|www\./i,
  hdrOk = (k, v) => (/^(?:sent|date)$/.test(k) ? v.length <= 60 && DATE_OK.test(v) && !PROSE.test(v) : k === "subject" ? true : ADDR_OK.test(v));
/**
 * Strips top-block email headers, quoted replies, contact signatures, and chat timestamps while keeping subject lines.
 * @param {string} t - Raw pasted text.
 * @returns {{ text: string, n: number, cats: string[] }} Cleaned text, removed line count, and category names.
 */
function cleanPaste(t) {
  const L = String(t).replace(/\r\n?/g, "\n").split("\n"),
    cats = [],
    add = (c) => cats.includes(c) || cats.push(c),
    drop = new Set(),
    out = [];
  let n = 0,
    i = 0,
    j;
  while (i < L.length && !L[i].trim()) i++;
  for (j = i; j < L.length; j++) {
    const m = L[j].match(HDR);
    if (!m || !hdrOk(m[1].toLowerCase(), m[2])) break;
  }
  // A header block is contiguous, at the very top, and ends at a blank line. Subject lines stay: they often carry scope.
  if (j > i && j < L.length && !L[j].trim())
    for (let k = i; k < j; k++) if (!/^\s*subject:/i.test(L[k])) (drop.add(k), add("headers"));
  for (let k = 0; k < L.length; k++) {
    const l = L[k];
    if (drop.has(k)) {
      n++;
      continue;
    }
    if (/^--\s?$/.test(l) && k > 0 && !L[k - 1].trim()) {
      const tail = L.slice(k + 1);
      if (tail.length <= 8 && tail.some((x) => CONTACT.test(x)) && !tail.some((x) => PROSE.test(x))) {
        n += L.length - k;
        add("signature");
        break;
      }
    }
    if (/^\s*>/.test(l) || /^\s*on .{5,80} wrote:\s*$/i.test(l) || /^\s*-{2,}\s*(original|forwarded) message/i.test(l)) {
      n++;
      add("quoted reply");
      continue;
    }
    if (/^sent from my (?:iphone|ipad|android|phone|mobile)/i.test(l.trim()) && L.slice(k + 1).every((x) => !x.trim())) {
      n++;
      add("signature");
      continue;
    }
    const m = l.match(
      /^\s*(?:\[?\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s?[ap]m)?\]?|\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s?[ap]m)?)\s*-?\s*[^:\n]{1,30}:\s+(.+)$/i,
    );
    if (m) {
      out.push(m[1]);
      n++;
      add("chat timestamps");
    } else out.push(l);
  }
  return { text: out.join("\n").replace(/\n{3,}/g, "\n\n").trim(), n, cats };
}
const cleanNotice = (c) => "Removed " + c.n + " line" + (c.n === 1 ? "" : "s") + " of " + c.cats.join(", ") + " before review.";

// 2. Client-reply loop. Core is DOM-free so it can be tested.
/**
 * Captures the current status (`stated`, `unclear`, `missing`, or `na`) for every decision slot.
 * @returns {Record<string, string>} Slot status map.
 */
function snap() {
  const o = {};
  SL.forEach(([id]) => {
    o[id] = S.na[id]
      ? "na"
      : st(id).length
        ? "stated"
        : un(id).length
          ? "unclear"
          : "missing";
  });
  return o;
}
/**
 * Cleans and scans a follow-up client reply, appends verified points as Proposed, and computes slot status diffs.
 * @param {string} raw - Raw client reply text.
 * @returns {{ diff?: object, err?: string }} Diff summary or validation error message.
 */
function replyCore(raw) {
  if (!S) return { err: "Review a request first." };
  const c = cleanPaste(raw),
    r = c.text;
  if (!r) return { err: "Paste the client\u2019s reply first." };
  if (r.length > R3.REPLY_MAX)
    return { err: "The reply is over " + R3.REPLY_MAX + " characters. Paste the answers only." };
  if (S.t.length + r.length > R3.TOTAL_MAX)
    return { err: "This review is full. Start a new review with the latest brief." };
  const before = snap(),
    first = S.pts.length;
  S.rn = (S.rn || 0) + 1;
  const hdr = "\n\n\u2014\u2014 Client reply " + S.rn + " \u2014\u2014\n",
    off = S.t.length + hdr.length;
  S.t += hdr + r;
  const added = [];
  scan(r).forEach((x) => {
    const p = mk(Object.assign({}, x, { at: x.at + off }));
    if (p) {
      p.round = S.rn;
      added.push(p);
    }
  });
  added.forEach((p) => {
    if (p.label !== "STATED") return;
    S.pts.slice(0, first).forEach((o) => {
      if (o.slot === p.slot && o.label === "UNCLEAR" && o.state !== "deleted" && !o.note.includes("client reply"))
        o.note += " Possibly answered in client reply " + S.rn + ": \u201C" + p.quote + "\u201D.";
    });
  });
  const after = snap(),
    ch = SL.filter(([id]) => before[id] !== after[id]).map(([id, nm]) => ({
      nm,
      from: before[id],
      to: after[id],
      q: (added.find((p) => p.slot === id && p.label === "STATED") || {}).quote || "",
    }));
  S.diff = {
    round: S.rn,
    ch,
    open: SL.filter(([id]) => after[id] === "missing" || after[id] === "unclear").map((s) => s[1]),
    n: added.length,
    cleanNote: c.n ? cleanNotice(c) : "",
  };
  return { diff: S.diff };
}
const LB = { stated: "STATED (proposed)", unclear: "UNCLEAR", missing: "MISSING", na: "N/A" };
function diffHtml(d) {
  return (
    "<h3>What changed after client reply " + d.round + "</h3>" +
    "<p>" + d.n + " new point" + (d.n === 1 ? "" : "s") + " found, all Proposed. Accept the ones you agree with." +
    (d.cleanNote ? " " + esc(d.cleanNote) : "") + "</p>" +
    (d.ch.length
      ? "<ul>" + d.ch.map((c) =>
          "<li class=\"df\"><b>" + esc(c.nm) + "</b>: " + LB[c.from] + " \u2192 " + LB[c.to] +
          (c.q ? " \u2014 \u201C" + esc(c.q) + "\u201D" : "") + "</li>").join("") + "</ul>"
      : "<p>No decision slot changed status.</p>") +
    "<p><b>Still open:</b> " + (d.open.length ? esc(d.open.join(", ")) : "nothing") + ".</p>"
  );
}
function applyReply() {
  const el = $("rep"),
    m = $("rmsg"),
    res = replyCore(el.value);
  m.hidden = false;
  if (res.err) {
    m.textContent = res.err;
    el.focus();
    return;
  }
  m.textContent = "Reply added to the original and checked.";
  el.value = "";
  render();
  const d = $("diff");
  d.innerHTML = diffHtml(res.diff);
  d.hidden = false;
  d.focus();
}

// 3. Client-ready question sheet and exports.
/**
 * Builds up to 8 P1/P2 tick-box items for the client-ready question sheet.
 * @returns {Array<{ q: string, o: string[] }>} Question items with optional choices.
 */
function sheetItems() {
  return qs()
    .filter((x) => x.pri <= 2)
    .slice(0, 8)
    .map((x) => {
      const p = x.tx.split(/\s*\u25A1\s*/);
      return { q: p[0].trim(), o: p.slice(1).filter(Boolean) };
    });
}
function sheetText() {
  const it = sheetItems();
  if (!it.length) return "";
  return (
    "A few quick questions about your project\n\nThanks for your request. So we start with the same picture, " +
    "could you answer these? One line per number is enough, and you can tick a box.\n\n" +
    it.map((x, i) => (i + 1) + ". " + x.q + (x.o.length ? "\n   " + x.o.map((o) => "\u2610 " + o).join("   ") : "") + "\n   Your answer: ____________").join("\n\n") +
    "\n\n" + DISC
  );
}
function sheetHtml() {
  const it = sheetItems();
  return it.length
    ? "<ol>" + it.map((x) =>
        "<li><p>" + esc(x.q) + "</p>" +
        (x.o.length ? "<p>" + x.o.map((o) => "<span class=\"ob\"><span aria-hidden=\"true\">\u2610</span> " + esc(o) + "</span>").join("") + "</p>" : "") +
        "<p class=\"m\">Your answer: ____________</p></li>").join("") + "</ol>"
    : "<p class=\"m\">No open questions, so nothing to send.</p>";
}
/**
 * Exports the current checklist, brief, and open questions as a Markdown document.
 * @returns {string} Markdown export content.
 */
function mdDoc() {
  const it = sheetItems(),
    v = (id) => ($(id) && $(id).value ? $(id).value : "").trim();
  return (
    "# Project brief (draft)\n\n> " + DISC + "\n\n## Deliverables checklist\n\n" + (v("chk") || "_Nothing accepted yet._") +
    "\n\n## Brief\n\n" + (v("brief") || "_Nothing accepted yet._").split("\n").join("  \n") +
    "\n\n## Open questions\n\n" + (it.length ? it.map((x, i) => (i + 1) + ". " + x.q + (x.o.length ? " (" + x.o.join(" / ") + ")" : "")).join("\n") : "_None._") + "\n"
  );
}
function dl(name, text) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
const stamp = () => new Date().toISOString().slice(0, 10);
function pr(text) {
  $("pr").textContent = text;
  window.print();
}
function r3() {
  if (!S || !$("sheet")) return;
  $("sheet").innerHTML = sheetHtml();
}

// 4. Request-type picker: changes the wording and options of the first questions.
const RT = {
  website: ["Which pages do you want?", ["Home", "About", "Contact", "Other"], ["Contact form", "Online shop", "Booking", "Blog"]],
  app: ["Which screens or features are essential for the first version?", ["Login", "Dashboard", "Settings", "Other"], ["Notifications", "Payments", "Offline use", "Admin area"]],
  design: ["Which items should be designed?", ["Logo", "Poster", "Social posts", "Other"], ["Print-ready files", "Editable source files", "Brand guide"]],
};
const RT0 = [SL[0][3], SL[0][4], SL[1][4]];
/**
 * Updates P1 scope/feature question wording and options based on the selected request type.
 * @param {string} k - Request type (`"website"`, `"app"`, `"design"`, or `""`).
 */
function applyType(k) {
  const t = RT[k];
  SL[0][3] = t ? t[0] : RT0[0];
  SL[0][4] = t ? t[1] : RT0[1];
  SL[1][4] = t ? t[2] : RT0[2];
}

// 5. Wiring. run() is wrapped so pasted email or chat furniture is cleaned, with a visible notice.
const run0 = ACT.run;
ACT.run = () => {
  const el = $("inp"),
    c = cleanPaste(el.value);
  let n = 0;
  if (c.n && c.text) {
    el.value = c.text;
    cnt();
    n = c.n;
  }
  run0();
  if (n && S && S.t === c.text) note(cleanNotice(c));
};
Object.assign(ACT, {
  reply: applyReply,
  cpSheet: (i, b) => cp(sheetText(), b),
  dlSheet: () => dl("briefready-questions-" + stamp() + ".md", sheetText().replace(/^(A few quick questions.*)$/m, "# $1")),
  dlBrief: () => dl("briefready-brief-" + stamp() + ".md", mdDoc()),
  prSheet: () => pr(sheetText()),
  prBrief: () => pr(mdDoc().replace(/[#>*_]/g, "")),
});
const render0 = render;
render = function () {
  render0();
  r3();
};
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("change", (e) => {
    if (e.target.id !== "rt") return;
    applyType(e.target.value);
    if (S) {
      rq();
      r3();
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.dataset && e.target.dataset.c === "qe") r3();
  });
}
