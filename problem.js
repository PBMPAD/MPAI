/* MPAI concept 2: the "tell me the problem" form on the homepage.
   - Example problems and the business-type list only fill in the text box. Nothing is stored:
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
    var probs = data.probs || {}, types = data.types || {};
    var ta = $("pf-problem"), chipsUl = $("pf-chips"), note = $("pf-type-note");

    function syncChips() {
      chipsUl.querySelectorAll(".chip").forEach(function (c) {
        var t = probs[c.getAttribute("data-p")] || c.textContent;
        c.setAttribute("aria-pressed", ta.value.indexOf(t) > -1 ? "true" : "false");
      });
    }
    function add(key) {
      var t = probs[key]; if (!t) return;
      var v = ta.value.trim();
      if (v.indexOf(t) > -1) ta.value = v.split("\n").filter(function (l) { return l.trim() !== t; }).join("\n");
      else ta.value = v ? v + "\n" + t : t;
      syncChips();
    }
    function chip(key) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("data-p", key); b.setAttribute("aria-pressed", "false");
      b.textContent = probs[key]; li.appendChild(b); return li;
    }
    chipsUl.addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) add(b.getAttribute("data-p")); });
    ta.addEventListener("input", syncChips);

    // Business type: swap the example problems for ones that type of business often has
    var base = [].slice.call(chipsUl.children).map(function (li) { return li.querySelector(".chip").getAttribute("data-p"); });
    $("pf-type").addEventListener("change", function () {
      var list = types[this.value], keys = list ? list.map(function (x) { return x[0]; }) : base;
      chipsUl.innerHTML = ""; keys.forEach(function (k) { chipsUl.appendChild(chip(k)); });
      $("pf-chips-lbl").textContent = list ? "Problems owners like you often bring me:" : "Or start from one of these:";
      note.textContent = list ? "The examples above have changed to suit your business." : "";
      syncChips();
    });

    // Start from a problem: links on this page (data-p) and from the service pages (#p=key)
    function start(key, focus) {
      if (!probs[key]) return;
      if (ta.value.indexOf(probs[key]) < 0) add(key);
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
