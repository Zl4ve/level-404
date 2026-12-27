"use strict";
const app=document.getElementById("app"), dlg=document.getElementById("dialog"), dialogBody=document.getElementById("dialog-body");
const KEY="quest404-v1";
const initial=()=>({progress:{},final:0,unlocked:false,done:false,protocol:{},started:null,paused:{}});
function load(){try{return {...initial(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return initial()}}
let state=load(),view={name:state.started||state.unlocked||state.done?"home":"intro"},answers={},feedback=null,result=false,openConfirmed=false,hintOpen=false,pauseStart=0,timer=null;
const ART={roles:{echo:"assets/echo-card.webp",rhythm:"assets/rhythm-card.webp",focus:"assets/focus-card.webp",mirror:"assets/mirror-card.webp"},rooms:{echo:"assets/echo-room.webp",rhythm:"assets/rhythm-room.webp",focus:"assets/focus-room.webp",mirror:"assets/mirror-room.webp"},keys:{echo:"assets/echo-key.webp",rhythm:"assets/rhythm-key.webp",focus:"assets/focus-key.webp",mirror:"assets/mirror-key.webp"}};
const esc=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const role=id=>ROLES.find(r=>r.id===id);
const progress=id=>Math.min(3,Number(state.progress[id]||0));
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}};
const accent=r=>`style="--accent:${r.color}"`;
const img=(url,cls,alt="")=>url?`<img class="${cls}" src="${esc(url)}" alt="${esc(alt)}">`:"";
const zeroPortrait=(mood="notice")=>`<span class="zero-portrait zero-${mood}" aria-hidden="true"></span>`;
const zero=(t,mood="notice")=>`<div class="zero">${zeroPortrait(mood)}<div class="zero-copy"><span class="name">НОЛЬ / СИСТЕМА</span><p>${t}</p></div></div>`;
const ghost=(action,label,more="")=>`<button class="ghost" data-action="${action}" ${more}>${label}</button>`;
const primary=(action,label,more="")=>`<button class="primary" data-action="${action}" ${more}>${label}</button>`;
function go(name,extra={}){
  if(timer){clearInterval(timer);timer=null}
  view={name,...extra};answers={};feedback=null;result=false;openConfirmed=false;hintOpen=false;render();window.scrollTo({top:0,behavior:"instant"});app.focus({preventScroll:true})
}
function updateTop(){const restored=view.name==="final" ? view.step===FINAL.length-1 && !!sceneData().solved : state.done&&view.name!=="intro"&&view.name!=="briefing";document.getElementById("clock").textContent=restored?"00:00":"23:59";document.getElementById("system-status").textContent=tr(restored?"ЦИКЛ ВОССТАНОВЛЕН":"ЦИКЛ АКТИВЕН")}
function backline(label,where="home"){return `<div class="backline">${ghost(where,label)}<span class="mini muted">Данные прохождения сохраняются на этом устройстве</span></div>`}
function render(){app.dataset.view=view.name;updateTop();if(view.name==="intro")intro();if(view.name==="home")home();if(view.name==="task")task();if(view.name==="key")keyScreen();if(view.name==="unlock")unlock();if(view.name==="briefing")briefing();if(view.name==="final")finalTask();if(view.name==="pause")pause();if(view.name==="protocol")protocol();if(view.name==="end")endScreen()}
function sourceCards(r,lead){
  // The station opens its most relevant source first. All other cards stay available.
  const ids=lead?[lead,...r.sources.filter(id=>id!==lead)]:r.sources;
  return ids.map(id=>{
    const s=SOURCES[id];
    return `<details class="source-card" ${id===lead?"open":""}>
      <summary>${esc(s.title)}</summary><p>${esc(s.text)}</p>
      <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Открыть источник</a>
    </details>`;
  }).join("");
}
function route(id){if(!state.started)state.started=Date.now();store();if(progress(id)===3)go("key",{id});else if(progress(id)===2&&!state.paused[id])go("pause",{id});else go("task",{id,step:progress(id)})}
function currentTask(){return role(view.id).tasks[view.step]}
function setAnswer(k,val){answers[k]=val;feedback=null;result=false;openConfirmed=false;updateFeedback()}
function selected(k,i,kind){return kind==="multi"?(answers[k]||[]).includes(i):answers[k]===i}
function checked(b,k){if(b.kind==="open")return String(answers[k]||"").trim().length>0;if(b.kind==="number")return answers[k]!==undefined&&String(answers[k]).trim()!==""&&Number(answers[k])===b.answer;if(b.kind==="multi")return (answers[k]||[]).slice().sort().join(",")===b.answer.slice().sort().join(",");if(b.kind==="single")return answers[k]===b.answer;if(b.kind==="sort"||b.kind==="match")return b.answer.every((v,i)=>answers[k+"-"+i]===v);return false}
function complete(b,k){if(b.kind==="open"||b.kind==="number")return answers[k]!==undefined&&String(answers[k]).trim()!=="";if(b.kind==="multi")return (answers[k]||[]).length>0;if(b.kind==="single")return answers[k]!==undefined;return b.items.every((_,i)=>answers[k+"-"+i]!==undefined)}
function record(t){return t.record?`<div class="record">${t.record.map(([l,v])=>`<div><span class="mini muted">${esc(l)}</span><strong>${esc(v)}</strong></div>`).join("")}</div>`:""}
function block(b,k){const title=b.label?`<h3>${esc(b.label)}</h3>`:"";let body="";
 if(b.kind==="single"||b.kind==="multi"){body=`<div class="choices" role="group" aria-label="${esc(b.label||"Варианты ответа")}">${b.options.map((o,i)=>`<button type="button" class="choice ${selected(k,i,b.kind)?"selected":""}" data-action="choice" data-kind="${b.kind}" data-k="${k}" data-i="${i}" aria-pressed="${selected(k,i,b.kind)}"><span class="choice-marker" aria-hidden="true">${String.fromCharCode(65+i)}</span>${esc(o)}</button>`).join("")}</div>`}
 if(b.kind==="sort")body=classification(b,k);
 if(b.kind==="match"){body=b.items.map((it,j)=>`<div class="sort-row"><span id="label-${k}-${j}">${esc(it)}</span><select data-k="${k}-${j}" data-input="match" aria-labelledby="label-${k}-${j}"><option value="">Выбери последствие</option>${b.options.map((o,i)=>`<option value="${i}" ${answers[k+"-"+j]===i?"selected":""}>${esc(o)}</option>`).join("")}</select></div>`).join("")}
 if(b.kind==="number"){body=`<div class="field"><input type="number" min="0" step="1" inputmode="numeric" data-k="${k}" data-input="number" value="${esc(answers[k]??"")}" aria-label="${esc(b.label)}" placeholder="Введи число"></div>`}
 if(b.kind==="open"){body=`<div class="field"><textarea data-k="${k}" data-input="open" aria-label="${esc(b.label)}" placeholder="${esc(b.placeholder||"Введи ответ")}">${esc(answers[k]??"")}</textarea></div>`}
 return `<section class="question-block">${title}${body}</section>`
}
function classification(b,k){
  return `<div class="classification">
    <div class="category-row">
      <span class="mini muted">Отметь ответ в строке или перетащи карточку в нужный столбец.</span>
      ${b.labels.map((label,i)=>`<span class="dropzone" id="category-${k}-${i}" data-drop-k="${k}" data-drop-i="${i}">${esc(label)}</span>`).join("")}
    </div>
    ${b.items.map((item,j)=>`<div class="sort-row">
      <span id="item-${k}-${j}" draggable="true" data-drag-k="${k}-${j}">${esc(item)}</span>
      ${b.labels.map((_,i)=>`<button type="button" class="classify-btn" data-action="choice"
        data-kind="sort" data-k="${k}-${j}" data-i="${i}" data-drop-k="${k}" data-drop-i="${i}" aria-pressed="${answers[k+"-"+j]===i}"
        aria-labelledby="item-${k}-${j} category-${k}-${i}"></button>`).join("")}
    </div>`).join("")}
  </div>`;
}

