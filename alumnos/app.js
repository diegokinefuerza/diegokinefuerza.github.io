import { init } from "./fb.js";
import { SEED } from "./seed.js";

/* ========================================================= */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const el = (tag, attrs={}, html="") => { const e=document.createElement(tag); Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v)); e.innerHTML=html; return e; };
const local = {
  get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
};
const WHATSAPP = "59179988951";
const wa = m => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(m)}`;
const {openDialog, dlg} = T;

const S = { modules:null, lessons:null, resources:null, site:null, tools:null, students:null, admin:false, failed:false, email:"", fb:null, unsubs:[] };
let done = new Set(local.get("dkf_done", []));

/* =========================================================
   Pantalla de acceso
   ========================================================= */
const gate = (title, sub, html, after) => {
  $("#shell").hidden = true; $("#gate").hidden = false;
  $("#g-title").textContent = title; $("#g-sub").textContent = sub;
  $("#g-body").innerHTML = html + `<a class="back" href="../">← Volver a la página principal</a>`;
  after && after($("#g-body"));
};
const errText = e => ({
  "auth/invalid-credential":"Correo o contraseña incorrectos.",
  "auth/wrong-password":"Correo o contraseña incorrectos.",
  "auth/user-not-found":"No hay ninguna cuenta con ese correo. Pulsa «Crear cuenta».",
  "auth/email-already-in-use":"Ya existe una cuenta con ese correo. Pulsa «Entrar».",
  "auth/weak-password":"La contraseña debe tener al menos 6 caracteres.",
  "auth/invalid-email":"Ese correo no es válido.",
  "auth/too-many-requests":"Demasiados intentos. Espera unos minutos y vuelve a probar.",
  "auth/network-request-failed":"Sin conexión. Revisa tu internet."
}[e?.code] || "Algo salió mal. Vuelve a intentarlo.");

function loginScreen(mode="in", note=""){
  const up = mode==="up";
  gate(up?"Crea tu cuenta":"Área de alumnos",
    up?"Usa el mismo correo que le diste a Diego al contratar tu plan.":"Entra con tu correo y contraseña.",
    `${note}<form id="lf">
      <div><label for="l-email">Correo</label><input id="l-email" type="email" autocomplete="email" required></div>
      <div><label for="l-pass">Contraseña${up?" (mínimo 6 caracteres)":""}</label><input id="l-pass" type="password" autocomplete="${up?"new-password":"current-password"}" minlength="6" required></div>
      <div id="l-msg"></div>
      <button class="btn btn-primary" type="submit">${up?"Crear cuenta":"Entrar"}</button>
    </form>
    <div class="alt">
      <button id="l-switch">${up?"Ya tengo cuenta: entrar":"¿Primera vez? Crear cuenta"}</button>
      ${up?"":`<button id="l-reset">¿Olvidaste tu contraseña?</button>`}
    </div>`, b=>{
    const msg = (t,cls="err") => b.querySelector("#l-msg").innerHTML = t?`<div class="msg ${cls}">${t}</div>`:"";
    b.querySelector("#l-switch").onclick = ()=>loginScreen(up?"in":"up");
    b.querySelector("#lf").onsubmit = async e=>{
      e.preventDefault();
      const email = b.querySelector("#l-email").value.trim().toLowerCase(), pass = b.querySelector("#l-pass").value;
      const btn = e.submitter || b.querySelector("button[type=submit]"); btn.disabled = true; msg("");
      try{ up ? await S.fb.auth.signUp(email, pass) : await S.fb.auth.signIn(email, pass); }
      catch(err){ msg(errText(err)); btn.disabled = false; }
    };
    const r = b.querySelector("#l-reset");
    if(r) r.onclick = async ()=>{
      const email = b.querySelector("#l-email").value.trim();
      if(!email){ msg("Escribe tu correo arriba y vuelve a pulsar «¿Olvidaste tu contraseña?»."); return; }
      try{ await S.fb.auth.reset(email); msg("Te enviamos un correo para crear una nueva contraseña. Revisa también la carpeta de spam.","ok"); }
      catch(err){ msg(errText(err)); }
    };
  });
}

function verifyScreen(email){
  gate("Verifica tu correo", "Un último paso para proteger tu cuenta.",
    `<div class="msg">Te enviamos un enlace a <b>${esc(email)}</b>. Ábrelo (mira también en spam) y después pulsa el botón.</div>
     <div id="v-msg" style="margin-top:12px"></div>
     <button class="btn btn-primary" id="v-ok" style="margin-top:14px">Ya verifiqué mi correo</button>
     <div class="alt"><button id="v-again">Reenviar correo</button><button id="v-out">Salir</button></div>`, b=>{
    const msg=(t,c="err")=>b.querySelector("#v-msg").innerHTML=`<div class="msg ${c}">${t}</div>`;
    b.querySelector("#v-ok").onclick = async ()=>{
      try{ const u = await S.fb.auth.refresh(); if(u.emailVerified) route(u); else msg("Todavía no aparece verificado. Abre el enlace del correo y vuelve a intentarlo."); }
      catch(e){ msg(errText(e)); }
    };
    b.querySelector("#v-again").onclick = async ()=>{ try{ await S.fb.auth.sendVerify(); msg("Correo reenviado.","ok"); }catch(e){ msg(errText(e)); } };
    b.querySelector("#v-out").onclick = ()=>S.fb.auth.signOut();
  });
}

function noAccessScreen(email){
  gate("Aún no tienes acceso", "Tu cuenta existe, pero tu correo no está activado.",
    `<div class="msg">La cuenta <b>${esc(email)}</b> todavía no tiene un plan activo. Si ya contrataste, avísale a Diego para que active tu acceso con este correo.</div>
     <a class="btn btn-primary" style="margin-top:14px" target="_blank" rel="noopener" href="${wa("¡Hola Diego! Ya creé mi cuenta en el área de alumnos con el correo "+email+". ¿Me activas el acceso?")}">💬 Avisar a Diego por WhatsApp</a>
     <div class="alt"><button id="n-retry">Volver a comprobar</button><button id="n-out">Salir</button></div>`, b=>{
    b.querySelector("#n-retry").onclick = async ()=>{ try{ await S.fb.auth.refresh(); }catch(e){} route(S.fb.auth.user()); };
    b.querySelector("#n-out").onclick = ()=>S.fb.auth.signOut();
  });
}

/* =========================================================
   Router de acceso
   ========================================================= */
async function route(user){
  S.unsubs.forEach(u=>{ try{u()}catch(e){} }); S.unsubs=[];
  if(!user){ loginScreen(); return; }
  if(!user.emailVerified){ verifyScreen(user.email); return; }
  S.email = user.email.toLowerCase();
  gate("Área de alumnos", "Comprobando tu acceso…", "");
  let admin=false, student=null;
  const check = async ()=>{
    admin=false; student=null;
    try{ admin = !!(await S.fb.db.get("admins/"+S.email)); }catch(e){}
    try{ student = await S.fb.db.get("alumnos/"+S.email); }catch(e){}
  };
  await check();
  if(!admin && !(student && student.active)){
    // Recién verificado: el "pase" de Firebase puede seguir diciendo "sin verificar". Se renueva y se comprueba otra vez.
    try{ await S.fb.auth.refresh(); await check(); }catch(e){}
  }
  if(!admin && !(student && student.active)){ noAccessScreen(S.email); return; }
  S.admin = admin;
  openApp(student);
}

/* =========================================================
   App
   ========================================================= */
const TOOLS = [
  {id:"rpe",     cat:"train", icon:"🎯", tag:"Autorregulación", title:"Calculadora RPE / RIR", desc:"Estima tu 1RM del día a partir de una serie y calcula la carga para tu próxima serie objetivo.", run:T.toolRPE, on:true},
  {id:"1rm",     cat:"train", icon:"🏆", tag:"Fuerza máxima", title:"Estimador de 1RM", desc:"Fórmulas de Epley y Brzycki con tabla de porcentajes para programar.", run:P.tool1RM, on:true},
  {id:"warm",    cat:"train", icon:"🔥", tag:"Calentamiento", title:"Series de aproximación", desc:"Genera una rampa de calentamiento hasta tu carga de trabajo.", run:P.toolWarm, on:true},
  {id:"ready",   cat:"train", icon:"🔋", tag:"Readiness", title:"Check-in diario", desc:"Sueño, estrés, agujetas y energía: cómo ajustar la sesión de hoy.", run:P.toolReady, on:true},
  {id:"test",    cat:"train", icon:"🐻", tag:"Recomposición", title:"Test: ¿Eres gordiflaco?", desc:"Índice cintura/altura, IMC y hábitos para saber tu punto de partida.", run:T.toolTest, on:true},
  {id:"volume",  cat:"train", icon:"📊", tag:"Programación", title:"Volumen semanal", desc:"Series efectivas por grupo muscular comparadas con el rango óptimo.", run:P.toolVolume, on:false},
  {id:"mobility",cat:"train", icon:"🧘", tag:"Movilidad", title:"Test de movilidad", desc:"Tobillo, cadera y hombro para los básicos.", run:P.toolMobility, on:false},
  {id:"shoulder",cat:"pain", icon:"💪", tag:"Cribado orientativo", title:"Mini-diagnóstico de hombro", desc:"Patrones frecuentes y señales de alarma en el dolor de hombro.", run:P.shoulder, on:true},
  {id:"elbow",   cat:"pain", icon:"🦾", tag:"Cribado orientativo", title:"Mini-diagnóstico de codo", desc:"Epicondilalgia lateral, medial, nervio cubital y señales de alarma.", run:P.elbow, on:true},
  {id:"lumbar",  cat:"pain", icon:"🦴", tag:"Cribado orientativo", title:"Mini-diagnóstico lumbar", desc:"Dolor lumbar mecánico, irradiado, inflamatorio y señales de alarma.", run:P.lumbar, on:false},
  {id:"knee",    cat:"pain", icon:"🦵", tag:"Cribado orientativo", title:"Mini-diagnóstico de rodilla", desc:"Dolor patelofemoral, tendón rotuliano, menisco y más.", run:P.knee, on:false},
  {id:"painmon", cat:"pain", icon:"🚦", tag:"Gestión de carga", title:"Semáforo del dolor", desc:"¿Puedo entrenar con esta molestia? Modelo de monitorización del dolor.", run:P.toolPainMonitor, on:true}
];
const toolOn = t => (S.tools && typeof S.tools[t.id]==="boolean") ? S.tools[t.id] : t.on;

/* ---------- Navegación ---------- */
const ICONS = {
  inicio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  clases:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',
  herramientas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>',
  recursos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 13v5M9.5 15.5L12 18l2.5-2.5"/></svg>',
  alumnos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2"/></svg>'
};
let VIEWS = [];
function buildNav(){
  VIEWS = [["inicio","Inicio"],["clases","Clases"],["herramientas","Herramientas"],["recursos","Recursos"]];
  if(S.admin) VIEWS.push(["alumnos","Alumnos"]);
  $("#nav").replaceChildren(...VIEWS.map(([id,l])=>el("button",{"data-go":id},`${ICONS[id]}${l}`)));
  $("#tabbar").replaceChildren(...VIEWS.map(([id,l])=>el("button",{"data-go":id},`${ICONS[id]}${l}`)));
}
function go(id){
  if(!VIEWS.some(v=>v[0]===id)) id="inicio";
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active", v.id==="view-"+id));
  document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("active", b.dataset.go===id && !!b.closest("#nav,#tabbar")));
  if(location.hash!=="#"+id) history.replaceState(null,"","#"+id);
  window.scrollTo({top:0});
}
document.addEventListener("click", e=>{ const b=e.target.closest("[data-go]"); if(b) go(b.dataset.go); });
window.addEventListener("hashchange", ()=>go(location.hash.slice(1)));

/* ---------- Datos ---------- */
const PALETTE = ["#f5a524","#ff7a1a","#5aa9ff","#3ecf8e","#ff5a5f","#b18cff","#f5c518"];
const byOrder = (a,b)=>(a.order??999)-(b.order??999) || String(a.title||a.name).localeCompare(String(b.title||b.name));
const mods = () => (S.modules||[]).slice().sort(byOrder);
const modOf = id => mods().find(m=>m.id===id) || {id:"", name:"Sin módulo", icon:"📁", color:"#6b727a", order:999};
const lessonsSorted = () => {
  const order = new Map(mods().map((m,i)=>[m.id,i]));
  return (S.lessons||[]).slice().sort((a,b)=>((order.get(a.module)??99)-(order.get(b.module)??99)) || byOrder(a,b));
};
function lessonLabel(l){
  const mi = mods().findIndex(m=>m.id===l.module);
  const same = lessonsSorted().filter(x=>x.module===l.module);
  return `${mi<0?"–":mi}.${same.indexOf(l)+1}`;
}
const safeUrl = u => /^https:\/\//i.test(String(u||"")) ? String(u) : "";

/* Vídeos: YouTube, Vimeo y Google Drive se ven dentro de la página */
function videoInfo(u){
  u = safeUrl(u); if(!u) return null;
  let m;
  if((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)))
    return {embed:`https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1`, thumb:`https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, url:u};
  if((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/)))
    return {embed:`https://player.vimeo.com/video/${m[1]}${m[2]?"?h="+m[2]:""}`, url:u};
  if((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)))
    return {embed:`https://drive.google.com/file/d/${m[1]}/preview`, url:u};
  return {url:u};
}
// Vídeo de una clase: el archivo subido tiene prioridad; los enlaces antiguos siguen funcionando
const lessonVideo = l => l.video?.url && safeUrl(l.video.url) ? {file:l.video.url} : videoInfo(l.videoUrl);
const hasVideo = l => !!lessonVideo(l);
// Subida directa de vídeos (Firebase Storage). Requiere el plan Blaze: dejar en false mientras no esté activado.
const VIDEO_UPLOAD = false;
// Miniatura: la que subiste tú (guardada en la clase) o, si no hay, la de YouTube
const isThumbData = t => /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(String(t||""));
const thumbOf = (l, v) => isThumbData(l.thumb) ? l.thumb : (v?.thumb || "");
// Achica la imagen a 640×360 (JPEG) para que quepa en la base de datos gratis
function makeThumb(file){
  return new Promise((ok, ko)=>{
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = ()=>{
      const W=640, H=360, c=document.createElement("canvas"); c.width=W; c.height=H;
      const r = Math.max(W/img.width, H/img.height), w = img.width*r, h = img.height*r;
      const x = c.getContext("2d"); x.fillStyle="#16181b"; x.fillRect(0,0,W,H);
      x.drawImage(img, (W-w)/2, (H-h)/2, w, h); URL.revokeObjectURL(u);
      ok(c.toDataURL("image/jpeg", .78));
    };
    img.onerror = ()=>{ URL.revokeObjectURL(u); ko(new Error("img")); };
    img.src = u;
  });
}

