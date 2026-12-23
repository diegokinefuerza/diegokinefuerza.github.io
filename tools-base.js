/* Herramientas gratuitas: ventana, Calculadora RPE y Test ¿Eres gordiflaco?
   Este archivo se publica en la página pública Y en el área de alumnos. */
window.T = (()=>{
const round = (x, step=2.5) => Math.round(x/step)*step;
const fmt = x => (Math.round(x*10)/10).toLocaleString("es");

/* ---------- Ventana ---------- */
const dlg = document.createElement("dialog");
dlg.id = "dlg";
dlg.innerHTML = `<div class="sheet"><div class="sheet-head"><h2 id="dlg-title"></h2><button class="close" id="dlg-close" aria-label="Cerrar">✕</button></div><div class="sheet-body" id="dlg-body"></div></div>`;
document.body.append(dlg);
const body = dlg.querySelector("#dlg-body");
function openDialog(title, html, after){
  dlg.querySelector("#dlg-title").textContent = title; body.innerHTML = html;
  if(!dlg.open) dlg.showModal(); after && after(body);
}
dlg.querySelector("#dlg-close").onclick = ()=>dlg.close();
dlg.addEventListener("click", e=>{ if(e.target===dlg) dlg.close(); });
dlg.addEventListener("close", ()=>{ body.innerHTML=""; });

/* ---------- Tabla RPE (Tuchscherer / RTS) ---------- */
const RPE_PCT = [100,97.8,95.5,93.9,92.2,90.7,89.2,87.8,86.3,85.0,83.7,82.4,81.1,79.9,78.6,77.4,76.2,75.1,73.9,72.3,70.7,69.4,68.0,66.7,65.3,64.0,62.6,61.3,59.9];
function pctFor(reps,rpe){
  const e = reps + (10-rpe); const i = (e-1)*2;
  if(i<0) return 100; if(i>=RPE_PCT.length-1) return RPE_PCT[RPE_PCT.length-1];
  const lo=Math.floor(i), f=i-lo; return RPE_PCT[lo]+(RPE_PCT[lo+1]-RPE_PCT[lo])*f;
}
const rpeOpts = (sel)=>[10,9.5,9,8.5,8,7.5,7,6.5,6].map(r=>`<option value="${r}" ${r==sel?"selected":""}>RPE ${r} · RIR ${10-r}</option>`).join("");

function toolRPE(){
  openDialog("Calculadora RPE / RIR", `
    <p style="color:var(--muted);font-size:14px;margin-bottom:16px">Introduce una serie que hayas hecho hoy (tu "top set") y la serie que quieres hacer después.</p>
    <div class="q-group" style="margin-top:0">Serie realizada</div>
    <div class="form">
      <div class="field"><label>Carga (kg)</label><input id="w" type="number" inputmode="decimal" value="100" min="0" step="0.5"></div>
      <div class="field"><label>Repeticiones</label><input id="r" type="number" value="5" min="1" max="12"></div>
      <div class="field"><label>Esfuerzo</label><select id="p">${rpeOpts(8)}</select></div>
    </div>
    <div class="q-group">Serie objetivo</div>
    <div class="form">
      <div class="field"><label>Repeticiones</label><input id="r2" type="number" value="8" min="1" max="12"></div>
      <div class="field"><label>Esfuerzo</label><select id="p2">${rpeOpts(7)}</select></div>
      <div class="field"><label>Redondeo</label><select id="step"><option value="2.5">2,5 kg</option><option value="1">1 kg</option><option value="5">5 kg</option></select></div>
    </div>
    <div class="result" id="out"></div>
    <p class="hint">Basado en la tabla RPE de Tuchscherer (RTS), donde RPE 10 = sin repeticiones en reserva, RPE 8 = 2 en reserva. Es más precisa en rangos de 1–8 repeticiones y con experiencia calibrando el esfuerzo (Helms et al., 2016; Zourdos et al., 2016).</p>`,
    b=>{
      const calc=()=>{
        const w=+b.querySelector("#w").value, r=+b.querySelector("#r").value, p=+b.querySelector("#p").value;
        const r2=+b.querySelector("#r2").value, p2=+b.querySelector("#p2").value, st=+b.querySelector("#step").value;
        if(!(w>0&&r>0&&r2>0)){ b.querySelector("#out").innerHTML=""; return; }
        const e1 = w/(pctFor(r,p)/100), pc2 = pctFor(r2,p2), load = round(e1*pc2/100, st);
        b.querySelector("#out").innerHTML=`
          <div class="r"><div class="k">1RM estimado hoy</div><div class="v">${fmt(e1)}<small> kg</small></div></div>
          <div class="r main"><div class="k">Carga para ${r2} reps @ RPE ${p2}</div><div class="v">${fmt(load)}<small> kg</small></div></div>
          <div class="r"><div class="k">Intensidad relativa</div><div class="v">${fmt(pc2)}<small> %</small></div></div>`;
      };
      b.querySelectorAll("input,select").forEach(i=>i.oninput=calc); calc();
    });
}

/* ---------- 1RM ---------- */

/* ---------- Test ¿Eres gordiflaco? ---------- */
const TEST_Q = [
  ["clothes","Con ropa, ¿la gente te ve delgado o 'normal'?"],
  ["belly","Sin camiseta, ¿tienes barriga o 'rollitos' aunque tus brazos y pecho se ven delgados?"],
  ["push","¿Te cuesta hacer 10 flexiones seguidas bien hechas?"],
  ["noprog","¿Entrenas sin un plan de progresión (o directamente no entrenas fuerza)?"],
  ["diets","¿Has hecho dietas estrictas o mucho cardio para 'definir' sin ver cambios?"]
];
let testCTA = null; // la página puede poner aquí una función que devuelva el HTML del botón final
function toolTest(){
  const ans = {};
  openDialog("Test: ¿Eres gordiflaco?", `
    <p style="color:var(--muted);font-size:14px">1 minuto. Necesitas una cinta métrica para la cintura (a la altura del ombligo, sin apretar).</p>
    <div class="form" style="margin-top:14px">
      <div class="field"><label for="t-h">Altura (cm)</label><input id="t-h" type="number" inputmode="decimal" placeholder="Ej: 172"></div>
      <div class="field"><label for="t-w">Peso (kg)</label><input id="t-w" type="number" inputmode="decimal" placeholder="Ej: 68"></div>
      <div class="field"><label for="t-c">Cintura (cm)</label><input id="t-c" type="number" inputmode="decimal" placeholder="Ej: 88"></div>
    </div>
    ${TEST_Q.map(([k,t])=>`<div class="q"><p>${t}</p><div class="yn" data-k="${k}"><button data-v="1">Sí</button><button data-v="0">No</button></div></div>`).join("")}
    <div id="t-out"></div>
    <p class="disclaimer">Test orientativo. Usa el índice cintura/altura (un valor de 0,5 o más se asocia a más grasa abdominal; Ashwell et al., 2012) y el IMC junto a tus respuestas. No es un diagnóstico médico.</p>`,
  b=>{
    const calc=()=>{
      const h=+b.querySelector("#t-h").value, w=+b.querySelector("#t-w").value, c=+b.querySelector("#t-c").value;
      const n=Object.keys(ans).length, out=b.querySelector("#t-out");
      if(!(h>100&&w>30&&c>40) || n<TEST_Q.length){ out.innerHTML = `<div class="alert blue"><b>Completa tus medidas y las ${TEST_Q.length} preguntas</b>Te faltan ${(!(h>100&&w>30&&c>40)?"las medidas":"")}${(!(h>100&&w>30&&c>40)&&n<TEST_Q.length)?" y ":""}${n<TEST_Q.length?(TEST_Q.length-n)+" respuesta(s)":""}.</div>`; return; }
      const bmi=w/((h/100)**2), whtr=c/h, yes=Object.values(ans).reduce((a,v)=>a+v,0);
      let pts=yes + (whtr>=0.5?2:whtr>=0.47?1:0);
      let cls,tit,txt,res;
      if(bmi>=27.5){ cls="amber"; res="Más que gordiflaco, tu prioridad es perder grasa"; tit="🎯 "+res; txt="Tu IMC está por encima del rango normal. La buena noticia: el entrenamiento de fuerza también es la base para cambiar tu físico. La diferencia es que tu plan pondrá más foco en perder grasa mientras ganas fuerza."; }
      else if(bmi<18.5 && whtr<0.47){ cls="blue"; res="Más que gordiflaco, eres delgado"; tit="🎯 "+res; txt="Tu peso está por debajo del rango normal y tu cintura es baja. Tu objetivo principal es ganar músculo y fuerza: entrenar con progresión y comer lo suficiente para crecer."; }
      else if(pts>=5){ cls="red"; res="Perfil gordiflaco muy probable"; tit="🐻 "+res; txt="Tu peso es normal, pero tu cintura y tus respuestas apuntan a poco músculo y grasa acumulada en el abdomen. Es justo el perfil con el que trabajo: entrenamiento de fuerza progresivo para ganar músculo y perder grasa a la vez, sin dietas extremas."; }
      else if(pts>=3){ cls="amber"; res="Tienes rasgos de gordiflaco"; tit="⚠️ "+res; txt="Hay varias señales: con un buen plan de fuerza notarías cambios rápido. Ahora es el mejor momento para empezar, antes de que se acentúe."; }
      else { cls="green"; res="No pareces gordiflaco"; tit="✅ "+res; txt="Tus medidas y respuestas no encajan con el perfil. Si quieres ganar más músculo o fuerza, un plan bien programado te ayudará a seguir progresando."; }
      out.innerHTML = `<div class="result">
          <div class="r"><div class="k">Índice cintura/altura</div><div class="v">${(Math.round(whtr*100)/100).toLocaleString("es")}<small> ${whtr>=0.5?"alto":"ok"}</small></div></div>
          <div class="r"><div class="k">IMC</div><div class="v">${fmt(bmi)}<small> kg/m²</small></div></div>
          <div class="r main"><div class="k">Puntuación gordiflaco</div><div class="v">${pts}<small> / 7</small></div></div>
        </div>
        <div class="alert ${cls}"><b>${tit}</b>${txt}</div>
        ${testCTA ? testCTA(res) : ""}`;
    };
    b.querySelectorAll(".yn").forEach(g=>g.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{
      ans[g.dataset.k]=+btn.dataset.v;
      g.querySelectorAll("button").forEach(x=>x.className="");
      btn.className = btn.dataset.v==="1"?"on-yes":"on-no"; calc();
    }));
    b.querySelectorAll("input").forEach(i=>i.oninput=calc); calc();
  });
}

/* ---------- Cribados ---------- */
const COMMON_RED = [
  ["trauma","Caída o golpe reciente con deformidad visible o incapacidad para mover la articulación."],
  ["fever","Fiebre, enrojecimiento y calor en la zona, o malestar general."],
  ["night","Dolor nocturno constante que no cambia con ninguna postura ni con reposo."],
  ["weight","Pérdida de peso inexplicada o antecedentes de cáncer."]
];
const SCREEN_SHOULDER = {
  title:"Mini-diagnóstico de hombro",
  red:[...COMMON_RED,
    ["chest","Dolor en hombro/brazo izquierdo acompañado de opresión en el pecho, falta de aire o sudor frío."],
    ["neuro","Hormigueo, pérdida de sensibilidad o debilidad que va a más en el brazo o la mano."]],
  patterns:[
    {q:"Al levantar el brazo hacia el lateral, ¿duele en la parte media del recorrido (aprox. a la altura del hombro) y alivia más arriba o más abajo?",
     name:"Dolor relacionado con el manguito rotador / subacromial",
     what:"Es el patrón más frecuente en quien entrena. Suele relacionarse con la tolerancia a la carga de los tendones del manguito, no con un 'pinzamiento' mecánico.",
     help:"Mantener el entrenamiento modificando rango y carga; trabajo de rotación externa y elevación progresivo; evitar el reposo total."},
    {q:"¿Duele sobre todo en la parte superior del hombro (donde se une la clavícula), al hacer press banca, fondos o cruzar el brazo por delante del pecho?",
     name:"Articulación acromioclavicular",
     what:"Patrón típico en quien hace mucho press banca o fondos con cargas altas.",
     help:"Reducir rango en banca (pausa a 2–3 cm del pecho, agarre algo más cerrado), limitar fondos temporalmente y progresar de nuevo."},
    {q:"¿Notas dolor en la parte delantera del hombro al hacer curl de bíceps, press banca con agarre ancho o al estirar el brazo hacia atrás?",
     name:"Tendón de la porción larga del bíceps",
     what:"Molestia en la cara anterior, frecuente con mucho volumen de empuje horizontal.",
     help:"Ajustar el volumen de empuje, mejorar el control escapular y fortalecer bíceps de forma progresiva."},
    {q:"¿Sientes que el hombro se 'sale' o es inestable con el brazo arriba y hacia atrás (posición de lanzamiento), o ha llegado a luxarse alguna vez?",
     name:"Inestabilidad glenohumeral",
     what:"Sensación de aprensión o subluxación. Requiere valoración si ha habido luxación.",
     help:"Fortalecimiento en posiciones de riesgo de forma gradual. Si ha habido luxación, valoración presencial antes de cargar."},
    {q:"¿Tienes rigidez importante, sin poder rotar el brazo hacia fuera ni siquiera ayudándote con la otra mano, y además dolor por la noche?",
     name:"Posible capsulitis adhesiva (hombro congelado)",
     what:"Pérdida de movilidad activa Y pasiva, más frecuente entre 40–60 años o con diabetes.", refer:true,
     help:"Merece valoración profesional para confirmarlo y pautar el manejo."},
    {q:"¿El dolor se acompaña de dolor de cuello y baja por el brazo por debajo del codo, a veces con hormigueo?",
     name:"Posible origen cervical (dolor referido)",
     what:"El dolor de hombro puede venir del cuello. Si cambia al mover el cuello, apunta en esa dirección.", refer:true,
     help:"Valoración presencial para revisar el cuello y descartar compromiso de raíz nerviosa."}
  ]
};
function toolScreen(S, opts={}){
  const ans={};
  const qRow=(key,text)=>`<div class="q"><p>${text}</p><div class="yn" data-k="${key}"><button data-v="1">Sí</button><button data-v="0">No</button></div></div>`;
  openDialog(S.title, `
    <div class="alert blue" style="margin-top:0"><b>Antes de empezar</b>Esto es una herramienta educativa y orientativa. No es un diagnóstico médico ni sustituye a una valoración presencial con un profesional sanitario.</div>
    <div class="q-group red">1 · Señales de alarma</div>
    ${S.red.map(([k,t])=>qRow("red_"+k,t)).join("")}
    <div class="q-group">2 · ¿Cómo es tu dolor?</div>
    ${S.patterns.map((p,i)=>qRow("p"+i,p.q)).join("")}
    <div style="margin-top:16px"><div style="font-size:14px;font-weight:600">Intensidad del dolor al entrenar (0–10)</div><div class="range-row"><input type="range" min="0" max="10" value="3" id="int"><output id="int-o">3</output></div></div>
    <div id="out"></div>
    <p class="disclaimer">Las orientaciones se basan en patrones clínicos descritos en la literatura de fisioterapia/kinesiología musculoesquelética y en guías de práctica clínica. Ante cualquier duda, consulta con un profesional sanitario.</p>`,
    b=>{
      const calc=()=>{
        const it=+b.querySelector("#int").value; b.querySelector("#int-o").textContent=it;
        const reds=S.red.filter(([k])=>ans["red_"+k]===1);
        const pats=S.patterns.filter((p,i)=>ans["p"+i]===1);
        const answered=Object.keys(ans).length;
        let h="";
        if(reds.length){
          h+=`<div class="alert red"><b>⚠️ Hay señales de alarma</b>Antes de seguir entrenando esa zona, consulta con un médico o profesional sanitario. ${reds.some(([k])=>k==="chest")?"<br><b style='display:inline'>Si tienes dolor en el pecho o falta de aire, llama a emergencias.</b>":""}
            ${reds.filter(([k])=>S.redNote&&S.redNote[k]).map(([k])=>`<br>${S.redNote[k]}`).join("")}</div>`;
        }
        if(pats.length){
          h+=pats.map(p=>`<div class="alert ${p.refer?"amber":"green"}"><b>${p.refer?"🔎":"🧭"} Patrón compatible: ${p.name}</b>${p.what}<ul><li><b style="display:inline">Qué suele ayudar:</b> ${p.help}</li>${p.refer?'<li>Recomendable valoración presencial.</li>':''}</ul></div>`).join("");
        } else if(answered>=S.red.length+2 && !reds.length){
          h+=`<div class="alert blue"><b>Sin un patrón claro</b>Tu dolor no encaja claramente en los patrones más comunes. ${opts.public?"Escríbeme y lo revisamos en detalle.":"Coméntalo con tu coach para revisarlo en detalle."}</div>`;
        }
        if(answered && !reds.length){
          h+= it<=3?`<div class="alert green"><b>Carga</b>Con dolor ≤3/10 normalmente puedes seguir entrenando, vigilando que no empeore al día siguiente.</div>`
            : it<=5?`<div class="alert amber"><b>Carga</b>Dolor moderado: modifica rango, carga o variante del ejercicio que lo provoca${opts.public?".":" y usa el Semáforo del dolor."}</div>`
            : `<div class="alert red"><b>Carga</b>Dolor alto al entrenar: reduce o sustituye los ejercicios que lo provocan${opts.public?".":" y avisa a tu coach."}</div>`;
        }
        b.querySelector("#out").innerHTML = h ? `<div class="q-group">3 · Orientación</div>${h}${opts.cta?opts.cta(pats.map(p=>p.name), reds.length>0):""}` : "";
      };
      b.querySelectorAll(".yn").forEach(g=>g.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{
        ans[g.dataset.k]=+btn.dataset.v;
        g.querySelectorAll("button").forEach(x=>x.className="");
        btn.className = btn.dataset.v==="1"?"on-yes":"on-no"; calc();
      }));
      b.querySelector("#int").oninput=calc;
    });
}

return { COMMON_RED, SCREEN_SHOULDER, toolScreen, shoulder:o=>toolScreen(SCREEN_SHOULDER,o), round, fmt, openDialog, dlg, pctFor, rpeOpts, toolRPE, toolTest, setTestCTA(f){ testCTA=f; } };
})();
