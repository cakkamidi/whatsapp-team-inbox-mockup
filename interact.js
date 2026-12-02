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
  // Quantity steppers (− / +)
  $$(".mock .qty").forEach(q => {
    const val = q.querySelector("span");
    q.querySelectorAll(".qbtn").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      const n = Math.max(0, (parseInt(text(val)) || 0) + (text(b) === "+" ? 1 : -1));
      val.textContent = n;
    }));
  });
  const modalOf = b => b.closest(".mock-body") && b.closest(".mock-body").querySelector(".modal-mock");

  const actions = [
    [/^simpan$/i, b => { const m = modalOf(b); if (m) m.hidden = false; }],
    [/^cek lagi$/i, b => { b.closest(".modal-mock").hidden = true; say("Check the quantities, then save again."); }],
    [/^ya$/i, b => { const body = b.closest(".mock-body"); b.closest(".modal-mock").hidden = true; setPill(body.querySelector(".mock-row .pill"), "ok", "Selesai"); say("PO selesai. Stock is updated."); }],
    [/^send$/i, () => {}],
    [/^claim$/i, b => { setPill(b.parentElement.querySelector(".pill"), "ok", "Assigned to you"); b.remove(); say("Chat claimed. Other agents see it's yours."); }],
    [/^save$/i, b => {
      const body = b.closest(".mock-body"), m = modalOf(b), list = m && m.querySelector(".confirm-list"); if (!m) return;
      if (list) list.innerHTML = $$("tbody tr", body).map(tr => { const c = tr.cells; return `<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px"><dt>${text(c[0])}</dt><dd>Rp ${text(c[1])}${text(c[2]) && text(c[2]) !== "—" ? " → Rp " + text(c[2]) : ""}</dd></div>`; }).join("");
      m.hidden = false;
    }],
    [/^cancel$/i, b => { b.closest(".modal-mock").hidden = true; say("Nothing saved yet."); }],
    [/confirm & save/i, b => { b.closest(".modal-mock").hidden = true; say("Prices saved after confirmation."); }],
    [/simpan bonus/i, b => { const n = $$("td", b.closest(".mock")).filter(c => text(c) === "☑").length; say(`Compensation saved for ${n} product(s).`); }],
    [/buat laporan/i, b => {
      const body = b.closest(".mock-body").querySelector("table.jobs tbody"); if (!body) return;
      const month = text(b.closest(".mock-body").querySelector(".input")) || "Juni 2026";
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="mono">summary_bonus_${month.replace(/\s+/g, "_").toLowerCase()}.csv</td><td><span class="pill warn">Diproses…</span></td>`;
      body.prepend(tr); say("Permintaan Anda sedang dalam proses.");
      setTimeout(() => setPill(tr.querySelector(".pill"), "ok", "Siap ↓"), 2200);
    }],
    [/submit for approval/i, b => { setPill(pillIn(b), "info", "Waiting for regional head"); say("Sent to the regional head for approval."); }],
    [/save draft/i, () => say("Draft saved.")],
    [/save bonuses/i, b => { const n = $$("td", b.closest(".mock")).filter(c => text(c) === "☑").length; say(`Bonuses saved for ${n} product(s).`); }],
    [/export/i, b => { b.textContent = "Exporting…"; setTimeout(() => { b.textContent = "Export ready ↓"; say("Export finished in the background."); }, 1400); }],
    [/save order/i, () => say("Modifier group order saved.")],
    [/confirm & apply/i, b => { const a = b.closest(".mock").querySelector(".alert"); if (a) { a.className = "alert ok"; a.textContent = "Prices updated in 14 stores."; } say("Prices applied."); }],
    [/^back$/i, () => say("Nothing was changed.")],
    [/verify/i, b => {
      const m = b.closest(".mock"); $$(".input.mono", m).forEach((i, k) => i.textContent = "486"[k] || "");
      const bar = m.querySelector(".sbar");
      if (bar) { if (!/waiting/i.test(text(bar.querySelector(".on") || bar))) { say("Send the OTP first."); return; } stepTo(bar, "Approved"); }
      say("Code accepted. Consent recorded.");
    }],
    [/send otp/i, b => { const bar = b.closest(".mock").querySelector(".sbar"); if (bar) stepTo(bar, "Waiting OTP"); say("OTP sent to +62 812-xxxx-1234."); }],
    [/play alert/i, () => {
      const line = "Traffic, traffic. Turn left heading three zero zero.";
      try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(line)); } catch (e) {}
      say("🔊 " + line);
    }],
    [/copy letter/i, () => say("Cover letter copied. Paste it into the application.")],
    [/copy answers/i, () => say("Screening answers copied.")],
    [/shortlist/i, b => { setPill(pillIn(b), "ok", "Shortlisted"); say("Shortlisted. A tailored CV will be prepared."); }],
    [/skip/i, b => { setPill(pillIn(b), "bad", "Skipped"); say("Skipped. It won't show again."); }],
    [/open ad/i, () => say("Opens the original job ad in a new tab.")],
    [/add status/i, () => say("New status form would open here.")],
  ];
  function stepTo(bar, label) {
    $$(".pill", bar).forEach(p => { p.classList.remove("on", "info", "ok"); if (text(p) === label) p.classList.add("on", label === "Approved" ? "ok" : "info"); });
  }

  // Phone page tabs and moving a job card between tabs
  const counts = mock => $$(".ptab", mock).forEach(t => { const p = mock.querySelector(`.ppanel[data-t="${t.dataset.t}"]`); const n = p ? $$(".jcard", p).length : 0;
    t.querySelector("b").textContent = n; if (p) { const e = p.querySelector(".empty"); if (e) e.hidden = n > 0; } });
  $$(".mock .ptab").forEach(t => { t.style.cursor = "pointer"; t.addEventListener("click", () => {
    const mock = t.closest(".mock");
    $$(".ptab", mock).forEach(x => x.classList.remove("on", "info")); t.classList.add("on", "info");
    $$(".ppanel", mock).forEach(p => p.hidden = p.dataset.t !== t.dataset.t);
  }); });
  const moveCard = b => {
    const card = b.closest(".jcard"), mock = b.closest(".mock"), to = b.dataset.to;
    const dest = mock.querySelector(`.ppanel[data-t="${to}"]`);
    if (dest) {
      const pill = card.querySelector(".pill"); if (pill) pill.remove();
      const row = card.querySelector(".mock-row:last-child");
      if (to === "Shortlisted") row.innerHTML = '<span class="mbtn" data-to="Applied">Applied ✓</span><span class="mbtn ghost">Open ad</span>';
      if (to === "Applied") row.innerHTML = '<span class="mbtn" data-to="Interview">Interview</span><span class="mbtn ghost">Open ad</span>';
      if (to === "Interview") row.innerHTML = '<span class="sub">Interview prep doc created</span>';
      $$(".mbtn", row).forEach(wire);
      dest.appendChild(card);
    } else card.remove();
    counts(mock);
    say(dest ? `Moved to ${to}.` : `${to}. It won't show again.`);
  };

  function wire(b) {
    b.style.cursor = "pointer"; b.setAttribute("role", "button"); b.tabIndex = 0;
    const run = () => { if (b.dataset.to) return moveCard(b); const a = actions.find(([re]) => re.test(text(b))); a ? a[1](b) : say(text(b)); };
    b.addEventListener("click", run);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
  }
  $$(".mock").forEach(m => { if (m.querySelector(".ptab")) counts(m); });
  $$(".mock .mbtn").forEach(wire);
  // Chat mockups: Reply / Internal note tabs, "/" quick replies, Enter to send
  $$(".mock-body").filter(b => b.querySelector(".composer")).forEach(body => {
    const row = body.querySelector(".composer"), box = row.querySelector(".input"), send = row.querySelector(".mbtn");
    const tabs = $$(".tab", body); let mode = "reply";
    const ph = () => mode === "note" ? "Write an internal note…" : "Type a reply… (Enter to send)";
    tabs.forEach(t => { t.style.cursor = "pointer"; t.addEventListener("click", () => {
      mode = /note/i.test(text(t)) ? "note" : "reply";
      tabs.forEach(x => { x.classList.remove("on", "info"); }); t.classList.add("on", "info");
      if (!box.matches(":focus")) box.textContent = ph();
    }); });
    box.addEventListener("focus", () => { if (/…/.test(text(box))) box.textContent = ""; });
    const quick = { "/harga": "Our website packages start from Rp 3.5 jt. Here is the price list.", "/thanks": "Thank you for contacting us! We'll get back to you shortly." };
    box.addEventListener("input", () => { const k = text(box); if (quick[k]) { box.textContent = quick[k]; say("Quick reply inserted."); } else if (k === "/") say("Quick replies: /harga, /thanks"); });
    const post = () => {
      const msg = text(box); if (!msg || /…/.test(msg)) return;
      const c = document.createElement("div"); c.className = "card-mini"; c.style.marginLeft = "24px";
      if (mode === "note") { c.style.background = "#fef9c3"; c.style.borderColor = "#fde047"; }
      const now = new Date();
      c.innerHTML = `<span class="sub">${mode === "note" ? "Internal note · only your team sees this" : "You"} · ${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}</span><br>`;
      c.appendChild(document.createTextNode(msg));
      body.insertBefore(c, $$(".tab", body)[0] ? $$(".tab", body)[0].parentElement : row);
      box.textContent = "";
      say(mode === "note" ? "Note saved. The customer doesn't see it." : "Sent from the same number the customer wrote to.");
    };
    send.addEventListener("click", post);
    box.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); post(); } });
  });

  // Sidebar items switch the active one
  $$(".mock-side").forEach(side => $$("span", side).forEach(s => { s.style.cursor = "pointer";
    s.addEventListener("click", () => { $$("span", side).forEach(x => x.classList.remove("on")); s.classList.add("on"); }); }));
})();