function taskContent(t){
  return `<p class="question">${esc(t.intro)}</p>${record(t)}
    <div id="blocks" class="${t.record?"paired-inputs":""}">${t.blocks.map(block).join("")}</div>
    <div id="hint-box"></div>
    <div id="feedback" aria-live="polite"></div>
    <div class="actions">
      <button data-action="hint" class="ghost" aria-expanded="false" aria-controls="hint-box">Подсказка НОЛЯ</button>
      <button data-action="check" class="primary" id="check-btn">Проверить ответ</button>
    </div>`;
}

function dossierHeading(r,t){
  return `<header class="dossier-heading">
    <div class="task-portrait portrait-${r.id}" aria-hidden="true">${r.id==="echo"?"":img(ART.roles[r.id],"task-character")}</div>
    <div class="station-title" style="--room:url('${ART.rooms[r.id]}')">
      <div class="eyebrow"><span>Станция ${view.step+1} из 3</span>
        <span class="station-progress" aria-hidden="true">${r.tasks.map((_,i)=>`<i class="${i<=view.step?"lit":""}"></i>`).join("")}</span>
      </div>
      <h1>${esc(t.title)}</h1>
    </div>
  </header>`;
}

function task(){
  const r=role(view.id),t=currentTask();
  app.innerHTML=`<div class="station-shell" data-room="${r.id}" ${accent(r)}>
    <div class="station-tools">
      ${ghost("home","На карту")}
      <div class="station-room">${icon(r.id)}<span>${esc(r.room)}</span></div>
    </div>
    <section class="panel dossier-panel">
      ${dossierHeading(r,t)}
      <button type="button" class="sources-btn" data-action="sources" aria-haspopup="dialog">
        ${icon("book")}<span>${view.sourcesOpened?"Карточки источников":"Сначала изучи карточки источников"}</span><b>${r.sources.length}</b>${icon("arrow")}
      </button>
      ${taskContent(t)}
    </section>
  </div>`;
  updateFeedback();
}

