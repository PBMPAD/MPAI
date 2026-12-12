/* MPAI concept 2: the "tell me the problem" form on the homepage.
   - Example problems and the business-type list only fill in the text box. The rough price adds up
     what is picked or typed (typed words are matched to problems I solve; anything else is Price TBC).
   - Nothing is stored:
     no cookies, no local storage, no analytics.
   - A link like mpai.site/#p=invoices (from the service pages) starts the text box with that problem.
   - The form only leaves the browser when the visitor presses Send. Without JavaScript it posts
     straight to the same Formspree address, so it still works. */
(function () {
  var FORM_ACTION = "https://formspree.io/f/xpppejjl";
  document.addEventListener("DOMContentLoaded", function () {
    var f = document.getElementById("pf");
    if (!f) return;
    f.setAttribute("novalidate", "");
    var $ = function (id) { return document.getElementById(id); };
    var data = {}; try { data = JSON.parse($("pf-data").textContent); } catch (e) {}
    var probs = data.probs || {}, types = data.types || {}, caps = data.caps || {};
    var offers = {}; try { offers = JSON.parse($("offers-data").textContent).p || {}; } catch (e) {}
    var ta = $("pf-problem"), chipsUl = $("pf-chips"), note = $("pf-type-note"), est = $("pf-est"), estBody = $("pf-est-body");
    var label = function (k) { return probs[k] ? probs[k].t : ""; };

    // Words to listen for in what the visitor types, so their own words can be matched to a problem I solve
    var esc = function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    var rx = {};
    Object.keys(probs).forEach(function (k) {
      var ws = probs[k].k || []; if (ws.length) rx[k] = new RegExp("\\b(" + ws.map(esc).join("|") + ")\\b", "i");
    });

    function syncChips() {
      chipsUl.querySelectorAll(".chip").forEach(function (c) {
        var t = label(c.getAttribute("data-p")) || c.textContent;
        c.setAttribute("aria-pressed", ta.value.indexOf(t) > -1 ? "true" : "false");
      });
      estimate();
    }
    function add(key) {
      var t = label(key); if (!t) return;
      var v = ta.value.trim();
      if (v.indexOf(t) > -1) ta.value = v.split("\n").filter(function (l) { return l.trim() !== t; }).join("\n");
      else ta.value = v ? v + "\n" + t : t;
      syncChips();
    }
    function chip(key) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("data-p", key); b.setAttribute("aria-pressed", "false");
      b.textContent = label(key); li.appendChild(b); return li;
    }
    chipsUl.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) add(b.getAttribute("data-p")); });
    ta.addEventListener("input", syncChips);

    // Business type: swap the example problems for ones that type of business often has
    var base = [].slice.call(chipsUl.children).map(function (li) { return li.querySelector(".chip").getAttribute("data-p"); });
    var baseLbl = $("pf-chips-lbl").textContent;
    $("pf-type").addEventListener("change", function () {
      var list = types[this.value], keys = list ? list.map(function (x) { return x[0]; }) : base;
      chipsUl.innerHTML = ""; keys.forEach(function (k) { chipsUl.appendChild(chip(k)); });
      $("pf-chips-lbl").textContent = list ? "Problems owners like you often bring me. Pick one or more, or write your own below. Each one adds to your rough price in step 3." : baseLbl;
      note.textContent = list ? "The examples below now suit your business." : "";
      syncChips();
    });

    // Rough price: every problem picked or written adds up. Nothing here is stored or sent.
    var money = function (n) { return "£" + Math.round(n).toLocaleString("en-GB"); };
    var amt = function (key) { return key == null ? null : key === "quote" ? "tbc" : (offers[key] != null ? offers[key] : "tbc"); };
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    // Laid out like an invoice: one line per problem, any adjustments, then the total.
    function estimate() {
      if (!est) return;
      var rows = [], seen = {}, lines = ta.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      lines.forEach(function (line) {
        var hit = Object.keys(probs).filter(function (k) { return probs[k].t === line; });
        if (hit.length) { if (!seen[hit[0]]) { seen[hit[0]] = 1; rows.push({ k: hit[0] }); } return; }
        var found = Object.keys(rx).filter(function (k) { return rx[k].test(line); });
        if (!found.length) { rows.push({ own: line }); return; }
        found.forEach(function (k) { if (!seen[k]) { seen[k] = 1; rows.push({ k: k, words: line }); } });
      });
      var howEl = f.querySelector('input[name="how"]:checked'), how = howEl ? howEl.value : "Not sure";
      var cols = how === "Show me how" ? ["c"] : how === "Solve it for me" ? ["s"] : ["c", "s"];
      var head = { c: "Show me how", s: "Solve it for me" };
      estBody.innerHTML = "";
      if (!rows.length) { estBody.appendChild(el("p", "est-empty", "Pick a problem in step 2, or write your own, and your rough price appears here.")); return; }

      var tb = el("table", cols.length > 1 ? "inv two" : "inv"), cap = el("caption", "vh", "Rough price for the problems in step 2"), th = el("thead"), hr = el("tr");
      tb.appendChild(cap);
      hr.appendChild(el("th", "inv-i", "Problem")); cols.forEach(function (c) { var h = el("th", "inv-a", cols.length > 1 ? head[c] : "Price"); h.scope = "col"; hr.appendChild(h); });
      hr.firstChild.scope = "col"; th.appendChild(hr); tb.appendChild(th);
      var body = el("tbody"), sum = { c: 0, s: 0 }, ai = 0, off = 0, tbc = { c: 0, s: 0 }, priced = { c: 0, s: 0 };
      function line(label, cells, cls) {
        var tr = el("tr", cls), t = el("th", "inv-i"); t.scope = "row";
        if (label.nodeType) t.appendChild(label); else t.textContent = label;
        tr.appendChild(t); cols.forEach(function (c) { tr.appendChild(el("td", "inv-a", cells[c] == null ? "" : cells[c])); }); body.appendChild(tr);
      }
      rows.forEach(function (r) {
        var cells = {}, lab = document.createElement("span");
        if (r.own) {
          lab.textContent = "“" + (r.own.length > 60 ? r.own.slice(0, 57) + "…" : r.own) + "”";
          cols.forEach(function (c) { cells[c] = "TBC"; tbc[c]++; });
          return line(lab, cells, "tbc");
        }
        var p = probs[r.k]; lab.textContent = p.t;
        if (r.words) lab.appendChild(el("span", "est-w", " matched from what you wrote"));
        cols.forEach(function (c) {
          var v = amt(p[c]);
          if (v === null) { cells[c] = "Not offered"; off++; }
          else if (v === "tbc") { cells[c] = "TBC"; tbc[c]++; }
          else { cells[c] = money(v); sum[c] += v; priced[c]++; if (c === "s" && p.ai) ai += v; }
        });
        line(lab, cells);
      });
      // Adjustments, shown as their own lines so the total still adds up
      var aiAll = offers[caps.ai_all], floor = offers[caps.solve_from] || 0, notes = [];
      if (cols.indexOf("s") > -1) {
        if (aiAll && ai > aiAll) { var cut = ai - aiAll; sum.s -= cut; line("All five AI admin jobs together are " + money(aiAll), { s: "−" + money(cut) }, "adj"); }
        if (priced.s && sum.s < floor) { var up = floor - sum.s; sum.s = floor; line("Done for you starts at " + money(floor), { s: "+" + money(up) }, "adj"); }
      }
      tb.appendChild(body);
      var tf = el("tfoot"), tr = el("tr", "inv-tot"), tt = el("th", "inv-i", "Total, from"); tt.scope = "row"; tr.appendChild(tt);
      cols.forEach(function (c) {
        var txt = priced[c] ? money(sum[c]) + (tbc[c] ? " + TBC" : "") : (tbc[c] ? "TBC" : "Not offered");
        tr.appendChild(el("td", "inv-a", txt));
      });
      tf.appendChild(tr); tb.appendChild(tf); estBody.appendChild(tb);
      if (cols.indexOf("c") > -1 && priced.c > 1) notes.push("Show me how is " + money(offers.coach_session) + " for each two-hour session.");
      if (off) notes.push("“Not offered” means I coach that one rather than do it for you, so choose Show me how for it.");
      notes.push("A rough guide, not a quote. I fix the price with you before you pay anything.");
      estBody.appendChild(el("p", "est-note", notes.join(" ")));
    }
    f.addEventListener("change", function (e) { if (e.target.name === "how") estimate(); });
    if (est) { est.hidden = false; estimate(); }

    // Start from a problem: links on this page (data-p) and from the service pages (#p=key)
    function start(key, focus) {
      if (!probs[key]) return;
      if (ta.value.indexOf(label(key)) < 0) add(key);
      $("problem").scrollIntoView({ block: "start" });
      if (focus) ta.focus({ preventScroll: true });
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a.mine[data-p]"); if (!a || a.getAttribute("href") !== "#problem") return;
      e.preventDefault(); start(a.getAttribute("data-p"), true);
    });
    var m = /^#p=([a-z_]{1,20})$/.exec(location.hash);
    if (m) setTimeout(function () { start(m[1], false); }, 0);

    var clip = function (s, n) { return String(s || "").trim().slice(0, n); }, sent = false;
    var say = function (txt, err) { var el = $("pf-msg"); el.textContent = txt; el.className = "msg" + (err ? " err" : ""); };
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (sent) return;
      var pr = clip(ta.value, 1500), nm = clip($("pf-name").value, 80), em = clip($("pf-email").value, 200), btn = $("pf-send");
      if (!pr) { say("Tell me the problem first, in a line or two.", 1); ta.focus(); return; }
      if (!nm) { say("Add your name, so I know who to reply to.", 1); $("pf-name").focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say("That email address doesn’t look right. Check it and try again.", 1); $("pf-email").focus(); return; }
      if ($("pf-hp").value) { sent = true; say("Sent. I’ll reply by email."); return; }
      var how = f.querySelector('input[name="how"]:checked'), sel = $("pf-type");
      var fd = new FormData();
      fd.append("_subject", "Problem enquiry: " + pr.split("\n")[0].slice(0, 60));
      fd.append("side", "Problem"); fd.append("source", "Problem homepage");
      fd.append("problem", pr); fd.append("name", nm); fd.append("email", em);
      fd.append("business_type", sel.value ? sel.options[sel.selectedIndex].text : "");
      fd.append("how", how ? how.value : "Not sure");
      fd.append("website", clip($("pf-site").value, 200));
      btn.disabled = true; btn.textContent = "Sending…";
      fetch(FORM_ACTION, { method: "POST", body: fd, headers: { "Accept": "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; sent = true; btn.textContent = "Sent"; say("Thank you, " + nm.split(/\s+/)[0] + ". I’ll read it myself and reply by email."); })
        .catch(function () { btn.disabled = false; btn.textContent = "Send me this"; say("That didn’t send. Please email matthew@mpai.site instead, or call 07825 161824.", 1); });
    });
  });
})();
