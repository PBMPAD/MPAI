/* MPAI concept: shared by the finder homepage and the three strand pages.
   - Menu and call button.
   - Reads the finder's answers from the address (#exp=new&diy=me&ai=b2&web=none&level=setup). Nothing is stored:
     no cookies, no local storage, no analytics. The answers only leave the browser if the visitor presses
     "Send me this" on the form.
   - Opens the "See what the next level gets you" table at the visitor's level.
   - Fills the form's "Your answers" box and sends the form to the same Formspree address as the rest of the site. */
(function () {
  var FORM_ACTION = "https://formspree.io/f/xpppejjl";
  var root = document.documentElement;

  function offers() {
    var el = document.getElementById("offers-data");
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }
  function money(n) { return "£" + Math.round(n).toLocaleString("en-GB"); }

  // Budget bands. The AI bands follow the set-up price; the website bands follow the rebuild floor.
  function bands(o) {
    var s = o.p.ai_setup, f = o.floor, t = o.top;
    return {
      ai: [["u", "Under £250"], ["b1", "£250 to " + money(s - 1)], ["b2", money(s) + " to " + money(2 * s - 1)], ["b3", money(2 * s) + " or more"], ["unsure", "Not sure yet"], ["none", "Not needed right now"]],
      web: [["u", "Under £250"], ["w1", "£250 to " + money(f - 1)], ["w2", money(f) + " to " + money(t - 1)], ["w3", money(t) + " or more"], ["unsure", "Not sure yet"], ["none", "Not needed right now"]]
    };
  }
  var LABELS = {
    exp: { "new": "New to it", dab: "I've dabbled", conf: "Confident" },
    diy: { learn: "Learn it myself", both: "A bit of both", me: "Do it for me" }
  };
  // Only known answers are read from the address; anything else is ignored.
  var ALLOWED = { exp: ["new", "dab", "conf"], diy: ["learn", "both", "me"], ai: ["u", "b1", "b2", "b3", "unsure", "none"], web: ["u", "w1", "w2", "w3", "unsure", "none"], track: ["ai", "web"], want: ["check", "chat"] };
  var KEYS = ["exp", "diy", "ai", "web", "level", "track", "to", "want"];

  function parse(h) {
    var out = {};
    String(h || "").replace(/^#/, "").split("&").forEach(function (kv) {
      var p = kv.split("="), k = p[0], v = decodeURIComponent(p[1] || "");
      if (KEYS.indexOf(k) > -1 && /^[a-z0-9]{1,12}$/.test(v) && (!ALLOWED[k] || ALLOWED[k].indexOf(v) > -1)) out[k] = v;
    });
    return out;
  }
  function build(a) {
    return KEYS.filter(function (k) { return a[k]; }).map(function (k) { return k + "=" + a[k]; }).join("&");
  }
  function bandLabel(o, which, key) {
    var b = bands(o)[which];
    for (var i = 0; i < b.length; i++) if (b[i][0] === key) return b[i][1];
    return "";
  }
  function summary(a, o) {
    if (!a.exp && !a.diy && !a.ai && !a.web) return "";
    var lines = [];
    if (a.exp) lines.push("Tech and AI: " + (LABELS.exp[a.exp] || a.exp));
    if (a.diy) lines.push("Learn or done for me: " + (LABELS.diy[a.diy] || a.diy));
    if (a.ai && o) lines.push("Budget for AI: " + bandLabel(o, "ai", a.ai));
    if (a.web && o) lines.push("Budget for the website: " + bandLabel(o, "web", a.web));
    return lines.join("\n");
  }
  window.MPAIF = { offers: offers, money: money, bands: bands, parse: parse, build: build, summary: summary, bandLabel: bandLabel, LABELS: LABELS };

  document.addEventListener("DOMContentLoaded", function () {
    var o = offers(), a = parse(location.hash);

    // Menu
    var b = document.querySelector(".burger"), n = document.getElementById("cs-nav");
    if (b && n) {
      var set = function (open) { b.setAttribute("aria-expanded", open ? "true" : "false"); b.setAttribute("aria-label", open ? "Close menu" : "Menu"); root.classList.toggle("nav-open", open); };
      b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("nav-open")) { set(false); b.focus(); } });
      n.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    }
    var d = document.querySelector("details.nav-call");
    if (d) {
      document.addEventListener("click", function (e) { if (d.open && !d.contains(e.target)) d.open = false; });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && d.open) { d.open = false; d.querySelector("summary").focus(); } });
    }
    var on = false, sc = function () { var s = window.scrollY > 8; if (s !== on) { on = s; root.classList.toggle("is-scrolled", s); } };
    window.addEventListener("scroll", sc, { passive: true }); sc();

    // Strand pages: open the next-level table at the visitor's level
    var t = document.querySelector("table.nl");
    if (t) {
      var levels = t.getAttribute("data-levels").split(","), entry = t.getAttribute("data-entry") || levels[0];
      var lvl = levels.indexOf(a.level) > -1 ? a.level : entry, i = levels.indexOf(lvl), e = levels.indexOf(entry);
      var show = [lvl]; if (i > e && i > 0) show.unshift(levels[i - 1]); if (i < levels.length - 1) show.push(levels[i + 1]);
      var name = function (l) { var th = t.querySelector('thead th[data-l="' + l + '"] .lvl'); return th ? th.textContent : l; };
      var apply = function (all) {
        t.querySelectorAll("[data-l]").forEach(function (c) {
          var l = c.getAttribute("data-l");
          c.hidden = !all && show.indexOf(l) < 0;
          c.classList.toggle("cur", l === lvl);
          if (c.tagName === "TD") c.setAttribute("data-name", name(l));
        });
      };
      var here = t.querySelector('thead th[data-l="' + lvl + '"]');
      if (here) { var s = document.createElement("span"); s.className = "here"; s.textContent = a.level ? "Where you’d start" : "Where most people start"; here.appendChild(s); }
      apply(false);
      // Phone: one card per level, the visitor's level first, then the next level up, then the one below
      var rows = [].slice.call(t.querySelectorAll("tbody tr"));
      var cards = document.createElement("ul"); cards.className = "nl-cards"; cards.setAttribute("aria-label", "Levels compared");
      var buildCards = function (list) {
        cards.innerHTML = "";
        list.forEach(function (l) {
          var th = t.querySelector('thead th[data-l="' + l + '"]'), li = document.createElement("li");
          li.className = "nl-card" + (l === lvl ? " cur" : "");
          var html = (l === lvl ? '<span class="here">' + (a.level ? "Where you’d start" : "Where most people start") + "</span>" : "") +
            '<span class="rung">' + th.querySelector(".rung").textContent + "</span><h3>" + th.querySelector(".lvl").textContent + "</h3><dl>";
          rows.forEach(function (r) { var td = r.querySelector('td[data-l="' + l + '"]'); html += "<dt>" + r.querySelector("th").textContent + "</dt><dd>" + td.innerHTML + "</dd>"; });
          li.innerHTML = html + "</dl>"; cards.appendChild(li);
        });
      };
      var ordered = [lvl].concat(i < levels.length - 1 ? [levels[i + 1]] : [], i > e && i > 0 ? [levels[i - 1]] : []);
      buildCards(ordered);
      t.parentNode.appendChild(cards);
      var tg = document.getElementById("nl-all");
      if (tg) {
        tg.hidden = false;
        tg.addEventListener("click", function () {
          var all = tg.getAttribute("aria-expanded") !== "true";
          tg.setAttribute("aria-expanded", all ? "true" : "false");
          tg.textContent = all ? "Show fewer levels" : "Show every level side by side";
          apply(all);
          buildCards(all ? levels : ordered);
        });
      }
      var cap = document.getElementById("nl-cap");
      if (cap) cap.textContent = a.level ? "Opened at the level that matches your answers, with the next level up" + (show[0] !== lvl ? " and the one below." : ".") : "Showing where most people start, and the next level up.";
      // The start note in the hero
      var note = document.getElementById("start-note");
      if (note && a.level && levels.indexOf(a.level) > -1) {
        var price = t.querySelector('td[data-l="' + lvl + '"] .pr');
        note.innerHTML = "";
        var p1 = document.createElement("p"); var bb = document.createElement("b"); bb.textContent = "Your starting point, from your answers: " + name(lvl) + (price ? " (" + price.textContent.trim() + ")" : "") + ".";
        p1.appendChild(bb); note.appendChild(p1);
        var p2 = document.createElement("p"); var l1 = document.createElement("a"); l1.href = "#levels"; l1.textContent = "See what the next level gets you";
        var l2 = document.createElement("a"); l2.href = note.getAttribute("data-home") + "#" + build({ exp: a.exp, diy: a.diy, ai: a.ai, web: a.web }); l2.textContent = "change your answers";
        p2.appendChild(l1); p2.appendChild(document.createTextNode(", or ")); p2.appendChild(l2); note.appendChild(p2);
        note.hidden = false;
      }
    }
    // Coaching page: mark the visitor's track
    if (a.track) { var tr = document.querySelector('.track[data-track="' + a.track + '"]'); if (tr) tr.classList.add("mine"); }

    // Form
    var f = document.getElementById("cf");
    if (f) initForm(f, a, o);
    if (a.want) { var w = document.getElementById("cf-want"); if (w && w.querySelector('option[value="' + a.want + '"]')) w.value = a.want; }
    if (a.to) { var el = document.getElementById(a.to); if (el) setTimeout(function () { el.scrollIntoView(); }, 0); }
  });

  function initForm(f, a, o) {
    var $ = function (id) { return document.getElementById(id); };
    var box = $("cf-answers-box"), ta = $("cf-answers");
    function fill(ans, fromFinder) {
      var s = summary(ans || {}, o);
      if (s && box && ta) { ta.value = s; box.hidden = false; } else if (box) { box.hidden = true; }
      var added = $("cf-added"); if (added) added.hidden = !fromFinder;
    }
    fill(a);
    window.MPAIF.fillForm = fill;
    var clip = function (s, n) { return String(s || "").trim().slice(0, n); }, sent = false;
    var say = function (txt, err) { var m = $("cf-msg"); m.textContent = txt; m.className = "msg wide" + (err ? " err" : ""); };
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (sent) return;
      var nm = clip($("cf-name").value, 80), em = clip($("cf-email").value, 200), btn = $("cf-send");
      if (!nm) { say("Add your name, so I know who to reply to.", 1); $("cf-name").focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say("That email address doesn’t look right. Check it and try again.", 1); $("cf-email").focus(); return; }
      if ($("cf-hp").value) { sent = true; say(f.getAttribute("data-done") || "Sent. I’ll reply by email."); return; }
      var fd = new FormData(), biz = clip($("cf-biz").value, 120);
      fd.append("_subject", (f.getAttribute("data-subject") || "Finder enquiry: ") + (biz || nm));
      fd.append("side", f.getAttribute("data-tag") || "Finder");
      fd.append("name", nm); fd.append("email", em); fd.append("business", biz);
      fd.append("website", $("cf-site") ? clip($("cf-site").value, 200) : "");
      if (box && !box.hidden && ta) fd.append("answers", clip(ta.value, 600));
      if ($("cf-want")) fd.append("wants", $("cf-want").value);
      fd.append("note", clip($("cf-note").value, 1000));
      fd.append("source", f.getAttribute("data-source") || location.pathname);
      btn.disabled = true; btn.textContent = "Sending…";
      fetch(FORM_ACTION, { method: "POST", body: fd, headers: { "Accept": "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; sent = true; btn.textContent = "Sent"; say("Thank you, " + nm.split(/\s+/)[0] + ". " + (f.getAttribute("data-done") || "I’ll reply by email.")); })
        .catch(function () { btn.disabled = false; btn.textContent = "Send me this"; say("That didn’t send. Please email matthew@mpai.site instead, or call 07825 161824.", 1); });
    });
  }
})();