/* ---------- Progreso (se guarda en tu cuenta) ---------- */
async function saveDone(){
  local.set("dkf_done",[...done]);
  try{ await S.fb.db.set("progress/"+S.email, {done:[...done], updatedAt:new Date().toISOString()}); }catch(e){}
}

/* =========================================================
   Clases
   ========================================================= */
function lessonCard(l){
  const m = modOf(l.module), isDone = done.has(l.id), v = lessonVideo(l);
  const c = el("article",{class:"lesson",tabindex:"0"},`
    <div class="thumb" style="background:radial-gradient(circle at 80% 10%,${esc(m.color)}55,transparent 55%),linear-gradient(135deg,#2a2e34,#16181b)">
      ${thumbOf(l,v)?`<img class="yt${isThumbData(l.thumb)?" own":""}" src="${esc(thumbOf(l,v))}" alt="" loading="lazy">`:""}
      <span class="t-num">${esc(lessonLabel(l))}</span>
      ${isDone?'<span class="badge done">✓ Vista</span>': !v?'<span class="badge">Próximamente</span>': l.isNew?'<span class="badge new">Nueva</span>':''}
      <span class="play">▶</span>
      <button class="mini adm edit" data-edit-lesson>✎ Editar</button>
    </div>
    <div class="lesson-body">
      <div class="mod">${esc(m.icon)} ${esc(m.name)}</div>
      <h3>${esc(l.title)}</h3>
      <div class="meta"><span>⏱ ${esc(l.minutes||"–")} min</span><span>📶 ${esc(l.level||"Básico")}</span></div>
    </div>`);
  c.onclick = e=>{ if(e.target.closest("[data-edit-lesson]")){ e.stopPropagation(); lessonForm(l); return; } openLesson(l); };
  c.onkeydown = e=>{ if(e.key==="Enter" && e.target===c) openLesson(l); };
  return c;
}
function openLesson(l){
  const m = modOf(l.module), v = lessonVideo(l);
  const media = v?.file
    ? `<video controls playsinline preload="metadata" controlslist="nodownload" src="${esc(v.file)}"></video>`
    : v?.embed
    ? `<iframe src="${esc(v.embed)}" title="${esc(l.title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
    : v ? `<div class="ph"><a class="btn btn-primary" href="${esc(v.url)}" target="_blank" rel="noopener">▶ Ver la clase</a><div style="font-size:13px;margin-top:10px">Se abre en una pestaña nueva.</div></div>`
    : `<div class="ph"><span class="play">▶</span><div style="font-weight:700;color:var(--text)">Vídeo próximamente</div><div style="font-size:13px;margin-top:4px">Esta clase se está grabando.</div></div>`;
  const pts = Array.isArray(l.points) ? l.points : [];
  openDialog(`${lessonLabel(l)} · ${l.title||""}`, `
    <div class="video">${media}</div>
    ${v?.embed && v.url ? `<div style="text-align:right;margin-top:8px"><a class="link" href="${esc(v.url)}" target="_blank" rel="noopener">¿No se ve? Ver en YouTube ↗</a></div>` : ""}
    <div class="notes">
      <div class="box"><h4>En esta clase</h4>${pts.length?`<ul>${pts.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:`<p style="color:var(--muted);font-size:14px">Sin notas todavía.</p>`}</div>
      <div class="box"><h4>Detalles</h4>
        <div style="font-size:14px;line-height:1.9;color:#d3d6da">${esc(m.icon)} ${esc(m.name)}<br>⏱ ${esc(l.minutes||"–")} minutos<br>📶 Nivel ${esc(String(l.level||"Básico").toLowerCase())}</div>
        <button class="btn ${done.has(l.id)?'btn-ghost':'btn-primary'}" id="mark" style="margin-top:12px;width:100%;justify-content:center;box-sizing:border-box">${done.has(l.id)?'✓ Marcada como vista':'Marcar como vista'}</button>
      </div>
    </div>`, body=>{
      body.querySelector("#mark").onclick = ()=>{
        done.has(l.id)?done.delete(l.id):done.add(l.id);
        saveDone(); renderLessons(); dlg.close();
      };
    });
}

