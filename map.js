"use strict";

const OPENING = "ОШИБКА 404. ЦИКЛ ДНЯ НЕ ЗАВЕРШЁН. До перезапуска — 45 минут. Четыре модуля заблокированы: ЭХО, РИТМ, ФОКУС, ЗЕРКАЛО. Найдите причину сбоя. Соберите ключи доступа. Восстановите следующий день.";

const symbols = {
  videos: '<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M10 9v7l6-3.5Z M6 2h12"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m5 13 2-4 5-1 4 5h4M12 8l-2 6 5 3 2 5M10 14l-2 5-4 3"/>',
  messages: '<path d="M20 14v2a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3h9M6 9h6m-6 5h9"/><circle cx="19" cy="6" r="3"/>',
  book: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  replay: '<path d="M3 11a9 9 0 1 1 2.5 7.3M3 4v7h7"/><path d="m10 8 6 4-6 4Z" fill="currentColor" stroke="none"/>',
  key: '<circle cx="7.5" cy="8" r="5"/><path d="m11 11.5 9.5 9.5m-4-4 3-3m-6 3.5 1-1"/>',
  echo: '<path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4"/>',
  rhythm: '<path d="M20.8 14.7A9.2 9.2 0 0 1 9.3 3.2a9.2 9.2 0 1 0 11.5 11.5ZM17 3v6m-3-3h6"/>',
  focus: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  mirror: '<path d="m12 2 9 10-9 10-9-10Z M12 2v20m-5-10 5-6 5 6-5 6Z"/>'
};
function icon(name) {
  return `<svg class="quest-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${symbols[name]}</svg>`;
}

