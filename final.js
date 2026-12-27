"use strict";

// The four keys unlock the simulation. Only the four decisions can restart time.
const ZERO_BRIEFING = "Протокол дня повторялся, потому что был настроен только на удержание внимания. Программа не учитывала сон, учёбу, отдых и общение. Не удаляйте цифровой мир — настройте его заново.";

function keyDial(){
  // Keep the four corners in the same order as the map.
  const angles=[180,270,90,0];
  return `<div class="key-dial">
    ${dialFace()}
    <svg class="key-ring" viewBox="-250 -250 500 500" aria-hidden="true">
      <circle r="240" stroke="#b89961" opacity=".45"/>
      ${ROLES.map((r,i)=>`<circle class="key-arc" r="240" stroke="${r.color}"
        transform="rotate(${angles[i]})" pathLength="100" stroke-dasharray="25 75"
        style="--order:${i}"/>`).join("")}
    </svg>
    ${ROLES.map((r,i)=>`<span class="key-seal seal-${r.id}" aria-hidden="true"
      style="--order:${i};--accent:${r.color};background-image:url('${ART.keys[r.id]}')"></span>`).join("")}
    <div class="dial-readout"><strong>23:59</strong><span>Все ключи приняты</span></div>
  </div>`;
}

function briefing(){
  const motion=!view.played && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  view.played=true;
  const resume=!view.replay && (view.step>0 || state.scene);
  app.innerHTML=`<section class="briefing ${motion?"assembling":""}" aria-labelledby="briefing-title">
    <div class="briefing-tools">
      ${ghost("home","На карту")}
      ${motion?'<button class="ghost skip-briefing">Пропустить анимацию</button>':""}
    </div>
    <div class="briefing-layout">
      <div class="key-stage">${keyDial()}</div>
      <div class="briefing-copy">
        <p class="quest-kicker">Доступ разрешён. Причина сбоя обнаружена.</p>
        <div class="transmission">${zero(ZERO_BRIEFING,"thinking")}</div>
        <h1 id="briefing-title">Следующий день</h1>
        <ol aria-label="Эпизоды">${FINAL.map((t,i)=>`<li style="--accent:${role(t.role).color};--order:${i}">
          <span aria-hidden="true">0${i+1}</span>${icon(t.role)}<span>${esc(t.title)}</span>
        </li>`).join("")}</ol>
        <button type="button" class="launch" data-action="start-day">
          <span>${resume?"Продолжить финал":"Запустить симуляцию"}</span>${icon("arrow")}
        </button>
      </div>
    </div>
  </section>`;
  if(!motion)return;
  const scene=app.querySelector(".briefing");
  const launch=scene.querySelector(".launch"),skip=scene.querySelector(".skip-briefing");
  function reveal(){
    if(!skip.isConnected)return;
    const focused=document.activeElement===skip;
    scene.classList.remove("assembling");
    skip.remove();
    if(focused)launch.focus();
  }
  skip.addEventListener("click",reveal);
  // A change in the system motion preference can also end the animation.
  const animation=launch.getAnimations()[0];
  if(animation)animation.finished.then(reveal,reveal);
  else reveal();
}

// Only the active episode has a draft. Replaying a finished game never changes it.
function newScene(id) {
  switch (id) {
    case "rhythm": return {bed:26*60, activity:""};
    case "focus": return {chat:true, autoplay:true, calls:false};
    case "echo": return {sent:[]};
    case "mirror": return {similar:"",difference:"",parts:["",""]};
  }
}
function sceneData(){
  const target=view.replay ? view : state;
  const d=target.scene ??= newScene(FINAL[view.step].role);
  // Keep completed schedules from the previous version, but let unfinished teams choose.
  if("pause" in d){
    d.activity=d.solved?"walk":"";
    delete d.pause;
    delete d.issue;
  }
  return d;
}
function saveScene(){
  if(!view.replay)store();
}