let filter="all", query="";
function renderLessons(){
  const L = lessonsSorted(), M = mods();
  const loading = S.lessons===null && !S.failed;
  const emptyMsg = S.failed
    ? `<div class="notice"><b>No se pudo cargar el contenido</b>Revisa tu conexión y vuelve a abrir la página.</div>`
    : loading ? `<div class="notice"><b>Cargando clases…</b></div>`
    : `<div class="notice"><b>Aún no hay clases publicadas</b>${S.admin?'Pulsa «Cargar contenido inicial» arriba o «+ Nueva clase».':'Diego las irá subiendo pronto.'}</div>`;
  const setList = (node, arr) => { if(arr.length) node.replaceChildren(...arr.map(lessonCard)); else node.innerHTML = emptyMsg; };

  const next = L.filter(l=>!done.has(l.id) && hasVideo(l));
  setList($("#home-lessons"), (next.length?next:L).slice(0,4));
  $("#continue-btn").onclick = ()=>{ const l = next[0]||L[0]; if(l) openLesson(l); else go("clases"); };

  $("#modules").replaceChildren(...M.map(m=>{
    const ls = L.filter(l=>l.module===m.id), d = ls.filter(l=>done.has(l.id)).length, pct = ls.length?Math.round(d/ls.length*100):0;
    const c = el("div",{class:"module",tabindex:"0"},`
      <button class="mini adm edit" data-edit-module>✎</button>
      <div class="ico" style="background:${esc(m.color)}22">${esc(m.icon)}</div>
      <h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>${ls.length} clases</span><span>${pct}%</span></div>
      <div class="bar" style="margin-top:0"><i style="width:${pct}%;background:${esc(m.color)}"></i></div>`);
    c.style.cursor="pointer";
    c.onclick=e=>{ if(e.target.closest("[data-edit-module]")){ moduleForm(m); return; } filter=m.id; renderLessons(); $("#chips").scrollIntoView({behavior:"smooth",block:"center"}); };
    return c;
  }));
  if(!M.length) $("#modules").innerHTML = loading||S.failed ? "" : `<div class="notice"><b>Sin módulos</b>${S.admin?'Crea uno con «+ Nuevo módulo».':'Pronto habrá contenido aquí.'}</div>`;

  $("#chips").replaceChildren(...[{id:"all",name:"Todas",icon:""},...M].map(m=>{
    const b = el("button",{class:"chip"+(filter===m.id?" active":"")}, esc(`${m.icon} ${m.name}`.trim()));
    b.onclick=()=>{ filter=m.id; renderLessons(); }; return b;
  }));
  const list = L.filter(l=>(filter==="all"||l.module===filter) && String(l.title||"").toLowerCase().includes(query));
  if(L.length && !list.length) $("#all-lessons").innerHTML = `<p style="color:var(--muted)">No hay clases que coincidan.</p>`;
  else setList($("#all-lessons"), list);

  const d = L.filter(l=>done.has(l.id)).length, pct = L.length?Math.round(d/L.length*100):0;
  $("#st-done").innerHTML = `${d} <small>/ ${L.length}</small>`;
  $("#st-bar").style.width = pct+"%";
  $("#st-hours").innerHTML = `${T.fmt(L.reduce((a,l)=>a+(+l.minutes||0),0)/60)}<small> h</small>`;
  $("#side-progress").style.width = pct+"%";
  $("#side-progress-txt").textContent = `${pct}% de las clases vistas`;
  $("#seed-btn").hidden = !(S.admin && S.modulesLoaded && !(S.modules||[]).length && !(S.lessons||[]).length);
}
$("#search").oninput = e=>{ query=e.target.value.toLowerCase().trim(); renderLessons(); };

