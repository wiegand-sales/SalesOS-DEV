// Sales OS – Menü Performance: drei Boxen unter der Box „Performance“ (Auftrag Teil 2, 02.12.2026)
// Box 1 Abschlussqualität (pq…). Nur Funktionen; Zustand PB steht in js/start.js.

// ── Einstellungen (Einstellungen › Performance-Boxen, Schlüssel perfBoxConfig); fehlt der Schlüssel, gelten die Standards ──
function pbCfg(){var d={pqRabatt:15,pqStorno:3,pqWiderruf:3};
  var s=(typeof settings!=='undefined'&&settings.perfBoxConfig)||{};Object.keys(s).forEach(function(k){if(s[k]!==''&&s[k]!=null&&!isNaN(+s[k]))d[k]=+s[k];});return d;}
function pbSaveCfg(k,v){var c=(settings.perfBoxConfig=settings.perfBoxConfig||{});c[k]=v===''?null:+v;saveSettingJson('perfBoxConfig',c,'Performance-Boxen geändert: '+k);}
function buildPerfBoxSettingsHtml(){var c=pbCfg(),f=function(k,lab,hint,unit){return '<div><label for="pb-'+k+'">'+lab+'</label><div style="display:flex;align-items:center;gap:8px"><input id="pb-'+k+'" type="number" step="any" value="'+(c[k]==null?'':c[k])+'" style="max-width:120px" onchange="pbSaveCfg(\''+k+'\',this.value)"><span class="kal-note">'+(unit||'')+'</span></div>'+(hint?'<div class="kal-note" style="margin-top:4px">'+hint+'</div>':'')+'</div>';};
  return sCard('','Abschlussqualität','Grenzwerte für Box 1 im Menü Performance','',
    '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">'
    +f('pqRabatt','Rabatt-Grenze','Rabatte in % der Marge; darüber wird markiert.','%')
    +f('pqStorno','Storno-Grenze','Stornos in % der Aufträge; ab diesem Wert wird markiert.','%')
    +f('pqWiderruf','Widerruf-Grenze','Widerrufe in % der Aufträge; ab diesem Wert wird markiert.','%')+'</div>');}

// ── gemeinsame Bausteine der drei Boxen ──
function pbToggle(k){PB.open[k]=!PB.open[k];try{localStorage.setItem('sos_pbOpen',JSON.stringify(PB.open));}catch(e){}rerenderOverviewContext();}
function pbBox(k,titel,sub,rechts,body){var op=!!PB.open[k];
  return '<section id="pbBox_'+k+'" style="background:#F7F5F0;border:1px solid #E4E0D6;border-radius:14px;padding:14px 16px;box-shadow:0 12px 30px rgba(40,32,15,0.08);margin-bottom:22px">'
    +'<div style="display:flex;align-items:center;gap:10px;min-height:34px;flex-wrap:wrap"><button type="button" onclick="pbToggle(\''+k+'\')" style="all:unset;display:flex;align-items:center;gap:10px;cursor:pointer">'
    +'<span aria-hidden="true" style="width:28px;height:28px;border-radius:8px;background:#F08566;color:#fff;display:grid;place-items:center;font-size:17px;font-weight:600;line-height:1;flex-shrink:0">'+(op?'−':'+')+'</span>'
    +'<b style="font-size:14px">'+titel+'</b>'+(sub?'<span style="font-size:12px;color:#9a9a96;margin-left:8px">'+sub+'</span>':'')+'</button>'
    +'<span style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end">'+(op?rechts:'<span style="font-size:12px;color:#9a948a">zum Aufklappen klicken</span>')+'</span></div>'
    +(op?'<div style="margin-top:14px">'+body+'</div>':'')+'</section>';}
