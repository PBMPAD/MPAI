/* MPAI concept 3: the step-by-step finder (Home), the results page (/your-options/) and "Send me this" (contact.html).
   - Prices come from data/offers.json and the wants from data/wants.json. tools/apply-offers.js copies both into each
     page as <script type="application/json" id="offers-data"> and id="wants-data", so nothing is fetched.
   - The answers travel in the page link (#t=trades&s=1&w=web_enq,ai_inv&h=done&bw=250-1k&ba=dk). Nothing is stored:
     no cookies, no local storage, no analytics. Nothing is sent until the visitor presses "Send me this" on the form.
   - Coaching ("You do it, I coach you") and done for you ("I do it for you") are never mixed: every row shows both,
     and the answers only decide which one is highlighted.
   - The same core also runs in Node (tools/apply-offers.js) to write the no-JavaScript version of the results page. */
(function (global) {
  "use strict";

  // ------------------------------------------------------------------ Core (no DOM)
  function Core(O, W) {
    var P = O.prices, T = O.team;
    var WANTS = W.wants, BY = {}; WANTS.forEach(function (w) { BY[w.id] = w; });
    var TYPES = {}; W.types.forEach(function (t) { TYPES[t.id] = t; });
    var BANDS = {}; O.budget_bands.forEach(function (b) { BANDS[b[0]] = { id: b[0], label: b[1], max: b[2] }; });
    var GROUP_ORDER = ["open", "web", "ai", "bespoke"];
    var HANDS = { learn: "Learn it myself", both: "A bit of both", done: "Do it for me" };
    var COACH = "You do it, I coach you", DFY = "I do it for you";

    function money(n) { return n === 0 ? "Free" : "£" + Math.round(n).toLocaleString("en-GB"); }
    function up(n) { var r = T.round_to || 1; return Math.ceil(n / r - 1e-9) * r; }
    // Each extra person adds 25% of the price, up to 10 people. 11 or more: Let's talk.
    function factor(s) {
      s = +s || 1;
      if (s > T.max_people) return null;
      return 1 + (s - 1) * T.extra_person_share;
    }
    function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
    function lc(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

    function visible(w, t) {
      if (w.group !== "bespoke") return true;
      if (t === "all") return true;
      return !!t && w.types !== "all" && w.types.indexOf(t) > -1;
    }
    function groupLabel(g, t) {
      var lbl = (W.groups.filter(function (x) { return x.id === g; })[0] || {}).label || g;
      return lbl.replace("{type}", t && TYPES[t] && t !== "other" ? TYPES[t].short : "your kind of business");
    }

    // ---- The answers, read from and written to the page link
    var KEYS = ["d", "t", "s", "w", "h", "bw", "ba", "xo", "xw", "xa", "xb"];
    var TEXT = ["d", "xo", "xw", "xa", "xb"];
    // What the business does, in the visitor's own words, matched to the closest kind of business by its typical words.
    // Runs in the browser only: nothing is sent anywhere.
    function match(text) {
      var tx = " " + String(text || "").toLowerCase().replace(/[^a-z0-9é&\- ]+/g, " ") + " ", best = "other", top = 0;
      W.types.forEach(function (t) {
        var n = 0; (t.match || []).forEach(function (k) { if (tx.indexOf(" " + k) > -1) n += k.length; });
        if (n > top) { top = n; best = t.id; }
      });
      return best;
    }
    // A want typed in the visitor's own words, matched to the closest fixed-price want on that step's side.
    // Longer matching words count for more. On the website step, any mention of the site counts as a new or better website.
    function wantMatch(text, group, t) {
      var tx = " " + String(text || "").toLowerCase().replace(/[^a-z0-9&\- ]+/g, " ") + " ", best = null, top = 0;
      WANTS.forEach(function (w) {
        if (!w.match || w.dfy === "talk") return;
        if (group === "web" && w.side !== "web") return;
        if (group === "ai" && (w.side !== "ai" || w.group === "bespoke")) return;
        if (group === "bespoke" && w.group !== "bespoke") return;
        if (w.group === "bespoke" && !visible(w, t)) return;
        var n = 0; w.match.forEach(function (k) { if (tx.indexOf(" " + k) > -1) n += k.length; });
        if (n > top) { top = n; best = w; }
      });
      if (!best && group === "web" && /\b(web ?site|site|web ?page|home ?page|page)/.test(tx)) best = BY.web_enq;
      return best;
    }
    function parse(hash) {
      var st = { w: [] };
      var h = String(hash || "").replace(/^#/, "");
      if (h === "all" || h.indexOf("all&") === 0) { st.all = true; h = h.slice(4); }
      h.split("&").forEach(function (kv) {
        var i = kv.indexOf("="); if (i < 1) return;
        var k = kv.slice(0, i), v; try { v = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); } catch (e) { return; }
        if (k === "t" && TYPES[v]) st.t = v;
        else if (k === "s" && T.bands[v]) st.s = v;
        else if (k === "p") st.p = v.split(",").filter(function (x, n, a) { return /^[a-z0-9_]+:[cd]$/.test(x) && a.indexOf(x) === n; });
        else if (k === "w") st.w = v.split(",").filter(function (x, n, a) { return BY[x] && a.indexOf(x) === n; });
        else if (k === "h" && HANDS[v]) st.h = v;
        else if ((k === "bw" || k === "ba") && BANDS[v]) st[k] = v;
        else if (TEXT.indexOf(k) > -1) { v = v.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200); if (v) st[k] = v; }
      });
      if (st.t) st.w = st.w.filter(function (id) { return visible(BY[id], st.t); });
      return st;
    }
    function build(st) {
      var pk = st.p && st.p.length ? "p=" + st.p.join(",") : "";
      if (st.all) return "all" + (pk ? "&" + pk : "");
      var out = KEYS.filter(function (k) { return k === "w" ? st.w && st.w.length : st[k]; }).map(function (k) {
        return k + "=" + (k === "w" ? st.w.join(",") : encodeURIComponent(st[k]));
      });
      if (pk) out.push(pk);
      return out.join("&");
    }
    // Which budgets to ask for: only the side (website or AI) the visitor ticked something on
    function sides(st) {
      var s = { web: false, ai: false };
      (st.w || []).forEach(function (id) { s[BY[id].side] = true; });
      if (st.xw) s.web = true;
      if (st.xa || st.xb || st.xo) s.ai = true;
      if (!s.web && !s.ai) { s.web = true; s.ai = true; }
      return s;
    }

    // ---- The results, worked out from the answers
    function plan(st) {
      var all = !!st.all;
      var t = all ? "all" : st.t, f = all ? 1 : factor(st.s || 1);
      var ids = all ? WANTS.map(function (w) { return w.id; }) : (st.w || []);
      var chosen = WANTS.filter(function (w) { return ids.indexOf(w.id) > -1 && visible(w, t); });
      var have = {}; chosen.forEach(function (w) { have[w.id] = true; });
      // Wants in the visitor's own words: priced as the closest fixed-price want, or "I'll come back to you" when nothing is close.
      // A match already ticked (or already matched) is shown as covered, so nothing is counted twice.
      var extra = [];
      if (!all) [["xo", "open"], ["xw", "web"], ["xa", "ai"], ["xb", "bespoke"]].forEach(function (p) {
        var text = st[p[0]]; if (!text) return;
        var m = wantMatch(text, p[1], t), x = { group: p[1], text: text, key: p[0] };
        if (m && have[m.id]) { x.covered = have[m.id] === true ? m.result : have[m.id]; extra.push(x); return; }
        if (m) {
          var g = p[1] === "open" ? m.group : p[1];
          var w = {}; Object.keys(m).forEach(function (k) { w[k] = m[k]; });
          w.id = "x_" + p[0]; w.group = g; w.result = text; w.own = true; w.like = m.id; w.note = "";
          have[m.id] = "“" + text + "”"; chosen.push(w); return;
        }
        extra.push(x);
      });
      // What done for you already includes, so a price is never counted twice
      var webItems = {}, aiJobs = 0, aiBase = false, intro = { web: false, ai: false }, blocks = { web: 0, ai: 0 }, cSum = { web: 0, ai: 0 }, aiSum = 0, aiHours = 0;
      chosen.forEach(function (w) {
        if (w.dfy === "rebuild" || w.dfy === "rebuild_edit") webItems.rebuild = true;
        if (w.dfy === "gbp" || w.dfy === "gbp_seo") webItems.gbp = true;
        if (w.dfy === "seo" || w.dfy === "gbp_seo") webItems.seo = true;
        if (w.dfy === "feed") webItems.feed = true;
      });
      var seenWeb = {}, coachRows = 0, suggested = {}, careShown = false;
      var rows = [], lastAi = null;

      function cf(side) { return side === "ai" ? f : 1; } // team size changes AI prices only
      function col(head, detail, vat) { return { head: head, detail: detail || "", vat: !!vat }; }
      function talk() { return col("Let’s talk", "On a free 20-minute call, before any price.", false); }

      chosen.forEach(function (w) {
        var side = w.side, k = cf(side), c, d;
        // You do it, I coach you
        if (w.coach === "talk") c = talk();
        else if (w.coach === "check") c = col("Free", "Free website check, then website coaching from " + money(P.coach_intro) + ".", false);
        else if (w.coach === "call") c = col("Free", "A free " + P.free_call_minutes + "-minute call to find the best place to start.", false);
        else if (w.coach === "intro") {
          if (k === null) c = col("Let’s talk", "For 11 or more people, I’ll price the coaching on a call.");
          else { intro.ai = true; cSum.ai += up(P.coach_intro * k); c = col(money(up(P.coach_intro * k)), "AI intro block: two hours at your own keyboard" + (k > 1 ? ", for your team" : "") + ".", true); }
        } else if (typeof w.coach === "number") {
          if (k === null) c = col("Let’s talk", "For 11 or more people, I’ll price the coaching on a call.");
          else {
            var n = w.coach, b = up(P.coach_block * n * k);
            blocks[side] += n;
            if (!intro[side]) {
              // The intro block is the way in, and covers the first two hours of this want
              intro[side] = true; blocks[side] -= 1; var i0 = up(P.coach_intro * k), b1 = up(P.coach_block * (n - 1) * k); cSum[side] += i0 + b1;
              c = col("From " + money(i0 + b1), n > 1 ? "Intro block " + money(i0) + " + " + plural(n - 1, "block", "blocks") + " " + money(b1) + "." :
                "Intro block: two hours on this, at your own keyboard" + (k > 1 ? ", for your team" : "") + ".", true);
            } else if (side === "ai") {
              // Each extra AI job is a one-hour session, priced under the same job done for you
              var j = up(P.coach_ai_job * n * k); blocks.ai -= n; aiHours += n; cSum.ai += j;
              c = col("+ " + money(j), "One more one-hour session" + (n > 1 ? "s" : "") + " to set up this job yourself.", true);
            } else { cSum[side] += b; c = col("+ " + money(b), plural(n, "more two-hour block", "more two-hour blocks") + ".", true); }
          }
        }
        // I do it for you
        switch (w.dfy) {
          case "talk": d = talk(); break;
          case "check": d = col("Free", "Free website check, then a rebuild quote if you’d like one.", false); break;
          case "call": d = col("Free", w.id === "o_ai" ? "A free " + P.free_call_minutes + "-minute call to pick your first jobs." : "A free " + P.free_call_minutes + "-minute call to find where your time goes.", false); break;
          case "ai_job":
            if (k === null) d = col("Let’s talk", "For 11 or more people, I’ll price the set-up on a call.");
            else {
              aiJobs++;
              var job = up(P.ai_job * k); aiSum += job;
              if (!aiBase) { aiBase = true; var base = up(P.ai_base * k); aiSum += base; d = col("From " + money(base + job), "Base set-up " + money(base) + " + this job " + money(job) + ".", true); }
              else d = col("+ " + money(job), "This job, added to your set-up.", true);
            }
            lastAi = rows.length; break;
          case "rebuild": case "rebuild_edit":
            d = seenWeb.rebuild ? col("Included", "Part of your new website.") :
              col("From " + money(P.web_one_page), "One page from " + money(P.web_one_page) + ", two to four pages from " + money(P.web_small) + ", a full rebuild from " + money(P.web_rebuild) +
                (w.dfy === "rebuild_edit" ? ". On a platform you can edit yourself." : ", in your own words."), true);
            seenWeb.rebuild = true; break;
          case "gbp":
            d = seenWeb.gbp ? col("Included", "Part of your Google Business Profile set-up.") : col(money(P.web_gbp), "Google Business Profile set-up, for one office.", true);
            seenWeb.gbp = true; break;
          case "gbp_seo":
            var parts = [], sum = 0;
            if (!seenWeb.gbp) { parts.push("Google Business Profile " + money(P.web_gbp)); sum += P.web_gbp; }
            if (!seenWeb.seo) { parts.push("SEO set-up " + money(P.web_seo)); sum += P.web_seo; }
            d = sum ? col("From " + money(sum), parts.join(" + ") + ".", true) : col("Included", "Part of your Google Business Profile and SEO set-up.");
            seenWeb.gbp = seenWeb.seo = true; break;
          case "seo":
            d = seenWeb.seo ? col("Included", "Part of your SEO set-up.") : col("From " + money(P.web_seo), "SEO set-up, to best practice.", true);
            seenWeb.seo = true; break;
          case "feed":
            d = col("From " + money(P.web_feed), "Your property listings shown on your own website.", true); break;
        }
        var band = all ? "dk" : st[side === "web" ? "bw" : "ba"];
        var hi = null;
        if (!all && band !== "dk" && st.h && c.head !== d.head) hi = st.h === "done" ? "dfy" : "coach";
        rows.push({ want: w, side: side, coach: c, dfy: d, hi: hi, further: null,
          note: w.note || "" });
      });

      // ---- Take it further: one line under each row, the next step up from what they asked for
      var webChain = {
        rebuild: ["seo", "gbp", "hosting"], rebuild_edit: ["seo", "gbp", "hosting"],
        gbp: ["rebuild", "seo", "hosting"], gbp_seo: ["rebuild", "hosting"],
        seo: ["gbp", "rebuild", "hosting"], feed: ["rebuild", "hosting"]
      };
      var webLine = {
        seo: "Add SEO set-up from " + money(P.web_seo) + ", so you can see how people find you.",
        gbp: "Add your Google Business Profile for " + money(P.web_gbp) + ", so you show up in Maps.",
        rebuild: "Add a new website, one page from " + money(P.web_one_page) + ", so the people Google sends you can get in touch.",
        hosting: "I can host it and keep it online, from " + money(P.web_hosting_a_month) + " a month."
      };
      var aiTotal = aiSum;
      rows.forEach(function (r, idx) {
        var w = r.want, k = cf(r.side);
        if (w.coach === "talk") return;
        var path = r.hi || (w.coach === "call" ? "dfy" : "coach");
        if (w.id === "o_web") { r.further = "After the check: website coaching from " + money(P.coach_intro) + ", or a new website, one page from " + money(P.web_one_page) + "."; return; }
        if (w.id === "o_ai") {
          r.further = path === "dfy" || k === null ? "After the call: the base set-up from " + money(P.ai_base) + " gets Claude knowing your business, safely." :
            "Liked it? 10 hours of coaching is " + money(up(P.coach_10h * k)) + ", or I can set it up for you from " + money(up(P.ai_base * k)) + ".";
          return;
        }
        if (w.coach === "call") { r.further = "After the call: try the " + money(P.coach_intro) + " AI intro block, or the base set-up from " + money(P.ai_base) + "."; return; }
        if (path === "coach") {
          // The credit is named once: in the line above the rows ("a bit of both"), or else on the first coaching row
          r.further = coachRows++ === 0 && st.h !== "both" ? "Rather I did this one for you? What you’ve paid for coaching comes off done-for-you work over " + money(P.coach_credit_over) + ", up to " + money(P.coach_credit) + "." :
            "Rather I did this one for you? I can, at the price beside it.";
          return;
        }
        if (r.side === "web") {
          var chain = webChain[w.dfy] || ["hosting"];
          for (var i = 0; i < chain.length; i++) {
            var c = chain[i];
            if (c !== "hosting" && webItems[c]) continue;
            if (suggested[c]) continue;
            suggested[c] = true; r.further = webLine[c]; return;
          }
          return;
        }
        // AI, done for you: a related job they didn't tick, then a care plan under the last AI row
        if (idx === lastAi && !careShown) { careShown = true; r.further = "A care plan keeps it all running, from " + money(P.ai_care_maint_a_month) + " a month."; return; }
        var nx = w.next && BY[w.next];
        if (nx && !have[nx.id] && !suggested[nx.id] && visible(nx, t) && nx.dfy === "ai_job" && k !== null) {
          suggested[nx.id] = true; r.further = "Often added next: " + lc(nx.result) + ", for " + money(up(P.ai_job * k)) + " more."; return;
        }
        var alt = (W.core_order[t] || []).concat(WANTS.map(function (x) { return x.id; })).map(function (id) { return BY[id]; }).filter(function (x) {
          return x.dfy === "ai_job" && !have[x.id] && !suggested[x.id] && visible(x, t);
        })[0];
        if (alt && k !== null) { suggested[alt.id] = true; r.further = "Often added next: " + lc(alt.result) + ", for " + money(up(P.ai_job * k)) + " more."; }
      });

      // ---- Adding it up, per side
      var sum = {};
      ["web", "ai"].forEach(function (side) {
        var rs = rows.filter(function (r) { return r.side === side; });
        if (!rs.length) return;
        var k = cf(side), o = { side: side, lines: [] };
        if (k === null) { o.lines.push("For 11 or more people I’ll price both on a call."); sum[side] = o; return; }
        var cb = blocks[side];
        o.coach = cSum[side];
        // Hours of coaching picked: intro 2, each block 2, each extra AI job 1. Ten or more: the 10-hour price, plus anything past it
        var hrs = intro[side] ? 2 + cb * 2 + (side === "ai" ? aiHours : 0) : 0;
        if (hrs >= 10) {
          var over = hrs - 10, overCost = side === "ai" ? up(P.coach_ai_job * over * k) : up(P.coach_block * over / 2 * k);
          var pack = up(P.coach_10h * k) + overCost;
          if (pack < o.coach) {
            o.pack = pack;
            o.lines.push("10 hours of coaching for " + money(up(P.coach_10h * k)) + (over ? ", plus " + plural(over, "more hour", "more hours") + ", covers all of it" : " covers all of it") +
              ", which saves " + money(o.coach - pack) + ".");
          }
        }
        if (side === "ai") o.dfy = aiJobs ? aiTotal : 0;
        else o.dfy = (webItems.rebuild ? P.web_one_page : 0) + (webItems.gbp ? P.web_gbp : 0) + (webItems.seo ? P.web_seo : 0) + (webItems.feed ? P.web_feed : 0);
        o.talk = rs.some(function (r) { return r.dfy.head === "Let’s talk"; });
        var band = BANDS[all ? "dk" : st[side === "web" ? "bw" : "ba"]];
        if (!all && st.h === "done" && band && band.max !== null && o.dfy > band.max)
          o.lines.push("Done for you, as picked, starts at " + money(o.dfy) + ". Your budget is " + lc(band.label) + ", so coaching may suit you better for now" + (o.coach ? ": from " + money(o.coach) + "." : "."));
        sum[side] = o;
      });
      var bundle = sum.web && sum.ai && sum.web.coach && sum.ai.coach && f === 1 && (sum.web.pack || sum.web.coach) + (sum.ai.pack || sum.ai.coach) > P.coach_bundle ?
        "Coaching for both together: 20 hours for " + money(P.coach_bundle) + "." : "";

      // ---- Their easiest first step, only when a budget is "I don't know"
      var first = [];
      if (!all) {
        if (st.bw === "dk" && rows.some(function (r) { return r.side === "web"; }))
          first.push({ title: "Free website check", text: "Send me your web address and I’ll tell you three things I’d fix first. No charge, no obligation." });
        if (st.ba === "dk" && rows.some(function (r) { return r.side === "ai"; })) {
          var priced = rows.some(function (r) { return r.side === "ai" && typeof r.want.coach === "number" || r.want.coach === "intro"; });
          first.push(priced && f !== null ? { title: "AI intro block, " + money(up(P.coach_intro * f)), text: "Two hours at your own keyboard. You leave with Claude knowing your business, and a clear idea of what to do next." } :
            { title: "A free " + P.free_call_minutes + "-minute call", text: "We work out where your time goes and the best place to start." });
        }
      }

      // ---- Often chosen by their kind of business, that they didn't tick (up to two)
      var often = all || !st.t ? [] : (W.core_order[st.t] || []).filter(function (id) { return !have[id] && visible(BY[id], st.t); }).slice(0, 2).map(function (id) { return BY[id]; });

      // ---- One line across to the other side
      var cross = null;
      if (!all && rows.length) {
        var hasWeb = rows.some(function (r) { return r.side === "web"; }), hasAi = rows.some(function (r) { return r.side === "ai"; });
        if (hasWeb && !hasAi) {
          var a = (W.core_order[st.t] || []).map(function (id) { return BY[id]; }).filter(function (x) { return x.side === "ai" && x.dfy === "ai_job"; })[0] || BY.ai_email;
          cross = { id: a.id, text: "AI could also take " + lc(a.result) + " off your plate: learn it from " + money(P.coach_intro) + ", or have it set up from " + money(P.ai_base) + "." };
        } else if (hasAi && !hasWeb) cross = { id: "o_web", text: "Your website could bring in more of the right enquiries. A free website check is the place to start." };
      }

      var typeNote = !all && st.t && TYPES[st.t].note ? TYPES[st.t].note : "";
      return { rows: rows, sum: sum, bundle: bundle, first: first, often: often, cross: cross, typeNote: typeNote, extra: extra, factor: f, all: all };
    }

    // ---- Plain-text summary for the form
    // The options picked on the results page, in words: "Coaching: Emails under control"
    function picksText(st) {
      return (st.p || []).map(function (x) {
        var id = x.split(":")[0], how = x.split(":")[1] === "c" ? COACH : DFY;
        var name = BY[id] ? BY[id].result : id.indexOf("x_") === 0 && st[id.slice(2)] ? "“" + st[id.slice(2)] + "”" : null;
        return name ? how + ": " + name : null;
      }).filter(Boolean);
    }
    function summary(st) {
      if (st.all) { var pa = picksText(st); return pa.length ? "What I picked:\n" + pa.map(function (x) { return "- " + x; }).join("\n") : ""; }
      var L = [];
      if (st.t || st.d) L.push("Business: " + (st.d ? st.d + (st.t && st.t !== "other" ? " (" + lc(TYPES[st.t].label) + ")" : "") : TYPES[st.t].label) + (st.s ? ", " + lc(T.bands[st.s][0]) : ""));
      if (st.w && st.w.length) { L.push("What I want:"); st.w.forEach(function (id) { L.push("- " + BY[id].text); }); }
      [["xo", "Something else"], ["xw", "Something else (website)"], ["xa", "Something else (AI)"], ["xb", "Something else (my business)"]].forEach(function (p) { if (st[p[0]]) L.push(p[1] + ": " + st[p[0]]); });
      if (st.h) L.push("How hands-on: " + HANDS[st.h]);
      if (st.bw) L.push("Budget for the website: " + (st.bw === "dk" ? "budget unknown" : BANDS[st.bw].label));
      if (st.ba) L.push("Budget for AI: " + (st.ba === "dk" ? "budget unknown" : BANDS[st.ba].label));
      var pk = picksText(st); if (pk.length) { L.push("What I picked:"); pk.forEach(function (x) { L.push("- " + x); }); }
      return L.join("\n");
    }

    return { P: P, O: O, W: W, BY: BY, TYPES: TYPES, BANDS: BANDS, WANTS: WANTS, GROUP_ORDER: GROUP_ORDER, HANDS: HANDS, COACH: COACH, DFY: DFY,
      money: money, picksText: picksText, factor: factor, up: up, visible: visible, groupLabel: groupLabel, parse: parse, build: build, match: match, sides: sides, plan: plan, summary: summary };
  }

  // ------------------------------------------------------------------ HTML for the results rows (browser and Node)
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rowsHtml(C, pl, st, picks) {
    var out = "", t = pl.all ? "all" : st.t;
    C.GROUP_ORDER.forEach(function (g) {
      var rs = pl.rows.filter(function (r) { return r.want.group === g; });
      var ex = pl.extra.filter(function (x) { return x.group === g; });
      if (!rs.length && !ex.length) return;
      out += '<div class="opt-g"><h2 class="opt-gh">' + esc(C.groupLabel(g, t)) + "</h2>";
      if (g === "bespoke" && pl.typeNote) out += '<p class="opt-note">' + esc(pl.typeNote) + "</p>";
      out += '<ol class="opt-list">';
      rs.forEach(function (r) {
        var w = r.want;
        var who = pl.all && w.group === "bespoke" ? '<span class="opt-for">For ' + esc(w.types.map(function (x) { return C.TYPES[x].short; }).join(", ")) + "</span>" : "";
        if (w.own) who = '<span class="opt-for">In your own words</span>';
        out += '<li class="opt" id="w-' + w.id + '" data-side="' + r.side + '"><h3>' + who + esc(w.own ? "“" + w.result + "”" : w.result) + "</h3>";
        if (w.own) out += '<p class="opt-note">Priced as ' + esc(likeLabel(C.BY[w.like])) + ", the closest of my fixed prices. I’ll confirm it when we speak.</p>";
        else if (r.note) out += '<p class="opt-note">' + esc(r.note) + "</p>";
        out += '<div class="opt-cols">' + colHtml(C.COACH, "coach", r.coach, r.hi === "coach", picks, w.id, "c", w.own ? "“" + w.result + "”" : w.result) +
          colHtml(C.DFY, "dfy", r.dfy, r.hi === "dfy", picks, w.id, "d", w.own ? "“" + w.result + "”" : w.result) + "</div>";
        if (r.further) out += '<p class="opt-further"><b>Take it further.</b> ' + esc(r.further) + "</p>";
        out += "</li>";
      });
      ex.forEach(function (x) {
        var c = x.covered ? { head: "Included", detail: "Covered by " + (x.covered.charAt(0) === "“" ? x.covered : "“" + x.covered + "”") + " above." } :
          { head: "Let’s talk", detail: "Not one of my fixed prices. I’ll come back to you with one, or we can talk it through on a free 20-minute call." };
        out += '<li class="opt"><h3><span class="opt-for">In your own words</span>“' + esc(x.text) + "”</h3>" +
          '<div class="opt-cols">' + colHtml(C.COACH, "coach", c, false, x.covered ? null : picks, "x_" + x.key, "c", "“" + x.text + "”") +
          colHtml(C.DFY, "dfy", c, false, x.covered ? null : picks, "x_" + x.key, "d", "“" + x.text + "”") + "</div></li>";
      });
      out += "</ol></div>";
    });
    return out;
  }
  function likeLabel(m) {
    return { rebuild: "a new or better website", rebuild_edit: "a website you can update yourself", gbp: "a Google Business Profile set-up",
      seo: "an SEO set-up", gbp_seo: "a Google Business Profile and SEO set-up", feed: "your listings on your own website" }[m.dfy] ||
      "one AI job, like “" + m.result.charAt(0).toLowerCase() + m.result.slice(1) + "”";
  }
  function colHtml(label, cls, c, hi, picks, id, how, name) {
    var on = picks && picks.indexOf(id + ":" + how) > -1;
    return '<div class="opt-col ' + cls + (hi ? " hi" : "") + (on ? " picked" : "") + '">' +
      (hi ? '<span class="opt-tag">Suits you<span class="opt-tag-x">, from your answers</span></span>' : "") +
      '<p class="opt-lbl">' + esc(label) + "</p>" +
      '<p class="opt-head">' + esc(c.head) + "</p>" +
      (c.detail ? '<p class="opt-detail">' + esc(c.detail) + (c.vat ? ' <span class="vat">No VAT added.</span>' : "") + "</p>" : "") +
      (picks ? '<button type="button" class="opt-pick" data-pick="' + id + ":" + how + '" aria-pressed="' + on + '" aria-label="' + esc((on ? "Chosen: " : "Choose ") + label.toLowerCase() + " for " + name) + '">' +
        (on ? '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Chosen' : "Choose this") + "</button>" : "") +
      "</div>";
  }

  var api = { Core: Core, rowsHtml: rowsHtml, esc: esc };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  global.MPAI3 = api;

  // ------------------------------------------------------------------ Browser
  function json(id) { var el = document.getElementById(id); try { return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; } }
  document.addEventListener("DOMContentLoaded", function () {
    var O = json("offers-data"), W = json("wants-data");
    if (!O || !W || !O.prices || !W.wants) return;
    var C = Core(O, W);
    var fd = document.getElementById("fd"); if (fd) finder(C, fd);
    var res = document.getElementById("opt"); if (res) results(C, res);
    var cf = document.getElementById("cf"); if (cf && document.body.getAttribute("data-page") === "send") prefill(C);
  });

  // ---- Home: the finder
  var TICK = '<span class="tick" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  function finder(C, box) {
    var st = C.parse(location.hash); if (st.all) st = { w: [] };
    var step = 0, root = document.getElementById("fd-body"), home = box.getAttribute("data-results") || "your-options/";
    var nojs = document.getElementById("fd-nojs"); if (nojs) nojs.hidden = true;
    root.hidden = false;
    var save = function () { try { history.replaceState(null, "", location.pathname + location.search + (C.build(st) ? "#" + C.build(st) : "")); } catch (e) {} };

    function opt(attrs, title, hint, on) {
      return '<li><button type="button" class="fd-opt" ' + attrs + ' aria-pressed="' + (on ? "true" : "false") + '"><span><b>' + esc(title) + "</b>" + (hint ? "<small>" + esc(hint) + "</small>" : "") + "</span>" + TICK + "</button></li>";
    }
    // The steps, in order. "Your kind of business" only when there are jobs for it
    function flow() {
      var f = ["biz", "web", "ai"];
      if (C.WANTS.some(function (w) { return w.group === "bespoke" && C.visible(w, st.t); })) f.push("sector");
      return f.concat(["hands", "budget"]);
    }
    function cur() { return flow()[step]; }
    var WANT_STEPS = { web: true, ai: true, sector: true };
    function lastWantStep() { var f = flow(); return cur() === f[f.indexOf("hands") - 1]; }
    // The wants shown on a step: "Not sure where to start?" ones first, by side, then the step's own
    function stepWants(name) {
      return C.WANTS.filter(function (w) {
        if (!C.visible(w, st.t)) return false;
        if (name === "sector") return w.group === "bespoke";
        return (w.group === "open" || w.group === name) && w.side === name;
      });
    }
    function tickedHere() {
      var n = cur(), x = { web: "xw", ai: "xa", sector: "xb" }[n];
      return stepWants(n).some(function (w) { return st.w.indexOf(w.id) > -1; }) || !!st[x];
    }
    function top() {
      var total = flow().length, bar = ""; for (var i = 0; i < total; i++) bar += '<i class="' + (i <= step ? "on" : "") + '"></i>';
      return '<div class="fd-top">' + (step > 0 ? '<button type="button" class="fd-back" data-act="back"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"><path d="M12.5 4l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Back</button>' : "") +
        '<span class="fd-step">Step ' + (step + 1) + " of " + total + "</span><span class=\"fd-bar\" aria-hidden=\"true\">" + bar + "</span></div>";
    }
    // The line under "What does your business do?": the kind of business it sounds like, and a way to change it
    var picked = !!(st.t && !st.d); // an old link or a hand-picked kind: typing doesn't override it
    function matchHtml() {
      if (!st.t) return "";
      var t = C.TYPES[st.t];
      return '<p>' + (st.t === "other" ? "Thanks. I’ll show you what most small businesses ask for." : "Sounds like <b>" + esc(t.short) + "</b>. I’ll add jobs owners like you often want.") + "</p>" +
        '<label for="fd-t">Not right?</label> <select id="fd-t">' + C.W.types.map(function (x) {
          return '<option value="' + x.id + '"' + (x.id === st.t ? " selected" : "") + ">" + esc(x.label) + "</option>"; }).join("") + "</select>";
    }
    function setType(t) {
      st.t = t; st.w = st.w.filter(function (id) { return C.visible(C.BY[id], st.t); });
    }
    function ready() {
      var n = cur();
      if (n === "biz") return st.t && st.s;
      if (WANT_STEPS[n]) return !lastWantStep() || st.w.length || st.xo || st.xw || st.xa || st.xb;
      if (n === "hands") return !!st.h;
      var s = C.sides(st); return (!s.web || st.bw) && (!s.ai || st.ba);
    }
    function nextLabel() { return WANT_STEPS[cur()] && !tickedHere() && !lastWantStep() ? "Skip this" : cur() === "budget" ? "Show my options" : "Next"; }
    function nextBtn() {
      var ok = ready();
      return '<button type="button" class="btn fd-go" data-act="next"' + (ok ? "" : ' aria-disabled="true"') + ">" + nextLabel() + "</button>" +
        '<p class="fd-hint" id="fd-hint" aria-live="polite"></p>';
    }
    function render(focus) {
      var h = top();
      var n = cur();
      if (n === "biz") {
        h += '<h2 id="fd-h" tabindex="-1">About your business</h2>' +
          '<label class="fd-q stp-h" for="fd-d">What does your business do?</label>' +
          '<input type="text" id="fd-d" data-x="d" maxlength="200" autocomplete="off" value="' + esc(st.d || "") + '" placeholder="For example: we fit kitchens and bathrooms">' +
          '<div class="fd-match" id="fd-match" aria-live="polite">' + matchHtml() + '</div>' +
          '<p class="fd-q stp-h" id="fd-q-size">How many people work in it?</p><ul class="fd-opts fd-row" aria-labelledby="fd-q-size">' +
          Object.keys(C.O.team.bands).map(function (k) { return opt('data-k="s" data-v="' + k + '"', C.O.team.bands[k][0], "", st.s === k); }).join("") + "</ul>" +
          nextBtn();
      } else if (WANT_STEPS[n]) {
        var head = { web: "What do you want from your website?", ai: "What would you like AI to take off your desk?", sector: "Anything just for " + (st.t && st.t !== "other" ? C.TYPES[st.t].short : "your kind of business") + "?" }[n];
        var sub = { web: "Tick as many as you like, or skip if your website is fine.", ai: "Tick as many as you like, or skip if AI isn’t for you right now.", sector: "Jobs owners like you often ask for. Tick any that fit." }[n];
        var x = { web: "xw", ai: "xa", sector: "xb" }[n];
        var ws = stepWants(n), open = ws.filter(function (w) { return w.group === "open"; }), own = ws.filter(function (w) { return w.group !== "open"; });
        var chips = function (list, gid, cap) {
          var more = cap && list.length > cap ? list.length - cap : 0;
          return '<ul class="chips' + (more ? " capped" : "") + '" aria-labelledby="' + gid + '">' + list.map(function (w, i) {
            var on = st.w.indexOf(w.id) > -1;
            return '<li' + (more && i >= cap && !on ? ' class="fd-more"' : "") + '><button type="button" class="chip" data-w="' + w.id + '" aria-pressed="' + on + '">' + esc(w.text) + "</button></li>"; }).join("") + "</ul>" +
            (more ? '<button type="button" class="textbtn fd-showmore" data-act="more">Show ' + more + " more</button>" : "");
        };
        h += '<h2 id="fd-h" tabindex="-1">' + esc(head) + '</h2><p class="hint fd-sub" id="fd-sub">' + esc(sub) + "</p>";
        if (open.length) h += '<div class="want-g"><h3 id="fd-g-open">Not sure where to start?</h3>' + chips(open, "fd-g-open") + "</div>";
        h += '<div class="want-g">' + chips(own, "fd-h", n === "ai" ? 6 : 0) +
          '<label class="fd-else" for="fd-' + x + '">Something else? <span class="fd-optional">(optional)</span></label>' +
          '<input type="text" id="fd-' + x + '" data-x="' + x + '" maxlength="200" value="' + esc(st[x] || "") + '" placeholder="I want…"></div>';
        h += nextBtn();
      } else if (n === "hands") {
        h += '<h2 id="fd-h" tabindex="-1">How hands-on do you want to be?</h2><ul class="fd-opts">' +
          opt('data-k="h" data-v="learn"', "Learn it myself", "You do it at your own keyboard, and I coach you.", st.h === "learn") +
          opt('data-k="h" data-v="both"', "A bit of both", "Learn the basics, and hand me the rest if you’d like.", st.h === "both") +
          opt('data-k="h" data-v="done"', "Do it for me", "I do it for you, and you check it before it goes live.", st.h === "done") + "</ul>" + nextBtn();
      } else {
        var s = C.sides(st);
        h += '<h2 id="fd-h" tabindex="-1">Roughly what budget do you have in mind?</h2><p class="hint fd-sub">It only changes which option is highlighted. You’ll always see both.</p>';
        [["web", "bw", "For your website"], ["ai", "ba", "For AI"]].forEach(function (p) {
          if (!s[p[0]]) return;
          h += '<div class="fd-budget"><p class="fd-q stp-h" id="fd-q-' + p[1] + '"><span class="dot ' + p[0] + '" aria-hidden="true"></span>' + p[2] + '</p><ul class="fd-opts fd-grid" aria-labelledby="fd-q-' + p[1] + '">' +
            C.O.budget_bands.map(function (b) { return opt('data-k="' + p[1] + '" data-v="' + b[0] + '"', b[1], "", st[p[1]] === b[0]); }).join("") + "</ul></div>";
        });
        h += nextBtn();
      }
      root.innerHTML = h;
      if (focus) {
        var hh = document.getElementById("fd-h"); if (hh) hh.focus({ preventScroll: true });
        var r = box.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * .6) box.scrollIntoView({ block: "start" });
      }
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "back") { step--; render(true); return; }
      if (act === "more") {
        var ul = b.previousElementSibling; ul.classList.remove("capped");
        var firstMore = ul.querySelector(".fd-more .chip"); b.remove(); if (firstMore) firstMore.focus();
        return;
      }
      if (act === "next") {
        if (!ready()) {
          var msg = { biz: "Say what your business does, and pick a team size.", web: "Tick at least one, here or on an earlier step, or write your own.", ai: "Tick at least one, here or on an earlier step, or write your own.", sector: "Tick at least one, here or on an earlier step, or write your own.", hands: "Pick one to carry on.", budget: "Pick a budget for each, or “I don’t know”." }[cur()];
          document.getElementById("fd-hint").textContent = msg; return;
        }
        if (step < flow().length - 1) { step++; render(true); return; }
        location.href = home + "#" + C.build(st); return;
      }
      var k = b.getAttribute("data-k");
      if (k) {
        st[k] = b.getAttribute("data-v");
        if (k === "t") st.w = st.w.filter(function (id) { return C.visible(C.BY[id], st.t); });
        b.closest("ul").querySelectorAll(".fd-opt").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      }
      var w = b.getAttribute("data-w");
      if (w) {
        var i = st.w.indexOf(w); if (i > -1) st.w.splice(i, 1); else st.w.push(w);
        b.setAttribute("aria-pressed", i > -1 ? "false" : "true");
      }
      if (k || w) { save(); syncNext(); }
    });
    root.addEventListener("input", function (e) {
      var x = e.target.getAttribute("data-x"); if (!x) return;
      var v = e.target.value.trim().slice(0, 200); if (v) st[x] = v; else delete st[x];
      if (x === "d") {
        var before = st.t;
        if (!picked) { if (v) setType(C.match(v)); else delete st.t; }
        var m = document.getElementById("fd-match");
        if (m && st.t !== before) m.innerHTML = matchHtml();
      }
      save(); syncNext();
    });
    root.addEventListener("change", function (e) {
      if (e.target.id !== "fd-t") return;
      picked = true; setType(e.target.value);
      var p = e.target.parentNode.querySelector("p"); if (p) p.outerHTML = matchHtml().replace(/<label[\s\S]*$/, "");
      save(); syncNext();
    });
    function syncNext() {
      var n = root.querySelector('[data-act="next"]'); if (!n) return;
      n.textContent = nextLabel();
      if (ready()) { n.removeAttribute("aria-disabled"); var hint = document.getElementById("fd-hint"); if (hint) hint.textContent = ""; }
      else n.setAttribute("aria-disabled", "true");
    }
    render(false);
  }

  // ---- /your-options/: the results
  function results(C, box) {
    var st = C.parse(location.hash);
    if (!st.w.length && !st.xo && !st.xw && !st.xa && !st.xb) st = { all: true, w: [], p: st.p };
    var live = document.getElementById("opt-live");
    function render() {
      var pl = C.plan(st), $ = function (id) { return document.getElementById(id); };
      // Recap of their answers
      var recap = $("opt-recap"), bits = [];
      if (pl.all) recap.textContent = "Every option, with both ways to get it. Answer a few short questions on the home page to see yours, with the one that suits you highlighted.";
      else {
        if (st.t || st.d) bits.push((st.d || C.TYPES[st.t].label) + (st.s ? ", " + C.O.team.bands[st.s][0].toLowerCase() : ""));
        if (st.h) bits.push(C.HANDS[st.h].toLowerCase());
        if (st.bw) bits.push("website budget: " + (st.bw === "dk" ? "not sure yet" : C.BANDS[st.bw].label.replace(/^I/, "i")));
        if (st.ba) bits.push("AI budget: " + (st.ba === "dk" ? "not sure yet" : C.BANDS[st.ba].label.replace(/^I/, "i")));
        recap.textContent = "From your answers: " + bits.join("; ") + ".";
      }
      var homeLink = box.getAttribute("data-home") || "../";
      $("opt-change").href = homeLink + (pl.all ? "#finder" : "#" + C.build(st));
      $("opt-change").textContent = pl.all ? "Answer the questions" : "Change my answers";
      // Their easiest first step
      var first = $("opt-first");
      first.hidden = !pl.first.length;
      first.innerHTML = pl.first.length ? '<h2>Your easiest first step</h2><p class="opt-sub">You said you’re not sure about budget, so here’s the cheapest way in. Both options are still shown in full below.</p><ul>' +
        pl.first.map(function (f) { return "<li><b>" + esc(f.title) + "</b> " + esc(f.text) + "</li>"; }).join("") + "</ul>" : "";
      // Not needed right now
      var later = [];
      if (st.bw === "no" && pl.rows.some(function (r) { return r.side === "web"; })) later.push("No rush on the website. Here’s where you’d start when you’re ready.");
      if (st.ba === "no" && pl.rows.some(function (r) { return r.side === "ai"; })) later.push("No rush on AI. Here’s where you’d start when you’re ready.");
      $("opt-later").hidden = !later.length; $("opt-later").textContent = later.join(" ");
      // Both columns, one row per want
      var both = !pl.all && st.h === "both" ? '<p class="opt-credit">You said a bit of both, so coaching is highlighted. If you’d like me to do any of it for you later, what you’ve paid for coaching comes off any done-for-you work over ' + C.money(C.P.coach_credit_over) + ", up to " + C.money(C.P.coach_credit) + ".</p>" : "";
      st.p = st.p || [];
      $("opt-rows").innerHTML = both + rowsHtml(C, pl, st, st.p);
      // What they picked, and the way to send it
      var pk = C.picksText(st), pb = $("opt-picks");
      if (pb) { pb.hidden = !pk.length; pb.innerHTML = pk.length ? "<h2>What you picked</h2><ul>" + pk.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
      var bar = $("opt-bar");
      if (bar) bar.innerHTML = '<p>' + (pk.length ? "<b>" + pk.length + " picked.</b> Change them any time." : "Choose the options you want, then send them to me.") + '</p><a class="btn" href="' +
        (box.getAttribute("data-send") || "../contact.html") + (pl.all && !pk.length ? "" : "#" + C.build(st)) + '">Send me this</a>';
      // Adding it up
      var sumBox = $("opt-sum"), sh = "";
      [["web", "Your website"], ["ai", "AI"]].forEach(function (p) {
        var o = pl.sum[p[0]]; if (!o) return;
        sh += '<div class="opt-sum-s"><h3>' + p[1] + "</h3><dl>";
        if (o.coach !== undefined) sh += "<dt>" + C.COACH + "</dt><dd>" + (o.coach ? "From " + C.money(o.coach) : "Free to start") + "</dd>";
        if (o.dfy !== undefined) sh += "<dt>" + C.DFY + "</dt><dd>" + (o.dfy ? "From " + C.money(o.dfy) : "Free to start") + (o.talk ? ", plus anything marked Let’s talk" : "") + "</dd>";
        sh += "</dl>" + o.lines.map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") + "</div>";
      });
      if (pl.bundle) sh += '<p class="opt-bundle">' + esc(pl.bundle) + "</p>";
      sumBox.hidden = pl.all || !sh;
      sumBox.innerHTML = sh ? '<h2>Adding it up</h2><div class="opt-sum-g">' + sh + '</div><p class="opt-sub">Every price is a “from” price, agreed with you before you pay anything. <span class="vat">No VAT added.</span></p>' : "";
      // Often chosen, and the line across to the other side
      var often = $("opt-often");
      often.hidden = !pl.often.length;
      often.innerHTML = pl.often.length ? "<h2>Often chosen by " + esc(C.TYPES[st.t].short) + '</h2><ul>' + pl.often.map(function (w) {
        return '<li><span>' + esc(w.result) + '</span><button type="button" class="btn btn-line opt-add" data-add="' + w.id + '" aria-label="Add ' + esc(w.result.toLowerCase()) + ' to my options">Add this</button></li>';
      }).join("") + "</ul>" : "";
      var cross = $("opt-cross");
      cross.hidden = !pl.cross;
      cross.innerHTML = pl.cross ? "<p>" + esc(pl.cross.text) + ' <button type="button" class="textbtn opt-add" data-add="' + pl.cross.id + '">Add this to my options</button></p>' : "";
      // Send me this
      var send = $("opt-send");
      send.href = (box.getAttribute("data-send") || "../contact.html") + (pl.all && !pk.length ? "" : "#" + C.build(st));
    }
    box.addEventListener("click", function (e) {
      var pb = e.target.closest("[data-pick]");
      if (pb) {
        var v = pb.getAttribute("data-pick"), id = v.split(":")[0], was = st.p.indexOf(v) > -1;
        st.p = st.p.filter(function (x) { return x.split(":")[0] !== id; });
        if (!was) st.p.push(v);
        try { history.replaceState(null, "", "#" + C.build(st)); } catch (e3) {}
        render();
        var again = box.querySelector('[data-pick="' + v + '"]'); if (again) again.focus();
        if (live) live.textContent = (was ? "Removed. " : "Chosen. ") + C.picksText(st).length + " picked.";
        return;
      }
      var b = e.target.closest("[data-add]"); if (!b) return;
      var id = b.getAttribute("data-add");
      if (st.w.indexOf(id) < 0) st.w.push(id);
      var w = C.BY[id];
      if (w.side === "web" && !st.bw) st.bw = "dk";
      if (w.side === "ai" && !st.ba) st.ba = "dk";
      try { history.replaceState(null, "", "#" + C.build(st)); } catch (e2) {}
      render();
      if (live) live.textContent = "Added: " + w.result + ".";
      var row = document.getElementById("w-" + id);
      if (row) { row.setAttribute("tabindex", "-1"); row.focus(); }
    });
    render();
    window.addEventListener("hashchange", function () { st = C.parse(location.hash); if (!st.w.length && !st.xo && !st.xw && !st.xa && !st.xb && !st.all) st = { all: true, w: [] }; render(); });
  }

  // ---- contact.html: "Send me this", filled in from the answers
  function prefill(C) {
    var st = C.parse(location.hash), s = C.summary(st);
    var box = document.getElementById("cf-answers-box"), ta = document.getElementById("cf-answers");
    if (s && box && ta) {
      ta.value = s; box.hidden = false;
      var added = document.getElementById("cf-added"); if (added) added.hidden = false;
      if (st.bw === "dk" || st.ba === "dk") document.getElementById("cf").setAttribute("data-subject", "Finder enquiry (budget unknown): ");
      var back = document.getElementById("cf-back"); if (back) { back.href = "your-options/#" + C.build(st); back.hidden = false; }
      var h1 = document.getElementById("send-title"); if (h1) h1.textContent = "Send me this";
    }
  }
})(typeof window !== "undefined" ? window : this);
