// Sales OS – automatischer Testlauf (laeuft lokal und in GitHub Actions).
// Startet index.html im Browser mit Testdaten (keine echte Datenbank) und prueft die wichtigsten Ablaeufe.
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { gesamtText, quellen } from './quellen.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '..', 'index.html');
const results = []; let failed = 0;
function check(name, ok, info) { results.push((ok ? '✓ ' : '✗ ') + name + (info ? ' – ' + info : '')); if (!ok) failed++; }

// Supabase-Ersatz: jede Abfrage liefert leere Daten, Schreiben „klappt“
const MOCK = `(function(){
  function chain(){var c={};['select','eq','neq','order','limit','in','gte','lte','is','not','range','match','filter','or','single','maybeSingle','delete','insert','update','upsert'].forEach(function(k){c[k]=function(){return c;};});
    c.then=function(r,j){return Promise.resolve({data:[],error:null,count:0}).then(r,j);};c.catch=function(){return c;};return c;}
  var cl={from:chain,auth:{getSession:function(){return Promise.resolve({data:{session:null}});},onAuthStateChange:function(){return {data:{subscription:{unsubscribe(){}}}};},getUser:function(){return Promise.resolve({data:{user:null}});},signOut:function(){return Promise.resolve({});}},
    channel:function(){var o={on:function(){return o;},subscribe:function(){return o;}};return o;},rpc:function(){return chain();},functions:{invoke:function(){return Promise.resolve({data:null});}},
    storage:{from:function(){return {upload(){return Promise.resolve({})},getPublicUrl(){return {data:{}}},createSignedUrl(){return Promise.resolve({data:{signedUrl:'about:blank'}})},remove(){return Promise.resolve({})},download(){return Promise.resolve({data:new Blob(['%PDF-1.4'],{type:'application/octet-stream'}),error:null});}}}}};
  window.supabase={createClient:function(){return cl;}};
})();`;

// Testdaten: 20 Mitarbeiter in SE/SR/OB/VLC, 120 Tage Performance, Protokolle, QA, Ziele
const SETUP = `()=>{
  var g=document.getElementById('auth-gate');if(g)g.style.display='none';
  currentUserRole='admin';
  var roles=[['SE',8,''],['SR',5,''],['SE',2,'Onboarding'],['SR',1,'Onboarding'],['VLC',4,'']],id=0,seed=5;
  function r(){seed=(seed*9301+49297)%233280;return seed/233280;}
  employees=[];performance={};protocols={};callRatings={};
  roles.forEach(function(gr){for(var i=0;i<gr[1];i++){id++;var e={id:'e'+id,name:'MA '+id,role:gr[0],phase:gr[2]||'Aktiv',active:true,color:0,hours:40,startDate:'2025-01-01',targets:{},provisionSettings:{monat3plus:{aktivitaeten:20}}};employees.push(e);
    var rows=[];for(var d=0;d<120;d++){var dt=addDaysUTC(today(),-d),dw=new Date(dt+'T00:00:00Z').getUTCDay();if(dw===0||dw===6)continue;
      var ob=gr[2]?0.75:1,vl=gr[0]==='VLC',oem=Math.round((6+r()*6)*ob),my=Math.round(oem*(0.12+r()*0.15)*ob),sy=Math.round(oem*0.35),yes=Math.max(0,oem-my-sy-1);
      var x={date:dt,convOEM:oem,notSuccessful:Math.round(4+r()*5),ups_yes:vl?0:Math.round((2+r()*3)*ob),upsNichtErfolgreich:vl?0:Math.round(4+r()*4),wka_gesamt_yes:vl?0:Math.round(1+r()*3),wkaOemNichtErfolgreich:vl?0:1,wkaUpsNichtErfolgreich:0,wkaOemBeendet:0,wkaUpsBeendet:0,
        convMY:my,convSY:sy,convYes:yes,convTW:1,margeOEM:Math.round(oem*24*ob),margeUpsell:vl?0:60,margeWKA:vl?0:40,gesamtAktivitaeten:Math.round(40+r()*30),oem_aktivitaeten:50,optGesamt:oem+3};
      x.margeGesamt=x.margeOEM+x.margeUpsell+x.margeWKA;rows.push(x);}
    performance[e.id]=rows;protocols[e.id]=[{date:addDaysUTC(today(),-Math.floor(r()*40)-1),status:'abgeschlossen',coachId:'c1'}];callRatings[e.id]=[{date:addDaysUTC(today(),-5)}];}});
  employees[16].provisionSettings={vlc:{monat3plus:{syMy:70}}};
  zielStore={};for(var m=1;m<=12;m++){var mk=today().slice(0,4)+'-'+('0'+m).slice(-2);zielStore[mk]={};employees.forEach(function(e){zielStore[mk][e.id]={optTag:14,margeOpt:24,weeks:null};});}
  employeeDocuments={e1:[{id:'d1',filename:'Test.pdf',storagePath:'e1/t.pdf',uploadedAt:'2026-01-01'}]};
}`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/*', r => {
  const u = r.request().url();
  if (u.includes('supabase')) return r.fulfill({ body: '/*supabase-stub*/', contentType: 'application/javascript' });
  // Chart.js aus dem lokalen Paket (gleiche Version wie im Board) statt vom CDN
  if (/chart(\.umd)?(\.min)?\.js/i.test(u)) return r.fulfill({ body: fs.readFileSync(path.join(here, 'node_modules', 'chart.js', 'dist', 'chart.umd.js'), 'utf8'), contentType: 'application/javascript' });
  if (u.startsWith('file:') || u.startsWith('blob:') || u.includes('cdnjs') || u.includes('jsdelivr')) return r.continue();
  return r.fulfill({ body: '', status: 200 });
});
await page.addInitScript(MOCK);
await page.goto('file://' + path.resolve(file));
await page.waitForTimeout(1000);
await page.evaluate(new Function('return (' + SETUP + ')()'));

async function step(code) { try { await page.evaluate(code); await page.waitForTimeout(120); } catch (e) { errors.push('Schritt „' + code + '“: ' + e.message); } }

// 1) Rundgang durch alle Bereiche
for (const s of ["selectDashboard()", "dshSetPeriod('weeks')", "dshSetPeriod('years')", "dshSetTP('day')", "dshSetTP('month')", "dshSetCP('week')", "dshSetCK('qa')",
  "selectWiegandSub('overview')", "selectWiegandSub('ziel')", "selectProvisionTeam()", "selectEmp('e1')", "activeTab='coaching';renderMain()", "activeTab='qa';renderMain()",
  "openPerfPopup('e1')", "closeModal('perfPopModal')", "openEmpSetModal('e1')", "closeEmpSetModal()", "view='coaching';renderSidebar();renderMain()", "view='activity';renderMain()",
  "selectSettingsSub('wizards')", "wizToggleOpen('daily')", "wizPreview('daily')", "closeLoginWizard()", "selectSettingsSub('general')", "selectSettingsSub('roles')", "selectSettingsSub('integrations')", "selectSettingsSub('data')", "selectKalender()"]) await step(s);

// 2) Dashboard: alle Kacheln gleich hoch, Filter rechts auf Höhe der Überschrift
await step("selectDashboard()");
const hs = new Set();
for (const tp of ['day', 'week', 'month']) for (const k of ['ze', 'crO', 'crU', 'akt', 'tw']) {
  await page.evaluate(`dshKpi='${k}';dshSetTP('${tp}')`); await page.waitForTimeout(40);
  (await page.evaluate("Array.from(document.querySelectorAll('.dsh-tcs:not(.co) .dsh-tc')).map(e=>Math.round(e.getBoundingClientRect().height))")).forEach(h => hs.add(h));
}
check('Dashboard: Team-Kacheln immer gleich hoch', hs.size === 1, [...hs].join('/'));
const al = await page.evaluate("Array.from(document.querySelectorAll('#mainArea .card-title')).slice(0,3).map(c=>{var t=c.getBoundingClientRect(),s=c.querySelector('.dsh-seg').getBoundingClientRect();return Math.abs((s.top+s.bottom)/2-(t.top+t.bottom)/2);})");
check('Dashboard: Filter auf Höhe der Überschriften', al.length === 3 && al.every(x => x < 2), al.join(','));

// 3) Ziele aus Stammdaten & Provisionsvereinbarung
const tg = await page.evaluate("(function(){var v=employees[16],t=empTargets(v),s=empTargets(employees[0]);return [t.crSyMy.val,s.oem_aktivitaeten.val,s.crYes.dir];})()");
check('Ziele: VLC-SY/MY aus der Vereinbarung', tg[0] === 70, tg[0]);
check('Ziele: Aktivitäten aus der Vereinbarung', tg[1] === 20, tg[1]);
check('Ziele: CR YES ist ein Max.-Wert', tg[2] === 'lte', tg[2]);
await step("openEmpSetModal('e1')");
await page.evaluate("document.getElementById('pv-monat3plus-crYes').value='';saveProvisionSettings('e1')");
check('Ziele: leeres Feld = kein Ziel', await page.evaluate("empTargets(employees[0]).crYes.val") === null);
await step("closeEmpSetModal()");

// 4) Performance-Tabelle: Akt./Std. wird gegen das Ziel geprüft
await step("selectWiegandSub('overview')");
const red = await page.evaluate("Array.from(document.querySelectorAll('td')).filter(td=>(td.getAttribute('onmouseenter')||'').indexOf('Akt./Std.')>=0).slice(0,3).map(td=>td.className)");
check('Performance: Akt./Std. unter Ziel ist markiert', red.length > 0 && red.every(c => c.includes('pf-bad')), red.join(','));

// 5) Namensklick öffnet das Popup, Ansicht bleibt
const nm = await page.$('td[onclick^="openPerfPopup"]');
if (nm) { await nm.click(); await page.waitForTimeout(200); }
check('Performance: Namensklick öffnet das Popup', await page.evaluate("!document.getElementById('perfPopModal').classList.contains('hidden')&&view==='team'"));
await step("closeModal('perfPopModal')");
// 5b) Box „Performance“ (02.12.2026): feste Zahlen aus den Testdaten, Vormonat, Ansicht Einzeln / Monat
const pf = await page.evaluate(`(function(){var r={},vm=new Date(today().slice(0,8)+'01T00:00:00Z');vm.setUTCMonth(vm.getUTCMonth()-1);var mb=monthBoundsUTC(vm.toISOString().slice(0,10),0);overviewSelectedIds=null;overviewDisplayMode='individual';overviewPerfSortKey=null;overviewPerfBoxOpen=true;
  overviewPerfGroup='month';overviewFromDate=mb.from;overviewToDate=mb.to;selectWiegandSub('overview');
  var rows=[].slice.call(document.querySelectorAll('.pf-box .pf-tbl tbody tr')),txt=function(tr,i){return tr.children[i].firstElementChild?tr.children[i].firstElementChild.textContent:'';};
  var e1=rows.filter(function(tr){var d=tr.querySelector('td div[title]');return d&&d.getAttribute('title')==='MA 1';})[0],P=(performance.e1||[]).filter(function(x){return x.date>=mb.from&&x.date<=mb.to;});
  var so=0,sn=0;P.forEach(function(x){so+=x.convOEM;sn+=x.notSuccessful;});r.crFokus=!!e1&&txt(e1,11)===Math.round(so/(so+sn)*100)+' %';
  var sum=document.querySelector('.pf-box .pf-tbl tr.pf-sum'),avg=document.querySelector('.pf-box .pf-tbl tr.pf-avg'),vis=activeOrRecentlyEndedEmployees().filter(function(e){return !e.isPureCoach;}),O=0,H=0;
  vis.forEach(function(e){var L=(performance[e.id]||[]).filter(function(x){return x.date>=mb.from&&x.date<=mb.to;});if(!L.length)return;L.forEach(function(x){O+=x.optGesamt;});H+=perfHoursForDates(e,L.map(function(x){return x.date;}));});
  r.sumOptStd=!!sum&&txt(sum,10)===pfF1(O/H);r.sumOptStdIst=sum?txt(sum,10)+' / '+pfF1(O/H):'';
  r.avgQuoten=!!sum&&!!avg&&[3,4,5,6,7,8,10,11,12,13,14,15].every(function(i){return txt(sum,i)===txt(avg,i);});
  r.trennlinien=getComputedStyle(document.querySelector('.pf-box .pf-tbl thead th:nth-child(7)')).borderLeftStyle!=='solid'&&getComputedStyle(document.querySelector('.pf-box .pf-tbl thead th:nth-child(11)')).borderLeftStyle==='solid'&&document.querySelectorAll('.pf-box .pf-tbl tbody td.pf-bad[onmouseenter*="NE"]').length===0&&document.querySelector('.pf-box').textContent.indexOf('Geschäftsjahr')<0&&document.querySelectorAll('.pf-box .pf-tbl thead th').length===18;
  // Markierung nur bei gepflegtem Ziel (CR Fokus von MA 1)
  var e=employees[0],sv=e.provisionSettings,cell=function(){var tr=[].slice.call(document.querySelectorAll('.pf-box .pf-tbl tbody tr')).filter(function(t){var d=t.querySelector('td div[title]');return d&&d.getAttribute('title')==='MA 1';})[0];return tr?tr.children[11].className:'?';};
  e.provisionSettings={monat3plus:{aktivitaeten:20,crOem:100}};rerenderOverviewContext();r.mitZiel=cell().indexOf('pf-bad')>=0;
  e.provisionSettings={monat3plus:{aktivitaeten:20,crOem:''}};rerenderOverviewContext();r.ohneZiel=cell().indexOf('pf-bad')<0;e.provisionSettings=sv;
  // Unterzeilen in den Ø-Ansichten ohne lange Nachkommastellen
  ['durchschnitt_mitarbeiter','durchschnitt_tag'].forEach(function(m){setOverviewDisplayMode(m);var bad=[].slice.call(document.querySelectorAll('.pf-box .pf-tbl tbody td div:nth-child(2)')).map(function(d){return d.textContent;}).filter(function(t){return /\d[.,]\d{2,}/.test(t.replace(/\d{1,3}(\.\d{3})+/g,'0'));});r['rund_'+m]=bad.length===0;if(bad.length)r['rund_'+m+'_bsp']=bad[0];});
  // Diagramm: Ø-Jahr-Linie, hinterlegter Zeitraum, Klick setzt den Tabellen-Zeitraum
  var cd=window._overviewChartData;r.oJahr=!!cd&&cd.datasets.some(function(d){return d.label==='Ø Jahr';});r.band=!!cd&&!!cd.range;
  overviewDisplayMode='individual';overviewFromDate=null;overviewToDate=null;rerenderOverviewContext();return r;})()`);