const timeHHMM=m=>[Math.floor(m/60)%24,m%60].map(n=>String(n).padStart(2,"0")).join(":");
function durationLabel(minutes) {
  return Math.floor(minutes/60)+" "+tr("ч")+" "+String(minutes%60).padStart(2,"0")+" "+tr("мин");
}
function scheduleControls(d,t){
  return `<div class="night-plan">
    <div class="plan-time">
      <label for="bedtime">Отбой</label>
      <output for="bedtime" id="bed-label">${timeHHMM(d.bed)}</output>
      <span class="night-total">${icon("rhythm")} <span id="sleep-duration">${durationLabel(31*60-d.bed)}</span></span>
      <span>Подъём</span><strong>07:00</strong>
    </div>
    <div class="time-controls">
      <button data-day="earlier" aria-label="Лечь на 15 минут раньше" ${d.bed===1260?"disabled":""}>−</button>
      <input type="range" id="bedtime" min="1260" max="1560" step="15" value="${d.bed}" aria-valuetext="${timeHHMM(d.bed)}">
      <button data-day="later" aria-label="Лечь на 15 минут позже" ${d.bed===1560?"disabled":""}>+</button>
    </div>
    <div class="time-axis"><span>21:00</span><span>22:00</span><span>23:00</span><span>00:00</span><span>01:00</span><span>02:00</span></div>
  </div>
  <fieldset class="break-plan">
    <legend>${esc(t.breakQuestion)}</legend>
    <div class="break-options">
      ${t.activities.map(({id,label})=>`<label>
        ${icon(id)}
        <input type="radio" name="break-activity" data-draft="activity" value="${id}" ${d.activity===id?"checked":""}>
        <span>${esc(label)}</span>
      </label>`).join("")}
    </div>
  </fieldset>`;
}

const PHONE_SETTINGS=[
  ["chat","Уведомления из чатов","echo","В чате 12 новых сообщений","Уведомления заглушены"],
  ["autoplay","Автопроигрывание роликов","focus","Запускается следующий ролик","Лента остановлена"],
  ["calls","Звонки от родных","rhythm","Звонок от родных пройдёт","Звонок от родных пропущен"]
];
function phoneControls(d){
  return `<div class="study-mode">
    <section class="study-phone">
      <div class="device-bar"><b>16:00</b><i></i><span aria-hidden="true">▮▮▮</span></div>
      <h3>Режим учёбы</h3>
      ${PHONE_SETTINGS.map(([key,label])=>`<button role="switch" aria-checked="${d[key]}" data-day="switch" data-setting="${key}"><span>${label}</span><i></i></button>`).join("")}
    </section>
    <section class="phone-feed" aria-live="polite">
      <h3>Что видит Саша</h3>
      ${PHONE_SETTINGS.map(([key,,symbol,on,off])=>`<div class="feed-event ${d[key]===(key==="calls")?"quiet":""}">${icon(symbol)}<span>${d[key]?on:off}</span></div>`).join("")}
    </section>
  </div>`;
}

function chatControls(d,t) {
  const bubbles=[];
  const bubble=(text,mine=false)=>`<div class="bubble ${mine?"outgoing":"incoming"}"><b>${mine?"Команда":"Саша"}</b><span>${esc(text)}</span></div>`;
  for (const [i,turn] of t.chat.entries()) {
    bubbles.push(bubble(turn.message));
    if (i===d.sent.length) break;
    bubbles.push(bubble(turn.replies[d.sent[i]].line,true));
  }
  const turn=t.chat[d.sent.length];
  if (!turn) bubbles.push(bubble(t.lastLine));
  if (d.missed!==undefined) {
    const reply=turn.replies[d.missed];
    bubbles.push(bubble(reply.line,true),bubble(reply.reaction));
  }
  return `<div class="conversation" role="log" aria-label="Переписка с Сашей">${bubbles.join("")}</div>
    ${turn?`<div class="quick-replies"><h3>Ответ команды</h3>
      ${turn.replies.map((reply,i)=>`<button data-day="send" data-index="${i}"><span>${esc(reply.line)}</span>${icon("arrow")}</button>`).join("")}
    </div>`:""}`;
}

