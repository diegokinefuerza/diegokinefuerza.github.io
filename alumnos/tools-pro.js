/* Herramientas exclusivas del área de alumnos. NO se publica en la página pública. */
window.P = (()=>{
const {openDialog, round, fmt, toolScreen, COMMON_RED, SCREEN_SHOULDER} = T;
function tool1RM(){
  openDialog("Estimador de 1RM", `
    <div class="form">
      <div class="field"><label>Carga levantada (kg)</label><input id="w" type="number" inputmode="decimal" value="80" step="0.5"></div>
      <div class="field"><label>Repeticiones (al fallo o casi)</label><input id="r" type="number" value="6" min="1" max="15"></div>
    </div>
    <div class="result" id="out"></div>
    <table class="t" id="tbl"></table>
    <p class="hint">Epley: 1RM = carga × (1 + reps/30). Brzycki: 1RM = carga × 36/(37 − reps). Ambas pierden precisión por encima de ~10 repeticiones; úsalo como referencia, no como verdad absoluta. Repeticiones estimadas según la tabla de Epley.</p>`,
    b=>{
      const calc=()=>{
        const w=+b.querySelector("#w").value, r=+b.querySelector("#r").value;
        if(!(w>0&&r>0&&r<37)){ b.querySelector("#out").innerHTML=""; b.querySelector("#tbl").innerHTML=""; return; }
        const ep = r===1?w:w*(1+r/30), bz = r===1?w:w*36/(37-r), avg=(ep+bz)/2;
        b.querySelector("#out").innerHTML=`
          <div class="r main"><div class="k">1RM estimado (media)</div><div class="v">${fmt(avg)}<small> kg</small></div></div>
          <div class="r"><div class="k">Epley</div><div class="v">${fmt(ep)}<small> kg</small></div></div>
          <div class="r"><div class="k">Brzycki</div><div class="v">${fmt(bz)}<small> kg</small></div></div>
          ${r>10?'<div class="alert amber" style="grid-column:1/-1;margin:0">Con más de 10 repeticiones la estimación es poco fiable.</div>':''}`;
        const rows=[100,95,90,85,80,75,70,65,60,50].map(p=>{
          const reps = Math.max(1, Math.round(30*(100/p-1))) ;
          return `<tr><td>${p}%</td><td style="color:var(--muted)">~${p===100?1:reps} reps</td><td><b>${fmt(round(avg*p/100))}</b> kg</td></tr>`;
        }).join("");
        b.querySelector("#tbl").innerHTML=`<tr><th>% 1RM</th><th>Reps aprox.</th><th>Carga</th></tr>${rows}`;
      };
      b.querySelectorAll("input").forEach(i=>i.oninput=calc); calc();
    });
}

/* ---------- Calentamiento ---------- */
function toolWarm(){
  openDialog("Series de aproximación", `
    <div class="form">
      <div class="field"><label>Carga de trabajo (kg)</label><input id="w" type="number" inputmode="decimal" value="120" step="0.5"></div>
      <div class="field"><label>Reps de trabajo</label><input id="r" type="number" value="5" min="1" max="20"></div>
      <div class="field"><label>Peso de la barra</label><select id="bar"><option value="20">20 kg</option><option value="15">15 kg</option><option value="10">10 kg</option><option value="0">Sin barra / mancuerna</option></select></div>
    </div>
    <table class="t" id="tbl"></table>
    <p class="hint">Rampa progresiva: reps decrecientes a medida que sube la carga para preparar el patrón sin acumular fatiga. Descansa 1–2 min entre aproximaciones y más antes de la primera serie de trabajo.</p>`,
    b=>{
      const calc=()=>{
        const w=+b.querySelector("#w").value, bar=+b.querySelector("#bar").value;
        if(!(w>0)){ b.querySelector("#tbl").innerHTML=""; return; }
        let steps=[[0,10],[.4,5],[.55,4],[.7,3],[.8,2],[.9,1]];
        if(w<60) steps=[[0,10],[.5,5],[.75,3]]; else if(w<100) steps=[[0,10],[.45,5],[.65,3],[.8,2],[.9,1]];
        const seen=new Set(); const rows=[];
        steps.forEach(([p,r],i)=>{
          let load = p===0 ? (bar||round(w*.3)) : Math.max(bar, round(w*p));
          if(load>=w || seen.has(load)) return; seen.add(load);
          rows.push(`<tr><td>${rows.length+1}</td><td>${p===0?(bar?"Barra vacía":"Ligero"):Math.round(p*100)+"%"}</td><td>${r} reps</td><td><b>${fmt(load)}</b> kg</td></tr>`);
        });
        rows.push(`<tr style="background:rgba(245,165,36,.08)"><td>▶</td><td><b style="color:var(--accent)">Trabajo</b></td><td>${b.querySelector("#r").value} reps</td><td><b>${fmt(w)}</b> kg</td></tr>`);
        b.querySelector("#tbl").innerHTML=`<tr><th>#</th><th>Intensidad</th><th>Reps</th><th>Carga</th></tr>${rows.join("")}`;
      };
      b.querySelectorAll("input,select").forEach(i=>i.oninput=calc); calc();
    });
}

/* ---------- Readiness ---------- */
function toolReady(){
  const items=[["sleep","Calidad del sueño","😴 Fatal","Genial 😃"],["energy","Energía","Agotado","A tope"],["stress","Estrés (invertido)","Muy estresado","Tranquilo"],["sore","Agujetas / dolor muscular (invertido)","Muchas","Ninguna"],["mot","Ganas de entrenar","Ninguna","Muchas"]];
  openDialog("Check-in diario", `
    <p style="color:var(--muted);font-size:14px">Puntúa del 1 al 5 cómo llegas hoy.</p>
    ${items.map(([id,l,a,z])=>`<div style="margin-top:16px"><div style="display:flex;justify-content:space-between;font-size:14px;font-weight:600"><span>${l}</span></div>
      <div class="range-row"><span style="font-size:12px;color:var(--dim);width:80px">${a}</span><input type="range" min="1" max="5" value="3" id="${id}"><span style="font-size:12px;color:var(--dim);width:70px;text-align:right">${z}</span><output id="${id}-o">3</output></div></div>`).join("")}
    <div id="out"></div>
    <p class="hint">Los cuestionarios subjetivos de bienestar reflejan la respuesta al entrenamiento igual o mejor que muchas medidas objetivas (Saw et al., 2016). Úsalo junto con el RPE de tus series de calentamiento.</p>`,
    b=>{
      const calc=()=>{
        let s=0; items.forEach(([id])=>{ const v=+b.querySelector("#"+id).value; b.querySelector(`#${id}-o`).textContent=v; s+=v; });
        const pct=Math.round((s-5)/20*100);
        const [cls,tit,txt] = pct>=70?["green","Día para empujar","Entrena según lo planificado. Si el calentamiento se siente ligero, puedes subir el RPE objetivo 0,5 o añadir una serie."]
          : pct>=40?["amber","Día normal","Sigue el plan pero respeta el RPE objetivo: si una carga se siente más dura de lo esperado, ajusta el peso, no el esfuerzo."]
          :["red","Día de mantener","Baja el RPE objetivo 1 punto o reduce 1–2 series por ejercicio. Prioriza técnica. Si se repite varios días, avisa a tu coach: puede tocar descarga."];
        b.querySelector("#out").innerHTML=`<div class="result"><div class="r main"><div class="k">Puntuación de hoy</div><div class="v">${pct}<small> / 100</small></div><div class="bar"><i style="width:${pct}%"></i></div></div></div><div class="alert ${cls}"><b>${tit}</b>${txt}</div>`;
      };
      b.querySelectorAll("input").forEach(i=>i.oninput=calc); calc();
    });
}

/* ---------- Semáforo del dolor ---------- */
function toolPainMonitor(){
  openDialog("Semáforo del dolor", `
    <p style="color:var(--muted);font-size:14px">Basado en el modelo de monitorización del dolor (Silbernagel et al., 2007), usado en tendinopatías y dolor musculoesquelético para entrenar sin empeorar.</p>
    <div style="margin-top:18px"><div style="font-size:14px;font-weight:600">Dolor DURANTE el ejercicio (0–10)</div><div class="range-row"><input type="range" min="0" max="10" value="2" id="d"><output id="d-o">2</output></div></div>
    <div style="margin-top:14px"><div style="font-size:14px;font-weight:600">Dolor a la MAÑANA SIGUIENTE comparado con lo habitual</div>
      <div class="field" style="margin-top:6px"><select id="n"><option value="0">Igual o mejor que antes de entrenar</option><option value="1">Algo peor, pero vuelve a lo normal en &lt;24 h</option><option value="2">Peor y dura más de 24 h</option></select></div></div>
    <div id="out"></div>`,
    b=>{
      const calc=()=>{
        const d=+b.querySelector("#d").value, n=+b.querySelector("#n").value; b.querySelector("#d-o").textContent=d;
        let cls,tit,txt;
        if(d<=2&&n===0){cls="green";tit="🟢 Verde: adelante";txt="Molestia aceptable. Puedes mantener o progresar la carga de forma gradual.";}
        else if(d<=5&&n<=1){cls="amber";tit="🟡 Amarillo: mantener";txt="Dolor tolerable si no empeora al día siguiente. Mantén la carga actual, no progreses esta semana y vigila la respuesta.";}
        else {cls="red";tit="🔴 Rojo: ajustar";txt="Reduce carga, rango o volumen del ejercicio que provoca dolor (o cámbialo por una variante que se tolere). No significa parar todo. Si en 1–2 semanas no mejora, coméntalo con tu coach.";}
        b.querySelector("#out").innerHTML=`<div class="alert ${cls}"><b>${tit}</b>${txt}</div>`;
      };
      b.querySelectorAll("input,select").forEach(i=>i.oninput=calc); calc();
    });
}

/* ---------- Cribados (lo común y el de hombro están en ../tools-base.js) ---------- */
const SCREEN_ELBOW = {
  title:"Mini-diagnóstico de codo",
  red:[...COMMON_RED,
    ["pop","Notaste un 'chasquido' en la parte delantera del codo al bajar un peso (p. ej. curl, peso muerto con agarre mixto), con moratón o bulto en el bíceps."]],
  redNote:{pop:"Puede tratarse de una rotura del tendón distal del bíceps. Necesita valoración médica en los primeros días, porque el tratamiento puede depender del tiempo."},
  patterns:[
    {q:"¿Duele la cara EXTERNA del codo al agarrar fuerte, al extender la muñeca o al levantar algo con la palma hacia abajo?",
     name:"Epicondilalgia lateral ('codo de tenista')",
     what:"Tendinopatía de los extensores de la muñeca. Muy común con mucho trabajo de agarre o remo prono.",
     help:"Isométricos de extensión de muñeca para calmar el dolor, luego excéntricos/isotónicos progresivos; usar agarre neutro temporalmente."},
    {q:"¿Duele la cara INTERNA del codo al flexionar la muñeca, en dominadas, curls o press con agarre supino?",
     name:"Epicondilalgia medial ('codo de golfista')",
     what:"Tendinopatía de los flexores/pronadores. Frecuente con volumen alto de dominadas y curl.",
     help:"Reducir volumen de tracción supina, cambiar a agarre neutro y cargar flexores de muñeca progresivamente."},
    {q:"¿Tienes hormigueo o adormecimiento en el dedo meñique y anular, sobre todo con el codo muy doblado o apoyado?",
     name:"Irritación del nervio cubital",
     what:"El nervio pasa por la cara interna del codo y se irrita con flexión mantenida o presión.", refer:true,
     help:"Evitar apoyar el codo y dormir con el codo muy doblado. Si hay debilidad en la mano o no mejora, valoración presencial."},
    {q:"¿Duele la parte TRASERA del codo al extenderlo del todo, en fondos, press francés o al bloquear en press?",
     name:"Dolor posterior / tendón del tríceps",
     what:"Sobrecarga del tríceps o del compartimento posterior, frecuente con mucho trabajo de extensión.",
     help:"Reducir variantes con el codo muy flexionado (press francés, fondos profundos) y progresar de nuevo."},
    {q:"¿Duele la parte DELANTERA del codo al hacer curl o al girar la muñeca con la palma hacia arriba contra resistencia, sin traumatismo?",
     name:"Tendinopatía distal del bíceps",
     what:"Sobrecarga del tendón distal sin rotura. Típica con mucho volumen de tracción y curl.",
     help:"Ajustar volumen de curl/dominadas supinas y progresar con carga controlada."}
  ]
};


const SCREEN_LUMBAR = {
  title:"Mini-diagnóstico lumbar",
  red:[...COMMON_RED,
    ["cauda","Pérdida de control al orinar o defecar, o adormecimiento en la zona genital o entre las piernas (zona de 'silla de montar')."],
    ["weak","Debilidad que va a más en una o ambas piernas (se te cae el pie, tropiezas)."]],
  redNote:{cauda:"Esto puede indicar compresión de las raíces nerviosas (síndrome de cauda equina). Acude a urgencias hoy mismo."},
  patterns:[
    {q:"¿El dolor está en la zona baja de la espalda, cambia según la postura o el movimiento, y mejora cuando te mueves o calientas?",
     name:"Dolor lumbar inespecífico (mecánico)",
     what:"Es lo más frecuente (más del 90 % de los casos). No suele indicar una lesión grave y la mayoría mejora en pocas semanas.",
     help:"Mantenerte activo, seguir entrenando con ajustes de carga y rango, y progresar de forma gradual. El reposo en cama empeora la recuperación."},
    {q:"¿El dolor baja por la pierna POR DEBAJO de la rodilla, a veces con hormigueo o adormecimiento?",
     name:"Dolor irradiado (posible origen radicular / ciática)",
     what:"Sugiere irritación de una raíz nerviosa. Muchos casos mejoran solos en semanas, pero conviene vigilar fuerza y sensibilidad.", refer:true,
     help:"Movimiento suave y ejercicios que no aumenten el dolor de la pierna. Valoración presencial si no mejora en 4–6 semanas o si aparece debilidad."},
    {q:"¿Duele más al arquear la espalda: al bloquear el peso muerto, en press militar de pie o al estar mucho tiempo de pie?",
     name:"Sensibilidad a la extensión",
     what:"La zona tolera peor las posiciones de extensión mantenida.",
     help:"Controlar la posición de costillas y pelvis, bloquear sin hiperextender, press sentado con respaldo temporalmente y progresar de nuevo."},
    {q:"¿Duele más al estar sentado mucho tiempo o al inclinarte hacia delante (atarte los zapatos, peso muerto rumano)?",
     name:"Sensibilidad a la flexión",
     what:"La zona tolera peor la flexión mantenida o cargada.",
     help:"Pausas activas al estar sentado, reducir temporalmente rango en bisagras y volver a cargar progresivamente."},
    {q:"¿Tienes rigidez por la mañana de más de 30 minutos que mejora con el ejercicio, empezó de forma gradual antes de los 45 años y dura más de 3 meses?",
     name:"Posible dolor lumbar inflamatorio",
     what:"Este patrón puede deberse a una espondiloartritis, que se trata de forma distinta.", refer:true,
     help:"Consulta con un médico (reumatología) para valorarlo. El ejercicio sigue siendo parte importante del tratamiento."}
  ]
};
const SCREEN_KNEE = {
  title:"Mini-diagnóstico de rodilla",
  red:[...COMMON_RED.filter(([k])=>k!=="trauma"),
    ["ottawa","Tras un golpe o caída no puedes apoyar el peso y dar 4 pasos, o duele mucho al tocar la rótula o la parte alta del peroné."],
    ["acl","Tras un giro o mal apoyo notaste un 'pop', la rodilla se hinchó en pocas horas y desde entonces 'se va' o falla."],
    ["lock","La rodilla se bloquea de verdad: no puedes estirarla del todo hasta que haces un movimiento para 'desbloquearla'."]],
  redNote:{ottawa:"Puede necesitar una radiografía (reglas de Ottawa). Consulta pronto.",acl:"Puede tratarse de una lesión de ligamento cruzado. Necesita valoración profesional antes de volver a entrenar piernas con carga."},
  patterns:[
    {q:"¿Duele alrededor o detrás de la rótula al bajar escaleras, al estar sentado mucho tiempo con las rodillas dobladas o en sentadilla profunda?",
     name:"Dolor patelofemoral",
     what:"La causa más frecuente de dolor anterior de rodilla en personas activas. Se relaciona con la carga que tolera la articulación.",
     help:"Ajustar profundidad y volumen de sentadilla temporalmente y fortalecer cuádriceps y cadera de forma progresiva. Suele responder muy bien al ejercicio."},
    {q:"¿El dolor es puntual justo debajo de la rótula, sobre todo al saltar, al empezar a entrenar o en sentadilla con carga?",
     name:"Tendinopatía rotuliana",
     what:"Sobrecarga del tendón rotuliano. Duele al principio, puede calentarse y volver a doler después.",
     help:"Isométricos de cuádriceps para calmar el dolor y progresión a ejercicios pesados y lentos. Reducir saltos temporalmente."},
    {q:"¿Duele en la línea interna o externa de la rodilla al girar o agacharte, con chasquidos y algo de hinchazón al día siguiente?",
     name:"Posible lesión de menisco",
     what:"Muchas lesiones de menisco mejoran con ejercicio, pero conviene confirmarlo.", refer:true,
     help:"Evitar temporalmente giros con carga y sentadilla muy profunda. Valoración presencial para orientar el tratamiento."},
    {q:"¿Duele la parte externa de la rodilla después de correr o pedalear un rato, y mejora al parar?",
     name:"Síndrome de la banda iliotibial",
     what:"Frecuente en corredores y ciclistas, relacionado con el volumen de carrera.",
     help:"Reducir temporalmente el volumen de carrera, fortalecer cadera y glúteo y volver de forma gradual."}
  ]
};

/* ---------- Volumen semanal ---------- */
const VOL_GROUPS = ["Pecho","Espalda","Hombros","Bíceps","Tríceps","Cuádriceps","Isquios","Glúteos","Pantorrillas","Abdomen"];
const VOL_DEF = [10,12,8,6,6,10,6,6,4,4];
function toolVolume(){
  openDialog("Volumen semanal", `
    <p style="color:var(--muted);font-size:14px">Escribe cuántas series efectivas (cerca del fallo, RIR 0–4) haces por semana para cada grupo. Cuenta 1 serie por músculo principal y ½ para los que ayudan (p. ej. ½ de tríceps en press banca).</p>
    <div style="margin-top:12px">${VOL_GROUPS.map((g,i)=>`<div class="vol-row"><span>${g}</span><input type="number" min="0" max="40" step="0.5" value="${VOL_DEF[i]}" data-i="${i}" aria-label="Series de ${g}"><div class="vol-bar"><b></b><i></i></div><span class="vol-tag"></span></div>`).join("")}</div>
    <div id="v-out"></div>
    <p class="hint">Zona marcada: 10–20 series por músculo y semana, el rango con mejores resultados para ganar músculo en la mayoría de personas (Schoenfeld et al., 2017; Pelland et al., 2024). Menos de 10 funciona, pero suele ir más lento; más de 20 puede servir a avanzados si se recuperan bien.</p>`,
  b=>{
    const calc=()=>{
      let low=[],high=[];
      b.querySelectorAll(".vol-row").forEach((r,i)=>{
        const v=+r.querySelector("input").value||0, pct=Math.min(100,v/30*100);
        const [col,txt]= v<10?["var(--warn)","Bajo"]: v<=20?["var(--ok)","Óptimo"]:["var(--info)","Alto"];
        r.querySelector(".vol-bar i").style.cssText=`width:${pct}%;background:${col}`;
        const t=r.querySelector(".vol-tag"); t.textContent=txt; t.style.color=col;
        if(v<10) low.push(VOL_GROUPS[i]); else if(v>20) high.push(VOL_GROUPS[i]);
      });
      b.querySelector("#v-out").innerHTML =
        (low.length?`<div class="alert amber"><b>Por debajo de 10 series</b>${low.join(", ")}. Si es un grupo prioritario para ti, súbelo 2–4 series por semana y observa cómo te recuperas.</div>`:"")+
        (high.length?`<div class="alert blue"><b>Por encima de 20 series</b>${high.join(", ")}. Si notas fatiga acumulada o te estancas, prueba a bajar el volumen y subir la calidad de cada serie.</div>`:"")+
        (!low.length&&!high.length?`<div class="alert green"><b>Volumen bien repartido</b>Todos tus grupos están en la zona de 10–20 series.</div>`:"");
    };
    b.querySelectorAll("input").forEach(i=>i.oninput=calc); calc();
  });
}

/* ---------- Test de movilidad ---------- */
const MOB = [
  {k:"ankle", t:"Tobillo · test rodilla a la pared", how:"De pie frente a la pared, pie descalzo. Lleva la rodilla a tocar la pared sin levantar el talón y aleja el pie todo lo que puedas. Mide la distancia del dedo gordo a la pared (cm) en cada pie.", input:true},
  {k:"squat", t:"Sentadilla profunda sin peso", how:"Pies a la anchura de hombros, brazos al frente. Baja lo más que puedas.", opts:[["ok","Bajo completo con talones en el suelo"],["heel","Se me levantan los talones"],["no","No llego por debajo de paralelo"]]},
  {k:"shoulder", t:"Hombro · elevación contra la pared", how:"Espalda, glúteos y cabeza contra la pared, rodillas algo flexionadas. Sube los brazos estirados hasta arriba.", opts:[["ok","Toco la pared con los brazos sin arquear la espalda"],["arch","Llego, pero arqueando la espalda"],["no","No llego a tocar la pared"]]},
  {k:"hinge", t:"Cadera · tocar la punta de los pies", how:"De pie, piernas estiradas. Inclínate hacia delante sin forzar.", opts:[["ok","Toco el suelo o la punta de los pies"],["shin","Llego a la mitad de la espinilla"],["no","Me quedo en las rodillas"]]}
];
function toolMobility(){
  const ans={};
  openDialog("Test de movilidad", `
    <p style="color:var(--muted);font-size:14px">4 pruebas rápidas para saber si tu movilidad limita tu técnica en los básicos. Haz cada una tras un calentamiento breve.</p>
    ${MOB.map(m=>`<div class="q-group">${m.t}</div><p class="hint" style="margin-top:4px">${m.how}</p>
      ${m.input?`<div class="form" style="margin-top:8px"><div class="field"><label for="m-l">Pie izquierdo (cm)</label><input id="m-l" type="number" inputmode="decimal" value="10"></div><div class="field"><label for="m-r">Pie derecho (cm)</label><input id="m-r" type="number" inputmode="decimal" value="10"></div></div>`
      :`<div class="choice" data-k="${m.k}">${m.opts.map(([v,l])=>`<button data-v="${v}">${l}</button>`).join("")}</div>`}`).join("")}
    <div id="m-out"></div>
    <p class="hint">Referencias orientativas: rodilla a la pared de unos 10 cm o más se considera buena dorsiflexión, y una diferencia de más de 2 cm entre lados merece atención (Bennell et al., 1998). No hace falta una movilidad "perfecta" para entrenar fuerza: solo la suficiente para hacer bien tus ejercicios.</p>`,
  b=>{
    const calc=()=>{
      const l=+b.querySelector("#m-l").value, r=+b.querySelector("#m-r").value, out=[];
      if(Math.min(l,r)<10) out.push(["amber","Tobillo limitado",`El lado más corto llega a ${Math.min(l,r)} cm. En sentadilla puede costarte bajar con el torso erguido. Mientras lo trabajas, usa calzado con algo de tacón o un disco bajo los talones, y añade movilidad de tobillo con rodilla a la pared 2–3 series al día.`]);
      if(Math.abs(l-r)>2) out.push(["amber","Asimetría entre tobillos",`Hay ${Math.abs(l-r)} cm de diferencia. Si has tenido esguinces en el lado más corto, prioriza ese tobillo.`]);
      const s=ans.squat, sh=ans.shoulder, h=ans.hinge;
      if(s==="heel") out.push(["amber","Sentadilla: talones arriba","Suele indicar falta de dorsiflexión de tobillo. Prueba con talones elevados y trabaja el tobillo."]);
      if(s==="no") out.push(["amber","Sentadilla limitada","Puede deberse a tobillo, cadera o control. Trabaja la sentadilla goblet con pausa abajo, sujetándote a algo si hace falta."]);
      if(sh==="arch") out.push(["amber","Hombro: compensas con la espalda","En press militar tenderás a arquear la zona lumbar. Trabaja movilidad torácica y de dorsal, y aprieta glúteos y abdomen al presionar."]);
      if(sh==="no") out.push(["amber","Hombro: elevación limitada","El press militar completo puede costarte o molestarte. Usa press con banco inclinado o landmine mientras mejoras la movilidad. Si duele, usa el mini-diagnóstico de hombro."]);
      if(h==="no") out.push(["amber","Cadera/isquios: bisagra limitada","En peso muerto rumano trabaja en el rango que controles sin redondear la espalda; el propio ejercicio, bien hecho, mejora este rango."]);
      const done = Object.keys(ans).length===3;
      b.querySelector("#m-out").innerHTML = !done ? "" : out.length
        ? `<div class="q-group">Resultado</div>`+out.map(([c,t,x])=>`<div class="alert ${c}"><b>${t}</b>${x}</div>`).join("")
        : `<div class="alert green"><b>Buena movilidad para los básicos</b>Nada en estas pruebas limita tu sentadilla, press militar o bisagra de cadera.</div>`;
    };
    b.querySelectorAll(".choice").forEach(g=>g.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{
      ans[g.dataset.k]=btn.dataset.v; g.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===btn)); calc();
    }));
    b.querySelectorAll("input").forEach(i=>i.oninput=calc); calc();
  });
}

return { tool1RM, toolWarm, toolReady, toolPainMonitor, toolVolume, toolMobility,
  shoulder:()=>toolScreen(SCREEN_SHOULDER), elbow:()=>toolScreen(SCREEN_ELBOW),
  lumbar:()=>toolScreen(SCREEN_LUMBAR), knee:()=>toolScreen(SCREEN_KNEE) };
})();