check('Performance-Box: CR Fokus = Σ OEM / (Σ OEM + Σ NEF)', pf.crFokus, JSON.stringify(pf));
check('Performance-Box: Σ Opt./Std. = Σ Opt. / Σ Stunden', pf.sumOptStd, pf.sumOptStdIst);
check('Performance-Box: Ø-Zeile Quoten = Σ-Quoten', pf.avgQuoten);
check('Performance-Box: 18 Spalten, Trennlinie vor Opt./Std. (nicht vor OEM), NE/NM/NEF ohne Markierung, kein Untertitel', pf.trennlinien);
check('Performance-Box: Markierung nur bei gepflegtem Ziel', pf.mitZiel && pf.ohneZiel, JSON.stringify({mit:pf.mitZiel,ohne:pf.ohneZiel}));
check('Performance-Box: Unterzeilen in Ø-Ansichten gerundet', pf.rund_durchschnitt_mitarbeiter && pf.rund_durchschnitt_tag, JSON.stringify(pf));
check('Performance-Box: Diagramm mit Ø Jahr und hinterlegtem Zeitraum', pf.oJahr && pf.band);
// 5c) Box 1 Abschlussqualität (Teil 2): feste Rohzeilen im laufenden Monat
//   MA 1: 2 Tage, 20 Aufträge, Marge 2.000 €, Rabatt Telefon 300 € (5×), Shop 50 € (1×), 1 Storno, 1 Widerruf → 17,5 % / 5,0 % / 5,0 %, 30 je 100
//   MA 2: 1 Tag, 40 Aufträge, Marge 4.000 €, Rabatt Telefon 240 € (4×) → 6,0 %; Σ 590 / 6.000 = 9,8 %, 10 Rabatte je 60 Aufträge = 17, Marge vor Rabatt 6.590 €
const pq = await page.evaluate(`(function(){var r={},q=pqRange(),d0=q.von,d1=pbDs(new Date(new Date(q.von+'T12:00:00').getTime()+864e5));
  var raw=[{employee_id:'e1',date:d0,oem_gesamt:10,gesamt_margenerhoehung:1000,oem_rabatte_summe:100,oem_rabatte_anzahl:2,oem_shop_rabatte_summe:50,oem_shop_rabatte_anzahl:1,gesamt_storniert:1,gesamt_widerrufen:0,oem_umsatz:3000},
    {employee_id:'e1',date:d1,oem_gesamt:8,ups_gesamt:2,gesamt_margenerhoehung:1000,oem_rabatte_summe:150,oem_rabatte_anzahl:2,wka_oem_rabatte_summe:50,wka_oem_rabatte_anzahl:1,gesamt_storniert:0,gesamt_widerrufen:1},
    {employee_id:'e2',date:d0,oem_gesamt:40,gesamt_margenerhoehung:4000,ups_rabatte_summe:240,ups_rabatte_anzahl:4}];
  PB.qCache={};PB.qCache[q.von+'|'+q.bis]={t:Date.now(),laedt:false,by:pqAggregate(raw)};PB.open.q=true;PB.qTeam='';PB.ids={};overviewPerfBoxOpen=false;selectWiegandSub('overview');
  var box=document.getElementById('pbBox_q'),rows=box?[].slice.call(box.querySelectorAll('.pq-tbl tbody tr')):[],v=function(tr,i){return tr.children[i].firstElementChild.textContent;};
  r.box=!!box&&box.textContent.indexOf('Abschlussqualität')>=0;r.n=rows.length;
  var e1=rows[0],e2=rows[1],s=rows[2];
  r.e1=!!e1&&e1.children[0].textContent.indexOf('MA 1')===0&&v(e1,1)==='20'&&v(e1,4)==='30'&&v(e1,7)==='17,5 %'&&v(e1,9)==='5,0 %'&&v(e1,10)==='5,0 %'&&v(e1,8)==='€58';
  r.e1Bad=!!e1&&[7,9,10].every(function(i){return e1.children[i].className.indexOf('pf-bad')>=0;});
  r.e2=!!e2&&e2.children[0].textContent.indexOf('MA 2')===0&&v(e2,7)==='6,0 %'&&e2.querySelectorAll('.pf-bad').length===0;
  r.sum=!!s&&s.className==='pf-sum'&&v(s,1)==='60'&&v(s,4)==='17'&&v(s,7)==='9,8 %'&&v(s,11)==='€6,6k'&&s.querySelectorAll('.pf-bad').length===0;
  var ag=rows[3];r.avg=!!ag&&ag.className==='pf-avg'&&v(ag,1)==='30'&&v(ag,7)==='9,8 %';r.zebra=!!e1&&!!e2&&e1.style.background!==e2.style.background&&(s.children[1].getAttribute('style')||'').indexOf('inset 0 2px 0')>=0;
  r.ist=rows.map(function(tr){return [1,4,7,8,9,10,11].map(function(i){return v(tr,i);}).join('/');}).join(' | ');
  r.kachel=!!box&&box.textContent.indexOf('€9,8')>=0&&box.textContent.indexOf('1 Agent darüber')>=0;
  r.status=!!box&&box.textContent.indexOf('1 von 2 Agents')>=0;
  pqSetTeam('SR');r.team=document.getElementById('pbBox_q').textContent.indexOf('Keine Aufträge')>=0;pqSetTeam('alle');
  selectSettingsSub('perfboxen');r.einst=!!document.getElementById('pb-pqRabatt');selectWiegandSub('overview');
  pbToggle('q');r.zu=!PB.open.q&&document.getElementById('pbBox_q').textContent.indexOf('zum Aufklappen klicken')>=0;try{r.gemerkt=JSON.parse(localStorage.getItem('sos_pbOpen')).q===false;}catch(e){r.gemerkt='kein localStorage';}pbToggle('q');
  overviewPerfBoxOpen=true;rerenderOverviewContext();return r;})()`);
check('Abschlussqualität: Box unter „Performance“, nur Agents mit Aufträgen', pq.box && pq.n === 4, JSON.stringify(pq));
check('Abschlussqualität: MA 1 Rabatt/Marge 17,5 %, Storno/Widerruf 5,0 %, 30 Rabatte je 100, Ø Rabatt €58', pq.e1, pq.ist);
check('Abschlussqualität: Markierung über Grenze (Rabatt > 15 %, Storno/Widerruf ≥ 3 %)', pq.e1Bad && pq.e2);
check('Abschlussqualität: Σ erst summieren, dann teilen (9,8 %, 17 je 100, Marge vor Rabatt €6,6k)', pq.sum, pq.ist);
check('Abschlussqualität: Ø-Zeile je Agent (30 Opt., Quote wie Σ), Streifen, Strich über Σ', pq.avg && pq.zebra, pq.ist);
check('Abschlussqualität: Kachel und Statuszeile', pq.kachel && pq.status);
check('Abschlussqualität: Team-Filter SR', pq.team);
check('Abschlussqualität: Einstellungen › Performance-Boxen', pq.einst);
check('Abschlussqualität: zuklappbar, Zustand gemerkt', pq.zu && pq.gemerkt === true, String(pq.gemerkt));
// 5d) Box 2 Heimgeh-Stufen: Stufenwahl, Hochrechnung, Teilzeit-Ziel (Woche vor zwei Wochen, also ohne Reststunden)
//   T1 Teilzeit 20 Std. (Mo–Fr 8–12), je Tag 12 OEM / 8 NEF (CR 60 %), MY 4 von 12 (33 %), 14 Opt. → Stufe 1, Ziel 3,0 × 20 = 60, 70 Opt. → Ziel erreicht
//   T2 Teilzeit 20 Std., 12 OEM / 20 NEF (CR 38 %) → keine Stufe, Ziel Stufe 3 = 3,5 × 20 = 70, Unterzeile „OEM +12 Pkt“
const ph = await page.evaluate(`(function(){var r={},ST=phStufen(pbCfg()),f=function(a,b){var t=phStufeFuer(a,b,ST);return t?t.n:0;};
  r.stufen=[f(62,31),f(56,26),f(51,22),f(49.4,40),f(49.6,19.6),f(70,19.4)].join(',');r.hoch=phHoch(60,20,10);
  var mo=kalAdd(pbRange('woche').von,-14),wh={mo:{von:'08:00',bis:'12:00',pause:0},di:{von:'08:00',bis:'12:00',pause:0},mi:{von:'08:00',bis:'12:00',pause:0},do:{von:'08:00',bis:'12:00',pause:0},fr:{von:'08:00',bis:'12:00',pause:0},sa:{von:'',bis:'',pause:0},so:{von:'',bis:'',pause:0}};
  [['t1','T1 Teilzeit',8],['t2','T2 Teilzeit',20]].forEach(function(x){employees.push({id:x[0],name:x[1],role:'SR',phase:'Aktiv',active:true,standort:'MUC',color:0,hours:20,workHours:wh,startDate:'2025-01-01',targets:{},provisionSettings:{}});
    performance[x[0]]=[0,1,2,3,4].map(function(i){return {date:kalAdd(mo,i),convOEM:12,notSuccessful:x[2],convMY:4,convSY:4,convYes:4,convTW:0,ups_yes:1,wka_gesamt_yes:1,upsNichtErfolgreich:0,wkaOemNichtErfolgreich:0,wkaUpsNichtErfolgreich:0,wkaOemBeendet:0,wkaUpsBeendet:0,optGesamt:14,margeGesamt:300,gesamtAktivitaeten:50};});});
  r.std=phWochenStd(employees.filter(function(e){return e.id==='t1';})[0],mo);
  PB.open.h=true;PB.hMo=mo;PB.ids.h=['t1','t2'];PB.hSort='name';overviewPerfBoxOpen=false;PB.open.q=false;selectWiegandSub('overview');
  var box=document.getElementById('pbBox_h'),rows=box?[].slice.call(box.querySelectorAll('.ph-tbl tbody tr')):[],v=function(tr,i){return tr.children[i].firstElementChild.textContent;},u=function(tr,i){return tr.children[i].children[1]?tr.children[i].children[1].textContent:'';};
  r.ist=rows.map(function(tr){return [1,2,3,4,5,6,7,10].map(function(i){return i===10?tr.children[10].textContent:v(tr,i);}).join('/')+' ['+u(tr,0)+' | '+u(tr,5)+']';}).join(' || ');
  var a=rows[0],b=rows[1],s=rows[2];
  r.t1=!!a&&v(a,1)==='70'&&v(a,2)==='3,5'&&v(a,3)==='60 %'&&v(a,4)==='33 %'&&v(a,5)==='Stufe 1'&&v(a,6)==='60'&&v(a,7)==='0'&&a.children[10].textContent==='Ziel erreicht'&&u(a,0).indexOf('20 Std./Woche')>=0;
  r.t2=!!b&&v(b,3)==='38 %'&&v(b,5)==='keine'&&v(b,6)==='70'&&u(b,5).indexOf('OEM +12 Pkt')>=0&&b.children[10].textContent==='CR fehlt'&&b.children[3].className.indexOf('pf-bad')>=0;
  r.sum=!!s&&s.className==='pf-sum'&&v(s,1)==='140'&&v(s,6)==='130';
  var ag=rows[3];r.avg=!!ag&&ag.className==='pf-avg'&&v(ag,1)==='70'&&v(ag,6)==='65';
  r.def=phDef(employees).list.every(function(e){return e.role!=='VLC';})&&phDef(employees).list.some(function(e){return e.id==='t1';});
  PB.ids.h=null;PB.hMo=null;PB.hSort='status';PB.open.q=true;overviewPerfBoxOpen=true;
  employees=employees.filter(function(e){return e.id!=='t1'&&e.id!=='t2';});delete performance.t1;delete performance.t2;rerenderOverviewContext();return r;})()`);