function agreementText(d,t){
  return t.parts.map((group,i)=>tr(group[d.parts[i]]?.line||"…")).join(language==="zh"?"":" ");
}
function agreementControls(d,t){
  return `<div class="evidence">
    <div><strong>Саша · Россия</strong><span>Мобильная связь на уроке</span></div>
    ${icon("mirror")}
    <div><strong>Линь · Китай</strong><span>Доступ к онлайн-играм</span></div>
  </div>
  <div class="compare-fields">
    ${[["similar","Одно сходство","Общая цель…"],["difference","Одно различие","Одно правило касается…, а другое…"]].map(([key,label,placeholder])=>
     `<label><span>${label}</span><textarea rows="2" data-draft="${key}" placeholder="${placeholder}">${esc(d[key])}</textarea></label>`).join("")}
  </div>
  <div class="agreement">
    <h3>Общее правило</h3>
    ${t.parts.map((group,i)=>`<select aria-label="${i?"Вторая часть правила":"Первая часть правила"}" data-part="${i}">
      <option value="">${i?"Выберите продолжение":"Выберите начало"}</option>
      ${group.map((o,j)=>`<option value="${j}" ${String(j)===d.parts[i]?"selected":""}>${esc(o.line)}</option>`).join("")}
    </select>`).join("")}
  </div>`;
}

function sceneError(id,d,t){
  switch(id){
    case "rhythm": {
      const activity=t.activities.find(option=>option.id===d.activity);
      if (!activity) return "Выберите, как Саша проведёт 15 минут между занятиями.";
      if (activity.reaction) return activity.reaction;
      if (31*60-d.bed<480) return "Будильник уже звонит. На сон осталось меньше восьми часов. Передвиньте отбой на более раннее время.";
      break;
    }
    case "focus":
      if (d.chat) return "Саша отвлёкся на чат и потерял место в задании. Какие уведомления могут подождать?";
      if (d.autoplay) return "Ролик закончился, и сразу запустился следующий. Какая настройка удерживает Сашу в ленте?";
      if (!d.calls) return "Стало тихо, но родные не смогли дозвониться. Верните важную связь.";
      break;
    case "mirror":
      for(const [i,group] of t.parts.entries()){
        const pick=group[d.parts[i]];
        if (!pick) return "Соберите обе части общего правила.";
        if (pick.reaction) return pick.reaction;
      }
      if (!d.similar.trim() || !d.difference.trim()) return "Запишите и сходство, и различие.";
      break;
  }
  return "";
}

function clockPanel(d,t,r) {
  const count=view.step+Number(!!d.solved);
  const arcs=FINAL.map((episode,i)=>`<circle class="${i===view.step&&d.solved?"new-sector":""}" cx="110" cy="110" r="104" fill="none"
    stroke="${i<count?role(episode.role).color:"#425266"}" stroke-width="5" stroke-linecap="round"
    pathLength="100" stroke-dasharray="23 77" transform="rotate(${-86+i*90} 110 110)" />`).join("");
  return `<aside class="timekeeper">
    <div class="clock-window" style="--room:url('${ART.rooms[t.role]}')">
      <div class="day-dial">
        ${dialFace()}
        <svg class="day-quadrants" viewBox="0 0 220 220" aria-hidden="true">${arcs}</svg>
        <div class="day-counter"><strong>${count===4?"00:00":"23:59"}</strong><span>${count} / 4</span></div>
      </div>
    </div>
    <div class="day-advice">
      <details class="day-expert"><summary>Карточка эксперта</summary>
        <ul class="rules-list">${r.rules.map(rule=>`<li>${esc(rule)}</li>`).join("")}</ul>${sourceCards(r)}
      </details>
    </div>
  </aside>`;
}