function showSources(){
  const r=role(view.id),t=currentTask();
  view.sourcesOpened=true;
  app.querySelector(".sources-btn span").textContent=tr("Карточки источников");
  dialogBody.innerHTML=`<section class="station-sources" ${accent(r)}>
    <div class="eyebrow">${esc(r.role)} · ${esc(r.alias)}</div>
    <h2 id="sources-title">Карточки источников</h2>
    <p class="reading-focus">${esc(t.reading)}</p>
    ${sourceCards(r,t.source)}
  </section>`;
  dlg.setAttribute("aria-labelledby","sources-title");
  dlg.addEventListener("close",()=>dlg.removeAttribute("aria-labelledby"),{once:true});
  dlg.showModal();
  dialogBody.scrollTop=0;
}

function refreshBlocks(){const node=document.getElementById("blocks");if(node)node.innerHTML=currentTask().blocks.map((b,k)=>block(b,k)).join("");updateFeedback()}
// Point to the first unresolved clue. A new answer clears feedback but not the other choices.
function consequence(task,k) {
  const b=task.blocks[k];
  let which=answers[k], row;
  if (b.kind==="sort" || b.kind==="match") {
    row=b.answer.findIndex((expected,i)=>answers[k+"-"+i]!==expected);
    which=row;
  } else if (b.kind==="multi") {
    which=answers[k].find(i=>!b.answer.includes(i));
  }
  return {
    message:b.effects?.[which] || b.effect || task.hint,
    heading:b.speaker || "Проверьте улику",
    clue:b.speaker ? task.hint : "",
    retry:"Измени ответ и попробуй снова.",
    block:k, row
  };
}

