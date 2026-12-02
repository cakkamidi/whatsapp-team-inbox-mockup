// Makes the static mockups clickable. Sample data only; nothing is saved or sent.
(() => {
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const text = el => (el.textContent || "").trim();

  // Small toast for feedback
  const toast = document.createElement("div");
  toast.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);opacity:0;transition:.25s;z-index:99;background:#111827;color:#fff;padding:10px 16px;border-radius:10px;font:500 14px Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:90vw";
  document.body.appendChild(toast);
  let t;
  const say = msg => {
    toast.textContent = msg; toast.style.opacity = "1"; toast.style.transform = "translateX(-50%)";
    clearTimeout(t); t = setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateX(-50%) translateY(20px)"; }, 2600);
  };
  const setPill = (pill, cls, label) => { if (!pill) return; pill.className = "pill " + cls; pill.textContent = label; };
  const pillIn = el => el && el.closest(".mock") && el.closest(".mock").querySelector(".mock-row .pill");

  // Hint banner
  const hint = document.createElement("p");
  hint.className = "note";
  hint.innerHTML = "<b>Interactive mockup:</b> drag rows, click buttons, sort tables, tick boxes and edit fields. Sample data only.";
  const hero = document.querySelector(".cs-hero");
  if (hero) hero.appendChild(hint);

  // Editable fields
  $$(".mock .input").forEach(i => { i.contentEditable = "true"; i.spellcheck = false; i.style.cursor = "text";
    i.addEventListener("focus", () => i.classList.add("focus")); i.addEventListener("blur", () => i.classList.remove("focus")); });

  // Sortable tables (click a header)
  $$(".mock table").forEach(table => {
    const body = table.tBodies[0]; if (!body) return;
    $$("th", table).forEach((th, col) => {
      if (!text(th)) return;
      th.style.cursor = "pointer"; th.title = "Sort";
      let asc = true;
      th.addEventListener("click", () => {
        const val = tr => { const c = tr.cells[col]; const s = c ? text(c) : ""; const n = parseFloat(s.replace(/[^\d.\-]/g, "")); return isNaN(n) || /[a-z]{3,}/i.test(s.replace(/rp|nm|km|kg|min/ig, "")) ? s.toLowerCase() : n; };
        const rows = [...body.rows].sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
        rows.forEach(r => body.appendChild(r));
        $$("th", table).forEach(h => h.textContent = text(h).replace(/ [▲▼]$/, ""));
        th.textContent = text(th) + (asc ? " ▲" : " ▼"); asc = !asc;
      });
    });
    // Highlight a clicked row
    [...body.rows].forEach(tr => { tr.style.cursor = "pointer";
      tr.addEventListener("click", () => { [...body.rows].forEach(r => r.style.background = ""); tr.style.background = "rgba(99,102,241,.10)"; }); });
  });

  // Checkbox cells ☐ / ☑
  $$(".mock td").filter(td => /^[☐☑]$/.test(text(td))).forEach(td => {
    td.style.cursor = "pointer"; td.style.fontSize = "16px";
    td.addEventListener("click", e => {
      e.stopPropagation(); td.textContent = text(td) === "☑" ? "☐" : "☑";
      const mock = td.closest(".mock"); const all = $$("td", mock).filter(c => /^[☐☑]$/.test(text(c)));
      const on = all.filter(c => text(c) === "☑").length;
      const counter = $$(".sub", mock).find(s => /selected/.test(text(s)));
      if (counter) counter.textContent = `${on} of ${all.length} products selected`;
    });
  });

  // Drag to reorder (.drag rows)
  $$(".mock-body").forEach(body => {
    const items = $$(":scope > .drag", body); if (items.length < 2) return;
    let dragged = null;
    const renumber = () => $$(":scope > .drag", body).forEach((d, i) => { const n = d.firstChild; if (n && n.nodeType === 3 && /^\s*\d+ ·/.test(n.textContent)) n.textContent = n.textContent.replace(/^\s*\d+/, " " + (i + 1)); });
    items.forEach(d => {
      d.draggable = true; d.style.cursor = "grab"; d.classList.remove("lift");
      d.addEventListener("dragstart", () => { dragged = d; d.classList.add("lift"); });
      d.addEventListener("dragend", () => { d.classList.remove("lift"); renumber(); say("Order changed. Customers will see it after you save."); });
      d.addEventListener("dragover", e => { e.preventDefault(); const r = d.getBoundingClientRect(); if (dragged && dragged !== d) body.insertBefore(dragged, e.clientY < r.top + r.height / 2 ? d : d.nextSibling); });
    });
  });

  // Flow steppers: click to play through the steps
  $$(".mock .flow").forEach(flow => {
    const steps = $$(".step", flow); if (steps.length < 3) return;
    flow.style.cursor = "pointer"; flow.title = "Click to play";
    flow.addEventListener("click", () => {
      steps.forEach(s => { s.style.background = ""; s.style.borderColor = ""; });
      steps.forEach((s, i) => setTimeout(() => { s.style.background = "rgba(16,185,129,.15)"; s.style.borderColor = "#10b981"; if (i === steps.length - 1) say("Done: " + text(s)); }, i * 450));
    });
  });

  // Progress bars: run the batch
  $$(".mock .bar").forEach(bar => {
    const fill = bar.querySelector("i"); if (!fill) return;
    const mock = bar.closest(".mock"); const status = pillIn(bar);
    bar.style.cursor = "pointer"; bar.title = "Click to run";
    bar.addEventListener("click", () => {
      let p = 0; setPill(status, "warn", "Running");
      const timer = setInterval(() => {
        p = Math.min(100, p + 4); fill.style.width = p + "%";
        const done = $$(".sub", mock).find(s => /done/.test(text(s)));
        if (done) done.textContent = `Running with tracker noise on · ${Math.round(p * 50)} / 5,000 done`;
        if (p === 100) { clearInterval(timer); setPill(status, "ok", "Finished"); say("Batch finished: 5,000 encounters."); }
      }, 80);
    });
  });

  // Buttons
  const actions = [
    [/submit for approval/i, b => { setPill(pillIn(b), "info", "Waiting for regional head"); say("Sent to the regional head for approval."); }],
    [/save draft/i, () => say("Draft saved.")],
    [/save bonuses/i, b => { const n = $$("td", b.closest(".mock")).filter(c => text(c) === "☑").length; say(`Bonuses saved for ${n} product(s).`); }],
    [/export/i, b => { b.textContent = "Exporting…"; setTimeout(() => { b.textContent = "Export ready ↓"; say("Export finished in the background."); }, 1400); }],
    [/save order/i, () => say("Modifier group order saved.")],
    [/confirm & apply/i, b => { const a = b.closest(".mock").querySelector(".alert"); if (a) { a.className = "alert ok"; a.textContent = "Prices updated in 14 stores."; } say("Prices applied."); }],
    [/^back$/i, () => say("Nothing was changed.")],
    [/verify/i, b => { const m = b.closest(".mock"); $$(".input", m).forEach((i, k) => i.textContent = "486"[k] || ""); say("Code accepted. Consent recorded."); }],
    [/shortlist/i, b => { setPill(pillIn(b), "ok", "Shortlisted"); say("Shortlisted. A tailored CV will be prepared."); }],
    [/skip/i, b => { setPill(pillIn(b), "bad", "Skipped"); say("Skipped. It won't show again."); }],
    [/open ad/i, () => say("Opens the original job ad in a new tab.")],
    [/add status/i, () => say("New status form would open here.")],
  ];
  $$(".mock .mbtn").forEach(b => {
    b.style.cursor = "pointer"; b.setAttribute("role", "button"); b.tabIndex = 0;
    const run = () => { const a = actions.find(([re]) => re.test(text(b))); a ? a[1](b) : say(text(b)); };
    b.addEventListener("click", run);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
  });

  // Chat mockups: add a reply box that posts a message
  $$(".mock-layout .mock-body").filter(b => $$(".card-mini", b).some(c => /Customer/.test(text(c)))).forEach(body => {
    const row = document.createElement("div"); row.className = "mock-row";
    row.innerHTML = '<div class="field" style="flex:1"><div class="input" contenteditable="true" style="cursor:text">Type a reply…</div></div><span class="mbtn" role="button" tabindex="0" style="cursor:pointer">Send</span>';
    body.appendChild(row);
    const box = row.querySelector(".input"), send = row.querySelector(".mbtn");
    box.addEventListener("focus", () => { if (text(box) === "Type a reply…") box.textContent = ""; });
    const post = () => {
      const msg = text(box); if (!msg || msg === "Type a reply…") return;
      const c = document.createElement("div"); c.className = "card-mini"; c.style.marginLeft = "24px";
      const now = new Date(); c.innerHTML = `<span class="sub">You · ${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}</span><br>`;
      c.appendChild(document.createTextNode(msg)); body.insertBefore(c, row.previousElementSibling || row);
      box.textContent = ""; say("Sent from the same number the customer wrote to.");
    };
    send.addEventListener("click", post);
    box.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); post(); } });
  });

  // Sidebar items switch the active one
  $$(".mock-side").forEach(side => $$("span", side).forEach(s => { s.style.cursor = "pointer";
    s.addEventListener("click", () => { $$("span", side).forEach(x => x.classList.remove("on")); s.classList.add("on"); }); }));
})();