function pbHull(x){return '<div style="background:#EFECE5;border-radius:14px;padding:12px 16px 14px">'+x+'</div>';}
function pbLeer(t){return pbHull('<div style="padding:30px;text-align:center;font-size:12px;color:#9a948a">'+t+'</div>');}
// Auswahl-Panels (Agents, Zeitraum): offen über PB.dd, damit ein Häkchen das Panel nicht schließt
function pbDdToggle(id){PB.dd=PB.dd===id?'':id;rerenderOverviewContext();}
function pbPanel(id,w,inner){return '<div class="pb-dd-panel" style="display:'+(PB.dd===id?'flex':'none')+';position:absolute;top:38px;right:0;z-index:40;background:#EFECE5;border:1px solid #E4E0D6;border-radius:10px;box-shadow:0 10px 24px rgba(40,32,15,0.14);width:'+w+'px;padding:10px 4px;flex-direction:column">'+inner+'</div>';}
// Agents: eigene Auswahl je Box (PB.ids[k], null = alle), Liste und Teams wie in der Box „Performance“
function pbSel(k,visible){var ids=PB.ids[k];return ids?visible.filter(function(e){return ids.indexOf(e.id)>=0;}):visible.slice();}
function pbSetIds(k,ids){PB.ids[k]=ids;rerenderOverviewContext();}
function pbToggleId(k,id,allIds){var ids=(PB.ids[k]||allIds).slice(),i=ids.indexOf(id);if(i>=0)ids.splice(i,1);else ids.push(id);pbSetIds(k,ids);}
function pbTeamIds(allIds,g){return allIds.filter(function(id){var e=employees.find(function(x){return x.id===id;});if(!e)return false;
  if(g==='DE')return e.role!=='VLC';if(g==='VLC')return e.role==='VLC';if(g==='SR')return e.role==='SR';if(g==='SE')return e.role==='SE';if(g==='OB')return e.phase==='Onboarding'&&e.role!=='VLC';return true;});}
function pbSuche(id,q){q=(q||'').toLowerCase().trim();var w=document.getElementById(id);if(!w)return;w.querySelectorAll('.emp-opt-row').forEach(function(r){r.style.display=!q||r.dataset.search.indexOf(q)>=0?'grid':'none';});}
function pbAgentsHtml(k,visible){
  var sel=pbSel(k,visible),dd='ag_'+k,wid='pbAg_'+k,all='['+visible.map(function(e){return '\''+e.id+'\'';}).join(',')+']';
  var lbl=sel.length===visible.length?'Alle ('+visible.length+')':sel.length===1?esc(sel[0].name):sel.length+' ausgewählt';
  var h='<div id="'+wid+'" class="pb-dd" style="position:relative" onclick="event.stopPropagation()"><button type="button" onclick="pbDdToggle(\''+dd+'\')" style="'+pfBtn()+'"><span style="color:#6b6b67;font-weight:500">Agents</span>'+lbl+'</button>';
  if(PB.dd!==dd)return h+'</div>';
  var RO={SDM:0,SDC:1,SDL:2,SE:3,SR:4,VLC:5},srt=function(a,b){var ra=RO[a.role]!=null?RO[a.role]:99,rb=RO[b.role]!=null?RO[b.role]:99;return ra-rb||a.name.localeCompare(b.name);};
  var opt=function(e){var on=sel.indexOf(e)>=0;return '<label class="emp-opt-row" data-search="'+esc(e.name).toLowerCase()+'" style="display:grid;grid-template-columns:20px 38px 1fr;align-items:center;gap:8px;padding:5px 12px;font-size:12.5px;cursor:pointer;border-radius:6px;white-space:nowrap">'
    +'<input type="checkbox" '+(on?'checked':'')+' onchange="pbToggleId(\''+k+'\',\''+e.id+'\','+all+')" style="cursor:pointer;margin:0"><span style="font-size:11px;font-weight:700;color:var(--text3);letter-spacing:.02em">'+esc(e.role||'')+'</span><span style="overflow:hidden;text-overflow:ellipsis">'+esc(e.name)+'</span></label>';};
  var p='<div style="padding:0 8px 6px"><div style="display:flex;align-items:center;gap:6px;background:#F7F5F0;border:1px solid #E4E0D6;border-radius:8px;padding:6px 8px">'
    +'<input placeholder="Mitarbeiter suchen…" oninput="pbSuche(\''+wid+'\',this.value)" style="border:none;background:none;outline:none;font-size:12.5px;width:100%;color:var(--text);height:auto;padding:0"></div></div><div style="max-height:240px;overflow-y:auto;padding-top:4px">';
  visible.filter(function(e){return e.active!==false;}).sort(srt).forEach(function(e){p+=opt(e);});
  var ina=visible.filter(function(e){return e.active===false;}).sort(srt);
  if(ina.length){p+='<div style="font-size:11px;font-weight:700;color:var(--text3);padding:8px 12px 4px">Inaktiv</div>';ina.forEach(function(e){p+=opt(e);});}
  var lk='font-size:11px;font-weight:600;padding:3px 6px;cursor:pointer;border-radius:5px;';
  p+='</div><div style="padding:6px 12px 2px;font-size:11px;color:var(--text3)">Team</div><div style="padding:0 8px 2px;display:flex;flex-wrap:wrap;gap:2px 6px">';
  ['DE','VLC','SR','SE','OB'].forEach(function(t){p+='<span onclick="pbSetIds(\''+k+'\',pbTeamIds('+all+',\''+t+'\'))" style="'+lk+'color:#F08566">'+t+'</span>';});
  p+='<span onclick="pbSetIds(\''+k+'\',null)" style="'+lk+'color:var(--text2)">Alle</span><span onclick="pbSetIds(\''+k+'\',[])" style="'+lk+'color:var(--text2)">Keine</span></div>';
  return h+pbPanel(dd,270,p)+'</div>';}