function feedbackMarkup(task) {
  if (!feedback) return "";
  const open=task.blocks.filter(b=>b.kind==="open");
  const mood=result?"success":feedback.warn?"notice":"error";
  const sample=result && open.length ? open.map(b=>
    `<p class="sample"><strong>Пример для сверки:</strong> ${esc(b.model)}</p>`).join("") : "";
  const explanation=feedback.heading ? `<div class="outcome-title">${esc(feedback.heading)}</div>
      <div class="outcome-story">${esc(feedback.message)}</div>
      <div class="outcome-advice"><strong>НОЛЬ:</strong>
      ${feedback.clue?`<span>${esc(feedback.clue)}</span>`:""} <span>${esc(feedback.retry)}</span></div>` :
    esc(feedback.message);
  return `<div class="feedback reaction ${result?"good":feedback.warn?"warn":"outcome"}">
      <div class="reaction-copy">${explanation}${sample}</div>${zeroPortrait(mood)}
    </div>${result && open.length ? `<label class="notice confirm-answer">
      <input type="checkbox" id="confirm-open" ${openConfirmed?"checked":""}> Я сравнил(а) свой ответ с примером и обсудил(а) его.</label>` : ""}`;
}

function updateFeedback(){
  const f=document.getElementById("feedback"),button=document.getElementById("check-btn"),hint=document.getElementById("hint-box");
  if(!f||!button)return;
  const t=currentTask();
  f.innerHTML=feedbackMarkup(t);
  app.querySelector(".review-clue")?.classList.remove("review-clue");
  if(feedback?.block!==undefined){
    const block=app.querySelectorAll(".question-block")[feedback.block];
    const target=feedback.row===undefined ? block : block.querySelectorAll(".sort-row")[feedback.row];
    target.classList.add("review-clue");
  }
  button.textContent=result?(view.step===2?"Получить ключ":"Продолжить"):"Проверить ответ";
  button.dataset.action=result?"next":"check";
  button.disabled=result&&t.blocks.some(b=>b.kind==="open")&&!openConfirmed;
  if(hint)hint.innerHTML=hintOpen?zero(esc(t.hint),"thinking"):"";
  const hintButton=app.querySelector('[data-action="hint"]');
  hintButton.hidden=result;
  hintButton.setAttribute("aria-expanded",String(hintOpen));
}
function check(){
  const t=currentTask();
  result=false;
  openConfirmed=false;
  hintOpen=false;
  const wrong=t.blocks.findIndex((b,i)=>!checked(b,i));
  if(wrong===-1){
    result=true;
    feedback={message:t.success};
  }else if(!complete(t.blocks[wrong],wrong)){
    feedback={message:"Заполни все ответы, затем попробуй проверить ещё раз.",warn:true};
  }else{
    feedback=consequence(t,wrong);
  }
  updateFeedback();
  const behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";
  document.getElementById("feedback").scrollIntoView({block:"nearest",behavior});
}
function next(){if(view.name!=="task"||!result)return;const t=currentTask();if(t.blocks.some(b=>b.kind==="open")&&!openConfirmed)return;const id=view.id;state.progress[id]=Math.max(progress(id),view.step+1);store();if(view.step===2)go("key",{id});else if(view.step===1&&!state.paused[id])go("pause",{id});else go("task",{id,step:view.step+1})}
function pause(){const r=role(view.id);pauseStart=Date.now();app.innerHTML=`${backline("На карту")}<div class="center" ${accent(r)}><section class="panel"><div class="eyebrow">Системное охлаждение</div><h2>Время на перезагрузку</h2><p class="muted">Отведите взгляд от экрана. Встаньте, немного подвигайтесь и посмотрите вдаль. Через две минуты вы сможете продолжить.</p><div id="pause-clock" class="pause-clock">02:00</div>${primary("resume","Продолжить",'id="resume" disabled')}<div style="margin-top:14px">${ghost("resume","Пропустить по указанию учителя")}</div></section></div>`;timer=setInterval(()=>{const s=Math.max(0,120-Math.floor((Date.now()-pauseStart)/1000)),el=document.getElementById("pause-clock");if(el)el.textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");if(s===0){const btn=document.getElementById("resume");if(btn)btn.disabled=false;clearInterval(timer);timer=null}},250)}
function relic(r){return `<div class="relic-art relic-${r.id}" style="background-image:url('${ART.keys[r.id]}')" aria-hidden="true"></div>`}
function keyScreen(){const r=role(view.id);app.innerHTML=`${backline("На карту")}<div class="center" ${accent(r)}><section class="panel key-dossier"><div class="eyebrow">Модуль восстановлен · 3/3</div><h2>Ключ ${r.name} получен</h2><div class="key-display">${relic(r)}<div class="key-details"><div class="key-code">${r.code}</div><p>Передай команде код и выводы.</p><div class="actions" style="justify-content:center">${primary("copy-key","Скопировать код")}</div><div id="copy-status" aria-live="polite" class="mini muted" style="margin:10px"></div></div></div><h3>Твоя карточка выводов</h3><ul class="rules-list">${r.rules.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>${r.id==="mirror"?'<div class="notice">Оба правила защищают подростков. Одно касается телефона на уроке у Саши, другое — доступа Линь к онлайн-играм.</div>':""}${primary("unlock","В командный терминал")}</section></div>`}
function unlock(){if(state.done){go("protocol");return}if(state.unlocked){go(state.final||state.scene?"final":"briefing",{step:Math.min(state.final,FINAL.length-1)});return}app.innerHTML=`${backline("На карту")}<div class="center"><section class="panel relic-terminal"><div class="eyebrow">Командный терминал</div><h2>Объедините ключи доступа</h2><p class="muted">Введите четыре кода, полученные операторами. Они могут проходить маршруты на разных устройствах.</p><form id="key-form"><div class="key-grid">${ROLES.map(r=>`<div class="key-field relic-field" ${accent(r)}>${relic(r)}<div class="field"><label for="key-${r.id}">${r.name}</label><input id="key-${r.id}" name="${r.id}" autocomplete="off" placeholder="X0-00" maxlength="12" value="${progress(r.id)===3?r.code:""}" required></div><p>${r.room}</p></div>`).join("")}</div><p id="key-feedback" aria-live="polite" class="mini"></p><button class="primary" type="submit">Объединить ключи</button></form></section></div>`}
function endScreen(){app.innerHTML=`<div class="center"><section class="panel"><div class="eyebrow success-line">Симуляция восстановлена</div><div class="clock-done">00:00</div><h2>День перезапущен</h2><p class="muted">Вы вернули Саше и Линь управление временем.</p>${zero("Цикл завершён. Теперь сохраните результаты расследования: составьте протокол цифровой перезагрузки.","ending")}<div class="actions" style="justify-content:center">${primary("protocol","Составить протокол")}${ghost("home","На карту")}</div></section></div>`}
// Older saves put the assembled agreement in mirror0. Recognise only exact
// combinations from the old picker and keep them available on the reference card.
function separateLegacyAgreement(){
  if(state.agreementParts)return;
  state.agreementParts=[];
  const p=state.protocol;
  if(!p.mirror0)return;
  const [starts,ends]=FINAL.find(t=>t.role==="mirror").parts;
  for(const [i,a] of starts.entries()){
    for(const [j,b] of ends.entries()){
      if(a.reaction||b.reaction)continue;
      const versions=[a.line+" "+b.line,DICT[a.line][0]+" "+DICT[b.line][0],DICT[a.line][1]+DICT[b.line][1]];
      if(versions.includes(p.mirror0)){
        state.agreementParts=[String(i),String(j)];
        delete p.mirror0;
        return;
      }
    }
  }
}

function ruleReference(r){
  const mirror=r.id==="mirror" && state.agreementParts.length===2;
  const notes=mirror
    ? [agreementText({parts:state.agreementParts},FINAL.find(t=>t.role==="mirror"))]
    : r.rules;
  return `<details class="rule-reference">
    <summary>${icon("book")}<span>${mirror?"Соглашение из финала":"Карточка выводов"}</span></summary>
    <ul>${notes.map(note=>`<li>${esc(note)}</li>`).join("")}</ul>
  </details>`;
}

const ruleKeys=ROLES.flatMap(r=>r.rules.map((_,i)=>r.id+i));
function rulesProgress(){
  return ruleKeys.filter(key=>state.protocol[key]?.trim()).length+" / "+ruleKeys.length;
}

function protocol(){
  separateLegacyAgreement();
  const p=state.protocol;
  const firstIncomplete=ROLES.find(r=>r.rules.some((_,i)=>!p[r.id+i]?.trim()));
  const field=(key,label,placeholder="")=>`<div class="field">
    <label for="p-${key}">${esc(label)}</label>
    ${key==="team"?`<input id="p-team" data-protocol="team" value="${esc(p.team)}">`:
      `<textarea id="p-${key}" data-protocol="${key}" rows="2" placeholder="${esc(placeholder)}">${esc(p[key])}</textarea>`}
  </div>`;
  const group=(title,fields,r)=>`<details class="protocol-group" ${r?accent(r):""} ${r&&r===firstIncomplete?"open":""}>
    <summary>${icon(r?.id||"book")}<span>${esc(title)}</span>
      <span class="group-count">${fields.filter(([k])=>p[k]?.trim()).length} / ${fields.length}</span>
    </summary>
    <div>
      ${r?ruleReference(r):'<p class="comparison-note">Сходство и различие перенесены из финала. Их можно уточнить.</p>'}
      <div class="protocol-fields">${fields.map(args=>field(...args)).join("")}</div>
    </div>
  </details>`;
  app.innerHTML=`<div class="protocol no-print">
    ${backline("На карту")}
    <h1>Протокол цифровой перезагрузки</h1>
    <section class="panel">
      <div class="team-fields">
        ${field("team","Название команды")}
        ${field("action","Один конкретный шаг для героев","Завтра Саша и Линь…")}
      </div>
      <h2 class="rules-heading"><span>Составьте семь правил</span>
        <span id="rule-count" aria-live="polite">${rulesProgress()}</span>
      </h2>
      <p class="muted">Обсудите выводы каждого участника и запишите правила своими словами.</p>
      ${ROLES.map(r=>group(r.name,r.rules.map((_,i)=>[r.id+i,"Правило "+(ruleKeys.indexOf(r.id+i)+1)]),r)).join("")}
      ${group("Сравнение России и Китая",[["similar","Одно сходство","Общая цель…"],["difference","Одно различие","Одно правило касается…, а другое…"]])}
      <div class="actions">
        ${ghost("protocol-example","Пример одного правила")}
        ${ghost("print","Распечатать")}
        ${primary("save-protocol","Скачать протокол")}
      </div>
      <p id="protocol-status" class="mini" aria-live="polite"></p>
    </section>
    <section class="reflection">
      <h2>Обсудите с командой</h2>
      <p>Что удерживало героев во временной петле? Что из вашего протокола можно использовать в обычной жизни без полного отказа от технологий?</p>
    </section>
  </div><div id="protocol-paper" data-no-translate></div>`;
}

function updateProtocol(field){
  state.protocol[field.dataset.protocol]=field.value;
  store();
  field.removeAttribute("aria-invalid");
  document.getElementById("protocol-status").textContent="";
  const group=field.closest(".protocol-group");
  if(!group)return;
  const fields=[...group.querySelectorAll("[data-protocol]")];
  group.querySelector(".group-count").textContent=fields.filter(f=>f.value.trim()).length+" / "+fields.length;
  document.getElementById("rule-count").textContent=rulesProgress();
}

function protocolText(p){
  const answer=key=>p[key]?.trim()?p[key]:"________________________________________";
  const lines=[tr("ПРОТОКОЛ ЦИФРОВОЙ ПЕРЕЗАГРУЗКИ"),tr("Команда:")+" "+answer("team"),""];
  let number=0;
  for(const r of ROLES){
    lines.push(tr(r.name));
    r.rules.forEach((_,i)=>lines.push((++number)+". "+answer(r.id+i)));
    lines.push("");
  }
  lines.push(tr("Сходство:")+" "+answer("similar"),tr("Различие:")+" "+answer("difference"),"",tr("Шаг для героев:")+" "+answer("action"));
  return lines.join("\n");
}

// Print the same full text as the download, even with closed sections or long answers.
window.addEventListener("beforeprint",()=>{
  if(view.name==="protocol")document.getElementById("protocol-paper").textContent=protocolText(state.protocol);
});

function protocolExample(){
  dialogBody.innerHTML=`<h2>Пример одного правила</h2>
    <p>Укажите, в какой ситуации и что именно вы будете делать.</p>
    <blockquote class="protocol-example">Когда садимся за уроки, отключаем уведомления из общих чатов.</blockquote>`;
  dlg.showModal();
}

function saveProtocol(){
  const status=document.getElementById("protocol-status");
  const missing=[...app.querySelectorAll("[data-protocol]")].find(field=>!field.value.trim());
  if(missing){
    const group=missing.closest("details");
    if(group)group.open=true;
    missing.setAttribute("aria-invalid","true");
    missing.focus();
    missing.scrollIntoView({block:"center"});
    status.textContent=tr("Заполните все поля перед скачиванием.");
    return;
  }
  const txt=protocolText(state.protocol);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF",txt],{type:"text/plain;charset=utf-8"}));
  a.download=tr("Протокол цифровой перезагрузки.txt");
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  status.textContent=tr("Протокол подготовлен к скачиванию.");
}

function guide(){dialogBody.innerHTML=`<div class="guide-heading">${zeroPortrait("profile")}<h2>Как играть</h2></div><ol><li>Объединитесь в команды из четырёх человек. Если участников больше, один маршрут может проходить пара.</li><li>Каждый выбирает одну роль и проходит три станции самостоятельно. Перед ответом изучи карточки источников. При ошибке можно попробовать снова.</li><li>После двух станций сделайте двухминутную паузу без экранов.</li><li>Получите код и карточку выводов. Передайте ключ команде.</li><li>Введите четыре ключа на одном устройстве. Перед каждым эпизодом выслушайте эксперта и вместе примите решение. В конце заполните протокол.</li></ol><p><strong>45 минут:</strong> вход и роли — 5 мин; станции — 18 мин; пауза — 2 мин; общая миссия — 10 мин; протокол и обсуждение — 10 мин.</p><p>Протокол можно заполнить на сайте или на бумаге.</p><p class="muted">Это учебная симуляция, не медицинская диагностика. Игра не запрашивает личных данных. Прогресс сохраняется в браузере.</p><details class="source-card"><summary>Для преподавателя</summary><p>Маршруты параллельны, поэтому распределите четыре роли. При нехватке устройств один маршрут можно проходить вдвоём или последовательно. Открытые ответы сверяются с образцом; итоговый результат оценивается по критериям после финальной миссии.</p><h3>Критерии оценивания · 10 баллов</h3><ul class="rules-list"><li>4 балла — завершены четыре маршрута (по 1 за каждый).</li><li>2 балла — семь конкретных и выполнимых правил без самодиагностики.</li><li>2 балла — корректные сходство и различие подходов России и Китая.</li><li>1 балл — решения опираются на карточки источников.</li><li>1 балл — вклад всех участников отражён в протоколе.</li></ul></details>`;dlg.showModal()}
document.addEventListener("click",async ev=>{const b=ev.target.closest("[data-action]");if(!b||b.disabled)return;const a=b.dataset.action;if(a==="home")go("home");else if(a==="guide")guide();else if(a==="close-dialog")dlg.close();else if(a==="intro")go("intro");
 else if(a==="preview")previewRoute(b.dataset.role);
 else if(a==="sources"&&view.name==="task")showSources();
 else if(a==="replay-final"&&state.done)go("briefing",{step:0,replay:true});
 else if(a==="show-briefing"&&state.unlocked&&!state.done)go("briefing",{step:state.final});
 else if(a==="start-day"&&view.name==="briefing"){
   go("final",{step:view.step,replay:view.replay});
   app.querySelector(".simulation").classList.add("from-briefing");
 }
 else if(a==="route"){if(dlg.open)dlg.close();route(b.dataset.role)}
 else if(a==="unlock")go("unlock");else if(a==="check")check();else if(a==="next")next();else if(a==="hint"){hintOpen=!hintOpen;updateFeedback();if(hintOpen)document.getElementById("hint-box").scrollIntoView({block:"nearest"})}else if(a==="choice"){const k=b.dataset.k,i=Number(b.dataset.i),kind=b.dataset.kind;if(kind==="multi"){const selected=answers[k]||[];setAnswer(k,selected.includes(i)?selected.filter(x=>x!==i):[...selected,i])}else setAnswer(k,i); // Update only buttons in this group to preserve keyboard focus and earlier inputs.
 app.querySelectorAll(`[data-action="choice"][data-k="${k}"]`).forEach(btn=>{
   const on=selected(k,Number(btn.dataset.i),kind);
   btn.classList.toggle("selected",on);
   btn.setAttribute("aria-pressed",on);
 });
 }else if(a==="resume"){state.paused[view.id]=true;store();go("task",{id:view.id,step:2})}else if(a==="copy-key"){const code=role(view.id).code;try{await navigator.clipboard.writeText(code);document.getElementById("copy-status").textContent="Код скопирован."}catch{document.getElementById("copy-status").textContent="Запишите код вручную: "+code}}else if(a==="protocol")go("protocol");else if(a==="save-protocol")saveProtocol();else if(a==="print")window.print();else if(a==="protocol-example")protocolExample();else if(a==="reset"){dialogBody.innerHTML=`<h2>Начать заново?</h2><p>Прогресс, ключи и протокол на этом устройстве будут удалены.</p>${primary("confirm-reset","Да, сбросить прохождение")}`;dlg.showModal()}else if(a==="confirm-reset"){state=initial();store();dlg.close();go("intro")}});
document.addEventListener("input",e=>{const x=e.target;if(x.dataset.protocol){updateProtocol(x)}else if(x.dataset.input==="number"||x.dataset.input==="open"){setAnswer(x.dataset.k,x.value)}});
document.addEventListener("change",e=>{const x=e.target;if(x.dataset.input==="match"){if(x.value===""){delete answers[x.dataset.k];feedback=null;result=false;updateFeedback()}else setAnswer(x.dataset.k,Number(x.value))}if(x.id==="confirm-open"){openConfirmed=x.checked;document.getElementById("check-btn").disabled=!openConfirmed}});
let draggedCard=null;
function clearTarget(){
  app.querySelector(".dropzone.is-target")?.classList.remove("is-target");
}
document.addEventListener("dragstart",e=>{
  draggedCard=e.target.dataset.dragK;
  if(draggedCard)e.dataTransfer.setData("text/plain",draggedCard);
});
document.addEventListener("dragover",e=>{
  if(!draggedCard)return;
  const cell=e.target.closest("[data-drop-k]");
  if(!cell||!draggedCard.startsWith(cell.dataset.dropK+"-")){clearTarget();return}
  e.preventDefault();
  const header=document.getElementById("category-"+cell.dataset.dropK+"-"+cell.dataset.dropI);
  if(!header.classList.contains("is-target")){
    clearTarget();
    header.classList.add("is-target");
  }
});
document.addEventListener("dragend",()=>{draggedCard=null;clearTarget()});
document.addEventListener("drop",e=>{
  const cell=e.target.closest("[data-drop-k]");
  if(!cell||!draggedCard?.startsWith(cell.dataset.dropK+"-"))return;
  e.preventDefault();
  setAnswer(draggedCard,Number(cell.dataset.dropI));
  draggedCard=null;
  refreshBlocks();
});
document.addEventListener("submit",e=>{if(e.target.id!=="key-form")return;e.preventDefault();const f=new FormData(e.target);const bad=ROLES.filter(r=>String(f.get(r.id)||"").trim().toUpperCase()!==r.code);if(bad.length){const el=document.getElementById("key-feedback");el.className="feedback warn";el.textContent="Не распознаны коды модулей: "+bad.map(r=>r.name).join(", ")+". Проверьте записи.";return}state.unlocked=true;store();go("briefing",{step:state.final})});
render();
initializeLanguage();