/* =========================================================
   Herramientas
   ========================================================= */
function toolCard(t){
  const on = toolOn(t);
  if(!on && !S.admin) return el("article",{class:"tool soon"},`<span class="pill">PRONTO</span><div class="ico">${t.icon}</div><div class="tag">${t.tag}</div><h3>${t.title}</h3><p>${t.desc}</p>`);
  const c = el("article",{class:"tool"+(on?"":" off"),tabindex:"0"},`
    ${on?"":'<span class="pill">OCULTA</span>'}
    <div class="ico">${t.icon}</div><div class="tag">${t.tag}</div>
    <h3>${t.title}</h3><p>${t.desc}</p>
    <label class="switch adm"><input type="checkbox" ${on?"checked":""} aria-label="Visible para alumnos"> Visible para alumnos</label>`);
  c.onclick = e=>{ if(e.target.closest(".switch")) return; t.run(); };
  c.onkeydown = e=>{ if(e.key==="Enter" && e.target===c) t.run(); };
  const sw = c.querySelector(".switch input");
  sw.onchange = async ()=>{
    const next = {...(S.tools||{}), [t.id]: sw.checked};
    sw.disabled = true;
    try{ await S.fb.db.set("config/tools", next); }
    catch(err){ sw.checked = !sw.checked; flash("No se pudo guardar el cambio."); }
    sw.disabled = false;
  };
  return c;
}
function renderTools(){
  $("#tools-train").replaceChildren(...TOOLS.filter(t=>t.cat==="train").map(toolCard));
  $("#tools-pain").replaceChildren(...TOOLS.filter(t=>t.cat==="pain").map(toolCard));
  $("#home-tools").replaceChildren(...TOOLS.filter(toolOn).slice(0,4).map(toolCard));
  $("#st-tools").textContent = TOOLS.filter(toolOn).length;
}