// Team-Schalter Alle / SE / SR / VLC (Zuordnung wie Dashboard: SDL zählt zu SE, Onboarding eigene Gruppe)
function pbTeamOk(e,t){return !t||dshTeamOf(e)===t;}
// Zeiträume (lokale Daten): Woche Mo–So, Monat, Jahr
function pbDs(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function pbRange(per,ref){var t=ref||today(),d=new Date(t+'T12:00:00'),y=d.getFullYear(),m=d.getMonth();
  if(per==='woche'){var dw=(d.getDay()+6)%7,mo=new Date(y,m,d.getDate()-dw);return {von:pbDs(mo),bis:pbDs(new Date(y,m,d.getDate()-dw+6))};}
  if(per==='jahr')return {von:y+'-01-01',bis:y+'-12-31'};
  return {von:pbDs(new Date(y,m,1)),bis:pbDs(new Date(y,m+1,0))};}
function pbPerKey(r){var k='';['woche','monat','jahr'].forEach(function(p){var x=pbRange(p);if(x.von===r.von&&x.bis===r.bis)k=p;});return k;}
function pbZrHtml(k,r,fn){var dd='zr_'+k,row='display:flex;align-items:center;gap:8px;font-size:12px;color:#5f594e',inp='height:30px;border:1px solid #E4E0D6;border-radius:8px;background:#F7F5F0;font:inherit;font-size:12px;padding:0 6px;color:var(--text)',ok='class="btn btn-sm" style="height:30px;padding:0 10px;margin-left:auto"';
  var p='<div style="display:flex;flex-direction:column;gap:10px;padding:2px 10px">'
    +'<div style="'+row+'"><span style="width:38px">Von</span><input type="date" id="pbVon_'+k+'" value="'+r.von+'" style="'+inp+'"></div>'
    +'<div style="'+row+'"><span style="width:38px">Bis</span><input type="date" id="pbBis_'+k+'" value="'+r.bis+'" style="'+inp+'"><button type="button" '+ok+' onclick="'+fn+'(document.getElementById(\'pbVon_'+k+'\').value,document.getElementById(\'pbBis_'+k+'\').value)">Übernehmen</button></div>'
    +'<div style="border-top:1px solid #DDD6CA"></div>'
    +'<div style="'+row+'"><span style="width:38px">Monat</span><input type="month" id="pbMon_'+k+'" value="'+r.von.slice(0,7)+'" style="'+inp+'"><button type="button" '+ok+' onclick="var v=document.getElementById(\'pbMon_'+k+'\').value;if(v){var x=pbRange(\'monat\',v+\'-01\');'+fn+'(x.von,x.bis);}">Übernehmen</button></div>'
    +'<button type="button" class="btn btn-sm" style="height:30px" onclick="'+fn+'(null,null)">Zurück zum aktuellen Monat</button></div>';
  return '<div class="pb-dd" style="position:relative" onclick="event.stopPropagation()"><button type="button" onclick="pbDdToggle(\''+dd+'\')" style="'+pfBtn()+'"><span style="color:#6b6b67;font-weight:500">Zeitraum</span>'+pfRangeLabel(r.von,r.bis)+'</button>'+pbPanel(dd,320,p)+'</div>';}
function pbP1(v){return v==null||!isFinite(v)?'–':(Math.round(v*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';}
function pbR1(v){return v==null?null:Math.round(v*10)/10;}
// Tabellenzelle im Standard der Box „Performance“ (58 px, Wert + gerundete Unterzeile, Markierung Koralle)
function pbTd(v,s,o){o=o||{};var bg=o.bad?'background:#F7D7CA;box-shadow:inset 0 0 0 1.5px #F08566;':(o.bg?'background:'+o.bg+';':o.kpi?'background:#ECE8E0;':'');
  return '<td'+(o.bad?' class="pf-bad"':'')+(o.tip||'')+' style="padding:0 6px;height:58px;box-sizing:border-box;text-align:right;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden;'+(o.tip?'cursor:help;':'')+(o.sep?'border-left:1px solid #DDD6CC;':'')+bg+(o.top||'')+'">'
    +'<div style="font-size:13px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;font-weight:'+(o.bad||o.bold?700:500)+';color:'+(o.bad?'#B4401A':'#2B2724')+'">'+v+'</div>'
    +'<div style="font-size:10.5px;color:#8A8078;margin-top:2px;overflow:hidden;text-overflow:ellipsis">'+(s===''||s==null?'&nbsp;':s)+'</div></td>';}
function pbTh(t,o){o=o||{};return '<th style="padding:0 6px;height:40px;box-sizing:border-box;font-size:10px;line-height:1.25;font-weight:700;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:clip;color:#7A7068;text-align:'+(o.left?'left':'right')+';vertical-align:middle;border-bottom:1px solid #DDD6CC;background:'+(o.kpi?'#E6E1D8':'#EFECE5')+';'+(o.w?'width:'+o.w+'px;':'')+(o.sep?'border-left:1px solid #DDD6CC;':'')+'">'+t+'</th>';}
function pbNameTd(e,info,top){return '<td style="padding:0 6px;height:58px;box-sizing:border-box;text-align:left;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden;'+(top||'')+'"><div title="'+esc(e.name)+'" style="font-weight:600;font-size:12.5px;overflow:hidden;text-overflow:ellipsis">'+esc(e.name)+'</div><div style="font-size:10.5px;color:#8A8078;margin-top:2px;overflow:hidden;text-overflow:ellipsis">'+info+'</div></td>';}
// Kachel (gleich hoch im Raster aus telTiles)
function pbTile(kopf,gross,unter){return '<div style="background:#EFECE5;color:#1d1c1a;border-radius:14px;padding:16px 16px 14px;display:flex;flex-direction:column;min-width:0">'
  +'<div style="font-size:10.5px;font-weight:700;letter-spacing:.06em;color:#5f594e;text-transform:uppercase">'+kopf+'</div>'
  +'<div style="font-size:30px;font-weight:300;line-height:1.2;margin-top:6px;white-space:nowrap">'+gross+'</div>'
  +'<div style="font-size:12px;color:#8a8478;margin-top:2px">'+(unter||'')+'</div></div>';}
// Achse links (118 px wie Telefonate) und Gitter; inhalt = Säulen als HTML (Prozentwerte der Höhe)
function pbAchse(lab,ax,stp,H,fmt,inhalt,linien){var s='<div style="display:grid;grid-template-columns:118px minmax(0,1fr);height:'+H+'px;margin-top:22px"><div style="position:relative"><span style="position:absolute;left:4px;top:50%;transform:rotate(-90deg) translateX(-50%);transform-origin:left top;font-size:9.5px;font-weight:700;letter-spacing:.08em;color:#9a948a;white-space:nowrap">'+lab+'</span>';
  var ticks=[];for(var v=0;v<=ax+1e-9;v+=stp)ticks.push(v);
  ticks.forEach(function(v){s+='<span style="position:absolute;right:10px;bottom:'+(100*v/ax).toFixed(2)+'%;transform:translateY(50%);font-size:11px;color:#9a948a">'+fmt(v)+'</span>';});
  s+='</div><div style="position:relative;border-bottom:1px solid #C9C2B4">';
  ticks.forEach(function(v){s+='<div style="position:absolute;left:0;right:0;bottom:'+(100*v/ax).toFixed(2)+'%;border-top:1px solid #E1DCD2"></div>';});
  return s+(linien||'')+'<div style="position:absolute;inset:0;display:flex;gap:6px;align-items:flex-end;padding:0 4px">'+inhalt+'</div></div></div>';}
function pbLinie(pct,css,label,lcss){return '<div style="position:absolute;left:0;right:0;bottom:'+pct.toFixed(2)+'%;'+css+';z-index:3;pointer-events:none">'+(label?'<span style="position:absolute;'+lcss+';font-size:10.5px;font-weight:700;border-radius:5px;padding:1px 7px;white-space:nowrap">'+label+'</span>':'')+'</div>';}

// ── Box 1 · Abschlussqualität ──
function pqCols(){return 'employee_id,date,oem_gesamt,ups_gesamt,wka_oem_gesamt,wka_ups_gesamt,oem_umsatz,ups_umsatz,gesamt_margenerhoehung,gesamt_storniert,gesamt_widerrufen,'
  +'oem_rabatte_summe,oem_rabatte_anzahl,ups_rabatte_summe,ups_rabatte_anzahl,wka_oem_rabatte_summe,wka_oem_rabatte_anzahl,wka_ups_rabatte_summe,wka_ups_rabatte_anzahl,'
  +'oem_shop_rabatte_summe,oem_shop_rabatte_anzahl,ups_shop_rabatte_summe,ups_shop_rabatte_anzahl';}
// Rohzeilen (performance) → Summen je Mitarbeiter
function pqAggregate(rows){var by={},n=function(r,f){return +r[f]||0;};
  (rows||[]).forEach(function(r){var k=r.employee_id,o=by[k];if(!o)o=by[k]={tage:0,au:0,ums:0,m:0,sto:0,wid:0,rab:0,rn:0,shop:0,sn:0};
    o.tage++;o.au+=n(r,'oem_gesamt')+n(r,'ups_gesamt')+n(r,'wka_oem_gesamt')+n(r,'wka_ups_gesamt');o.ums+=n(r,'oem_umsatz')+n(r,'ups_umsatz');o.m+=n(r,'gesamt_margenerhoehung');
    o.sto+=n(r,'gesamt_storniert');o.wid+=n(r,'gesamt_widerrufen');
    o.rab+=n(r,'oem_rabatte_summe')+n(r,'ups_rabatte_summe')+n(r,'wka_oem_rabatte_summe')+n(r,'wka_ups_rabatte_summe');
    o.rn+=n(r,'oem_rabatte_anzahl')+n(r,'ups_rabatte_anzahl')+n(r,'wka_oem_rabatte_anzahl')+n(r,'wka_ups_rabatte_anzahl');
    o.shop+=n(r,'oem_shop_rabatte_summe')+n(r,'ups_shop_rabatte_summe');o.sn+=n(r,'oem_shop_rabatte_anzahl')+n(r,'ups_shop_rabatte_anzahl');});
  return by;}
// Eigene Abfrage nur für den gewählten Zeitraum (PERF_COLS bleibt schlank); Zwischenspeicher 5 Minuten
function pqLoad(r){var key=r.von+'|'+r.bis,c=PB.qCache[key];if(c&&(c.laedt||Date.now()-c.t<300000))return c;
  var neu={t:Date.now(),laedt:true,by:c?c.by:null,fehler:false};PB.qCache[key]=neu;var all=[];
  var seite=function(from){return sb.from('performance').select(pqCols()).gte('date',r.von).lte('date',r.bis).order('employee_id',{ascending:true}).order('date',{ascending:true}).range(from,from+999).then(function(res){
    if(!res||res.error){neu.fehler=true;neu.laedt=false;console.warn('Abschlussqualität',res&&res.error);return;}
    var d=res.data||[];all=all.concat(d);if(d.length===1000)return seite(from+1000);
    neu.by=pqAggregate(all);neu.laedt=false;neu.t=Date.now();});};
  seite(0).catch(function(e){neu.fehler=true;neu.laedt=false;console.warn('Abschlussqualität',e);}).then(function(){if(document.getElementById('pbBox_q'))rerenderOverviewContext();});
  return neu;}
function pqRange(){return PB.qVon?{von:PB.qVon,bis:PB.qBis}:pbRange('monat');}
function pqSetRange(von,bis){if(von&&bis&&von>bis){var x=von;von=bis;bis=x;}PB.qVon=von||null;PB.qBis=bis||null;PB.dd='';rerenderOverviewContext();}
function pqSetPer(p){var r=pbRange(p);pqSetRange(r.von,r.bis);}
function pqSetTeam(t){PB.qTeam=t==='alle'?'':t;rerenderOverviewContext();}
// Kennzahlen einer Zeile (Summen) – alle Quoten aus Summen
function pqKpi(o){var pc=function(a,b){return b>0?a/b*100:null;};
  return {rq:pc(o.rab+o.shop,o.m),rq1:pc(o.rab,o.m),rq2:pc(o.shop,o.m),sq:pc(o.sto,o.au),wq:pc(o.wid,o.au),raq:pc(o.rn+o.sn,o.au),avgR:o.rn+o.sn>0?(o.rab+o.shop)/(o.rn+o.sn):null,brutto:o.m+o.rab+o.shop};}
// Zeilen je Agent: nur ausgewählte Agents des Teams mit Aufträgen im Zeitraum, absteigend nach Rabatt-Anteil
function pqRows(by,sel,team){var R=[];sel.forEach(function(e){var o=by&&by[e.id];if(!o||!(o.au>0)||!pbTeamOk(e,team))return;R.push({e:e,o:o,k:pqKpi(o)});});
  R.sort(function(a,b){return (b.k.rq==null?-1e9:b.k.rq)-(a.k.rq==null?-1e9:a.k.rq)||a.e.name.localeCompare(b.e.name,'de');});return R;}
function pqSum(R){var T={tage:0,au:0,ums:0,m:0,sto:0,wid:0,rab:0,rn:0,shop:0,sn:0};R.forEach(function(x){Object.keys(T).forEach(function(k){T[k]+=x.o[k];});});return T;}
function pqBoxHtml(visible){
  var c=pbCfg(),r=pqRange(),per=pbPerKey(r),team=PB.qTeam||'';
  var rechts=pbAgentsHtml('q',visible)
    +telSeg([['alle','Alle'],['SE','SE'],['SR','SR'],['VLC','VLC']],team||'alle','pqSetTeam',11)
    +telSeg([['woche','Woche'],['monat','Monat'],['jahr','Jahr']],per,'pqSetPer',11)
    +pbZrHtml('q',r,'pqSetRange');
  var sub='Rabatte, Stornos, Widerrufe';
  if(!PB.open.q)return pbBox('q','Abschlussqualität',sub,rechts,'');
  var d=pqLoad(r);
  if(!d.by)return pbBox('q','Abschlussqualität',sub,rechts,pbLeer(d.fehler?'Daten nicht verfügbar.':'Daten werden geladen …'));
  var R=pqRows(d.by,pbSel('q',visible),team);
  if(!R.length)return pbBox('q','Abschlussqualität',sub,rechts,pbLeer('Keine Aufträge im Zeitraum '+pfRangeLabel(r.von,r.bis)+'.'));
  return pbBox('q','Abschlussqualität',sub,rechts,pqDiagramm(R,c,r)+pqKacheln(R,c)+'<div style="margin-top:14px">'+pqTabelle(R,c,r)+'</div>');}
function pqDiagramm(R,c,r){
  var T=pqSum(R),tk=pqKpi(T),over=R.filter(function(x){return x.k.rq!=null&&pbR1(x.k.rq)>c.pqRabatt;}).length;
  var mx=Math.max(c.pqRabatt*2,tk.rq||0);R.forEach(function(x){if(x.k.rq!=null)mx=Math.max(mx,x.k.rq);});mx*=1.12;
  var stp=telNice(mx/6),ax=Math.ceil(mx/stp)*stp||stp,H=260;
  var leg=telLeg([{bg:'#5E5751',t:'Rabatt (Telefon)'},{bg:'#C9BFB2',t:'Shop-Rabatt'},{w:16,h:0,r:0,css:'border-top:2px dashed #D9541E',t:'Grenze '+pfNum(c.pqRabatt)+' %'},{w:16,h:0,r:0,css:'border-top:2px dotted #5E5751',t:'Ø Team'}]);
  var s='<div style="display:flex;align-items:center;font-size:11.5px;color:#5f594e"><span><b style="color:#B5513A">'+over+' von '+R.length+' Agents</b> über der Rabatt-Grenze von '+pfNum(c.pqRabatt)+' % der Marge · '+pfRangeLabel(r.von,r.bis)+' · sortiert nach Rabatt-Anteil</span>'+leg+'</div>';
  var lin=pbLinie(100*c.pqRabatt/ax,'border-top:2px dashed #D9541E','Grenze '+pfNum(c.pqRabatt)+' %','right:0;top:-11px;background:#D9541E;color:#fff')
    +(tk.rq!=null?pbLinie(100*tk.rq/ax,'border-top:2px dotted #5E5751','Ø Team '+pbP1(tk.rq),'right:0;top:3px;background:#5E5751;color:#fff'):'');
  s+=pbAchse('RABATT IN % DER MARGE',ax,stp,H,function(v){return pfNum(v)+' %';},R.map(function(x){var k=x.k,o=x.o,hi=k.rq!=null&&pbR1(k.rq)>c.pqRabatt,h1=k.rq1!=null?Math.max(0,100*k.rq1/ax):0,h2=k.rq2!=null?Math.max(0,100*k.rq2/ax):0;
    var tip=x.e.name+' · '+pfRangeLabel(r.von,r.bis)+'\nRabatt / Marge: '+pbP1(k.rq)+'\nTelefon: '+pfEur(o.rab)+' ('+pfNum(o.rn)+' Rabatte) · '+pbP1(k.rq1)+'\nShop: '+pfEur(o.shop)+' ('+pfNum(o.sn)+' Rabatte) · '+pbP1(k.rq2)+'\nMarge: '+pfEur(o.m)+' · Aufträge: '+pfNum(o.au);
    return '<div'+telTip(tip)+' style="flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;cursor:default">'
      +'<b style="font-size:11.5px;font-weight:700;margin-bottom:3px;white-space:nowrap;color:'+(hi?'#B4401A':'#1d1c1a')+'">'+(k.rq==null?'–':pbP1(k.rq).replace(' %','%'))+'</b>'
      +'<span style="width:68%;display:flex;flex-direction:column-reverse;border-radius:3px 3px 0 0;overflow:hidden;height:'+Math.min(100,h1+h2).toFixed(2)+'%">'
      +(h1>0?'<i style="display:block;flex-shrink:0;height:'+(100*h1/(h1+h2)).toFixed(2)+'%;background:#5E5751"></i>':'')+(h2>0?'<i style="display:block;flex-shrink:0;height:'+(100*h2/(h1+h2)).toFixed(2)+'%;background:#C9BFB2"></i>':'')+'</span></div>';}).join(''),lin);
  var q=function(v,g){var hi=v!=null&&pbR1(v)>=g;return telPersTxt(pbP1(v),hi?'color:#B4401A;font-weight:700':'color:#5f594e;font-weight:600');};
  s+='<div style="margin-top:8px;display:flex;flex-direction:column;gap:2px">'+telPersRow('Storno',22,R.map(function(x){return q(x.k.sq,c.pqStorno);}).join(''))
    +telPersRow('Widerruf',22,R.map(function(x){return q(x.k.wq,c.pqWiderruf);}).join(''))
    +'<div style="border-top:1px solid #DDD6CA;margin:8px 0 4px"></div>'
    +telPersRow('Agents',24,R.map(function(x){return '<span title="'+esc(x.e.name)+'" style="flex:1;min-width:0;text-align:center;font-weight:700;white-space:nowrap;overflow:hidden;font-size:12px;color:#1d1c1a">'+esc(telVorname(x.e))+'</span>';}).join(''))+'</div>';
  return pbHull(s);}
function pqKacheln(R,c){var T=pqSum(R),k=pqKpi(T),over=R.filter(function(x){return x.k.rq!=null&&pbR1(x.k.rq)>c.pqRabatt;}).length;
  return telTiles([pbTile('Rabatte gesamt',pfEurK(T.rab+T.shop),'Telefon '+pfEurK(T.rab)+' · Shop '+pfEurK(T.shop)),
    pbTile('Rabatt je €100 Marge',k.rq==null?'–':'€'+pfF1(k.rq),'Grenze €'+pfNum(c.pqRabatt)+' · '+over+(over===1?' Agent':' Agents')+' darüber'),
    pbTile('Rabatte je 100 Aufträge',k.raq==null?'–':pfNum(Math.round(k.raq)),pfNum(T.rn+T.sn)+' Rabatte bei '+pfNum(T.au)+' Aufträgen'),
    pbTile('Stornoquote',pbP1(k.sq),pfNum(T.sto)+' Stornos · Grenze '+pfNum(c.pqStorno)+' %'),
    pbTile('Widerrufsquote',pbP1(k.wq),pfNum(T.wid)+' Widerrufe · Grenze '+pfNum(c.pqWiderruf)+' %')]);}
// 11 Wertezellen einer Zeile (flag = Markierung prüfen)
function pqCells(o,k,c,flag,x){x=x||{};var X=function(e){return Object.assign({},x,e);};
  return [pbTd(pfNum(o.au),o.tage?pfNum(o.tage)+(o.tage===1?' Tag':' Tage'):'',X({})),
    pbTd(pfEurK(o.ums),'OEM + Upsell',X({tip:pfTip('Umsatz = OEM-Umsatz + Upsell-Umsatz','Umsatz',pfEur(o.ums))})),
    pbTd(pfEurK(o.m),o.au>0?'Ø '+pfEur(o.m/o.au)+' je Auftr.':'',X({tip:pfTip('Marge = Margenerhöhung nach Rabatt','Marge',pfEur(o.m),'Aufträge',pfNum(o.au))})),
    pbTd(k.raq==null?'–':pfNum(Math.round(k.raq)),pfNum(o.rn+o.sn)+' Rabatte',X({sep:true,kpi:true,tip:pfTip('Rabatte je 100 Aufträge = Anzahl Rabatte / Aufträge × 100','Rabatte',pfNum(o.rn+o.sn),'Aufträge',pfNum(o.au))})),
    pbTd(pfEurK(o.rab),pfNum(o.rn)+' × Telefon',X({kpi:true})),
    pbTd(pfEurK(o.shop),pfNum(o.sn)+' × Shop',X({kpi:true})),
    pbTd(pbP1(k.rq),k.rq==null?'':'je €100 Marge: €'+pfNum(Math.round(k.rq)),X({kpi:true,bad:flag&&k.rq!=null&&pbR1(k.rq)>c.pqRabatt,tip:pfTip('Rabatt / Marge = (Rabatt Telefon + Shop) / Marge','Rabatte',pfEur(o.rab+o.shop),'Marge',pfEur(o.m),'Anteil',pbP1(k.rq))})),
    pbTd(k.avgR==null?'–':pfEur(k.avgR),'je Rabatt',X({kpi:true})),
    pbTd(pbP1(k.sq),pfNum(o.sto)+' Stornos',X({sep:true,kpi:true,bad:flag&&k.sq!=null&&pbR1(k.sq)>=c.pqStorno,tip:pfTip('Storno = Stornos (OEM + Upsell) / Aufträge','Stornos',pfNum(o.sto),'Aufträge',pfNum(o.au),'Quote',pbP1(k.sq))})),
    pbTd(pbP1(k.wq),pfNum(o.wid)+' Widerrufe',X({kpi:true,bad:flag&&k.wq!=null&&pbR1(k.wq)>=c.pqWiderruf,tip:pfTip('Widerruf = Widerrufe / Aufträge','Widerrufe',pfNum(o.wid),'Aufträge',pfNum(o.au),'Quote',pbP1(k.wq))})),
    pbTd(pfEurK(k.brutto),'Marge + Rabatte',X({sep:true,tip:pfTip('Marge vor Rabatt = Marge + Rabatte','Marge',pfEur(o.m),'Rabatte',pfEur(o.rab+o.shop),'Marge vor Rabatt',pfEur(k.brutto))}))];}
function pqTabelle(R,c,r){
  var cols=['Aufträge','Umsatz','Marge','Rabatte / 100 Auftr.','Rabatt Telefon','Rabatt Shop','Rabatt / Marge','Ø Rabatt','Storno','Widerruf','Marge vor Rabatt'];
  var s='<div style="overflow-x:auto;border:1px solid #E4E0D6;border-radius:12px"><table class="pf-tbl pq-tbl" style="width:100%;min-width:1240px;table-layout:fixed;border-collapse:collapse"><thead><tr>'+pbTh('Mitarbeiter',{left:true,w:150});
  cols.forEach(function(t,i){s+=pbTh(t,{kpi:i>=3&&i<=9,sep:i===3||i===8||i===10});});
  s+='</tr></thead><tbody>';
  R.forEach(function(x){s+='<tr class="pf-row">'+pbNameTd(x.e,esc(x.e.role||'')+(x.e.active===false?' · inaktiv':''))+pqCells(x.o,x.k,c,true).join('')+'</tr>';});
  var T=pqSum(R),top='border-top:2px solid #3A3632;';
  s+='<tr class="pf-sum"><td style="padding:0 6px;height:58px;box-sizing:border-box;text-align:left;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden;'+top+'background:#E4DFD6"><div style="font-weight:700;font-size:12.5px">Σ Summe</div><div style="font-size:10.5px;color:#8A8078;margin-top:2px">'+R.length+(R.length===1?' Agent':' Agents')+' · '+pfRangeLabel(r.von,r.bis)+'</div></td>'
    +pqCells(Object.assign({},T,{tage:0}),pqKpi(T),c,false,{top:top,bg:'#E4DFD6',bold:true}).join('')+'</tr>';
  return s+'</tbody></table></div>';}
