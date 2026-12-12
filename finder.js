/* MPAI concept: the finder on the homepage. Three questions, one at a time, then one or two recommendations.
   Prices come from data/offers.json, copied into the page by tools/apply-offers.js.
   Nothing is stored or sent. The answers ride along in the link to the strand page (#exp=..&diy=..), and only
   leave the browser if the visitor presses "Send me this" on the form. Without JavaScript the card shows three links. */
(function () {
  var F = window.MPAIF, o = F && F.offers();
  var app = document.getElementById("fd-app"), nojs = document.getElementById("fd-nojs");
  if (!F || !o || !app) return;
  var P = o.p, m = F.money, B = F.bands(o);
  var st = { step: 0 }, answers = {};

  var Q = [
    { key: "exp", q: "How comfortable are you with tech and AI?", opts: [
      ["new", "New to it", "I mostly use email, my phone and maybe a spreadsheet"],
      ["dab", "I’ve dabbled", "I’ve tried ChatGPT, Claude or similar a few times"],
      ["conf", "Confident", "I’m happy trying new tools and working things out"]] },
    { key: "diy", q: "Do you want to learn to do it yourself, or have it done for you?", opts: [
      ["learn", "Learn it myself", "You do the work, I guide you. Costs less, takes some of your time"],
      ["both", "A bit of both", "Learn the basics first, then hand some of it over"],
      ["me", "Do it for me", "I build it and make sure it works. Takes very little of your time"]] }
  ];

  var ICON_TICK = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 20 20"><path d="M5 10.5l3 3 7-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_BACK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_LOCK = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 9V6.5a3 3 0 016 0V9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function top(label, n) {
    var bar = ""; for (var i = 0; i < 3; i++) bar += '<i class="' + (i < n ? "on" : "") + '"></i>';
    return '<div class="fd-top">' + (st.step > 0 ? '<button type="button" class="fd-back" id="fd-back">' + ICON_BACK + 'Back</button>' : "") +
      '<span class="fd-step">' + label + '</span><span class="fd-bar" aria-hidden="true">' + bar + '</span></div>';
  }

  function render(focus) {
    var h = "";
    if (st.step < 2) {
      var q = Q[st.step];
      h = top("Question " + (st.step + 1) + " of 3", st.step + 1) +
        '<h2 id="fd-q" tabindex="-1">' + q.q + '</h2><ul class="fd-opts">' +
        q.opts.map(function (op) {
          return '<li><button type="button" class="fd-opt" data-k="' + q.key + '" data-v="' + op[0] + '" aria-pressed="' + (answers[q.key] === op[0]) + '">' +
            '<span><b>' + op[1] + '</b><small>' + op[2] + '</small></span><span class="tick">' + ICON_TICK + '</span></button></li>';
        }).join("") + '</ul>';
    } else if (st.step === 2) {
      var grp = function (which, title, name) {
        return '<fieldset><legend><span class="dot" aria-hidden="true"></span>' + title + '</legend><div class="chips">' +
          B[which].map(function (b) {
            return '<label class="chip' + (b[0] === "none" || b[0] === "unsure" ? " wide" : "") + '"><input type="radio" name="' + name + '" value="' + b[0] + '"' + (answers[which] === b[0] ? " checked" : "") + '><span>' + b[1] + '</span></label>';
          }).join("") + '</div></fieldset>';
      };
      h = top("Question 3 of 3", 3) +
        '<h2 id="fd-q" tabindex="-1">Roughly what could you spend?</h2>' +
        '<p class="fd-hint">A rough range is fine. Pick “Not needed right now” for anything you don’t need.</p>' +
        '<form class="fd-budget" id="fd-budget" novalidate>' + grp("ai", "On AI for your admin", "fd-ai") + grp("web", "On your website", "fd-web") +
        '<p class="fd-hint" id="fd-err" role="alert" hidden></p>' +
        '<button class="btn fd-go" type="submit">Show me where to start</button></form>';
    } else {
      h = top("Your results", 3) + results();
    }
    app.innerHTML = h;
    if (!(st.step === 3)) app.insertAdjacentHTML("beforeend", '<p class="fd-note">' + ICON_LOCK + '<span>Nothing you tap is saved or sent. Your answers only reach me if you choose to send them.</span></p>');
    if (focus) { var hq = document.getElementById("fd-q"); if (hq) hq.focus({ preventScroll: true }); if (app.getBoundingClientRect().top < 0) app.parentNode.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }

  function link(page, extra) {
    var a = { exp: answers.exp, diy: answers.diy, ai: answers.ai, web: answers.web };
    for (var k in extra) a[k] = extra[k];
    return page + "#" + F.build(a);
  }
  var low = { u: 1, unsure: 1 };

  function coach(track, lvl, why) {
    var t = track === "ai" ? "AI coaching" : "Website coaching";
    return { strand: "coach", lvl: lvl, tag: "Coaching, done with you", title: t + (lvl === "intro" ? ": one two-hour session" : ": 10 hours"),
      price: lvl === "intro" ? m(P.coach_session) + " for two hours" : m(track === "ai" ? P.coach_package_ai : P.coach_package_web) + " for five two-hour sessions",
      why: why, href: link("coaching/", { track: track, level: lvl }), go: "See " + (track === "ai" ? "AI coaching" : "website coaching") };
  }
  function recs() {
    var a = answers, out = [], ai = a.ai !== "none", web = a.web !== "none";
    var learnLvl = function (b) { return a.exp === "new" || low[b] ? "intro" : "learn"; };
    var lb = { u: 0, b1: 250, b2: P.ai_setup, b3: 2 * P.ai_setup, w1: 250, w2: o.floor, w3: o.top, unsure: 0, none: 0 };
    if (!ai && !web) return null;

    if (a.diy === "learn") {
      if (ai && web && a.exp !== "new" && lb[a.ai] + lb[a.web] >= P.coach_both) {
        return [{ strand: "coach", tag: "Coaching, done with you", title: "AI and website coaching together", price: m(P.coach_both) + " for 20 hours, both tracks",
          why: "You want both and you’re happy to learn: twenty hours across AI and your website, at half the price of having both done for you.", href: link("coaching/", { track: "ai", level: "learn" }), go: "See coaching" }];
      }
      if (ai) out.push(coach("ai", learnLvl(a.ai), whyLearn(a.ai)));
      if (web) out.push(coach("web", learnLvl(a.web), whyLearn(a.web)));
      if (out.length === 1) {
        var only = out[0];
        if (only.lvl === "intro" && !(a.ai === "u" || (!ai && a.web === "u"))) out.push(coach(ai ? "ai" : "web", "learn", "When you’re ready for more: five sessions, five things built and working. Your first session counts, so the other four cost " + m(ai ? P.coach_rest_ai : P.coach_rest_web) + "."));
        else if (ai && (a.ai === "b2" || a.ai === "b3")) out.push(setup("Prefer me to do it after all? I set it up and make sure it works."));
        else if (ai && a.ai === "b1") out.push(trial());
        else if (web && (a.web === "w2" || a.web === "w3")) out.push(rebuild("Prefer me to do it after all? I rebuild it and you check every page."));
        else if (web && a.web === "w1") out.push(small());
      }
      return out.slice(0, 2);
    }
    if (a.diy === "both") {
      var credit = " If you go on to finish the ten hours and then want me to take over, " + m(P.graduate_credit) + " comes off the done-for-you price.";
      if (ai) out.push(coach("ai", learnLvl(a.ai), "Learn the basics on your own business first." + credit));
      if (web) out.push(coach("web", learnLvl(a.web), "Learn what makes your site work first." + credit));
      if (out.length === 1) {
        // The second card never goes above the budget they gave
        var hand = "The done-for-you step, for when you’re ready to hand it over. It fits the budget you gave.";
        if (ai && (a.ai === "b2" || a.ai === "b3")) out.push(setup(hand));
        else if (ai && a.ai === "b1") out.push(trial());
        else if (web && (a.web === "w2" || a.web === "w3")) out.push(rebuild(hand));
        else if (web && a.web === "w1") out.push(small());
        else if (out[0].lvl === "intro" && a.ai !== "u" && a.web !== "u") out.push(coach(ai ? "ai" : "web", "learn", "When you’re ready for more: five sessions, five things built and working. Your first session counts, so the other four cost " + m(ai ? P.coach_rest_ai : P.coach_rest_web) + "."));
      }
      return out.slice(0, 2);
    }
    // Do it for me
    var aiRec = null, webRec = null, aiNext = null, webNext = null;
    if (ai) {
      if (a.ai === "u") { aiRec = coach("ai", "intro", "AI set-ups start at " + m(P.ai_setup) + ". A two-hour session shows you what Claude can do on your own work, for " + m(P.coach_session) + ", and you keep what you build."); }
      else if (a.ai === "b1") { aiRec = trial(); aiNext = coach("ai", "intro", "Or learn to do some of it yourself: two hours at your own keyboard, for " + m(P.coach_session) + "."); }
      else if (a.ai === "unsure") { aiRec = chat(); aiNext = trial(); }
      else { aiRec = setup(a.exp === "new" ? "You don’t need to know anything about AI. I set it up in your own email and files, and show you how to use it." : "It fits your budget: five jobs set up in your own email and files, and I make sure they work.");
        aiNext = care(); }
    }
    if (web) {
      if (a.web === "u" || a.web === "unsure") { webRec = check(a.web === "u" ? "Not ready to spend much yet? I’ll look at your site for free and tell you three things I’d fix first." : "Not sure what it needs yet? I’ll look at your site for free and tell you three things I’d fix first."); webNext = coach("web", "intro", "Or learn to improve your own site: two hours for " + m(P.coach_session) + ", and you keep a scorecard of how your site is doing now."); }
      else if (a.web === "w1") { webRec = small(); webNext = coach("web", "intro", "Or learn to improve the site you have: two hours for " + m(P.coach_session) + ", and you keep a scorecard of how your site is doing now."); }
      else { webRec = rebuild("Your budget covers a full rebuild, written in your own words and quick on a phone. You check every page before it goes live."); webNext = gbp(); }
    }
    if (aiRec && webRec) return [aiRec, webRec];
    return [aiRec || webRec, aiNext || webNext].filter(Boolean);
  }
  function whyLearn(b) {
    if (answers.exp === "new") return "You’re new to it, so start small: two hours at your own keyboard, working on your real business, and you leave with something working.";
    if (low[b]) return "It fits your budget, and after two hours you leave with something working on your own business.";
    return "You’ve used these tools before, so go straight to the full ten hours: five sessions, and something built and working at the end of each one.";
  }
  function trial() { return { strand: "ai", tag: "AI automations, done for you", title: "Try one job for four weeks", price: m(P.ai_trial) + ", taken off the set-up if you carry on within 30 days",
    why: "It fits your budget and it’s done for you: one job of your choice, running every weekday for four weeks, in your own email and files.", href: link("ai-automations/", { level: "trial" }), go: "See AI automations" }; }
  function setup(why) { return { strand: "ai", tag: "AI automations, done for you", title: "Five jobs set up for you", price: "From " + m(P.ai_setup) + " for one person", why: why, href: link("ai-automations/", { level: "setup" }), go: "See AI automations" }; }
  function care() { return { strand: "ai", tag: "Keep it running", title: "A care plan, once it’s set up", price: "From " + m(P.ai_care) + " a month, optional", why: "Once it’s running, a care plan keeps it that way. Monthly, with 14 days’ notice to stop.", href: link("ai-automations/", { level: "care" }), go: "See care plans" }; }
  function small() { return { strand: "web", tag: "Websites, done for you", title: "A small website", price: "One page from " + m(P.web_one_page) + ", two to four pages from " + m(P.web_small),
    why: "Within your budget: a small site that says what you do, works on a phone and makes it easy to get in touch.", href: link("websites/", { level: "small" }), go: "See websites" }; }
  function rebuild(why) { return { strand: "web", tag: "Websites, done for you", title: "A full website rebuild", price: "From " + m(P.web_rebuild), why: why, href: link("websites/", { level: "rebuild" }), go: "See websites" }; }
  function gbp() { return { strand: "web", tag: "Websites, done for you", title: "Your Google Business Profile", price: m(P.web_gbp) + " for one office", why: "Most local customers find you on Google Maps first, so your profile matters as much as your site.", href: link("websites/", { level: "rebuild" }), go: "See websites" }; }
  function check(why) { return { strand: "web", tag: "Websites, free", title: "A free website check", price: "Free, no obligation", why: why, href: link("websites/", { level: "intro", to: "send", want: "check" }), go: "Ask for a free check" }; }
  function chat() { return { strand: "ai", tag: "A short chat", title: "A short chat first", price: "Free, no obligation", why: "Not sure what you need yet? Tell me a bit about your business and I’ll suggest where to start.", href: "#send", go: "Send me your answers", send: true }; }

  function results() {
    var r = recs();
    if (!r) {
      return '<h2 id="fd-q" tabindex="-1">Just having a look?</h2><p>You don’t need AI or a website right now, and that’s fine. Here’s everything, no pressure.</p>' +
        '<div class="fd-after"><a class="btn btn-line" href="#everything">Show me everything</a><button type="button" class="textbtn" id="fd-again">Start again</button></div>';
    }
    return '<h2 id="fd-q" tabindex="-1">Here’s where I’d start</h2><p class="fd-recap">From your answers: ' + esc(recap()) + '</p><ul class="rec-list">' + r.map(function (c, i) {
      return '<li class="rec' + (i === 0 ? " first" : "") + '" data-strand="' + c.strand + '"><span class="tag">' + esc(c.tag) + '</span><h3>' + esc(c.title) + '</h3>' +
        '<p class="price">' + esc(c.price) + (/^Free/.test(c.price) ? "" : ' <span class="vat">' + esc(o.vat) + '</span>') + '</p><p class="why"><b>Why this fits you:</b> ' + esc(c.why) + '</p>' +
        '<a class="go' + (c.send ? " fd-send" : "") + '" href="' + esc(c.href) + '">' + esc(c.go) + ' <span aria-hidden="true">→</span></a></li>';
    }).join("") + '</ul><div class="fd-after"><a class="btn fd-send" href="#send">Send these answers to Matthew</a><button type="button" class="textbtn" id="fd-again">Start again</button></div>' +
      '<p class="fd-note">' + ICON_LOCK + '<span>This puts your answers into the form below. Nothing is sent until you add your name and press “Send me this”.</span></p>';
  }

  function go(step) { st.step = step; render(true); }
  app.addEventListener("click", function (e) {
    var op = e.target.closest(".fd-opt");
    if (op) { answers[op.getAttribute("data-k")] = op.getAttribute("data-v"); go(st.step + 1); return; }
    if (e.target.closest("#fd-back")) { go(st.step - 1); return; }
    if (e.target.closest("#fd-again")) { answers = {}; history.replaceState(null, "", location.pathname); go(0); return; }
    var sd = e.target.closest(".fd-send");
    if (sd) { e.preventDefault(); openSend(); }
  });
  app.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, ai = f.querySelector('input[name="fd-ai"]:checked'), web = f.querySelector('input[name="fd-web"]:checked'), err = document.getElementById("fd-err");
    if (!ai || !web) {
      err.textContent = !ai && !web ? "Pick a range for AI and for your website. “Not needed right now” is fine for either." : !ai ? "Pick a range for AI, or “Not needed right now”." : "Pick a range for your website, or “Not needed right now”.";
      err.hidden = false; (f.querySelector(!ai ? 'input[name="fd-ai"]' : 'input[name="fd-web"]')).focus(); return;
    }
    answers.ai = ai.value; answers.web = web.value;
    history.replaceState(null, "", "#" + F.build(answers));
    go(3);
  });
  app.addEventListener("change", function (e) { var err = document.getElementById("fd-err"); if (err && e.target.name) err.hidden = true; });

  function openSend() {
    if (F.fillForm) F.fillForm(answers, true);
    var f = document.getElementById("cf"); if (!f) return;
    f.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    // On a phone, don't pop the keyboard up over the answers: just move there. With a keyboard or mouse, focus the name field.
    var n = document.getElementById("cf-name");
    if (n && !matchMedia("(pointer: coarse)").matches) setTimeout(function () { n.focus({ preventScroll: true }); }, 350);
  }
  function recap() {
    return [F.LABELS.exp[answers.exp], F.LABELS.diy[answers.diy], "AI: " + F.bandLabel(o, "ai", answers.ai), "website: " + F.bandLabel(o, "web", answers.web)].join(" · ");
  }

  // Coming back from a strand page with "change your answers": open at the results.
  var h = F.parse(location.hash);
  if (h.exp && h.diy && h.ai && h.web) { answers = { exp: h.exp, diy: h.diy, ai: h.ai, web: h.web }; st.step = 3; }
  if (nojs) nojs.hidden = true;
  app.hidden = false;
  render(false);
  if (st.step === 3) document.addEventListener("DOMContentLoaded", function () { if (F.fillForm) F.fillForm(answers); });
})();