function dayResponse(d,t) {
  if(d.solved){
    return `<div class="day-result restored" role="status">${zeroPortrait("success")}<div>
      <strong>${esc(t.success)}</strong>
      <div class="team-question"><h3>Обсудите решение</h3><p>${esc(t.discuss)}</p></div>
    </div></div>`;
  }
  if(d.review){
    return `<div class="day-review">
      <p class="agreed-text">${esc(agreementText(d,t))}</p>
      <p><strong>Пример для сверки:</strong> <span>${esc(t.model)}</span></p>
      <label><input id="team-reviewed" type="checkbox" ${d.confirmed?"checked":""}>
      <span>Мы сравнили свои выводы с примером и обсудили правило.</span></label>
    </div>`;
  }
  if(d.issue || d.missed!==undefined){
    const advice=d.sent?.length ? "Помогите Саше отдохнуть и сохранить связь с друзьями." : t.hint;
    return `<div class="day-result retry" role="status">${zeroPortrait("error")}<div>
      <strong>${esc(d.issue || advice)}</strong>
      <p>Обсудите улику и измените решение.</p></div></div>`;
  }
  return "";
}

const SCENES={rhythm:scheduleControls,focus:phoneControls,echo:chatControls,mirror:agreementControls};
function finalTask() {
  const t=FINAL[view.step],r=role(t.role),d=sceneData();
  const episodeNo="Эпизод "+(view.step+1)+"/4";
  const count=view.step+Number(!!d.solved);
  app.innerHTML=`<div class="simulation" ${accent(r)}>
    <div class="day-heading">${ghost("home","На карту")}
      <h1>Следующий день</h1><span>${episodeNo}</span>
    </div>
    <ol class="day-path" aria-label="Эпизоды">${FINAL.map((item,i)=>`<li ${accent(role(item.role))}
      class="${i<count?"repaired":i===view.step?"active":""}" ${i===view.step?'aria-current="step"':""}>
      ${i<count?"<b>✓</b>":icon(item.role)}<span>${esc(item.title)}</span></li>`).join("")}
    </ol>
    ${view.replay?'<p class="replay-note">Повтор финала. Исходный протокол сохранится без изменений.</p>':""}
    <div class="day-layout">
      <section class="day-scene">
        <header class="scene-heading">
          <div class="operator">${img(ART.roles[r.id],"")}</div>
          <div><div class="eyebrow">${d.solved?esc(r.role)+" · "+esc(r.alias):"Сначала слово эксперту"}</div><h2>${esc(t.title)}</h2></div>
        </header>
        ${d.solved?"":`<p class="expert-turn">${icon("messages")}<span>${esc(t.expert)}</span></p>`}
        <p class="scene-intro">${t.intro}</p>
        <fieldset ${d.solved?"disabled":""} class="scene-controls">${SCENES[t.role](d,t)}</fieldset>
        <div id="day-response" tabindex="-1">${dayResponse(d,t)}</div>
        <div class="scene-actions">
          ${!d.solved?`<details class="day-hint"><summary>Подсказка НОЛЯ</summary><p>${d.sent?.length?"Помогите Саше отдохнуть и сохранить связь с друзьями.":t.hint}</p></details>`:""}
          ${d.solved ? `<button class="primary" data-day="advance"><span>${view.step===3?"Завершить симуляцию":"Продолжить"}</span>${icon("arrow")}</button>` :
            t.role==="echo"?"":`<button class="primary" data-day="test" ${d.review&&!d.confirmed?"disabled":""}>${d.review?"Принять правило":t.action}</button>`}
        </div>
      </section>
      ${clockPanel(d,t,r)}
    </div>
  </div>`;
}

function invalidateScene(d){
  delete d.issue;
  delete d.confirmed;
  delete d.review;
  const response=document.getElementById("day-response");
  if(response.hasChildNodes())response.replaceChildren();
  const test=app.querySelector('[data-day="test"]');
  if(test){
    test.disabled=false;
    test.textContent=tr(FINAL[view.step].action);
  }
}