check('Heimgeh-Stufen: Stufenwahl (CR gerundet, kleinste Menge zuerst)', ph.stufen === '1,2,3,0,3,0', ph.stufen);
check('Heimgeh-Stufen: Hochrechnung 60 Opt. in 20 Std. + 10 Std. Rest = 90', ph.hoch === 90, ph.hoch);
check('Heimgeh-Stufen: Teilzeit 20 Std./Woche → Ziel Stufe 1 = 60, 70 Opt. = Ziel erreicht', ph.std === 20 && ph.t1, ph.ist);
check('Heimgeh-Stufen: CR fehlt → Ziel Stufe 3 = 70, fehlende Punkte in der Unterzeile', ph.t2, ph.ist);
check('Heimgeh-Stufen: Σ-Zeile (140 Opt., Ziele 130)', ph.sum, ph.ist);
check('Heimgeh-Stufen: Ø-Zeile (70 Opt., Ziel 65 je Agent)', ph.avg, ph.ist);
check('Heimgeh-Stufen: Standard-Agents Olching ohne VLC', ph.def);
// 5e) Box 3 Formkurve: Δ und Trend-Regel (−10 % / −3 Pkt, 2+ KPIs), Grenzen gerundet wie angezeigt
//   K1 vorher 4 Wochen je Werktag 32 Opt., 12 OEM / 8 NEF, Marge 800 → 4,0 Opt./Std., 60 %, €25; jetzt 28 Opt., 14 / 11, Marge 700 → 3,5, 56 %, €25
//   → Opt./Std. −12,5 % und CR Fokus −4 Pkt = 2 KPIs → „fällt ab“ mit Knopf „Weekly planen“
const pk = await page.evaluate(`(function(){var r={},c=pbCfg(),v={tage:20,oph:4,cf:60,cm:30,mpo:25},t=function(j,vv){return pkTrend(vv||v,j,c).trend;};
  r.regel=[t({oph:3.5,cf:56,cm:29,mpo:24}),t({oph:4.5,cf:64,cm:30,mpo:25}),t({oph:4.5,cf:56,cm:30,mpo:25}),t({oph:3.62,cf:57,cm:30,mpo:25}),t({oph:3.6,cf:57,cm:30,mpo:25}),t({oph:3,cf:50,cm:20,mpo:20},{tage:7,oph:4,cf:60,cm:30,mpo:25}),pkTrend(null,{oph:3},c).trend].join(',');
  var d=pkTrend(v,{oph:3.5,cf:56,cm:29,mpo:24},c).d;r.delta=[d.oph,d.cf,d.cm,d.mpo].join('/');
  var P=pkPerioden(4),rows=[],mk=function(von,bis,o){for(var x=von;x<=bis;x=kalAdd(x,1)){var w=new Date(x+'T12:00:00').getDay();if(w===0||w===6)continue;rows.push({date:x,optGesamt:o[0],convOEM:o[1],notSuccessful:o[2],convMY:3,convSY:3,convYes:4,convTW:0,ups_yes:0,wka_gesamt_yes:0,upsNichtErfolgreich:0,wkaOemNichtErfolgreich:0,wkaUpsNichtErfolgreich:0,wkaOemBeendet:0,wkaUpsBeendet:0,margeGesamt:o[3],gesamtAktivitaeten:60});}};
  mk(P.v.von,P.v.bis,[32,12,8,800]);mk(P.j.von,P.j.bis,[28,14,11,700]);
  employees.push({id:'k1',name:'K1 Test',role:'SR',phase:'Aktiv',active:true,color:0,hours:40,startDate:'2025-01-01',targets:{},provisionSettings:{}});performance.k1=rows;
  PB.open.k=true;PB.ids.k=['k1'];PB.kWin='4';PB.kF='alle';overviewPerfBoxOpen=false;PB.open.q=false;PB.open.h=false;selectWiegandSub('overview');
  var box=document.getElementById('pbBox_k'),tr=box?[].slice.call(box.querySelectorAll('.pk-tbl tbody tr')):[],a=tr[0],v1=function(i){return a.children[i].firstElementChild?a.children[i].firstElementChild.textContent:a.children[i].textContent;};
  r.ist=a?[1,2,3,4,5,6,7,8,9,10].map(v1).join(' | '):'';
  r.zeile=!!a&&v1(1)==='3,5'&&v1(2)==='▼ −12 %'&&v1(3)==='56 %'&&v1(4)==='▼ −4 Pkt'&&v1(6)==='± 0 Pkt'&&v1(7)==='€25'&&v1(10).indexOf('fällt ab')>=0&&a.children[2].className.indexOf('pf-bad')>=0&&a.children[4].className.indexOf('pf-bad')>=0;
  r.weekly=!!a&&!!a.querySelector('button.pk-weekly[onclick*="pkWeekly(\\'k1\\')"]');
  r.sum=!!tr[1]&&tr[1].className==='pf-sum'&&tr[1].children[1].firstElementChild.textContent==='3,5';
  r.avg=!!tr[2]&&tr[2].className==='pf-avg'&&tr[2].children[1].firstElementChild.textContent==='3,5';
  r.kachel=!!box&&box.textContent.indexOf('vorher 4,0')>=0;
  pkSetF('auf');r.filter=document.getElementById('pbBox_k').textContent.indexOf('Niemand steigt')>=0;pkSetF('alle');
  PB.ids.k=null;PB.open.q=true;PB.open.h=true;overviewPerfBoxOpen=true;employees=employees.filter(function(e){return e.id!=='k1';});delete performance.k1;rerenderOverviewContext();return r;})()`);
check('Formkurve: Trend-Regel (fällt ab, steigt, stabil, Grenze gerundet, zu wenig Daten, neu)', pk.regel === 'fällt ab,steigt,stabil,stabil,fällt ab,zu wenig Daten,neu', pk.regel);
check('Formkurve: Δ Opt./Std. −12,5 %, CR −4 / −1 Pkt, Marge/Opt. −4 %', pk.delta === '-12.5/-4/-1/-4', pk.delta);
check('Formkurve: Zeile K1 (3,5 / ▼ −12 % / 56 % / ▼ −4 Pkt), Markierung, Trend „fällt ab“', pk.zeile, pk.ist);
check('Formkurve: Knopf „Weekly planen“ bei „fällt ab“', pk.weekly);
check('Formkurve: Σ Team und Kachel mit Vorher-Wert', pk.sum && pk.kachel);
check('Formkurve: Ø-Zeile unter Σ Team', pk.avg);
const pkOem = await page.evaluate(`(function(){var z=function(fN,fD,oN,oD){return {opt:10,h:5,marge:100,my:1,q:3,fN:fN,fD:fD,oN:oN,oD:oD};};
  var T=pkTeam([{t:{d:{}},v:z(1,10,6,10),j:z(1,10,6,10)},{t:{d:{}},v:z(9,10,4,10),j:z(9,10,4,10)}]);return Math.round(T.j.cf);})()`);
check('Σ/Ø: CR Fokus immer als CR OEM (auch bei UPS-Fokus einzelner Agents)', pkOem === 50, String(pkOem));
check('Formkurve: Filter „Steigen“', pk.filter);


// 6) Browser-Zurück springt in die vorherige Maske
for (const s of ["selectDashboard()", "selectWiegandSub('overview')", "selectEmp('e1')"]) await step(s);
await page.evaluate('history.back()'); await page.waitForTimeout(400);
check('Navigation: Zurück führt zur Performance', await page.evaluate("view==='team'&&wiegandView==='overview'"));

// 7) Dokument öffnen (PDF-Vorschau im Board)
await step("selectEmp('e1')"); await step("openEmpDocument('d1')"); await page.waitForTimeout(300);
check('Dokumente: PDF öffnet im Board', await page.evaluate("!!document.querySelector('#docPrevOv iframe')"));
await step("closeDocPreview()");