/* =========================================================
   Recursos
   ========================================================= */
function renderResources(){
  const R = (S.resources||[]).slice().sort(byOrder);
  $("#st-res").textContent = R.filter(r=>safeUrl(r.url)).length;
  if(!R.length){
    $("#resources").innerHTML = S.resources===null && !S.failed ? `<div class="notice"><b>Cargando…</b></div>`
      : `<div class="notice"><b>Aún no hay recursos</b>${S.admin?'Pulsa «+ Nuevo recurso» para agregar el primero.':'Diego los irá subiendo pronto.'}</div>`;
    return;
  }
  $("#resources").replaceChildren(...R.map(r=>{
    const href = safeUrl(r.url);
    const row = el("div",{class:"resource"},`
      <div class="ico">${esc(r.kind||"PDF")}</div>
      <div><h3>${esc(r.title)}</h3><p>${esc(r.desc)}</p></div>
      ${href?`<a class="btn btn-primary" href="${esc(href)}" target="_blank" rel="noopener">Abrir</a>`:`<button class="btn btn-ghost" disabled>Próximamente</button>`}
      <button class="mini adm" data-edit>✎ Editar</button>`);
    row.querySelector("[data-edit]").onclick=()=>resourceForm(r);
    return row;
  }));
}

function renderSite(){
  const s = S.site || {};
  $("#coach-title").textContent = s.coachTitle || "Tu coach · esta semana";
  $("#coach-txt").textContent = S.site===null && !S.failed ? "Cargando…" : (s.coachMsg || "Bienvenido al área de alumnos. Aquí irás encontrando tus clases, herramientas y recursos.");
}

/* =========================================================
   Alumnos (solo admin)
   ========================================================= */
function renderStudents(){
  if(!S.admin) return;
  const list = (S.students||[]).slice().sort((a,b)=>(b.active-a.active)||String(a.name||a.id).localeCompare(String(b.name||b.id)));
  if(!list.length){ $("#students").innerHTML = `<div class="notice"><b>Todavía no hay alumnos</b>Agrega el primero con el formulario de arriba.</div>`; return; }
  $("#students").replaceChildren(...list.map(s=>{
    const row = el("div",{class:"student"},`
      <div class="who"><b>${esc(s.name||"Sin nombre")}</b><small>${esc(s.id)} · ${esc(s.plan||"")}</small></div>
      <label class="switch"><input type="checkbox" ${s.active?"checked":""} aria-label="Acceso activo"> ${s.active?"Acceso activo":"Sin acceso"}</label>
      <button class="mini danger" data-del>Eliminar</button>`);
    const sw = row.querySelector("input");
    sw.onchange = async ()=>{ sw.disabled=true; try{ await S.fb.db.set("alumnos/"+s.id, (({id, ...rest})=>({...rest, active:sw.checked, updatedAt:new Date().toISOString()}))(s)); }catch(e){ sw.checked=!sw.checked; flash("No se pudo guardar."); } sw.disabled=false; };
    const del = row.querySelector("[data-del]");
    del.onclick = ()=>confirmDelete(del, async ()=>{ try{ await S.fb.db.del("alumnos/"+s.id); }catch(e){ flash("No se pudo eliminar."); } });
    return row;
  }));
}
$("#add-student").onsubmit = async e=>{
  e.preventDefault();
  const email = $("#s-email").value.trim().toLowerCase(), st = $("#s-st");
  if(!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)){ st.className="status err"; st.textContent="Escribe un correo válido."; return; }
  st.className="status"; st.textContent="Guardando…";
  try{
    await S.fb.db.set("alumnos/"+email, {name:$("#s-name").value.trim(), plan:$("#s-plan").value, active:true, createdAt:new Date().toISOString()});
    st.textContent=`Listo: ${email} ya tiene acceso. Pásale el link del área de alumnos para que cree su cuenta con ese correo.`;
    e.target.reset();
  }catch(err){ st.className="status err"; st.textContent="No se pudo guardar."; }
};

function renderAll(){ renderLessons(); renderTools(); renderResources(); renderSite(); renderStudents(); }

/* =========================================================
   Formularios de administración
   ========================================================= */
function flash(msg){ const s=el("span",{class:"status err"}); s.textContent=msg; $("#admin-bar").append(s); setTimeout(()=>s.remove(),5000); }
const optList = (arr, sel) => arr.map(([v,l])=>`<option value="${esc(v)}" ${v===sel?"selected":""}>${esc(l)}</option>`).join("");
function confirmDelete(btn, action){
  if(btn.dataset.armed){ action(); return; }
  const old = btn.textContent; btn.dataset.armed="1"; btn.textContent="¿Seguro? Pulsa otra vez";
  setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.armed; btn.textContent=old; } },4000);
}
const formFoot = isNew => `<div class="form-actions"><button class="btn btn-primary" id="f-save">Guardar</button>${isNew?"":`<button class="btn btn-ghost" id="f-del" style="color:var(--bad)">Eliminar</button>`}<span class="sp"></span><span class="status" id="f-st"></span></div>`;
const fail = (st, t) => { st.className="status err"; st.textContent=t; };