function updateNight(d,minutes){
  d.bed=Math.min(1560,Math.max(1260,minutes));
  const field=document.getElementById("bedtime");
  field.value=d.bed;
  field.setAttribute("aria-valuetext",timeHHMM(d.bed));
  document.getElementById("bed-label").textContent=timeHHMM(d.bed);
  document.getElementById("sleep-duration").textContent=durationLabel(31*60-d.bed);
  app.querySelector('[data-day="earlier"]').disabled=d.bed===1260;
  app.querySelector('[data-day="later"]').disabled=d.bed===1560;
}

function renderSceneChange() {
  const expertOpen=app.querySelector(".day-expert").open;
  finalTask();
  translateDOM(app);
  app.querySelector(".day-expert").open=expertOpen;
  const d=sceneData();
  if(d.solved&&view.step===FINAL.length-1)updateTop();
  const focus=d.solved||d.issue||d.review
    ? document.getElementById("day-response")
    : app.querySelector(".incoming:last-child");
  if(focus){
    if(!focus.matches("button"))focus.tabIndex=-1;
    focus.focus({preventScroll:true});
    focus.scrollIntoView({block:"nearest"});
  }
}

function recordAgreement(d){
  if(view.replay)return;
  const p=state.protocol;
  if(!p.similar?.trim())p.similar=d.similar.trim();
  if(!p.difference?.trim())p.difference=d.difference.trim();
  // Keep the selected agreement as a reference, separate from the team's own rule.
  state.agreementParts=[...d.parts];
  state.final=FINAL.length;
  state.done=true;
}

function advanceScene(){
  if(!sceneData().solved)return;
  const step=view.step+1;
  if(!view.replay){
    state.final=step;
    state.done=step===FINAL.length;
    delete state.scene;
    store();
  }
  if(step===FINAL.length)go("end");
  else go("final",{step,replay:view.replay});
}

document.addEventListener("input",event=>{
  if(view.name!=="final")return;
  const field=event.target,d=sceneData();
  if(d.solved)return;
  if(field.id==="team-reviewed"){
    d.confirmed=field.checked;
    app.querySelector('[data-day="test"]').disabled=!d.confirmed;
  }else if(field.id==="bedtime" || field.dataset.draft || field.dataset.part!==undefined){
    invalidateScene(d);
    if(field.id==="bedtime")updateNight(d,Number(field.value));
    else if(field.dataset.draft)d[field.dataset.draft]=field.value;
    else d.parts[field.dataset.part]=field.value;
  }else return;
  saveScene();
});

document.addEventListener("click",event=>{
  const button=event.target.closest("[data-day]");
  if(view.name!=="final"||!button||button.matches(":disabled"))return;
  const action=button.dataset.day,d=sceneData(),t=FINAL[view.step];
  if(action==="advance"){advanceScene();return}
  if(d.solved)return;
  if(action==="test"){
    d.issue=sceneError(t.role,d,t);
    if(!d.issue){
      if(t.role==="mirror"&&!d.review)d.review=true;
      else if(t.role!=="mirror"||d.confirmed){
        d.solved=true;
        if(t.role==="mirror")recordAgreement(d);
      }
    }
  }else if(action==="send"){
    const idx=Number(button.dataset.index);
    const reply=t.chat[d.sent.length].replies[idx];
    if(reply.reaction)d.missed=idx;
    else{
      delete d.missed;
      d.sent.push(idx);
      d.solved=d.sent.length===t.chat.length;
    }
  }else{
    invalidateScene(d);
    if(action==="earlier"||action==="later"){
      updateNight(d,d.bed+(action==="earlier"?-15:15));
      saveScene();
      return;
    }
    if(action==="switch"){
      const key=button.dataset.setting;
      d[key]=!d[key];
      button.setAttribute("aria-checked",String(d[key]));
      const preview=app.querySelector(".phone-feed");
      const index=PHONE_SETTINGS.findIndex(([id])=>id===key);
      const eventRow=preview.querySelectorAll(".feed-event")[index];
      eventRow.classList.toggle("quiet",d[key]===(key==="calls"));
      eventRow.querySelector("span").textContent=tr(PHONE_SETTINGS[index][d[key]?3:4]);
    }
    saveScene();
    return;
  }
  saveScene();
  renderSceneChange();
});
