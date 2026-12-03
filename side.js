/* Home (/) and the Websites page (/websites/): the AI | Websites switch.
   Since 03/12/26 each side is its own page and the switch is two plain links, so this file only does one job:
   on phones, while the big switch in the hero is on screen, the one in the header is hidden (websites.css),
   so only one shows at a time. Old links to /#websites are sent to /websites/ by a script in the home page's <head>. */
(function(){
  var root=document.documentElement;
  var heroes=document.querySelectorAll("main .side-switch"), seen=new Set();
  if("IntersectionObserver" in window&&heroes.length){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting)seen.add(e.target);else seen.delete(e.target)});
      root.classList.toggle("hero-switch-on",seen.size>0);
    },{rootMargin:"-72px 0px 0px 0px"}); // the sticky header covers the top 72px, so a switch under it counts as gone
    heroes.forEach(function(h){io.observe(h)});
  } else root.classList.remove("hero-switch-on");
})();