// Both screens use the same instrument. Its markings stay sharp on a projector.
function dialFace() {
  const hours = ["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
  const marks = Array.from({length:60}, (_,i) =>
    `<path transform="rotate(${i*6})" d="M0 -189v${i%5 ? 5 : 13}" stroke-width="${i%5 ? 1 : 2.2}"/>`).join("");
  const numbers = hours.map((h,i) =>
    `<text transform="rotate(${i*30}) translate(0 -160) rotate(${-i*30})" dy="5">${h}</text>`).join("");
  return `<svg class="dial-face" aria-hidden="true" viewBox="-225 -225 450 450">
    <defs>
      <radialGradient id="glass"><stop stop-color="#132c44" stop-opacity=".85"/><stop offset=".76" stop-color="#0b1c2f" stop-opacity=".90"/><stop offset="1" stop-color="#060e1a"/></radialGradient>
      <linearGradient id="brass" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#8f693e"/><stop offset=".35" stop-color="#ffeba8"/><stop offset=".60" stop-color="#a9814b"/><stop offset=".92" stop-color="#f8d691"/></linearGradient>
    </defs>
    <g fill="none" stroke="url(#brass)">
      <circle r="217" opacity=".58"/><circle r="209" stroke-dasharray="1 9.94" stroke-width="3"/>
      <circle r="198" stroke-width="4" fill="url(#glass)"/><circle r="192"/>
      <circle r="143" opacity=".8"/><circle r="138" opacity=".45"/>
    </g>
    <g stroke="#f4d293">${marks}</g>
    <g text-anchor="middle" fill="#f3d9ac" font-family="Georgia,serif" font-size="16">${numbers}</g>
    <g fill="url(#brass)">${[0,90,180,270].map(a=>`<path transform="rotate(${a})" d="m0-225 6 14-6 11-6-11z"/>`).join("")}</g>
    <g class="dial-sweep">
      <circle r="135" stroke="#92e7ec" stroke-width="2.2" stroke-dasharray="96 753" transform="rotate(-137)" fill="none"/>
      <path d="m0-154 6 18-6 19-6-19Z" fill="#a2fbff"/>
    </g>
    <g class="dial-ornaments">
      <path d="M-83-60h65m36 0h65M-83 60h65m36 0h65" stroke="#e9c989" opacity=".65"/>
      <path d="m0-70 3 7 7 3-7 3-3 7-3-7-7-3 7-3zm0 120 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#e9c989"/>
    </g>
  </svg>`;
}

function intro() {
  const motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !view.played;
  view.played = true;
  app.innerHTML = `<section class="prologue ${motion?"is-playing":""}">
    <div class="prologue-scene" aria-hidden="true"></div>
    <div class="opening-layout">
      <div class="opening-copy">
        <div class="quest-kicker">Уровень 404</div>
        <h1><span>Потерянное</span> <em>время</em></h1>
        <p>Саша (14 лет, Россия) и Линь (15 лет, Китай) нашли на своих устройствах приложение «404». Оно создало цифровые копии их дня.</p>
        <p>В 23:59 приложение зависло. Саша и Линь в безопасности, но их аватары снова и снова проживают один и тот же день.</p>
      </div>
      <div class="opening-dial">
        ${dialFace()}
        <div class="dial-readout"><strong>23:59</strong><span>ВРЕМЕННАЯ ПЕТЛЯ</span></div>
      </div>
      <div class="transmission">
        <div class="speech">${zero(OPENING,"welcome")}</div>
        <button class="launch" data-action="home"><span>${motion?"Пропустить вступление":"Начать расследование"}</span>${icon("arrow")}</button>
      </div>
    </div>
  </section>`;
  if (motion) {
    const scene=app.querySelector(".prologue");
    const finish=()=>{
      scene.classList.remove("is-playing");
      scene.querySelector(".launch span").textContent=tr("Начать расследование");
    };
    scene.querySelector(".dial-sweep").addEventListener("animationend",finish,{once:true});
    scene.querySelector(".dial-sweep").addEventListener("animationcancel",finish,{once:true});
  }
}

function roomDirection(r) {
  return `<span class="room-direction">${icon("arrow")}<span>${esc(r.room)}</span></span>`;
}

function atlasNode(r,i) {
  const steps=progress(r.id);
  return `<button type="button" class="portal portal-${r.id} ${steps===3?"is-complete":""}" ${accent(r)} data-action="preview" data-role="${r.id}" aria-haspopup="dialog"
    aria-labelledby="route-${r.id} alias-${r.id} progress-${r.id}">
    ${img(ART.rooms[r.id],"portal-room")}
    <span class="portal-index" id="alias-${r.id}">${icon(r.id)}<span>0${i+1}</span> <b>${esc(r.alias)}</b></span>
    <span class="portal-progress" id="progress-${r.id}">${steps===3?icon("key"):""}${steps}/3</span>
    <span class="portal-bottom">
      <span class="operator">${img(ART.roles[r.id],"")}</span>
      <span class="location" id="route-${r.id}"><strong>${esc(r.role)}</strong>${roomDirection(r)}</span>
    </span>
    <span class="portal-track" aria-hidden="true">${r.tasks.map((_,j)=>`<i class="${j<steps?"lit":""}"></i>`).join("")}</span>
  </button>`;
}

function mapPaths() {
  // The paths meet the centre edge of each portal, independent of screen height.
  return `<svg class="map-paths" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none">
    ${ROLES.map((r,i)=>`<g class="line-${r.id} ${progress(r.id)===3?"connected":""}" ${accent(r)}
      transform="translate(${i%2?1000:0} ${i>=2?500:0}) scale(${i%2?-1:1} ${i>=2?-1:1})">
      <path d="M315 119H354Q375 119 390 134L500 250"/>
      <path class="spark" d="M315 119H354Q375 119 390 134L500 250" pathLength="100"/>
      <path class="joint" d="m364 113 8 8-8 8-8-8Z"/>
    </g>`).join("")}
  </svg>`;
}

function home() {
  const n=ROLES.filter(r=>progress(r.id)===3).length;
  const message=state.done ? "Вы вернули Саше и Линь управление временем." :
    state.unlocked ? "Все ключи приняты. Вернитесь в симулятор и восстановите следующий день." :
    "Выберите по одной роли и нажмите на свою карточку. Пройдите три станции самостоятельно. Затем вместе введите четыре ключа на одном устройстве.";
  const action=state.done?"Посмотреть протокол":state.unlocked?"Продолжить финал":"Ввести ключи";
  app.innerHTML=`<section class="atlas">
    <header class="atlas-title">
      <div><div class="quest-kicker">4 игрока · 45 минут · одна общая миссия</div><h1>${state.unlocked||n?"Карта уровней":"Выбери свою роль"}</h1></div>
      <div class="replay-tools">
        ${state.done?ghost("replay-final","Повторить финал"):state.unlocked?ghost("show-briefing","Заставка финала"):""}
        <button class="atlas-replay ghost" data-action="intro">${icon("replay")}<span>Вступление</span></button>
      </div>
    </header>
    <div class="atlas-note">${zero(message,state.done?"ending":n||state.unlocked?"success":"notice")}
      <span class="key-count">${state.done?"День перезапущен":state.unlocked?"Все ключи приняты":n+"/4 ключа на этом устройстве"}</span>
    </div>
    <div class="atlas-body">
      ${mapPaths()}
      ${ROLES.map(atlasNode).join("")}
      <button class="map-terminal" data-action="unlock">
        ${dialFace()}
        <span class="terminal-copy">
          <span>Командный терминал</span>
          <strong>${state.done?"00:00":"23:59"}</strong>
          <span class="key-slots" aria-hidden="true">${ROLES.map(r=>`<i ${accent(r)} class="${state.unlocked||progress(r.id)===3?"collected":""}">${icon("key")}</i>`).join("")}</span>
        </span>
        <span class="terminal-action">${action}</span>
      </button>
    </div>
    <div class="atlas-tools"><span>Данные прохождения сохраняются на этом устройстве</span>${ghost("reset","Начать заново")}</div>
  </section>`;
}

function previewRoute(id) {
  const r=role(id),step=progress(id);
  const cta=step===3?"Посмотреть ключ":step?"Продолжить":"Войти в комнату";
  dialogBody.innerHTML=`<section class="route-preview" ${accent(r)}>
    <div class="preview-info">
      <div class="operator">${img(ART.roles[r.id],"")}</div>
      <div><div class="eyebrow">${esc(r.alias)}</div><h2 id="preview-title">${esc(r.role)}</h2>${roomDirection(r)}</div>
    </div>
    <p>${r.environment}</p><p>${r.description}</p>
    <ol>${r.tasks.map((t,i)=>`<li class="${i<step?"finished":i===step?"current":""}"><span>${i<step?"✓":"0"+(i+1)}</span>${esc(t.title)}</li>`).join("")}</ol>
    ${primary("route",cta,`data-role="${r.id}"`)}
  </section>`;
  dlg.setAttribute("aria-labelledby","preview-title");
  dlg.addEventListener("close",()=>dlg.removeAttribute("aria-labelledby"),{once:true});
  dlg.showModal();
}
