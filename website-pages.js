/* The Websites pages (before and after, how it works, prices).
   These are separate pages, so the AI | Websites switch in the header goes back to the home page,
   on the side the visitor picked. */
document.addEventListener("click",function(e){
  var b=e.target.closest("[data-side-btn]"); if(!b) return;
  location.href=b.getAttribute("data-side-btn")==="ai"?"index.html":"index.html#websites";
});
