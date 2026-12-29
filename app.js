import {matches, genres, isRoutineStream} from './filters.mjs';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const link=(text,url,cls)=>{const a=el('a',text,cls);a.href=url;return a;};
const eventTitle=e=>e.title+(e.session?' · '+e.session:'');
const isOnline = event => event.area === 'オンライン';
const eventOrder=e=>e.start||e.performance_start||'99:99';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function cancelledTime(event) {
  const time = event.start || event.performance_start;
  return time ? '中止 / ' + time + ' 予定' : '中止';
}
function card(e){const article=el('article',null,'event '+e.status);article.id=e.id;if(isOnline(e))article.dataset.format='online';const date=el('div',null,'date');date.append(el('strong',String(Number(e.date.slice(8)))),el('span','日月火水木金土'[new Date(e.date+'T12:00:00+09:00').getUTCDay()]+'曜日'));const body=el('div',null,'event-body');const meta=el('div',null,'meta');meta.append(el('span',e.area||'エリア未発表','tag'),el('span',genres(e).map(g=>g==='ライブ'?'ライブ（分類未発表）':g).join(' / '),'tag'),el('span',e.status==='cancelled'?cancelledTime(e):e.status==='tba'?'詳細未発表':e.start?e.start+' 開演'+(e.end?' / '+e.end+' 終了':' / 終了未定'):e.time_note.includes('時刻未定')?e.time_note:e.time_note+'・時刻未定'));body.append(meta,el('h3',eventTitle(e)),el('p',e.venue,'venue'));if(e.open||e.performance_start)body.append(el('p',[e.open?'開場 '+e.open:'',e.performance_start?'長久玲奈 出演 '+e.performance_start:''].filter(Boolean).join(' / '),'small'));if(e.notes)body.append(el('p',e.notes,'small'));const actions=el('div',null,'actions');if(e.ticket_url)actions.append(link('チケット',e.ticket_url,'button'));body.append(actions);if(e.links?.length){const related=el('details');related.append(el('summary','チケット・関連情報'));const list=el('ul');for(const item of e.links){const row=el('li');row.append(link(item.label,item.url),document.createTextNode(' · 確認 '+item.imported_at+' · '),link('掲載元',item.source_url));list.append(row);}related.append(list);body.append(related);}const sources=el('details');sources.append(el('summary','告知元・取り込み日'));for(const s of e.sources){const p=el('p');p.append(link(s.type==='official_page'?'公式の詳細ページ':'Xの元ポスト',s.url),document.createTextNode(' · 取り込み '+s.imported_at));sources.append(p);if(s.type==='official_page')continue;const b=el('button','Xの公式埋め込みを表示','button');b.type='button';b.onclick=async()=>{b.disabled=true;try{if(!window.twttr){await new Promise((resolve,reject)=>{const script=el('script');script.src='https://platform.twitter.com/widgets.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});}const box=el('div',null,'embed');sources.append(box);await new Promise(resolve=>window.twttr.ready(resolve));await window.twttr.widgets.createTweet(s.url.split('/').pop(),box,{dnt:true,lang:'ja'});b.remove();}catch{b.textContent='埋め込みを読み込めません。元ポストをご覧ください';}};sources.append(b);}body.append(sources);article.append(date,body);return article;}
function groups(events,target){target.replaceChildren();let month='';for(const e of events){if(month!==e.date.slice(0,7)){month=e.date.slice(0,7);const h=el('h3',null,'month-heading');h.append(el('strong',Number(month.slice(5))+'月'),el('span',month.slice(0,4)));target.append(h);}target.append(card(e));}if(!events.length)target.append(el('p','該当する予定はありません。'));}

const dateISO=d=>d.toISOString().slice(0,10);
const dateObj=s=>new Date(s+'T00:00:00Z');
const shift=(s,n)=>{const d=dateObj(s);d.setUTCDate(d.getUTCDate()+n);return dateISO(d);};
const monday=s=>shift(s,-((dateObj(s).getUTCDay()+6)%7));
const weekdays=['月','火','水','木','金','土','日'];
let cursor=today(),view='month',allEvents=[],selected=[];
const dialog=document.querySelector('#event-dialog');
function showEvent(e){const box=document.querySelector('#dialog-content');box.replaceChildren(card(e));dialog.showModal();}
document.querySelector('#close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
function calendarEvent(event) {
  const compact = view === 'month' && isRoutineStream(event);
  const online = isOnline(event);
  const button = el('button', null, 'calendar-event ' + event.status + (compact ? ' routine-stream' : ''));
  button.type = 'button';
  const categories = genres(event);
  button.dataset.tone = online ? 'online' : categories.includes('フリーライブ') ? 'free' :
    categories.includes('イベント') ? 'event' : 'live';
  button.setAttribute('aria-label', event.date + ' ' + eventTitle(event) + ' ' + event.venue + ' 詳細');
  if (compact) {
    const time = event.start || event.performance_start;
    if (!time && event.status !== 'cancelled') button.className += ' unscheduled';
    button.textContent = event.status === 'cancelled'
      ? (time ? time + ' 中止' : '中止 配信') : (time || '時刻未定') + ' 配信';
  } else {
    const time = event.status === 'cancelled' ? cancelledTime(event) :
      event.start ? event.start + ' 開演' :
      event.performance_start ? event.performance_start + ' 本人出演' : '時刻未定';
    const venue = el('span', null, 'cal-venue');
    venue.append(el('span', online ? 'オンライン' : '会場', 'cal-format'),
      el('span', event.venue, 'cal-location'));
    button.append(el('span', time, 'cal-time'), el('span', eventTitle(event), 'cal-title'), venue);
  }
  button.onclick = () => showEvent(event);
  return button;
}

function calendar(){const host=document.querySelector('#calendar-view');host.replaceChildren();const d=dateObj(cursor);let start,days;
if(view==='month'){const first=cursor.slice(0,7)+'-01';start=monday(first);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));days=Math.ceil((((dateObj(first).getUTCDay()+6)%7)+last.getUTCDate())/7)*7;document.querySelector('#period-label').textContent=d.getUTCFullYear()+'年 '+(d.getUTCMonth()+1)+'月';}
else{start=monday(cursor);days=7;const end=dateObj(shift(start,6));document.querySelector('#period-label').textContent=(dateObj(start).getUTCMonth()+1)+'月'+dateObj(start).getUTCDate()+'日 – '+(end.getUTCMonth()+1)+'月'+end.getUTCDate()+'日';}
const grid=el('div',null,'calendar-grid '+(view==='week'?'week-grid':''));grid.setAttribute('aria-label',view==='week'?'週間カレンダー':'月間カレンダー');weekdays.forEach(w=>grid.append(el('div',w,'weekday')));
let count=0;for(let i=0;i<days;i++){const day=shift(start,i),cell=el('div',null,'day-cell'+(day.slice(0,7)!==cursor.slice(0,7)&&view==='month'?' outside':'')+(day===today()?' today':''));cell.dataset.date=day;const n=el('span',Number(day.slice(8))+(view==='week'?' '+weekdays[i]:''),'day-number');cell.append(n);cell.setAttribute('aria-label',day);if(day===today())cell.setAttribute('aria-current','date');const items=selected.filter(e=>e.date===day);if(view==='week'||day.slice(0,7)===cursor.slice(0,7))count+=items.length;
for(const e of items)cell.append(calendarEvent(e));if(!items.length&&view==='week')cell.append(el('span','予定なし','empty-day'));grid.append(cell);}host.append(grid);document.querySelector('#filter-result').textContent='この'+(view==='week'?'週':'月')+'の予定 '+count+'件 ／ 絞り込み後 '+selected.length+'件';}
function render() {
  const filters = Object.fromEntries(['area', 'venue', 'time', 'kind'].map(
    key => [key, document.querySelector('#' + key + '-filter').value]));
  const available = hideStreams.checked ? allEvents.filter(event => !isRoutineStream(event)) : allEvents;
  selected = available.filter(event => matches(event, filters));
  const list = view === 'list';
  document.querySelector('#list-view').hidden = !list;
  document.querySelector('#calendar-view').hidden = list;
  document.querySelector('#period-nav').hidden = list;
  const currentDate = today();
  document.querySelector('#count').textContent = available.filter(event => event.date >= currentDate).length + '件の予定';
  if (!list) {
    calendar();
    return;
  }
  groups(selected.filter(event => event.date >= currentDate), document.querySelector('#events'));
  const past = selected.filter(event => event.date < currentDate).reverse();
  groups(past, document.querySelector('#past-events'));
  document.querySelector('#past summary').textContent = '過ぎた予定（' + past.length + '件）';
  document.querySelector('#filter-result').textContent = '表示 ' + selected.length + ' / ' + allEvents.length + '件';
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;for(const x of document.querySelectorAll('[data-view]'))x.setAttribute('aria-pressed',String(x===b));render();};
function move(delta){if(view==='week')cursor=shift(cursor,delta*7);else{const d=dateObj(cursor);cursor=dateISO(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+delta,1)));}render();}
document.querySelector('#previous').onclick=()=>move(-1);document.querySelector('#following').onclick=()=>move(1);document.querySelector('#current').onclick=()=>{cursor=today();render();};
const form = document.querySelector('#filters');
const hideStreams = document.querySelector('#hide-streams');
form.onsubmit = event => event.preventDefault();
form.onchange = render;
form.onreset = event => {
  event.preventDefault();
  for (const select of form.querySelectorAll('select')) select.value = '';
  hideStreams.checked = false;
  render();
};
fetch('events.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{document.querySelector('#guide-note').textContent='確認済みデータの反映：'+(data.generated_at?new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'long'}).format(new Date(data.generated_at)):'未記録')+'。未発表の情報は推定しません。';allEvents=[...data.events].sort((a,b)=>a.date.localeCompare(b.date)||eventOrder(a).localeCompare(eventOrder(b))||a.id.localeCompare(b.id));const choices={area:allEvents.map(e=>e.area||'未発表'),venue:allEvents.map(e=>e.venue),kind:allEvents.flatMap(genres)};for(const k of Object.keys(choices))for(const v of [...new Set(choices[k])].sort((a,b)=>a.localeCompare(b,'ja'))){const o=el('option',v==='ライブ'?'ライブ（分類未発表）':v);o.value=v;document.querySelector('#'+k+'-filter').append(o);}const next=allEvents.find(e=>e.date>=today()&&e.status!=='cancelled');const box=document.querySelector('#next-event');box.replaceChildren(el('p','UP NEXT'));if(next){box.append(el('div',Number(next.date.slice(5,7))+'.'+next.date.slice(8),'next-date'),el('span',next.start?next.start+' 開演':next.performance_start?next.performance_start+' 本人出演':'時刻未定','small'),el('h3',eventTitle(next)),el('p',next.venue,'small'));const b=el('button','予定の詳細を見る ↗','button');b.onclick=()=>showEvent(next);box.append(b);}else box.append(el('p','次の告知をお待ちください'));document.querySelector('#preview').hidden=!data.preview;render();let last=today();setInterval(()=>{if(last!==today()){last=today();render();}},60000);}).catch(()=>{document.querySelector('#events').textContent='予定を読み込めませんでした。時間をおいて再読み込みしてください。';});

import {search} from './guide.mjs';
function ask(q){const box=document.querySelector('#answer');box.replaceChildren();if(!allEvents.length){box.append(el('p','データの読み込み後にお試しください。'));return;}const result=search(allEvents,q,today());box.append(el('p',!result.recognized?'地域・日付・ジャンルを指定してください。例：11月1日、福井、ワンマン':result.rows.length?`「${q}」に合う掲載済みの予定は${result.rows.length}件です。詳細で出所を確認できます。`:'掲載済みの未来の予定には見つかりませんでした。未発表・未収集の情報は含みません。'));for(const e of result.rows){const b=el('button',null,'answer-item');b.type='button';b.append(el('strong',e.date+' / '+eventTitle(e)),el('small',e.venue+' · '+(e.start?e.start+' 開演':'開演時刻未発表')+(e.performance_start?' · 本人出演 '+e.performance_start:'')+' · 詳細・出所 ↗'));b.onclick=()=>showEvent(e);box.append(b);}}
document.querySelector('#ask-form').onsubmit=e=>{e.preventDefault();ask(document.querySelector('#question').value.trim());};for(const b of document.querySelectorAll('.suggestions button'))b.onclick=()=>{document.querySelector('#question').value=b.textContent;ask(b.textContent);};

fetch("socials.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{for(const item of data.links){const a=link("",item.url);a.append(el("span",item.category+" ↗"),el("strong",item.label));document.querySelector("#social-links").append(a);}}).catch(()=>{document.querySelector("#social-links").textContent="公式の発信先は下のリンクをご覧ください。";});