// 7b) Menü „Telefonate“: Banner-Folie + vier Boxen mit Testdaten (Prüfwerte 24.11.2026)
await page.evaluate(`(function(){
  var D={
    trichter:{erstanruf:25357,err1:11572,nicht_err:13785,rueck:2275,angen:1271,verloren:1004,gleich_1:1038,median_min:14},
    agenten:[{employee_id:'e1',wv:218,err:93,mb:67,ne:58,wg:20,klingel_ne:24,gz_aus:11280,ein_ang:5,gz_ein:360},
             {employee_id:'e2',wv:279,err:116,mb:64,ne:99,wg:30,klingel_ne:17,gz_aus:10260,ein_ang:22,gz_ein:2820}],
    versuche:{versuche:[{n:1,kunden:25357,err:11572,mb:6957,wg:3046,na:3782,rueck:1426,median_std:null,gespraech_avg:137},{n:2,kunden:9618,err:2242,mb:3506,wg:2008,na:1862,rueck:488,median_std:2.49,gespraech_avg:129}],
      ab4:{anrufe:5872,err:545,mb:1908,wg:2398,na:1021,median_std:2.39,gespraech_avg:115},gesamt:{kunden:25357,err:15251,err1:11572,err2:2242,err3:892,err4:545,nie:10106,nur_einmal:4167,rueckrufer:2275}},
    eingang:[{k:today(),n:448,a800:247,a831:4}],
    eingang_kacheln:{n:7229,ang:2872,gruppen:[{g:'800',n:7103,ang:2845},{g:'831',n:126,ang:27}],kern:{n:6673,ang:2856},von:[{employee_id:'e1',n:130}],gespraech_avg:134,warte_ang_avg:11,warte_auflegen_avg:42,
      gewartet:{u15:584,m15_59:2873,ab60:900},verpasst:{n:4357,angerufen:1497,durch:805,kein:1962,unbekannt:93},ausser:{n:556,ang:16,ab17:330,fr14:176,we:30,vor8:20},heute:{n:69,ueber2:55}},
    heatmap:[{wd:1,std:9,n:1673,ok:619},{wd:5,std:12,n:303,ok:127},{wd:2,std:10,n:12,ok:3}]};
  D.agent_stunden={z:[{employee_id:'e2',std:8,wv:11,err:2,mb:4,ne:5,gz_aus:400,gz_err:300,ein_ang:0,gz_ein:0},{employee_id:'e2',std:9,wv:39,err:18,mb:9,ne:12,gz_aus:2000,gz_err:1800,ein_ang:3,gz_ein:400},
      {employee_id:'e1',std:16,wv:37,err:11,mb:12,ne:14,gz_aus:1500,gz_err:1300,ein_ang:1,gz_ein:120}],tage:[{employee_id:'e1',n:1},{employee_id:'e2',n:1}],
    crm:[{employee_id:'e1',std:16,opt:7,nerf:2,nerf_oem:2,nm:null}],crm_neu_ab:null};
  // Abschnitt 11: je Mitarbeiter und Tag (letzte 3 Tage des Monats bis heute); e2 je Tag 100 Telefonate, e1 je Tag 60 → Team-Ø 80
  var ds=telDates(telRange('monat')).slice(-3);D.agent_tage=[];
  ds.forEach(function(t){D.agent_tage.push({employee_id:'e1',tag:t,wv:58,err:20,mb:15,ne:23,kl_sum:300,kl_n:10,gz_aus:3000,ein_ang:2,gz_ein:200});
    D.agent_tage.push({employee_id:'e2',tag:t,wv:95,err:40,mb:25,ne:30,kl_sum:600,kl_n:20,gz_aus:6000,ein_ang:5,gz_ein:500});});
  window.__ds=ds;
  // Abschnitt 12: letzte Arbeitstage der Person (3 Tage bis gestern), je Tag 9–10: 20 Wahlv., 15–16: 10 Wahlv. + 2 angenommen → Ø 32 je Tag
  var g=telGestern(),pt=[g,telDs(new Date(telD(g).getTime()-86400000)),telDs(new Date(telD(g).getTime()-2*86400000))];
  D.person={tage:pt,z:[],crm:[{tag:g,std:9,opt:3,nerf:1,nm:null}],ticks_ab:g,crm_neu_ab:null};
  pt.forEach(function(t){D.person.z.push({tag:t,std:9,wv:20,err:8,mb:6,ne:6,gz_aus:900,gz_err:850,ein_ang:0,gz_ein:0},{tag:t,std:15,wv:10,err:4,mb:3,ne:3,gz_aus:400,gz_err:380,ein_ang:2,gz_ein:150});});
  window.__pt=pt;
  sb.rpc=function(name,args){return Promise.resolve({data:name==='telefonate_person'?D.person:name==='telefonate_agent_tage'?D.agent_tage:name==='telefonate_agent_stunden'?D.agent_stunden:name==='telefonate_daten'?D[args.p_art]:name==='telefonate_stunden'?{tage:1,stunden:[{std:9,wv:30,err:14,mb:9,ne:7,klingel_ne:33,gz_aus:1233,ein_ang:0,gz_ein:0},{std:15,wv:28,err:15,mb:7,ne:6,klingel_ne:34,gz_aus:2180,ein_ang:1,gz_ein:95}]}:[],error:null});};
  TEL.cache={};
})()`);
await step("selectTelefonate()"); await page.waitForTimeout(400);
check('Telefonate: Ansicht und Banner-Folie 8', await page.evaluate("view==='telefonate'&&bannerViewMode==='telefonate'&&_bannerRotationOrder.indexOf('telefonate')===7&&document.getElementById('gBan').textContent.indexOf('Erstanruf')>=0"));
check('Telefonate: vier Boxen', await page.evaluate("document.querySelectorAll('#mainArea section').length") === 4);
check('Telefonate: Box 1 zählt Wahlversuche + angenommene (218+5=223, 279+22=301)', await page.evaluate("document.getElementById('mainArea').textContent.indexOf('301')>=0&&document.getElementById('mainArea').textContent.indexOf('223')>=0"));
// Abschnitt 10: Zeilen unter dem Diagramm und Tabelle „Stunden je Mitarbeiter“
check('Telefonate 10.1: Zeilen unter dem Diagramm nur Gespr.-Zeit, Wahlv./Std., Agents (Wahlv./CRM und N. err. Abw. in der Tabelle)', await page.evaluate("Array.prototype.map.call(document.querySelectorAll('#mainArea section')[0].querySelectorAll('span[style*=\"letter-spacing:.08em;text-transform:uppercase\"]'),function(x){return x.textContent;}).join('|')") === 'Gespr.-Zeit|Wahlv. / Std.|Agents');
check('Telefonate 10.2: Tabelle mit Spalten Wahlv./CRM und N. err. Abw., Zeilen 58 px', await page.evaluate("(function(){var t=document.querySelector('#mainArea table');if(!t)return false;var th=t.querySelectorAll('th'),tr=t.querySelector('tbody tr'),c=tr.children;return th.length===20&&th[18].textContent==='Wahlv./ CRM'&&th[19].textContent==='N. err.Abw.'&&/^\\d+,\\d\\d/.test(c[18].textContent)&&/^[+−±]/.test(c[19].textContent)&&[].slice.call(t.querySelectorAll('tbody tr')).every(function(r){return Math.round(r.getBoundingClientRect().height)===58;});})()"));
check('Performance-Tabelle: Zeilenhöhe 58 px (CSS)', await page.evaluate("(function(){var d=document.createElement('div');d.innerHTML='<table style=\"border-collapse:collapse\"><tbody><tr class=\"perf-data-row\"><td>x</td></tr><tr class=\"perf-sum-row\"><td>x</td></tr></tbody></table>';document.body.appendChild(d);var h=[].slice.call(d.querySelectorAll('tr')).map(function(r){return Math.round(r.getBoundingClientRect().height);});d.remove();return h.join(',')==='58,58';})()"));
check('Telefonate: schwarze Trennlinie über Σ Team', await page.evaluate("(function(){var r=[].slice.call(document.querySelectorAll('#mainArea table tbody tr'));var s=r[r.length-2];return !!s&&s.textContent.indexOf('Σ Team')===0&&getComputedStyle(s.children[1]).boxShadow.indexOf('rgb(58, 56, 51)')>=0;})()"));
check('Telefonate 10.2: Tabelle mit Σ Team und Ø je Agent, ohne Überschrift und Box-Fußnote', await page.evaluate("(function(){var t=document.getElementById('mainArea').textContent;return t.indexOf('Stunden je Mitarbeiter')<0&&t.indexOf('Zahl im Balken')<0&&t.indexOf('Σ Team · 2 Agents')>=0&&t.indexOf('Ø je Agent')>=0;})()"));
check('Telefonate 12.4: Tabelle 10 px unter dem Diagramm, Kennzahl-Auswahl im Kopf von Box 1', await page.evaluate("(function(){var sec=document.querySelectorAll('#mainArea section')[0],t=sec.querySelector('table'),g=sec.querySelector('div[style*=\"background:#EFECE5;border-radius:14px\"]');if(!t||!g)return false;var w=t.parentNode.parentNode;return w.previousElementSibling===g&&w.style.marginTop==='10px'&&!!sec.firstElementChild.querySelector('#dd_telStK');})()"));
check('Telefonate 10.2: Erreicht 08–09 = 2 (11), 18 %', await page.evaluate("(function(){var c=[].slice.call(document.querySelectorAll('#mainArea td.tel-tip')).filter(function(x){return (x.dataset.tip||'').indexOf('08–09')>=0&&(x.dataset.tip||'').indexOf('Erreicht: 2 von 11')>=0;})[0];return !!c&&c.textContent.replace(/\\s+/g,' ').trim()==='2 (11)18 %';})()"));
check('Telefonate 10.2: Mitarbeiter 150 px, alle übrigen Spalten gleich breit, Tabelle füllt die Box', await page.evaluate("(function(){var t=document.querySelector('#mainArea table');if(!t)return false;var th=[].slice.call(t.querySelectorAll('th')),w=th.slice(1).map(function(x){return x.getBoundingClientRect().width;}),mn=Math.min.apply(null,w),mx=Math.max.apply(null,w),box=t.parentNode.getBoundingClientRect().width;return getComputedStyle(t).tableLayout==='fixed'&&th.length===20&&Math.round(th[0].getBoundingClientRect().width)===150&&mx-mn<1&&Math.abs(t.getBoundingClientRect().width-Math.max(box,1300))<1&&th[0].style.boxSizing==='border-box';})()"));
check('Telefonate 10.2: „Nicht möglich“ ausgegraut bis Umstellung', await page.evaluate("!!document.querySelector('#dd_telStK .dd-opt[aria-disabled=\"true\"]')"));
await step("telSetStK('op')");
check('Telefonate 10.2: Optimiert 16–17 = 7 (11)', await page.evaluate("[].slice.call(document.querySelectorAll('#mainArea td.tel-tip')).some(function(x){return (x.dataset.tip||'').indexOf('16–17')>=0&&x.textContent.indexOf('7 (11)')===0;})"));
check('Telefonate 10.2: 3 schwächste Werte (niedrig bzw. hoch)', await page.evaluate("JSON.stringify(telSchwach3([5,1,3,2,4],false))==='{\"1\":1,\"2\":1,\"3\":1}'&&JSON.stringify(telSchwach3([5,1,null,2,4],true))==='{\"0\":1,\"3\":1,\"4\":1}'&&JSON.stringify(telSchwach3([1,2,3],false))==='{}'"));
// Kennzahl „Angenommen 800/831“ und „Gesamt“ inkl. angenommener Anrufe (e2, 09–10: 39 Wahlversuche + 3 angenommen)
await step("telSetStK('g')");
check('Telefonate: Kennzahl Gesamt zählt angenommene 800/831 mit (09–10 = 42)', await page.evaluate("[].slice.call(document.querySelectorAll('#mainArea td.tel-tip')).some(function(x){var t=x.dataset.tip||'';return t.indexOf('09–10')>=0&&t.indexOf('Telefonate: 42')>=0&&x.textContent.indexOf('42')===0;})"));
await step("telSetStK('an')");
check('Telefonate: Kennzahl Angenommen 800/831 (09–10 = 3 (42), 7 %)', await page.evaluate("!!document.querySelector('#dd_telStK .dd-opt[data-search=\"angenommen 800/831\"]')&&[].slice.call(document.querySelectorAll('#mainArea td.tel-tip')).some(function(x){return (x.dataset.tip||'').indexOf('Angenommen 800/831: 3 von 42')>=0&&x.textContent.replace(/\\s+/g,' ').trim()==='3 (42)7 %';})"));
await step("telSetStK('er')"); await step("ddPick('telAgA','telPickAgA','E:e1')");
// Abschnitt 12: Person – Rahmen = eigener Ø der letzten Arbeitstage, unter dem Diagramm nur die Achse, darunter Tabelle je Arbeitstag
check('Telefonate 12.1/12.2: Person Tag mit eigenem Stunden-Ø (Rahmen, Legende, Status), nur Achse „Uhrzeit“', await page.evaluate("(function(){var sec=document.querySelectorAll('#mainArea section')[0],t=sec.textContent,lab=Array.prototype.map.call(sec.querySelectorAll('span[style*=\"letter-spacing:.08em;text-transform:uppercase\"]'),function(x){return x.textContent;}).join('|');return sec.querySelectorAll('span[style*=\"1.5px dashed #8E8274\"]').length===2&&t.indexOf('Ø MA · 3 Arbeitstage')>=0&&t.indexOf('über dem eigenen Stunden-Ø')>=0&&lab==='Uhrzeit'&&t.indexOf('Team-Ø')<0;})()"));
check('Telefonate 12.3: Personentabelle je Arbeitstag (neuester oben, Σ 3 Arbeitstage, Ø je Tag), Kennzahl-Auswahl auch bei Person', await page.evaluate("(function(){var sec=document.querySelectorAll('#mainArea section')[0],t=sec.querySelector('table');if(!t)return false;var rows=t.querySelectorAll('tbody tr'),txt=sec.textContent;return t.querySelector('th').textContent==='Tag'&&rows.length===5&&rows[0].textContent.indexOf(telDM(window.__pt[0]))>=0&&rows[0].textContent.indexOf('32 Telefonate')>=0&&txt.indexOf('Σ 3 Arbeitstage')>=0&&txt.indexOf('Ø je Tag')>=0&&!!document.getElementById('dd_telStK');})()"));
await step("telSetStK('op')");
check('Telefonate 12.3: CRM je Stunde nur ab erstem Tick, davor Strich mit Hinweis', await page.evaluate("(function(){var c=[].slice.call(document.querySelectorAll('#mainArea table td.tel-tip'));return c.some(function(x){return (x.dataset.tip||'').indexOf('CRM-Werte je Stunde erst ab')>=0;})&&c.some(function(x){return (x.dataset.tip||'').indexOf('Optimiert: 3 bei 8')>=0;});})()"));
await step("telSetStK('er')");
// Person Monat = eine Säule je Tag (max. 110 px), Rahmen = eigener Ø 32 je Tag, e2 jeden Tag darüber (100 > 32)
await step("ddPick('telAgA','telPickAgA','E:e2')"); await step("telSetPer('monat')");
check('Telefonate 12.1: Person Monat je Tag, eigener Ø 32, alle Tage darüber, nur Achse „Tag“, Tabelle darunter', await page.evaluate("(function(){var sec=document.querySelectorAll('#mainArea section')[0],t=sec.textContent,n=window.__ds.length,cols=sec.querySelectorAll('div.tel-tip[style*=\"max-width:110px\"]'),lab=Array.prototype.map.call(sec.querySelectorAll('span[style*=\"letter-spacing:.08em;text-transform:uppercase\"]'),function(x){return x.textContent;}).join('|');return cols.length===n&&t.indexOf(telN(100*n)+' Telefonate an '+n+' Tagen')>=0&&t.indexOf(n+' von '+n+' Tagen')>=0&&t.indexOf('über dem eigenen Ø von 32')>=0&&cols[0].dataset.tip.indexOf('Ø MA 32,0')>=0&&lab==='Tag'&&!!sec.querySelector('table');})()"));
// Abschnitt 11.1: Team Monat, Schalter Gesamt | Ø je Einsatztag, Zeile Einsatztage, Ø-Linie = alle Telefonate ÷ alle Einsatztage
await step("ddPick('telAgA','telPickAgA','T:')"); await step("telSetAvg('et')");
check('Telefonate 11.1: Ø je Einsatztag (Säule 301÷n, Ø-Linie 524÷2n, Zeile Einsatztage)', await page.evaluate("(function(){var sec=document.querySelectorAll('#mainArea section')[0],t=sec.textContent,n=window.__ds.length;return t.indexOf('Ø je Einsatztag')>=0&&t.indexOf('Einsatztage')>=0&&t.indexOf('Ø Telefonate Team · '+telN(524/(2*n)))>=0&&t.indexOf(telN(301/n))>=0&&!!sec.querySelector('table');})()"));
await step("telSetAvg('ges')"); await step("telSetPer('tag')");
check('Telefonate 11.1: Schalter nur bei Woche/Monat', await page.evaluate("document.querySelectorAll('#mainArea section')[0].firstElementChild.textContent.indexOf('Ø je Einsatztag')<0"));
check('Telefonate: Eingehend „ohne Nummer“ sichtbar', await page.evaluate("document.getElementById('mainArea').textContent.indexOf('ohne Nummer')>=0"));
await step("telToggle('a')");
check('Telefonate: Box zuklappbar', await page.evaluate("!TEL.a&&document.getElementById('mainArea').textContent.indexOf('zum Aufklappen klicken')>=0"));
for (const s of ["telToggle('a')", "telSetPer('monat')", "ddPick('telAgA','telPickAgA','T:VLC')", "ddPick('telAgA','telPickAgA','E:e1')", "telSetPer('woche')", "ddPick('telAgA','telPickAgA','T:')", "telSetVper('jahr')", "telSetEper('wochen')", "telSetEper('monate')", "telSetDir('ein')", "telSetDir('aus')", "ddToggle('telVs')", "ddPick('telVs','telSetAtt','2')", "ddToggle('telAg')", "ddPick('telAg','telPickAgents','T:SE')", "ddPick('telAg','telPickAgents','E:e1')", "ddPick('telAg','telPickAgents','T:')", "selectSettingsSub('telefonate')"]) await step(s);
check('Telefonate: Einstellungen › Telefonate', await page.evaluate("settingsView==='telefonate'&&!!document.getElementById('tel-grenze')"));

