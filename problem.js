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

    // Picked examples are kept in a numbered list of their own; the text box is only for the visitor's own words
    var picked = [], count = $("pf-count");
    f.noValidate = true;
    ta.removeAttribute("required");
    ta.placeholder = "Anything not listed? Write it in your own words.";
    function syncChips() {
      chipsUl.querySelectorAll(".chip").forEach(function (c) {
        var i = picked.indexOf(c.getAttribute("data-p"));
        c.setAttribute("aria-pressed", i > -1 ? "true" : "false");
        if (i > -1) c.setAttribute("data-n", i + 1); else c.removeAttribute("data-n");
      });
      if (count) count.textContent = picked.length ? picked.length + " picked" : "";
      estimate();
    }
    function add(key, keep) {
      if (!label(key)) return;
      var i = picked.indexOf(key);
      if (i > -1) { if (!keep) picked.splice(i, 1); }
      else { picked.push(key); if (!chipsUl.querySelector('.chip[data-p="' + key + '"]')) chipsUl.insertBefore(chip(key), chipsUl.firstChild); }
      syncChips();
    }
    function problemText() {
      var own = ta.value.trim(), list = picked.map(function (k, i) { return (i + 1) + ". " + label(k); }).join("\n");
      return list && own ? list + "\n\nIn their own words:\n" + own : list || own;
    }
    function chip(key) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("data-p", key); b.setAttribute("aria-pressed", "false");
      b.textContent = label(key); li.appendChild(b); return li;
    }
    chipsUl.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) add(b.getAttribute("data-p")); });
    ta.addEventListener("input", syncChips);

    // Step 2 (AI, Website or Both) decides which problems show; the business type puts its usual ones first
    var groups = { AI: [], Website: [] };
    Object.keys(probs).forEach(function (k) { groups[probs[k].ai ? "AI" : "Website"].push(k); });
    var chipsBox = $("pf-chips-box"), wait = $("pf-area-wait"), teamBox = $("pf-team-box"), baseLbl = $("pf-chips-lbl").textContent;
    var area = function () { var a = f.querySelector('input[name="area"]:checked'); return a ? a.value : ""; };
    function render() {
      var a = area(), pref = (types[$("pf-type").value] || []).map(function (x) { return x[0]; });
      var keys = a === "Both" ? groups.AI.concat(groups.Website) : (groups[a] || []).slice();
      var rank = function (k) { var r = pref.indexOf(k); return r < 0 ? 99 : r; };
      keys = keys.map(function (k, n) { return [k, n]; }).sort(function (x, y) { return rank(x[0]) - rank(y[0]) || x[1] - y[1]; }).map(function (x) { return x[0]; });
      picked = picked.filter(function (k) { return keys.indexOf(k) > -1; });
      chipsUl.innerHTML = ""; keys.forEach(function (k) { chipsUl.appendChild(chip(k)); });
      chipsBox.hidden = !a; wait.hidden = !!a;
      if (teamBox) teamBox.hidden = a === "Website";
      var mine = a && pref.some(function (k) { return keys.indexOf(k) > -1; });
      $("pf-chips-lbl").textContent = mine ? "The ones owners like you bring me most are first. " + baseLbl : baseLbl;
      note.textContent = $("pf-type").value && a ? "The problems in step 3 now start with ones your kind of business brings me." : "";
      syncChips();
    }
    function setArea(key) {
      var want = probs[key].ai ? "AI" : "Website", a = area();
      if (a === want || a === "Both") return;
      var id = !a ? (want === "AI" ? "pf-area-ai" : "pf-area-web") : "pf-area-both";
      $(id).checked = true; render();
    }
    $("pf-type").addEventListener("change", render);
    f.addEventListener("change", function (e) { if (e.target.name === "area") render(); });

    // Rough price: every problem picked or written adds up. Nothing here is stored or sent.
    var money = function (n) { return "£" + Math.round(n).toLocaleString("en-GB"); };
    var amt = function (key) { return key == null ? null : key === "quote" ? "tbc" : (offers[key] != null ? offers[key] : "tbc"); };
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    // Laid out like an invoice: one line per problem, any adjustments, then the total.
    function estimate() {
      if (!est) return;
      var rows = [], seen = {};
      picked.forEach(function (k) { seen[k] = 1; rows.push({ k: k }); });
      var lines = ta.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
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
      if (!rows.length) { estBody.appendChild(el("p", "est-empty", "Pick a problem in step 3, or write your own, and your rough price appears here.")); return; }

      var tb = el("table", cols.length > 1 ? "inv dual" : "inv"), cap = el("caption", "vh", "Rough price for the problems in step 3"), th = el("thead"), hr = el("tr");
      tb.appendChild(cap);
      hr.appendChild(el("th", "inv-i", "Problem")); cols.forEach(function (c) { var h = el("th", "inv-a", cols.length > 1 ? head[c] : "Price"); h.scope = "col"; hr.appendChild(h); });
      hr.firstChild.scope = "col"; th.appendChild(hr); tb.appendChild(th);
      var body = el("tbody"), sum = { c: 0, s: 0 }, ai = 0, aiC = 0, hasAI = 0, hasSite = 0, off = 0, tbc = { c: 0, s: 0 }, priced = { c: 0, s: 0 };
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
          else { cells[c] = money(v); sum[c] += v; priced[c]++; if (c === "s" && p.ai) ai += v; if (c === "c" && p.ai) aiC += v; }
        });
        if (p.ai) hasAI = 1; if (/^web_/.test(p.s || "")) hasSite = 1;
        line(lab, cells);
      });
      // Adjustments, shown as their own lines so the total still adds up
      var aiAll = offers[caps.ai_all], floor = offers[caps.solve_from] || 0, notes = [];
      var pkg = offers.coach_package_ai, team = +(($("pf-team") || {}).value || 0), extra = offers.ai_extra_person;
      if (cols.indexOf("c") > -1 && pkg && aiC > pkg) { sum.c -= aiC - pkg; line("Ten hours of AI coaching are " + money(pkg), { c: "−" + money(aiC - pkg) }, "adj"); }
      if (cols.indexOf("s") > -1) {
        if (aiAll && ai > aiAll) { var cut = ai - aiAll; sum.s -= cut; ai = aiAll; line("All five AI jobs together are " + money(aiAll), { s: "−" + money(cut) }, "adj"); }
        if (hasAI && team > 1) {
          if (team > 10) { line("Your team of more than 10", { s: "TBC" }, "adj"); tbc.s++; }
          else if (ai >= aiAll) { var n = team - 1, add = n * extra; sum.s += add; line((team > 5 ? "At least " + n : n) + " extra team member" + (n > 1 ? "s" : "") + " at " + money(extra) + " each", { s: "+" + money(add) }, "adj"); }
          else { line("Extra team members, for one job on trial", { s: "TBC" }, "adj"); tbc.s++; }
        }
        if (priced.s && sum.s < floor) { var up = floor - sum.s; sum.s = floor; line("Done for you starts at " + money(floor), { s: "+" + money(up) }, "adj"); }
      }
      tb.appendChild(body);
      var tf = el("tfoot"), tr = el("tr", "inv-tot"), tt = el("th", "inv-i", "Total, from"); tt.scope = "row"; tr.appendChild(tt);
      cols.forEach(function (c) {
        var txt = priced[c] ? money(sum[c]) + (tbc[c] ? " + TBC" : "") : (tbc[c] ? "TBC" : "Not offered");
        tr.appendChild(el("td", "inv-a", txt));
      });
      tf.appendChild(tr); tb.appendChild(tf); estBody.appendChild(tb);
      // Starting small: one session covers more than one problem if that is all someone wants
      if (cols.indexOf("c") > -1 && priced.c > 1) estBody.appendChild(el("p", "est-alt", "Or start with one two-hour session for " + money(offers.coach_session) + ", and we tackle the biggest problem first."));
      // Going bigger: monthly care, and the whole job when AI and website problems are both picked
      var wantS = cols.indexOf("s") > -1, monthly = [];
      if (wantS && hasAI) monthly.push(["Keep your AI jobs running and improving", "from " + money(offers.ai_care) + " a month"]);
      if (wantS && hasSite) monthly.push(["Hosting and care for your website", "from " + money(offers.web_hosting) + " a month"]);
      if (wantS && hasAI && hasSite) monthly.unshift(["The lot: all five AI jobs and a full website rebuild", "from " + money(offers.ai_setup + offers.web_rebuild)]);
      if (monthly.length) {
        var ex = el("div", "est-more"); ex.appendChild(el("p", "est-more-h", "Optional, not in the total"));
        var ul = el("ul"); monthly.forEach(function (m) { var li = el("li"); li.appendChild(el("span", null, m[0])); li.appendChild(el("span", "inv-a", m[1])); ul.appendChild(li); });
        ex.appendChild(ul); estBody.appendChild(ex);
      }
      if (off) notes.push("“Not offered” means I coach that one rather than do it for you, so choose Show me how for it.");
      notes.push("A rough guide, not a quote. I fix the price with you before you pay anything.");
      estBody.appendChild(el("p", "est-note", notes.join(" ")));
    }
    f.addEventListener("change", function (e) { if (e.target.name === "how" || e.target.id === "pf-team") estimate(); });
    if (est) est.hidden = false;
    render();

    // Start from a problem: links on this page (data-p) and from the service pages (#p=key)
    function start(key, focus) {
      if (!probs[key]) return;
      setArea(key); add(key, true);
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
      var pr = clip(problemText(), 1500), nm = clip($("pf-name").value, 80), em = clip($("pf-email").value, 200), btn = $("pf-send");
      if (!pr) { say("Pick a problem or tell me yours first, in a line or two.", 1); ta.focus(); return; }
      if (!nm) { say("Add your name, so I know who to reply to.", 1); $("pf-name").focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say("That email address doesn’t look right. Check it and try again.", 1); $("pf-email").focus(); return; }
      if ($("pf-hp").value) { sent = true; say("Sent. I’ll reply by email."); return; }
      var how = f.querySelector('input[name="how"]:checked'), sel = $("pf-type");
      var fd = new FormData();
      fd.append("_subject", "Problem enquiry: " + pr.split("\n")[0].replace(/^1\. /, "").slice(0, 60));
      fd.append("side", "Problem"); fd.append("source", "Problem homepage");
      fd.append("problem", pr); fd.append("name", nm); fd.append("email", em);
      fd.append("business_type", sel.value ? sel.options[sel.selectedIndex].text : "");
      fd.append("how", how ? how.value : "Not sure");
      fd.append("area", area() || "Not chosen");
      fd.append("website", clip($("pf-site").value, 200));
      var tm = $("pf-team"); if (tm && tm.value && area() !== "Website") fd.append("team_size", tm.options[tm.selectedIndex].text);
      btn.disabled = true; btn.textContent = "Sending…";
      fetch(FORM_ACTION, { method: "POST", body: fd, headers: { "Accept": "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; sent = true; btn.textContent = "Sent"; say("Thank you, " + nm.split(/\s+/)[0] + ". I’ll read it myself and reply by email."); })
        .catch(function () { btn.disabled = false; btn.textContent = "Send me this"; say("That didn’t send. Please email matthew@mpai.site instead, or call 07825 161824.", 1); });
    });
  });
})();