function lessonForm(l){
  const isNew = !l; l = l || {};
  const M = mods();
  openDialog(isNew?"Nueva clase":"Editar clase", `
    <form id="f" class="form">
      <div class="field full"><label for="f-title">Título</label><input id="f-title" value="${esc(l.title)}"></div>
      <div class="field"><label for="f-mod">Módulo</label><select id="f-mod">${optList(M.map(m=>[m.id,`${m.icon} ${m.name}`]), l.module||M[0]?.id)}</select></div>
      <div class="field"><label for="f-min">Duración (min)</label><input id="f-min" type="number" min="1" value="${esc(l.minutes||"")}"></div>
      <div class="field"><label for="f-lvl">Nivel</label><select id="f-lvl">${optList([["Básico","Básico"],["Intermedio","Intermedio"],["Avanzado","Avanzado"]], l.level||"Básico")}</select></div>
      <div class="field"><label for="f-ord">Orden en el módulo</label><input id="f-ord" type="number" value="${esc(l.order??"")}"></div>
      <div class="field full"><label for="f-url">Enlace de YouTube</label><input id="f-url" type="url" placeholder="https://youtu.be/…" value="${esc(l.video?.url?"":(l.videoUrl||""))}">
        <div class="upload-note">Sube el vídeo a YouTube como <b>«No listado»</b> y pega aquí su enlace (Compartir → Copiar enlace): se verá dentro de tu página. Si lo pones como <b>«Privado»</b>, tus alumnos lo abrirán en YouTube con el Gmail que invitaste.</div></div>
${VIDEO_UPLOAD?`      <div class="field full"><label for="f-file">Vídeo de la clase</label>
        ${l.video?.url?`<div class="upload-note" style="margin:0 0 8px;color:var(--ok)">✓ Esta clase ya tiene un vídeo subido${l.video.name?` (${esc(l.video.name)})`:""}. Si eliges otro, lo reemplaza.</div>`:""}
        <input id="f-file" type="file" accept="video/*">
        <div class="upload-note">Elige el vídeo desde tu celular o computadora. Mejor en MP4. Mientras se sube, no cierres esta ventana.</div>
        <div id="f-prog" hidden style="margin-top:10px"><progress max="100" value="0" style="width:100%;accent-color:var(--accent)"></progress><div class="upload-note" id="f-pct"></div></div></div>
`:""}
      <div class="field full"><label for="f-thumb">Miniatura (opcional)</label>
        <div class="thumb-pick">
          <img id="f-thumb-prev" alt="" ${thumbOf(l, videoInfo(l.videoUrl))?`src="${esc(thumbOf(l, videoInfo(l.videoUrl)))}"`:"hidden"}>
          <div>
            <input id="f-thumb" type="file" accept="image/*">
            <button type="button" class="mini" id="f-thumb-del" ${isThumbData(l.thumb)?"":"hidden"}>Quitar mi miniatura</button>
            <div class="upload-note">Elige una foto o portada (mejor horizontal). Si no subes ninguna, se usa la de YouTube.</div>
          </div>
        </div></div>
      <div class="field full"><label for="f-pts">Puntos de la clase (uno por línea)</label><textarea id="f-pts">${esc((l.points||[]).join("\n"))}</textarea></div>
      <label class="check full"><input type="checkbox" id="f-new" ${l.isNew?"checked":""}> Marcar como «Nueva»</label>
    </form>${formFoot(isNew)}`, b=>{
    const st = b.querySelector("#f-st");
    b.querySelector("#f").onsubmit = e=>e.preventDefault();
    let thumb = isThumbData(l.thumb) ? l.thumb : null;
    const prev = b.querySelector("#f-thumb-prev"), tDel = b.querySelector("#f-thumb-del"), tIn = b.querySelector("#f-thumb");
    const showThumb = ()=>{
      const t = thumb || videoInfo(b.querySelector("#f-url").value.trim())?.thumb || "";
      prev.hidden = !t; if(t) prev.src = t; tDel.hidden = !thumb;
    };
    tIn.onchange = async ()=>{
      const f = tIn.files[0]; if(!f) return;
      if(!/^image\//.test(f.type)) { tIn.value=""; return fail(st,"Ese archivo no es una imagen."); }
      try{ thumb = await makeThumb(f); st.className="status"; st.textContent=""; showThumb(); }
      catch(e){ fail(st,"No se pudo leer esa imagen. Prueba con una JPG o PNG."); }
      tIn.value="";
    };
    tDel.onclick = ()=>{ thumb = null; showThumb(); };
    b.querySelector("#f-url").addEventListener("input", showThumb);
    b.querySelector("#f-save").onclick = async ev=>{
      const title = b.querySelector("#f-title").value.trim(), file = b.querySelector("#f-file")?.files[0], url = b.querySelector("#f-url").value.trim();
      if(!title) return fail(st,"Escribe un título.");
      if(url && !safeUrl(url)) return fail(st,"El enlace debe empezar por https://");
      if(file && !/^video\//.test(file.type||"video/")) return fail(st,"Ese archivo no es un vídeo.");
      if(file && file.size > 4*1024**3) return fail(st,"El vídeo pesa más de 4 GB. Expórtalo en menor calidad (720p o 1080p).");
      ev.target.disabled = true; st.className="status";
      const data = {
        title, module: b.querySelector("#f-mod").value, minutes: +b.querySelector("#f-min").value || null,
        level: b.querySelector("#f-lvl").value, order: b.querySelector("#f-ord").value===""?null:+b.querySelector("#f-ord").value,
        points: b.querySelector("#f-pts").value.split("\n").map(s=>s.trim()).filter(Boolean),
        video: url ? null : (l.video || null), videoUrl: url || (l.video ? null : (l.videoUrl || null)),
        thumb: thumb || null,
        isNew: b.querySelector("#f-new").checked, updatedAt: new Date().toISOString()
      };
      const oldPath = l.video?.path;
      let up = null;
      const guard = e=>{ e.preventDefault(); e.returnValue=""; };
      const onClose = ()=>up?.cancel();
      try{
        if(file){
          const prog = b.querySelector("#f-prog"), bar = prog.querySelector("progress"), pct = b.querySelector("#f-pct");
          prog.hidden = false; st.textContent = "Subiendo vídeo…";
          window.addEventListener("beforeunload", guard); dlg.addEventListener("close", onClose, {once:true});
          const name = file.name.normalize("NFD").replace(/[^\w.-]+/g,"-").slice(-60);
          up = S.fb.files.upload(`videos/${Date.now()}-${name}`, file, f=>{ bar.value = Math.round(f*100); pct.textContent = `${Math.round(f*100)}% · ${(file.size*f/1024**2).toFixed(0)} de ${(file.size/1024**2).toFixed(0)} MB`; });
          const r = await up;
          data.video = {path:r.path, url:r.url, name:file.name, size:file.size}; data.videoUrl = null;
          dlg.removeEventListener("close", onClose);
        }
        st.textContent = "Guardando…";
        isNew ? await S.fb.db.add("lessons", data) : await S.fb.db.set("lessons/"+l.id, data);
        if((file || url) && oldPath) S.fb.files.remove(oldPath).catch(()=>{});
        window.removeEventListener("beforeunload", guard);
        dlg.close();
      }catch(err){
        window.removeEventListener("beforeunload", guard); dlg.removeEventListener("close", onClose);
        if(!b.isConnected) return;
        fail(st, err?.code==="storage/canceled" ? "Subida cancelada."
          : err?.code==="storage/unauthorized" ? "Firebase no permitió subir el vídeo. Revisa que las reglas de Storage estén publicadas."
          : String(err?.code||"").startsWith("storage/") ? "No se pudo subir el vídeo. Revisa tu conexión y que Storage esté activado en Firebase."
          : "No se pudo guardar.");
        ev.target.disabled=false;
      }
    };
    const del = b.querySelector("#f-del");
    if(del) del.onclick = ()=>confirmDelete(del, async ()=>{ try{ await S.fb.db.del("lessons/"+l.id); if(l.video?.path) S.fb.files.remove(l.video.path).catch(()=>{}); dlg.close(); }catch(e){ fail(st,"No se pudo eliminar."); } });
  });
}

function moduleForm(m){
  const isNew = !m; m = m || {color:PALETTE[(S.modules||[]).length%PALETTE.length], icon:"📁"};
  openDialog(isNew?"Nuevo módulo":"Editar módulo", `
    <form id="f" class="form">
      <div class="field full"><label for="f-name">Nombre</label><input id="f-name" value="${esc(m.name)}"></div>
      <div class="field"><label for="f-icon">Icono (un emoji)</label><input id="f-icon" maxlength="4" value="${esc(m.icon)}"></div>
      <div class="field"><label for="f-color">Color</label><select id="f-color">${optList(PALETTE.map(c=>[c,c]), m.color)}</select></div>
      <div class="field"><label for="f-ord">Orden</label><input id="f-ord" type="number" value="${esc(m.order??mods().length)}"></div>
      <div class="field full"><label for="f-desc">Descripción</label><textarea id="f-desc">${esc(m.desc)}</textarea></div>
    </form>${formFoot(isNew)}`, b=>{
    const st=b.querySelector("#f-st");
    b.querySelector("#f").onsubmit = e=>e.preventDefault();
    b.querySelector("#f-save").onclick = async ev=>{
      const name=b.querySelector("#f-name").value.trim();
      if(!name) return fail(st,"Escribe un nombre.");
      ev.target.disabled=true;
      const data={ name, icon:b.querySelector("#f-icon").value.trim()||"📁", color:b.querySelector("#f-color").value, order:+b.querySelector("#f-ord").value||0, desc:b.querySelector("#f-desc").value.trim() };
      try{ isNew ? await S.fb.db.add("modules", data) : await S.fb.db.set("modules/"+m.id, data); dlg.close(); }
      catch(err){ fail(st,"No se pudo guardar."); ev.target.disabled=false; }
    };
    const del=b.querySelector("#f-del");
    if(del) del.onclick=()=>{
      if((S.lessons||[]).some(l=>l.module===m.id)) return fail(st,"Mueve o elimina antes las clases de este módulo.");
      confirmDelete(del, async ()=>{ try{ await S.fb.db.del("modules/"+m.id); dlg.close(); }catch(e){ fail(st,"No se pudo eliminar."); } });
    };
  });
}

function resourceForm(r){
  const isNew=!r; r=r||{kind:"PDF"};
  openDialog(isNew?"Nuevo recurso":"Editar recurso", `
    <form id="f" class="form">
      <div class="field full"><label for="f-title">Título</label><input id="f-title" value="${esc(r.title)}"></div>
      <div class="field"><label for="f-kind">Tipo</label><select id="f-kind">${optList([["PDF","PDF"],["XLS","Plantilla"],["IMG","Imagen"],["VID","Vídeo"],["LINK","Enlace"]], r.kind)}</select></div>
      <div class="field"><label for="f-ord">Orden</label><input id="f-ord" type="number" value="${esc(r.order??"")}"></div>
      <div class="field full"><label for="f-desc">Descripción</label><input id="f-desc" value="${esc(r.desc)}"></div>
      <div class="field full"><label for="f-url">Enlace del archivo</label><input id="f-url" type="url" placeholder="https://drive.google.com/…" value="${esc(r.url)}">
        <div class="upload-note">Sube el PDF o la plantilla a Google Drive, compártelo como «Cualquier persona con el enlace · Lector» y pega aquí el enlace.</div></div>
    </form>${formFoot(isNew)}`, b=>{
    const st=b.querySelector("#f-st");
    b.querySelector("#f").onsubmit = e=>e.preventDefault();
    b.querySelector("#f-save").onclick=async ev=>{
      const title=b.querySelector("#f-title").value.trim(), url=b.querySelector("#f-url").value.trim();
      if(!title) return fail(st,"Escribe un título.");
      if(url && !safeUrl(url)) return fail(st,"El enlace debe empezar por https://");
      ev.target.disabled=true;
      const data={ title, kind:b.querySelector("#f-kind").value, desc:b.querySelector("#f-desc").value.trim(), order:b.querySelector("#f-ord").value===""?null:+b.querySelector("#f-ord").value, url:url||null };
      try{ isNew ? await S.fb.db.add("resources", data) : await S.fb.db.set("resources/"+r.id, data); dlg.close(); }
      catch(err){ fail(st,"No se pudo guardar."); ev.target.disabled=false; }
    };
    const del=b.querySelector("#f-del");
    if(del) del.onclick=()=>confirmDelete(del, async ()=>{ try{ await S.fb.db.del("resources/"+r.id); dlg.close(); }catch(e){ fail(st,"No se pudo eliminar."); } });
  });
}

function coachForm(){
  const s=S.site||{};
  openDialog("Mensaje de tu coach", `
    <form id="f" class="form">
      <div class="field full"><label for="f-t">Título</label><input id="f-t" value="${esc(s.coachTitle||"Tu coach · esta semana")}"></div>
      <div class="field full"><label for="f-m">Mensaje</label><textarea id="f-m" style="min-height:140px">${esc(s.coachMsg)}</textarea></div>
    </form>${formFoot(true)}`, b=>{
    b.querySelector("#f").onsubmit = e=>e.preventDefault();
    b.querySelector("#f-save").onclick=async ev=>{
      ev.target.disabled=true;
      try{ await S.fb.db.set("config/site", {coachTitle:b.querySelector("#f-t").value.trim(), coachMsg:b.querySelector("#f-m").value.trim()}); dlg.close(); }
      catch(e){ fail(b.querySelector("#f-st"),"No se pudo guardar."); ev.target.disabled=false; }
    };
  });
}
$("#add-lesson").onclick=()=>{ if(!mods().length){ flash("Crea primero un módulo."); return; } lessonForm(); };
$("#add-module").onclick=()=>moduleForm();
$("#add-resource").onclick=()=>resourceForm();
$("#edit-coach").onclick=coachForm;
$("#admin-toggle").onchange=e=>document.body.classList.toggle("admin-on", e.target.checked);
$("#logout").onclick=()=>S.fb.auth.signOut();
$("#seed-btn").onclick=async e=>{
  const b=e.target; b.disabled=true; b.textContent="Cargando…";
  const items=[];
  for(const col of ["modules","lessons","resources","config"]) for(const [id,d] of Object.entries(SEED[col])) items.push([`${col}/${id}`, d]);
  try{ await S.fb.db.batchSet(items); b.hidden=true; }
  catch(err){ b.disabled=false; b.textContent="Cargar contenido inicial"; flash("No se pudo cargar el contenido."); }
};

/* =========================================================
   Abrir la app (alumno o admin con acceso)
   ========================================================= */
async function openApp(student){
  $("#gate").hidden = true; $("#shell").hidden = false;
  document.body.classList.toggle("is-admin", S.admin);
  document.body.classList.toggle("admin-on", S.admin && $("#admin-toggle").checked);
  const name = (student?.name || "").split(" ")[0];
  $("#greet").innerHTML = name ? `Hola, <b style="color:var(--text)">${esc(name)}</b> 👋` : "Hola 👋";
  buildNav();
  Object.assign(S, {modules:null, lessons:null, resources:null, site:null, tools:null, students:null, failed:false, modulesLoaded:false});
  try{ const p = await S.fb.db.get("progress/"+S.email); if(p?.done) done = new Set([...p.done]); }catch(e){}
  renderAll(); go(location.hash.slice(1)||"inicio");

  const timer = setTimeout(()=>{ if(S.lessons===null){ S.failed=true; renderAll(); } }, 10000);
  const err = ()=>{ S.failed=true; renderAll(); };
  const live = (col, key, extra) => S.unsubs.push(S.fb.db.watch(col, (docs, cached)=>{
    S[key]=docs; if(!cached){ clearTimeout(timer); S.failed=false; extra&&extra(); } renderAll();
  }, err));
  live("modules","modules",()=>S.modulesLoaded=true); live("lessons","lessons"); live("resources","resources");
  S.unsubs.push(S.fb.db.watchDoc("config/site", d=>{ S.site=d||{}; renderSite(); }, ()=>{}));
  S.unsubs.push(S.fb.db.watchDoc("config/tools", d=>{ S.tools=d||{}; renderTools(); }, ()=>{}));
  if(S.admin) live("alumnos","students");
}

/* =========================================================
   Arranque
   ========================================================= */
if(!window.FIREBASE_CONFIG){
  gate("Área de alumnos", "Estamos preparando la plataforma.",
    `<div class="msg">El área de alumnos estará disponible muy pronto. Si ya contrataste un plan, Diego te avisará cuando puedas entrar.</div>
     <a class="btn btn-primary" style="margin-top:14px" target="_blank" rel="noopener" href="${wa("¡Hola Diego! Quiero información sobre el área de alumnos.")}">💬 Escribir a Diego</a>`);
}else{
  try{
    S.fb = init(window.FIREBASE_CONFIG);
    S.fb.auth.onChange(u=>route(u));
  }catch(e){
    gate("Área de alumnos","No se pudo conectar.",`<div class="msg err">Hubo un problema al cargar. Recarga la página en unos minutos.</div>`);
  }
}