// 8) Paralleles Laden: alle Zeilen vollstaendig und ohne Doppelte
const par = await page.evaluate(`(async function(){
  var rows=[];for(var i=0;i<2500;i++)rows.push({employee_id:'e'+(i%20),date:'d'+String(i).padStart(5,'0')});
  var real=sb;
  sb={from:function(){var q={_c:false,_r:null,select:function(c,o){if(o&&o.head)q._c=true;return q;},order:function(){return q;},range:function(a,b){q._r=[a,b];return q;},
    then:function(res,rej){return Promise.resolve(q._c?{count:rows.length,data:null,error:null}:{data:rows.slice(q._r[0],q._r[1]+1),error:null}).then(res,rej);}};return q;}};
  try{var r=await selectAllParallel('performance','*',['employee_id','date']);}finally{sb=real;}
  var keys=new Set(r.data.map(function(x){return x.date;}));return [r.data.length,keys.size];
})()`);
check('Laden: parallel vollständig (2500 Zeilen)', par[0] === 2500 && par[1] === 2500, par.join('/'));

// 9) Sitzung: Anmeldung gilt nur heute (max. 12 h), Abmeldung nach 4 h Inaktivität mit Vorwarnung
const sess = await page.evaluate(`(async function(){
  function S(h){return {user:{last_sign_in_at:new Date(Date.now()-h*3600000).toISOString()}};}
  var y=new Date();y.setDate(y.getDate()-1);y.setHours(12,0,0,0);
  var res={heute:_sessExpired(S(0.1)),gestern:_sessExpired({user:{last_sign_in_at:y.toISOString()}}),zwoelf:_sessExpired(S(12.5))};
  var realGet=sb.auth.getSession,realOut=sb.auth.signOut,out=0;
  sb.auth.getSession=function(){return Promise.resolve({data:{session:S(0.1)}});};
  sb.auth.signOut=function(){out++;return new Promise(function(){});};
  localStorage.setItem('sos_lastActivity',String(Date.now()-239*60000));_sessionWatch();await new Promise(r=>setTimeout(r,50));
  res.warnung=!!document.getElementById('idleWarn');
  localStorage.setItem('sos_lastActivity',String(Date.now()-241*60000));_sessionWatch();await new Promise(r=>setTimeout(r,50));
  res.abgemeldet=out>0;
  sb.auth.getSession=realGet;sb.auth.signOut=realOut;var w=document.getElementById('idleWarn');if(w)w.remove();localStorage.setItem('sos_lastActivity',String(Date.now()));
  return res;})()`);
check('Sitzung: heutige Anmeldung bleibt gültig', sess.heute === false);
check('Sitzung: Anmeldung von gestern läuft ab', sess.gestern === true);
check('Sitzung: nach 12 Stunden läuft sie ab', sess.zwoelf === true);
check('Sitzung: Vorwarnung kurz vor 4 Stunden Inaktivität', sess.warnung === true);
check('Sitzung: Abmeldung nach 4 Stunden Inaktivität', sess.abgemeldet === true);


// 10) Kalender: Ansichten, Regeln, Urlaubskonto, Genehmigen
await step("selectKalender()");
for (const v of ['woche', 'jahr', 'team', 'monat']) await step(`kalSetView('${v}')`);
await step("kalSetPane('gen')"); await step("kalSetPane('plan')"); await step("kalLocToggle('MUC')"); await step("kalLocToggle('MUC')");
const kal = await page.evaluate(`(function(){
  var t=today(),d=function(n){return addDaysUTC(t,n);},y=t.slice(0,4);
  var f30=d(30);while(![1,2,3,4].every(function(i){return kalWorkday(employees[i],f30);}))f30=addDaysUTC(f30,1); // Werktag für alle (z. B. nicht 24.12.)
  employees[0].urlaub={};employees[0].urlaub[y]={anspruch:28,flex:5,uebertrag:0,vorher_genommen:10};
  absences=[{id:'k1',employeeId:'e2',art:'urlaub',von:f30,bis:f30,halb:false,status:'genehmigt',eingereichtAm:d(-5)},
    {id:'k2',employeeId:'e3',art:'urlaub',von:f30,bis:f30,halb:false,status:'genehmigt',eingereichtAm:d(-5)},
    {id:'k3',employeeId:'e4',art:'urlaub',von:f30,bis:f30,halb:false,status:'offen',eingereichtAm:d(-5)},
    {id:'k4',employeeId:'e1',art:'urlaub',von:d(3),bis:d(3),halb:false,status:'offen',eingereichtAm:t}];
  renderKalender();
  var kurz=kalEval({employeeId:'e1',art:'urlaub',von:d(3),bis:d(3),halb:false}).H.some(function(h){return /Flex Day/.test(h.h);});
  var frei=kalEval({employeeId:'e5',art:'urlaub',von:f30,bis:f30,halb:false}).H.some(function(h){return /3 oder mehr andere frei/.test(h.h);});
  var wd=d(1);while(!kalWorkday(employees[4],wd))wd=addDaysUTC(wd,1);var kr=kalEval({employeeId:'e5',art:'krank',von:wd,bis:wd,halb:false}).H.some(function(h){return /50 %/.test(h.h);});
  var vor=kalKonto('e1').tk;
  kalDecide('k4',true);var fx=absences.find(function(a){return a.id==='k4';});
  var vlc=Object.values(valenciaFeiertage(+y)).indexOf('San José (Fallas)')>=0&&kalHol(y+'-12-08','VLC')!==''&&kalHol(y+'-12-08','MUC')==='';
  return {kurz:kurz,frei:frei,kr:kr,vor:vor,flex:fx.status+'/'+fx.art,vlc:vlc,html:!!document.querySelector('.kal-mg')};})()`);
check('Kalender: Monatsansicht wird gezeichnet', kal.html);
check('Kalender: weniger als 15 Arbeitstage Vorlauf = Flex Day', kal.kurz);
check('Kalender: Hinweis bei 3 anderen frei', kal.frei);
check('Kalender: Krank mit 50-%-Hinweis', kal.kr);
check('Kalender: „vor dem Kalender genommen“ zählt ins Konto', kal.vor === 10, kal.vor);
check('Kalender: Genehmigen bei kurzem Vorlauf zählt als Flex Day', kal.flex === 'genehmigt/flex', kal.flex);
check('Kalender: Feiertage Valencia nur für VLC', kal.vlc);
const kalF = await page.evaluate(`(function(){
  view='coaching';renderMain();var coach=!!document.querySelector('#mainArea .kal-wv,#mainArea .kal-mg');
  view='kalender';KAL.view='monat';KAL.hide={};renderMain();KAL.cur=today();renderKalender();var vor=document.querySelectorAll('#mainArea .kal-mg .kal-ch.kal-f').length;
  kalFilt('flex');var nach=document.querySelectorAll('#mainArea .kal-mg .kal-ch.kal-f').length;kalFilt('*');
  return {coach:coach,vor:vor,nach:nach};})()`);
const kalR = await page.evaluate(`(function(){var t=today();protocols['e1']=(protocols['e1']||[]).concat([{id:'rz1',date:kalRef(),uhrzeit:'10:00',endUhrzeit:'11:00',type:'Weekly',status:'geplant'}]);
  KAL.view='team';KAL.cur=t;renderKalender();var team=document.querySelectorAll('#mainArea .kal-tl [data-krz]').length;
  KAL.view='woche';KAL.cur=kalRef();renderKalender();var wk=document.querySelectorAll('#mainArea .kal-wv [data-sid="rz1"] [data-krz]').length;return {team:team,wk:wk};})()`);
check('Kalender: Griffe zum Verlängern an Sessions', kalR.wk === 2, kalR.wk);
const kalG = await page.evaluate(`(function(){var d=kalRef();['e1','e2','e3'].forEach(function(id){protocols[id]=(protocols[id]||[]).concat([{id:'g_'+id,date:d,uhrzeit:'14:00',endUhrzeit:'15:00',type:'Product Training',status:'geplant',groupId:'GX'}]);});
  view='kalender';var ent=kalSess(d).filter(function(o){return o.p.groupId==='GX';});kalMoveSes('e1','g_e1',d,'16:00');
  var moved=['e1','e2','e3'].every(function(id){return protocols[id].find(function(p){return p.id==='g_'+id;}).uhrzeit==='16:00';});
  return {n:ent.length,cnt:ent[0]?ent[0].n:0,moved:moved};})()`);
check('Kalender: Gruppencoaching ist ein Termin', kalG.n === 1 && kalG.cnt === 3, kalG.n + '/' + kalG.cnt);
check('Kalender: Gruppencoaching verschiebt alle Teilnehmer', kalG.moved);
const kalRg = await page.evaluate(`(function(){var t=today(),d=function(n){return addDaysUTC(t,n);};
  var halb=kalHalb({halb:true,halbTeil:'nm'})===' ½ NM';
  var wd=d(40);while(!kalWorkday(employees[4],wd))wd=addDaysUTC(wd,1);
  absences=absences.concat([{id:'r1',employeeId:'e2',art:'urlaub',von:wd,bis:wd,halb:false,status:'genehmigt',eingereichtAm:d(-5)},{id:'r2',employeeId:'e3',art:'urlaub',von:wd,bis:wd,halb:false,status:'genehmigt',eingereichtAm:d(-5)}]);
  _kalOnIdx=null;settings.kalenderRules={freiGrenze:2};var g2=kalEval({employeeId:'e5',art:'urlaub',von:wd,bis:wd,halb:false}).H.some(function(h){return /2 oder mehr andere frei/.test(h.h);});
  settings.kalenderRules={freiGrenze:5};var g5=kalEval({employeeId:'e5',art:'urlaub',von:wd,bis:wd,halb:false}).H.some(function(h){return /andere frei/.test(h.h);});
  settings.kalenderRules={weekly:{auto:false},routinen:[{id:'rx',art:'Weekly',rhythmus:'monat',empIds:['e4']}]};_kalTC.v=null;var T=kalTasks();
  var noWk=!T.some(function(x){return /^wk/.test(x.id);}),rt=T.some(function(x){return /^rtrx/.test(x.id);});
  settings.kalenderRules={verschieben:'antrag'};kalMoveAbs('r1',wd,addDaysUTC(wd,7));var mv=absences.find(function(a){return a.id==='r1';}).status;
  settings.kalenderRules={};view='settings';settingsView='kalender';renderMain();var page=!!document.querySelector('#mainArea')&&/Weekly automatisch vorschlagen/.test(document.getElementById('mainArea').innerHTML);view='kalender';renderMain();
  return {halb:halb,g2:g2,g5:g5,noWk:noWk,rt:rt,mv:mv,page:page};})()`);
check('Kalender: halber Tag mit Vormittag/Nachmittag', kalRg.halb);
check('Kalender: Grenze für „andere frei“ einstellbar', kalRg.g2 && !kalRg.g5);
check('Kalender: Weekly-Vorschlag abschaltbar', kalRg.noWk);
check('Kalender: Routine erzeugt Aufgabe unter Planen', kalRg.rt);
check('Kalender: Verschieben als Antrag', kalRg.mv === 'offen', kalRg.mv);
check('Einstellungen: Reiter Kalender', kalRg.page);
const kalFs = await page.evaluate(`(function(){var y=today().slice(0,4),wd=y+'-03-02';while(!kalWorkday(employees[5],wd))wd=addDaysUTC(wd,1);var vor=kalKonto('e6').tk;
  absences.push({id:'fs1',employeeId:'e6',art:'freistellung',von:wd,bis:wd,halb:false,status:'genehmigt',eingereichtAm:wd});_kalOnIdx=null;var k=kalKonto('e6');return {gleich:k.tk===vor,fs:k.fs||0};})()`);
