"use strict";
const LANG_KEY="quest404-language";
let language="ru";
try{language=localStorage.getItem(LANG_KEY)||"ru"}catch{}
if(!["ru","en","zh"].includes(language))language="ru";
const DICT={...DATA_TRANSLATIONS,...UI_TRANSLATIONS};
function tr(value){
 if(language==="ru"||typeof value!=="string"||!/[а-яё]/i.test(value))return value;
 const trim=value.trim();if(!trim)return value;
 const idx=language==="en"?0:1, cn=idx===1;
 let found=Object.hasOwn(DICT,trim)?DICT[trim][idx]:null;
 if(!found){
   let m;
   if(m=trim.match(/^(\d+)\/4 ключа на этом устройстве$/))found=cn?m[1]+"/4 个密钥已保存在此设备上":m[1]+"/4 keys on this device";
   else if(m=trim.match(/^Станция (\d+) из 3$/))found=cn?"站点 "+m[1]+"/3":"Station "+m[1]+" of 3";
   else if(m=trim.match(/^Эпизод (\d+)\/4$/))found=cn?"情景 "+m[1]+"/4":"Episode "+m[1]+"/4";
   else if(m=trim.match(/^Правило (\d+)$/))found=cn?"规则 "+m[1]:"Rule "+m[1];
   else if(m=trim.match(/^Ключ (ЭХО|РИТМ|ФОКУС|ЗЕРКАЛО) получен$/))found=cn?"已获得"+tr(m[1])+"密钥":tr(m[1])+" key collected";
   else if(m=trim.match(/^Ключ (ЭХО|РИТМ|ФОКУС|ЗЕРКАЛО)$/))found=cn?tr(m[1])+"密钥":tr(m[1])+" key";
   else if(m=trim.match(/^Запишите код вручную: (.+)$/))found=cn?"请手动记录代码："+m[1]:"Write down the code manually: "+m[1];
   else if(m=trim.match(/^Не распознаны коды модулей: (.+)\. Проверьте записи\.$/)){const names=m[1].split(", ").map(tr).join(cn?"、":", ");found=cn?"无法识别以下模块的代码："+names+"。请检查记录。":"Unrecognized module codes: "+names+". Check your records."}
   else if(m=trim.match(/^НОЛЬ: пока не всё совпало\. Проверь (задания (.+)|ответы)\. Можно открыть карточки источников или подсказку и повторить попытку\.$/)){const subject=m[2]?(cn?"第 "+m[2]+" 题":"tasks "+m[2]):(cn?"答案":"your answers");found=cn?"零号：还有不匹配的答案。请检查"+subject+"。可以查看资料卡片或提示，然后再试。":"ZERO: not everything matches yet. Check "+subject+". You can open the source cards or hint and try again."}
   else if(trim.includes(" · ")){const pieces=trim.split(" · ");if(pieces.every(x=>Object.hasOwn(DICT,x)))found=pieces.map(x=>tr(x)).join(" · ")}
 }
 if(!found)return value;
 return value.replace(trim,found);
}
function translateDOM(root){
 if(language==="ru"||!root)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){return n.parentElement?.closest("script,style,textarea,input,[data-no-translate]")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}});
 const nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);
 for(const n of nodes){const localized=tr(n.nodeValue);if(localized!==n.nodeValue)n.nodeValue=localized}
 const fields=[];if(root.nodeType===1)fields.push(root);if(root.querySelectorAll)fields.push(...root.querySelectorAll("[placeholder],[aria-label],[alt],[title]"));
 for(const el of fields){if(el.closest("[data-no-translate]"))continue;for(const attr of ["placeholder","aria-label","alt","title"]){const old=el.getAttribute(attr);if(old&&tr(old)!==old)el.setAttribute(attr,tr(old))}}
}
function updateStaticLanguage(){
 document.documentElement.lang=language==="zh"?"zh-CN":language;
 document.title=tr("Уровень 404: потерянное время");
 for(const el of document.querySelectorAll("[data-i18n]"))el.textContent=tr(el.dataset.i18n);
 for(const el of document.querySelectorAll("[data-i18n-label]"))el.setAttribute("aria-label",tr(el.dataset.i18nLabel));
 document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===language)));
}
function initializeLanguage(){
 updateStaticLanguage();translateDOM(document.getElementById("app"));translateDOM(document.getElementById("dialog"));
 const mutation=new MutationObserver(records=>{if(language==="ru")return;const roots=new Set();for(const rec of records){if(rec.type==="characterData"){if(!rec.target.parentElement?.closest("textarea,input,[data-no-translate]")){const localized=tr(rec.target.nodeValue);if(rec.target.nodeValue!==localized)rec.target.nodeValue=localized}}else{for(const n of rec.addedNodes){if(n.nodeType===1)roots.add(n);else if(n.nodeType===3&&!n.parentElement?.closest("textarea,input,[data-no-translate]")){const localized=tr(n.nodeValue);if(localized!==n.nodeValue)n.nodeValue=localized}}}}for(const root of roots)translateDOM(root)});
 mutation.observe(document.body,{childList:true,subtree:true,characterData:true});
 document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{
   const next=b.dataset.lang;if(next===language)return;
   const keys={};document.querySelectorAll("#key-form input").forEach(i=>keys[i.name]=i.value);
   const expanded=Array.from(document.querySelectorAll("#app details")).map(n=>n.open);
   const paused=view.name==="pause"?pauseStart:null;
   if(paused&&timer){clearInterval(timer);timer=null}
   language=next;try{localStorage.setItem(LANG_KEY,language)}catch{}
   updateStaticLanguage();render();
   if(paused)pauseStart=paused;
   for(const input of document.querySelectorAll("#key-form input"))if(input.name in keys)input.value=keys[input.name];
   document.querySelectorAll("#app details").forEach((n,i)=>n.open=!!expanded[i]);
   translateDOM(document.getElementById("app"));
 }));
}
