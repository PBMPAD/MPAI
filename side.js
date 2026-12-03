/* Home: the AI | Websites switch.
   The address decides the side: /#websites (or any #web-... link) shows Websites, anything else shows AI.
   A click adds a history entry, so Back and Forward move between sides. Nothing is stored in the browser.
   The first side is set by a small script in the <head>, before the page draws, so there is no flash. */
(function(){
  var root=document.documentElement;
  var titles={ai:document.title,websites:"Websites that win work: MPAI | Small business websites in Brentwood"};
  var cta=document.querySelector("header.site .nav-cta");
  var ctas={ai:cta&&{href:cta.getAttribute("href"),html:cta.innerHTML},
            websites:{href:"#web-contact",html:'<span class="cta-full">Talk to me about a website</span><span class="cta-short" aria-hidden="true">Get in touch</span>'}};
  // The menu follows the side too. On the Websites side it links to the Websites pages.
  var nav=document.querySelector("#site-nav ul");
  var navs={ai:nav&&nav.innerHTML,
            websites:'<li><a href="websites-before-and-after.html">Before and after</a></li><li><a href="websites-how-it-works.html">How it works</a></li><li><a href="websites-prices.html">Prices</a></li><li><a href="about.html">About</a></li><li><a href="websites-blog/">Blog</a></li>'};
  var cur=null;

  function fromHash(){
    var h=location.hash.slice(1);
    if(h==="websites"||/^web-/.test(h)) return "websites";
    if(h&&h!=="ai"){ // a link to something on the AI side, e.g. #your-business
      var el=document.getElementById(h), s=el&&el.closest("[data-side]");
      if(s) return s.getAttribute("data-side");
    }
    return "ai";
  }

  function show(side,fade){
    if(side===cur) return false;
    cur=side;
    root.setAttribute("data-side",side);
    document.querySelectorAll("[data-side-btn]").forEach(function(b){
      b.setAttribute("aria-pressed",b.getAttribute("data-side-btn")===side?"true":"false");
    });
    document.title=titles[side];
    if(cta&&ctas[side]){cta.setAttribute("href",ctas[side].href);cta.innerHTML=ctas[side].html;}
    if(nav&&navs[side]) nav.innerHTML=navs[side];
    if(fade){root.classList.remove("side-in");void root.offsetWidth;root.classList.add("side-in");}
    return true;
  }

  // From the address (first load, Back, Forward, or an in-page link to the other side)
  function sync(){
    var changed=show(fromHash(),true);
    if(!changed) return;
    var h=location.hash.slice(1), el=h&&h!=="ai"&&h!=="websites"&&document.getElementById(h);
    if(el) el.scrollIntoView(); else window.scrollTo(0,0);
  }

  document.addEventListener("click",function(e){
    var b=e.target.closest("[data-side-btn]"); if(!b) return;
    var side=b.getAttribute("data-side-btn");
    if(side===cur) return;
    var fromHero=!!b.closest(".hb-hero");
    history.pushState(null,"","#"+side);
    show(side,true);
    window.scrollTo(0,0);
    // The hero switch the visitor used is now hidden, so keep focus on the same choice in the new hero
    if(fromHero){var nb=document.querySelector('main>[data-side="'+side+'"] [data-side-btn="'+side+'"]'); if(nb) nb.focus();}
  });
  // Phones: while a hero switch is on screen, the header one is hidden (websites.css), so only one shows at a time
  var heroes=document.querySelectorAll("main .side-switch"), seen=new Set();
  if("IntersectionObserver" in window&&heroes.length){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting)seen.add(e.target);else seen.delete(e.target)});
      root.classList.toggle("hero-switch-on",seen.size>0);
    },{rootMargin:"-72px 0px 0px 0px"}); // the sticky header covers the top 72px, so a switch under it counts as gone
    heroes.forEach(function(h){io.observe(h)});
  } else root.classList.remove("hero-switch-on");
  window.addEventListener("hashchange",sync);
  window.addEventListener("popstate",sync);
  show(fromHash(),false);
})();