check('Kalender: Freistellung kostet keinen Urlaub', kalFs.gleich && kalFs.fs === 1, kalFs.fs);
const jw = await page.evaluate(`(function(){var py=String(+today().slice(0,4)-1),e=kalEmp('e6');e.urlaub=e.urlaub||{};e.urlaub[py]={anspruch:28,flex:5,uebertrag:5};_kalOnIdx=null;var k=kalKonto('e6',py);
  var el=document.createElement('input');el.id='overviewWeekInput';el.value='2027-W01';document.body.appendChild(el);var f0=overviewFromDate,t0=overviewToDate,r={};try{applyOverviewWeek();}catch(x){}r.von=overviewFromDate;r.bis=overviewToDate;el.value='2026-W48';try{applyOverviewWeek();}catch(x){}r.von2=overviewFromDate;el.remove();overviewFromDate=f0;overviewToDate=t0;
  delete e.urlaub[py];return {ueb:k.uebEff,von:r.von,bis:r.bis,von2:r.von2};})()`);
check('Urlaub: Übertrag im Vorjahr nach 31.03. verfallen', jw.ueb === 0, jw.ueb);
check('Wochenauswahl: KW 1/2027 = 04.01.–10.01.2027', jw.von === '2027-01-04' && jw.bis === '2027-01-10' && jw.von2 === '2026-11-23', jw.von + '–' + jw.bis + ' / ' + jw.von2);
const ua = await page.evaluate(`(function(){var y=today().slice(0,4),e=kalEmp('e6'),sv={s:e.startDate,x:e.endDate,u:e.urlaub};e.urlaub={};
  e.startDate=y+'-02-01';e.endDate=null;var a=kalKonto('e6',y).ans;
  e.startDate=y+'-02-15';e.urlaub[y]={anspruch:30};var b=kalKonto('e6',y).ans;
  e.startDate=null;e.endDate=y+'-08-31';e.urlaub={};var c=kalKonto('e6',y).ans;
  e.startDate=String(+y-3)+'-05-01';e.endDate=null;var d=kalKonto('e6',y).ans;
  e.startDate=sv.s;e.endDate=sv.x;e.urlaub=sv.u;return [a,b,c,d].join('/');})()`);
check('Urlaub: anteiliger Anspruch bei Eintritt/Austritt (28÷12, 30÷12)', ua === '26/25/19/28', ua);
const ub = await page.evaluate(`(function(){var y=today().slice(0,4),e=kalEmp('e6'),sv={s:e.startDate,x:e.endDate,u:e.urlaub,a:absences.slice()};e.urlaub={};e.urlaub[y]={uebertrag:0};e.startDate=null;e.endDate=y+'-06-30';
  absences=absences.filter(function(x){return x.employeeId!=='e6';});var w=y+'-07-01';while(!kalWorkday(e,w))w=addDaysUTC(w,1);absences.push({id:'aus1',employeeId:'e6',art:'urlaub',von:w,bis:w,halb:false,status:'genehmigt',eingereichtAm:y+'-01-02'});_kalOnIdx=null;
  var k=kalKonto('e6',y);e.startDate=sv.s;e.endDate=sv.x;e.urlaub=sv.u;absences=sv.a;_kalOnIdx=null;return k.ans+'/'+(k.tk+k.pl);})()`);
check('Urlaub: Austritt 30.06. = 14 Tage, Urlaub danach zählt nicht', ub === '14/0', ub);
const c9 = await page.evaluate(`(function(){var e=kalEmp('e6'),sv=absences.slice(),t=today(),w=function(n){var d=addDaysUTC(t,n);while(!kalWorkday(e,d))d=addDaysUTC(d,1);return d;},a=w(4),b=w(40);
  absences=absences.filter(function(x){return x.employeeId!=='e6';});absences.push({id:'c9u',employeeId:'e6',art:'urlaub',von:a,bis:a,halb:false,status:'genehmigt',eingereichtAm:t},{id:'c9f',employeeId:'e6',art:'flex',von:b,bis:b,halb:false,status:'genehmigt',eingereichtAm:addDaysUTC(t,-60)});_kalOnIdx=null;
  openAbsPopup('e6',a.slice(0,7));AB.f=null;abPick(a);abSave();AB.f=null;abPick(b);abSave();var r=['c9u','c9f'].map(function(i){return absences.find(function(x){return x.id===i;}).art;}).join('/');absences=sv;_kalOnIdx=null;AB.f=null;closeModal('absPopModal');return r;})()`);
check('Urlaub: Bearbeiten im Popup behält die Art (Urlaub/Flex Day)', c9 === 'urlaub/flex', c9);
const c10 = await page.evaluate(`(async function(){var e=kalEmp('e1'),sv=e.notes,cf=window.confirm,w=function(){return new Promise(function(r){setTimeout(r,30);});},r=[];
  e.notes='alt';openEmpSetModal('e1');e.notes='neu';saveEmpEinstellungen();r.push(e.notes);await w();
  e.notes='alt2';closeEmpSetModal();openEmpSetModal('e1');e.notes='neu2';document.getElementById('es-notes').value='meins';window.confirm=function(){return false;};saveEmpEinstellungen();r.push(e.notes);await w();
  window.confirm=cf;closeEmpSetModal();e.notes=sv;return r.join('/');})()`);
check('Einstellungen: veraltetes Formular überschreibt neuere Notiz nicht', c10 === 'neu/neu2', c10);
const c4 = await page.evaluate(`(async function(){var e=kalEmp('e1'),svV=employeeVerlauf,svOk=EV_OK,svW=e.workHours,svH=e.hours,svS=e.startDate,w=function(){return new Promise(function(r){setTimeout(r,30);});},r=[];
  var kurz=JSON.parse(JSON.stringify(DEFAULT_WORK_HOURS));kurz.mo={von:'08:30',bis:'12:30',pause:0};
  EV_OK=true;employeeVerlauf={};employeeVerlauf[String(e.id)]={workHours:[{ab:'2026-01-01',wert:null},{ab:'2026-11-02',wert:kurz}]};
  r.push(workHoursForDate(e,'2025-12-29'),workHoursForDate(e,'2026-10-26'),workHoursForDate(e,'2026-11-09'));
  employeeVerlauf={};e.workHours=null;e.startDate='2026-01-01';openEmpSetModal('e1');document.getElementById('es-wh-mo-bis').value='12:30';document.getElementById('es-wh-ab').value='2026-11-02';saveEmpEinstellungen();await w();
  var L=(employeeVerlauf[String(e.id)]||{}).workHours||[];r.push(L.map(function(x){return x.ab;}).join('+'),workHoursForDate(e,'2026-10-26'),workHoursForDate(e,'2026-11-09'));
  closeEmpSetModal();employeeVerlauf=svV;EV_OK=svOk;e.workHours=svW;e.hours=svH;e.startDate=svS;return r.join('/');})()`);
check('Arbeitszeit: Änderung gilt erst ab „gültig ab“, Vormonate rechnen mit alter Zeit (C4)', c4 === '9/9/4/2026-01-01+2026-11-02/9/3.5', c4);
const c4b = await page.evaluate(`(async function(){var e=kalEmp('e1'),sv=sb,svV=employeeVerlauf,svOk=EV_OK,svW=e.workHours,svH=e.hours,cf=window.confirm,log=[],w=function(){return new Promise(function(r){setTimeout(r,40);});},r=[];
  function ch(t){var o={t:t,op:'select'};var c={};['select','eq','order','range'].forEach(function(k){c[k]=function(){return c;};});['update','insert','upsert','delete'].forEach(function(k){c[k]=function(){o.op=k;return c;};});
    c.then=function(a,b){log.push(o.t+':'+o.op);return Promise.resolve({data:o.op==='delete'?[{}]:[],error:null}).then(a,b);};return c;}
  var kurz=JSON.parse(JSON.stringify(DEFAULT_WORK_HOURS));kurz.mo={von:'08:30',bis:'12:30',pause:0};
  EV_OK=true;employeeVerlauf={};employeeVerlauf[String(e.id)]={workHours:[{ab:'2025-05-01',wert:null,von:'Startwert (SQL 51)'},{ab:'2025-12-01',wert:kurz,von:'Test'},{ab:'2026-11-01',wert:kurz,von:'Test'}]};e.workHours=kurz;
  sb={from:ch};window.confirm=function(){return true;};openEmpSetModal('e1');
  var t=document.getElementById('es-wh-verlauf');r.push(t.querySelectorAll('tbody tr').length+'z'+t.querySelectorAll('button').length+'b');
  esWhVerlaufDel(String(e.id),'2025-12-01');await w();r.push(employeeVerlauf[String(e.id)].workHours.map(function(x){return x.ab;}).join('+'),log.join(','));
  log=[];esWhVerlaufDel(String(e.id),'2026-11-01');await w();r.push(employeeVerlauf[String(e.id)].workHours.length+'/'+(e.workHours===null)+'/'+log.join(','),document.getElementById('es-wh-verlauf').querySelectorAll('button').length);
  esWhVerlaufDel(String(e.id),'2025-05-01');await w();r.push(employeeVerlauf[String(e.id)].workHours.length);
  closeEmpSetModal();sb=sv;window.confirm=cf;employeeVerlauf=svV;EV_OK=svOk;e.workHours=svW;e.hours=svH;return r.join(' | ');})()`);
check('Arbeitszeit: Verlaufstabelle, Version löschen, erste nicht löschbar (C4)', c4b === '3z2b | 2025-05-01+2026-11-01 | employee_verlauf:delete,employee_history:insert,employee_history:select | 1/true/employee_verlauf:delete,employee_history:insert,employees:update,employee_history:select | 0 | 1', c4b);
const c8 = await page.evaluate(`(async function(){var sv=sb,svR=reviews.e1,cf=window.confirm,log=[],day=null,w=function(){return new Promise(function(r){setTimeout(r,40);});};
  function ch(t){var o={t:t,op:'select',args:[]};var c={};['select','eq','in','order','limit','single','maybeSingle'].forEach(function(k){c[k]=function(){if(k==='eq'||k==='in')o.args.push([].slice.call(arguments));return c;};});
    ['update','insert','upsert','delete'].forEach(function(k){c[k]=function(){o.op=k;return c;};});
    c.then=function(r,j){log.push(o.t+':'+o.op+(o.op==='delete'?':'+JSON.stringify(o.args[0][1]):''));var d=o.op==='select'?(day||[]):o.op==='update'?{id:o.args[0][1]}:o.op==='insert'?{id:'neu'}:null;return Promise.resolve({data:d,error:null}).then(r,j);};return c;}
  var t=today(),d1=addDaysUTC(t,-20),d2=addDaysUTC(t,-10),base={opener:5,einwand:5,note:''};
  reviews.e1=[Object.assign({id:'r1',date:d1},base),Object.assign({id:'r2',date:d2},base)];sb={from:ch};var r=[];
  openCoachingEval('e1','r1');document.getElementById('cev-date').value=addDaysUTC(t,-15);day=[];saveCoachEval('e1','r1');await w();
  r.push(reviews.e1.filter(function(x){return x.id==='r1';}).length+'x'+reviews.e1.find(function(x){return x.id==='r1';}).date.slice(5)+'/'+reviews.e1.length);
  log=[];window.confirm=function(){return false;};document.getElementById('cev-date').value=d2;day=[{id:'r2'}];saveCoachEval('e1',null);await w();r.push(log.join(','));
  log=[];window.confirm=function(){return true;};saveCoachEval('e1',null);await w();r.push(log.filter(function(x){return /reviews:(update|insert)/.test(x);}).join(','));
  window.confirm=cf;sb=sv;reviews.e1=svR;var m=document.getElementById('cevModal');if(m)m.remove();try{puResetAll();}catch(x){}
  return {r:r,soll:'1x'+addDaysUTC(t,-15).slice(5)+'/2'};})()`);
const c12 = await page.evaluate(`(async function(){var sv=sb,svC=settings.liveConfig,out=null,db={crOEM:20,feiern:{a:1,b:2},zeitplan:{x:1}};
  sb={from:function(){var c={},up=null;['select','eq'].forEach(function(k){c[k]=function(){return c;};});c.maybeSingle=function(){return Promise.resolve({data:{value:JSON.stringify(db)},error:null});};
    c.upsert=function(row){out=JSON.parse(row.value);return Promise.resolve({error:null});};return c;}};
  settings.liveConfig={crOEM:20,feiern:{a:1,b:1}};await new Promise(function(r){liveCfgSave({crOEM:25,feiern:{a:0,b:1}},r);});
  var res=JSON.stringify(out),loc=JSON.stringify(settings.liveConfig);sb=sv;settings.liveConfig=svC;return res+'|'+loc;})()`);