/* Before-and-after sliders (same as the live site): any .ba-view with a .ba-range inside works. */
(function(){
  document.querySelectorAll(".ba-view").forEach(function(v){
    var r=v.querySelector(".ba-range"); if(!r) return;
    var set=function(){
      v.style.setProperty("--pos",r.value+"%");
      r.setAttribute("aria-valuetext","Divider at "+r.value+"%: before on the left, after on the right");
    };
    r.addEventListener("input",set); set();
    // Touch and pen: move the divider to wherever the finger is, and follow a sideways drag.
    // Up-and-down swipes still scroll the page (touch-action: pan-y in concept.css).
    var start=null, drag=false;
    var at=function(e){var b=v.getBoundingClientRect();r.value=Math.round(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))*100);set()};
    r.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse")return;start={x:e.clientX,y:e.clientY,v:r.value};drag=false});
    r.addEventListener("pointermove",function(e){
      if(!start) return;
      if(!drag&&Math.abs(e.clientX-start.x)>6&&Math.abs(e.clientX-start.x)>Math.abs(e.clientY-start.y)) drag=true;
      if(drag) at(e); else {r.value=start.v;set()}   // not a sideways drag yet: hold the divider still
    });
    r.addEventListener("pointerup",function(e){if(start&&!drag&&Math.abs(e.clientY-start.y)<10)at(e);start=null});
    r.addEventListener("pointercancel",function(){if(start){r.value=start.v;set()}start=null}); // the page scrolled instead
  });
})();
