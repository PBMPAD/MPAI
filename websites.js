/* Home, Websites side: the before-and-after sliders and the enquiry form.
   Sliders: any .ba-view with a .ba-range inside works, so a new case study needs HTML only. */
(function(){
  document.querySelectorAll(".ba-view").forEach(function(v){
    var r=v.querySelector(".ba-range"); if(!r) return;
    var set=function(){
      v.style.setProperty("--pos",r.value+"%");
      r.setAttribute("aria-valuetext","Divider at "+r.value+"%: before on the left, after on the right");
    };
    r.addEventListener("input",set); set();
    // Touch and pen: move the divider to wherever the finger is, and follow a sideways drag.
    // Up-and-down swipes still scroll the page (touch-action: pan-y in websites.css).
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

  // Enquiry form: the same Formspree form as the AI side, tagged so the email shows it came from the Websites side
  var f=document.getElementById("wb-form"); if(!f||!window.MPAI) return;
  var $=function(i){return document.getElementById(i)}, clip=function(s,n){return String(s||"").trim().slice(0,n)}, sent=false;
  var say=function(t,err){var m=$("wb-msg");m.textContent=t;m.className="wb-msg wide"+(err?" err":"")};
  f.addEventListener("submit",function(e){
    e.preventDefault(); if(sent) return;
    var n=clip($("wb-name").value,80), em=clip($("wb-email").value,200), b=$("wb-send");
    if(!n){say("Add your name.",1);$("wb-name").focus();return}
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){say("That email address doesn’t look right. Check it and try again.",1);$("wb-email").focus();return}
    if($("wb-hp").value){sent=true;say("Sent. I’ll reply by email.");return}
    var want=[].map.call(f.querySelectorAll('input[name="want"]:checked'),function(c){return c.value}).join(", ")||"Not said";
    var bname=clip($("wb-bname").value,120);
    var fd=new FormData();
    // Coaching pages set their own subject and tag; every other form keeps the Websites defaults
    fd.append("_subject",(f.getAttribute("data-subject")||"Website enquiry: ")+(bname||n));
    fd.append("side",f.getAttribute("data-tag")||"Websites");
    fd.append("name",n); fd.append("email",em); fd.append("business",bname);
    fd.append("website",$("wb-site")?clip($("wb-site").value,200):""); fd.append("wants",want);
    fd.append("note",clip($("wb-note").value,1000)); fd.append("source",f.getAttribute("data-source")||"Home page, Websites side");
    b.disabled=true; b.textContent="Sending…";
    fetch(window.MPAI.FORM_ACTION,{method:"POST",body:fd,headers:{"Accept":"application/json"}})
      .then(function(r){if(!r.ok)throw 0;sent=true;b.textContent="Sent";say("Thank you, "+n.split(/\s+/)[0]+". I’ll reply by email.")})
      .catch(function(){b.disabled=false;b.textContent="Send";say("That didn’t send. Please email matthew@mpai.site instead.",1)});
  });
})();