check('Live-Einstellungen: nur Geändertes auf frischen Stand schreiben', c12 === '{"crOEM":25,"feiern":{"a":0,"b":2},"zeitplan":{"x":1}}|{"crOEM":25,"feiern":{"a":0,"b":2},"zeitplan":{"x":1}}', c12);
check('Entwicklung: Datum ändern ersetzt, zweite am Tag nur nach Rückfrage', c8.r[0] === c8.soll && c8.r[1] === 'reviews:select' && c8.r[2] === 'reviews:update', JSON.stringify(c8.r));
const zt = await page.evaluate(`(function(){var mk=today().slice(0,7);var nx=kalI(new Date(+mk.slice(0,4),+mk.slice(5,7),1)).slice(0,7);var e=employees[0];
  zielStore[nx]=zielStore[nx]||{};zielStore[nx][e.id]={optTag:20,margeOpt:50,weeks:[1,1,1,1,1]};
  var calOld=ZT_KAL_START;ZT_KAL_START=nx;var x=ztEmpMonth(e,nx);var wd=0;ztDaysOfMonth(nx).forEach(function(d){if(kalWorkday(e,d)&&!(kalOn(e.id,d)&&kalOn(e.id,d).art!=='krank'))wd++;});
  var os=ztOS(e,nx);wiegandView='ziel';view='team';ZT.open['m'+nx]=true;var html=zielTreeHtml();ZT_KAL_START=calOld;
  return {tage:x.tage,wd:wd,ziel:x.ziel===x.tage*20*50,os:os.sum>=0,html:/zt-t/.test(html)&&/Jahresergebnis/.test(html)};})()`);
check('Zielvereinbarung: Einsatztage aus dem Kalender', zt.tage === zt.wd, zt.tage + '/' + zt.wd);
check('Zielvereinbarung: Ziel = Tage × Opt./Tag × Marge/Opt.', zt.ziel);
check('Zielvereinbarung: Tabelle Jahr/Monat/Mitarbeiter', zt.html && zt.os);
const zw = await page.evaluate(`(function(){ZT.zv='w';var h=zielTreeHtml();ZT.zv='m';return {ok:/KW \\d+/.test(h)&&/Jahr \\d{4}/.test(h),leer:/01\\.11\\.–30\\.10\\./.test(h)};})()`);
check('Zielvereinbarung: Wochenansicht', zw.ok && !zw.leer);
check('Zielvereinbarung: keine alte Ansicht ohne Monatssperre mehr', await page.evaluate("typeof zielvereinbarungHtml==='undefined'&&typeof saveZielvereinbarung==='undefined'&&!/alte Ansicht/.test(zielTreeHtml())"));
const au = await page.evaluate(`(function(){AU.view='k';selectAufgaben();var n=document.querySelectorAll('#mainArea .au-col').length,L=aufgAll(),k=L.length?L[0].key:null;if(k){var to=aufgStaff()[aufgStaff().length-1].key;aufgAssign(k,to);}var moved=k?aufgAll().find(function(o){return o.key===k;}).assignee===aufgStaff()[aufgStaff().length-1].key:true;AU.view='l';renderAufgaben();var list=!!document.querySelector('#mainArea .au-mine');AU.view='k';view='kalender';return {n:n,moved:moved,list:list};})()`);
check('Aufgaben: Kanban mit Spalten je Person', au.n >= 1, au.n);
check('Aufgaben: Neu zuweisen', au.moved);
check('Aufgaben: Liste mit „Meine Aufgaben“', au.list);
check('Coaching: zeigt den neuen Kalender', kalF.coach);
check('Kalender: Filter blendet Flex Days aus', kalF.vor > 0 && kalF.nach === 0, kalF.vor + '→' + kalF.nach);
await step("kalOpenForm('e1')"); await step("kalCloseForm()"); await step("KAL.open='e1';renderKalender()");

// D6: Rolle wie in der Datenbank – app_users zuerst, Mail ohne Groß-/Kleinschreibung
const d6 = await page.evaluate(`(async function(){
  var keep={r:currentUserRole,c:currentCoach,f:coachFilterView,au:appUsers,gu:sb.auth.getUser,e0:employees[0].auth_user_id};
  var res={};
  sb.auth.getUser=function(){return Promise.resolve({data:{user:{id:'u1',email:'Chef@Firma.de'}}});};
  employees[0].auth_user_id='u1';employees[0].boardRole='coach';
  appUsers=[{id:'a1',authUserId:null,email:'chef@firma.de',name:'Chef',role:'admin'}];
  await resolveCurrentCoach(); res.beide=currentUserRole;
  appUsers=[];await resolveCurrentCoach(); res.nurMa=currentUserRole;
  employees[0].auth_user_id=keep.e0;delete employees[0].boardRole;
  appUsers=[{id:'a2',authUserId:null,email:'leser@firma.de',name:'Leser',role:'viewer'}];
  sb.auth.getUser=function(){return Promise.resolve({data:{user:{id:'u9',email:'LESER@firma.de'}}});};
  await resolveCurrentCoach(); res.gross=currentUserRole; res.name=resolveNonEmployeeName('Leser@Firma.de');
  sb.auth.getUser=keep.gu;appUsers=keep.au;currentUserRole=keep.r;currentCoach=keep.c;coachFilterView=keep.f;
  return res;})()`);
check('D6: Benutzerliste vor Mitarbeiterliste (wie Datenbank)', d6.beide === 'admin' && d6.nurMa === 'coach', d6.beide + '/' + d6.nurMa);
check('D6: Mail ohne Groß-/Kleinschreibung', d6.gross === 'viewer' && d6.name === 'Leser', d6.gross + '/' + d6.name);
// D5: fehlgeschlagener Ladevorgang → Meldung, Nachladen per Knopf, Meldung verschwindet
const d5 = await page.evaluate(`(async function(){
  var orig=loadPerformanceFromSupabase,res={};
  res.fehl=await startLoad('Test',function(){return Promise.reject(new Error('Netz'));});
  res.falsch=await startLoad('Test',function(){return Promise.resolve(false);});
  res.ok=await startLoad('Test',function(){return Promise.resolve(true);});
  window.loadPerformanceFromSupabase=function(){return Promise.resolve(false);};
  startRetryData(['Leistungsdaten'],1);
  var t=document.getElementById('startRetry');res.zeigt=!!t&&/Leistungsdaten nicht geladen/.test(t.textContent)&&/Versuch 1 von 3/.test(t.textContent);
  window.loadPerformanceFromSupabase=function(){return Promise.resolve(true);};
  t.querySelector('button').click(); await new Promise(function(r){setTimeout(r,300);});
  res.weg=!document.getElementById('startRetry');
  startRetryData(['Leistungsdaten'],4); res.ende=/Seite neu laden/.test(document.getElementById('startRetry').textContent);
  startRetryHide(); window.loadPerformanceFromSupabase=orig;
  return res;})()`);
check('D5: Startlader meldet Fehler statt abzubrechen', d5.fehl === 'Test' && d5.falsch === 'Test' && d5.ok === null);
check('D5: Meldung mit automatischem Nachladen', d5.zeigt && d5.weg, JSON.stringify(d5));
check('D5: nach 3 Versuchen „Seite neu laden“', d5.ende);

{ const src = gesamtText(path.resolve(file));
  check('D7: Gesamtzeile nutzt Standard-Ziele, nicht die des ersten Mitarbeiters', /empT:empTargets\(\{\}\),hours:aggHours/.test(src) && !/empTargets\(selectedEmps\[0\]/.test(src)); }

check('D7: Tagesdatum in Ortszeit (kurz nach Mitternacht)', await page.evaluate("localYmd(new Date(2026,10,24,0,30))==='2026-11-24'&&localYmd(new Date('x'))===''"));

// B1: CR-Werte immer aus Rohzahlen (erst summieren, dann teilen) – Leistungszeilen haben keine CR-Felder
const b1 = await page.evaluate(`(async function(){var e=kalEmp('e1'),w=function(ms){return new Promise(function(r){setTimeout(r,ms||300);});},r={},svP=protocols.e1,svG=goals.e1,svM=empChartMetric,svT=employees.map(function(x){return x.team;});
  function S(rows,k){var s=0;rows.forEach(function(x){s+=x[k]||0;});return s;}
  function myCr(rows){var q=S(rows,'convYes')+S(rows,'convSY')+S(rows,'convMY');return q>0?S(rows,'convMY')/q*100:null;}
  var peers=employees.filter(function(x){return x.role===e.role&&x.active!==false;}),pool=[];peers.forEach(function(x){pool=pool.concat(getPerf(x.id,30));});
  r.bench=Math.abs(roleBenchmark('e1','crMegaYes',30)-myCr(pool))<1e-9;
  r.best=personalBestEvents('e1').some(function(x){return /Bestwert CR OEM/.test(x.label);});
  r.meil=kpiMilestones('e1').length>0;
  var d=addDaysUTC(today(),-20);protocols.e1=[{date:d,status:'abgeschlossen',focusMetric:'crMegaYes',type:'Coaching'}];
  goals.e1=[{id:'g1',metricKey:'crMegaYes',targetValue:30,status:'offen',createdAt:addDaysUTC(today(),-40)}];
  employees.forEach(function(x){x.team=x.role;});empChartMetric='crMegaYes';
  selectEmp('e1');switchTab('coaching-eval');await w(100);
  var soll=myCr(getPerf('e1',30));r.ziel=(document.getElementById('tabContent').textContent.match(/Aktuell \\(Ø 30 Tage\\): ([0-9,]+) %/)||[])[1]===(Math.round(soll*10)/10).toString().replace('.',',');
  switchTab('performance');await w(400);
  var vor=(performance.e1||[]).filter(function(p){return p.date<d;}).sort(function(x,y){return y.date.localeCompare(x.date);}).slice(0,3); // 3 Arbeitstage wie Historie
  r.impact=(document.getElementById('coachImpactPanel').textContent.indexOf('Ø vorher'+myCr(vor).toFixed(1))>=0);
  var ds=activeChart&&activeChart.data.datasets.find(function(x){return x.label==='Durch. Team';}),te=employees.filter(function(x){return x.team===e.team&&x.id!=='e1'&&x.active!==false;});
  var lastIdx=ds?ds.data.map(function(v,i){return v!=null?i:-1;}).filter(function(i){return i>=0;}).pop():-1,pp=buildChartPeriods(empChartGroup,+today().slice(0,4))[lastIdx];
  var tr=[];if(pp)te.forEach(function(x){tr=tr.concat((performance[x.id]||[]).filter(function(p){return p.date>=pp.from&&p.date<=pp.to;}));});
  r.team=!!ds&&lastIdx>=0&&ds.data[lastIdx]===+myCr(tr).toFixed(1);
  protocols.e1=svP;goals.e1=svG;empChartMetric=svM;employees.forEach(function(x,i){x.team=svT[i];});selectWiegandSub('overview');
  return r;})()`);
check('B1: CR aus Rohzahlen (Benchmark, Bestwert, Meilenstein, Ziel, Impact, Team-Linie)', Object.values(b1).every(Boolean), JSON.stringify(b1));

// B2: Diagramm-Auswahl „Onboarding“ ohne VLC
const b2 = await page.evaluate(`(function(){var v=employees.find(function(e){return e.role==='VLC';}),sv=v.phase;v.phase='Onboarding';
  overviewSelectedIds=null;selectWiegandSub('overview');setOverviewChartMetric('margeGesamt');setOverviewTeamGroup(employees.map(function(e){return e.id;}),'OB');
  var d=window._overviewChartData.datasets[0].data,i=d.map(function(x,j){return x!=null?j:-1;}).filter(function(j){return j>=0;}).pop(),w=perfChartPeriods(overviewPerfGroup,+today().slice(0,4))[i];
  var ob=employees.filter(function(e){return e.phase==='Onboarding'&&e.role!=='VLC';}),soll=chartSumsForRange(ob,w.from,w.to).margeGes;
  var ist=d[i];v.phase=sv;overviewSelectedIds=null;return ist===soll?'ok':ist+'≠'+soll;})()`);
check('B2: Diagramm „Onboarding“ ohne VLC', b2 === 'ok', b2);
// B3: Warnungen am persönlichen Ziel, nicht am Team-Durchschnitt
const b3 = await page.evaluate(`(function(){var sv=window.empTargets,kv=KPI_TARGETS.crOEM.val,r=[];
  KPI_TARGETS.crOEM.val=0;window.empTargets=function(){return {crOEM:{val:100,dir:'gte'}};};
  r.push(checkAlerts('e1').filter(function(a){return a.key==='CR OEM'&&a.ziel==='100%';}).length);
  KPI_TARGETS.crOEM.val=100;window.empTargets=function(){return {crOEM:{val:null,dir:'gte'}};};
  r.push(checkAlerts('e1').filter(function(a){return a.key==='CR OEM';}).length);
  window.empTargets=sv;KPI_TARGETS.crOEM.val=kv;return r.join('/');})()`);
check('B3: Warnung nach persönlichem Ziel (leer = keine Prüfung)', b3 === '1/0', b3);
// B4: Ersatzwert Opt./Std. 3,5 und CR TW aus dem Team-Ziel crTeilweise
const b4 = await page.evaluate(`(function(){var sv=KPI_TARGETS,r=[];KPI_TARGETS={};r.push(empTargets({}).optPerH.val);
  KPI_TARGETS={crTeilweise:{val:33,dir:'lte'}};r.push(empTargets({}).crTeilweise.val);KPI_TARGETS=sv;return r.join('/');})()`);
check('B4: Opt./Std.-Ersatzwert 3,5, CR TW aus Team-Ziel', b4 === '3.5/33', b4);
// B5: Wochenziel-Kachel einer KW über den Monatswechsel = Soll beider Monatsanteile
const b5 = await page.evaluate(`(function(){var cur=today().slice(0,7),d=new Date(cur+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);var prev=d.toISOString().slice(0,7);
  var wm=null;[prev,cur].forEach(function(mk){getMonthWeeksZiel(mk).forEach(function(w){if(!wm&&w.from.slice(0,7)!==w.to.slice(0,7)&&(w.from.slice(0,7)===mk))wm=w;});});
  if(!wm)return 'keine Monatswechsel-KW';
  function part(mk){var wi=-1;getMonthWeeksZiel(mk).forEach(function(w,i){if(w.from===wm.from)wi=i;});if(wi<0)return 0;var z=0;
    employees.filter(function(e){return empActiveInZielMonth(e,mk)&&!e.isPureCoach;}).forEach(function(e){var r=(zielStore[mk]||{})[e.id]||{},n=getMonthWeeksZiel(mk)[wi].defaultDays;var x=ztEmpMonth(e,mk);if(x.weeks[wi])n=x.weeks[wi].n;z+=n*(r.optTag||0)*(r.margeOpt||0);});return z;}
  var soll=Math.round(part(wm.from.slice(0,7))+part(wm.to.slice(0,7))).toLocaleString('de-DE');
  var h=wochenzielKachelnHtml(),m=h.match(new RegExp('KW '+wm.kw+'[^€]*?€[^€]*?Ziel: € ([0-9.]+)'))||h.match(new RegExp('KW '+wm.kw+'[\\\\s\\\\S]*?Ziel: € ([0-9.]+)'));
  return m&&m[1]===soll?'ok':(m?m[1]:'?')+'≠'+soll;})()`);
check('B5: Wochenziel über den Monatswechsel zählt beide Monatsanteile', b5 === 'ok' || b5 === 'keine Monatswechsel-KW', b5);
// B6: ohne Zielvereinbarung NL-Ziel anteilig nach Arbeitsstunden auf die Teams
const b6 = await page.evaluate(`(function(){var mk=(+today().slice(0,4)+1)+'-03',svZ=zielStore[mk],svN=zielNlTargets[mk];zielStore[mk]={};zielNlTargets[mk]=100000;_dshPlanCache={};
  function sum(L){var p=dshPlanMonth(L,mk).days,s=0;Object.keys(p).forEach(function(d){s+=p[d];});return s;}
  var all=sum(dshAll()),teams=DSH_TEAMS.reduce(function(a,t){return a+sum(dshTeam(t));},0),se=sum(dshTeam('SE'));
  zielStore[mk]=svZ;if(svN===undefined)delete zielNlTargets[mk];else zielNlTargets[mk]=svN;_dshPlanCache={};
  return Math.round(all)+'/'+Math.round(teams)+'/'+(se>0&&se<all);})()`);
check('B6: NL-Ziel anteilig auf Teams (Summe = NL-Ziel)', b6 === '100000/100000/true', b6);

// B8: alte QA-Bewertung (vor 11.11.) wird in den alten Kategorien aufgeschlüsselt (Historie + Netzdiagramm)
const b8 = await page.evaluate(`(async function(){var sv=callRatings.e1;window._selCallId=null;
  callRatings.e1=[{id:'q1',date:'2026-10-01',status:'ja',scores:{intro:3,umgang:4,vertrauen:3,potenzial:2,kaufsignale:4,klarheit:3}}];
  selectEmp('e1');switchTab('call-performance');await new Promise(function(r){setTimeout(r,400);});
  var t=document.getElementById('tabContent').textContent,c=document.getElementById('callRadar'),n=c&&c._ci?c._ci.data.labels.length:-1;
  callRatings.e1=sv;selectWiegandSub('overview');return /Einwandsentkräftung\\s*35 %/.test(t)+'/'+n;})()`);
check('B8: alte QA-Bewertung in alten Kategorien', b8 === 'true/7', b8);
// B9: überfällige geplante Session zählt nicht als abgeschlossen
const b9 = await page.evaluate(`(function(){var sv=protocols.e1;
  protocols.e1=[{id:'p1',date:addDaysUTC(today(),-3),status:'geplant',topics:['Einwand']},{id:'p2',date:addDaysUTC(today(),-10),status:'abgeschlossen'}];
  selectEmp('e1');switchTab('session');var t=document.getElementById('tabContent').textContent;
  protocols.e1=sv;selectWiegandSub('overview');var m=t.match(/· (\\d+) abgeschlossene Sessions/);return m?m[1]:'?';})()`);
check('B9: überfällige geplante Session zählt nicht als abgeschlossen', b9 === '1', b9);
{ const ext = fs.readFileSync(path.join(here, '..', 'extension', 'data.js'), 'utf8');
  check('B10: Erweiterung erkennt SDC als Coach', /ownRow\.role === 'SDC'/.test(ext) && /e\.role !== 'SDC'/.test(ext)); }

{ const py = fs.readFileSync(path.join(here, '..', 'scripts', 'sync_user_activity.py'), 'utf8');
  check('B12: Sync ordnet doppelte Namen nicht still zu (aktive bevorzugt, sonst mehrdeutig)', /"select": "id,name,active"/.test(py) && /if emp_id == AMBIGUOUS:/.test(py) && !/by_name = \{normalize_name\(row\["name"\]\): row\["id"\] for row in rows\}/.test(py)); }

// QA: alte Bewertung im Formular mit den alten Punkten bearbeiten (nichts geht beim Speichern verloren)
const qaf = await page.evaluate(`(function(){var sv=callRatings.e1;callRatings.e1=[{id:'q9',date:'2026-10-01',status:'ja',scores:{umgang:4,vertrauen:3,potenzial:2,kaufsignale:4,klarheit:3,intro:3}}];
  selectEmp('e1');openQaBewertungModal('e1','q9');var r=[Object.keys(_cbScores).sort().join(','),!!document.getElementById('qas_umgang')];
  openQaBewertungModal('e1');r.push(!document.getElementById('qas_umgang')&&!!document.getElementById('qas_produktnutzen'));
  closeModal('qaBewertungModal');callRatings.e1=sv;selectWiegandSub('overview');return r.join('/');})()`);
check('QA: alte Bewertung behält beim Bearbeiten ihre alten Punkte', qaf === 'intro,kaufsignale,klarheit,potenzial,umgang,vertrauen/true/true', qaf);

// Provisionsvereinbarung in der Mitarbeiterkarte: Coach sieht sie nur bei Sales Agents und SDL, Admin immer
const pvc = await page.evaluate(`(function(){var sv=currentUserRole,e=employees[0],svR=e.role,r=[];
  function hat(rolle,role){currentUserRole=rolle;e.role=role;return /id="esSec4"/.test(esBuildHtml(e,'panels','')||'')&&/id="esSec1"/.test(esBuildHtml(e,'panels','')||'');}
  var svC=currentCoach;
  try{r=[hat('admin','SDC'),hat('coach','SDC'),hat('coach','SDM'),hat('coach','SE'),hat('coach','SDL'),hat('viewer','SDC')];currentCoach=e;r.push(hat('coach','SDC'));}
  finally{currentUserRole=sv;e.role=svR;currentCoach=svC;}return r.join('/');})()`);
check('Provisionsvereinbarung: Coach/Betrachter nur bei Sales Agents und SDL, eigene immer', pvc === 'true/false/false/true/true/false/true', pvc);

// Soll „bisher gearbeitet“: beim Nachladen wird auch die Abgleich-Zeit neu gelesen (sonst bleibt das Soll auf dem Stand vom Seitenstart)
const fls = await page.evaluate(`(async function(){var o=sb.from,sv=settings.ftpLastSync;settings.ftpLastSync='2026-01-01T08:00:00Z';
  sb.from=function(t){if(t==='settings')return {select:function(){return {eq:function(){return Promise.resolve({data:[{value:'2026-11-24T15:20:00Z'}],error:null});}};}};return o.apply(this,arguments);};
  try{await ftpLastSyncNachladen();return settings.ftpLastSync;}finally{sb.from=o;settings.ftpLastSync=sv;}})()`);
{ const src = gesamtText(path.resolve(file));
  check('Soll heute: Nachladen holt auch die Abgleich-Zeit', fls === '2026-11-24T15:20:00Z' && /Promise\.all\(\[page\(0\),ftpLastSyncNachladen\(\)\]\)/.test(src) && /_perfTodayT=Date\.now\(\);ftpLastSyncNachladen\(\);/.test(src), fls); }

check('Chart.js mit Prüfsumme geladen', await page.evaluate("typeof Chart==='function'"));
check('Keine Skriptfehler', errors.length === 0, errors.slice(0, 5).join(' | '));

// Aufteilung in Dateien: Netz-Tests (nur wenn das Board aus mehreren lokalen Skriptdateien besteht)
const dateien = quellen(path.resolve(file)).filter(q => !q.datei.includes('(inline)')).map(q => q.datei);
if (dateien.includes('js/start.js')) {
  // angemeldete Sitzung, damit der Start (initAppAfterLogin → alle Lader) wirklich läuft
  const MOCK_ANGEMELDET = MOCK.replace('getSession:function(){return Promise.resolve({data:{session:null}});}',
    "getSession:function(){return Promise.resolve({data:{session:{user:{id:'u1',email:'t@example.org',last_sign_in_at:new Date().toISOString()}}}});}");
  async function laden(behandle) {
    const pg = await browser.newPage(); const fe = [];
    pg.on('pageerror', e => fe.push(String(e.message || e)));
    await pg.route('**/*', async r => {
      const u = r.request().url();
      if (u.includes('supabase')) return r.fulfill({ body: '/*supabase-stub*/', contentType: 'application/javascript' });
      if (/chart(\.umd)?(\.min)?\.js/i.test(u)) return r.fulfill({ body: fs.readFileSync(path.join(here, 'node_modules', 'chart.js', 'dist', 'chart.umd.js'), 'utf8'), contentType: 'application/javascript' });
      if (u.startsWith('file:') && /\.js(\?|$)/.test(u)) return behandle(r, u);
      if (u.startsWith('file:') || u.startsWith('blob:') || u.includes('cdnjs') || u.includes('jsdelivr')) return r.continue();
      return r.fulfill({ body: '', status: 200 });
    });
    await pg.addInitScript(MOCK_ANGEMELDET);
    await pg.goto('file://' + path.resolve(file));
    await pg.waitForTimeout(2500);
    const st = await pg.evaluate("({gestartet:typeof _appInitStarted!=='undefined'&&_appInitStarted===true,retry:!!document.getElementById('startRetry'),waechter:!!document.getElementById('sosLadeFehler')})");
    await pg.close(); return { ...st, fe };
  }
  // Verzögerung: jede Skriptdatei kommt 300–800 ms verspätet, die Datenbank antwortet sofort
  let n = 0;
  const v = await laden((r) => new Promise(ok => setTimeout(() => ok(r.continue()), 300 + (n++ * 137) % 500)));
  check('Aufteilung: Start mit verzögerten Skriptdateien ohne Fehler', v.gestartet && !v.retry && !v.waechter && v.fe.length === 0, JSON.stringify(v));
  // Ausfall: fehlt eine Datei, zeigt der Wächter den Hinweis und das Board startet nicht halb
  if (fs.readFileSync(path.join(path.dirname(path.resolve(file)), 'js', 'start.js'), 'utf8').includes('sosLadeFehler')) {
    const schlecht = [];
    for (const d of dateien.filter(x => x !== 'js/start.js')) {
      const a = await laden((r, u) => u.includes('/' + d) ? r.abort() : r.continue());
      if (!(a.waechter && !a.gestartet)) schlecht.push(d + ' ' + JSON.stringify(a));
    }
    check(`Aufteilung: Wächter meldet jede fehlende Datei (${dateien.length - 1} geprüft)`, schlecht.length === 0, schlecht.join(' | '));
  }
}
await browser.close();
console.log(results.join('\n'));
console.log(failed ? `\n${failed} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(failed ? 1 : 0);
