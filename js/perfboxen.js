// Sales OS – Menü Performance: drei Boxen unter der Box „Performance“ (Auftrag Teil 2, 02.12.2026)
// Box 1 Abschlussqualität (pq…). Nur Funktionen; Zustand PB steht in js/start.js.

// ── Einstellungen (Einstellungen › Performance-Boxen, Schlüssel perfBoxConfig); fehlt der Schlüssel, gelten die Standards ──
function pbCfg(){var d={pqRabatt:15,pqStorno:3,pqWiderruf:3,ph1f:3,ph1o:60,ph1m:30,ph2f:3.25,ph2o:55,ph2m:25,ph3f:3.5,ph3o:50,ph3m:20,phNoetig:4.5,pkWin:4,pkOph:10,pkCr:3,pkMarge:10,pkMin:2,pkTage:8};
  var s=(typeof settings!=='undefined'&&settings.perfBoxConfig)||{};Object.keys(s).forEach(function(k){if(s[k]!==''&&s[k]!=null&&!isNaN(+s[k]))d[k]=+s[k];});return d;}
function pbSaveCfg(k,v){var c=(settings.perfBoxConfig=settings.perfBoxConfig||{});c[k]=v===''?null:+v;saveSettingJson('perfBoxConfig',c,'Performance-Boxen geändert: '+k);}
function buildPerfBoxSettingsHtml(){var c=pbCfg(),f=function(k,lab,hint,unit){return '<div><label for="pb-'+k+'">'+lab+'</label><div style="display:flex;align-items:center;gap:8px"><input id="pb-'+k+'" type="number" step="any" value="'+(c[k]==null?'':c[k])+'" style="max-width:120px" onchange="pbSaveCfg(\''+k+'\',this.value)"><span class="kal-note">'+(unit||'')+'</span></div>'+(hint?'<div class="kal-note" style="margin-top:4px">'+hint+'</div>':'')+'</div>';};
  return sCard('','Abschlussqualität','Grenzwerte für Box 1 im Menü Performance','',
    '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">'
    +f('pqRabatt','Rabatt-Grenze','Rabatte in % der Marge; darüber wird markiert.','%')
    +f('pqStorno','Storno-Grenze','Stornos in % der Aufträge; ab diesem Wert wird markiert.','%')
    +f('pqWiderruf','Widerruf-Grenze','Widerrufe in % der Aufträge; ab diesem Wert wird markiert.','%')+'</div>')
    +sCard('','Heimgeh-Stufen','Regel für Box 2 im Menü Performance: Wochenziel = Opt./Std. × Wochenstunden laut Stammdaten (Vollzeit 40 Std.)','',
    [1,2,3].map(function(i){return '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end"><div style="grid-column:1/-1;font-weight:700;font-size:13px">Stufe '+i+' · Vollzeit '+pfNum(c['ph'+i+'f']*40)+' Opt. je Woche</div>'
      +f('ph'+i+'f','Opt./Std.','','Opt./Std.')+f('ph'+i+'o','CR Fokus ab','','%')+f('ph'+i+'m','CR MY ab','','%')+'</div>';}).join('')
    +'<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">'+f('phNoetig','Grenze „Nötig je Std.“','Darüber wird markiert.','Opt./Std.')+'</div>')
    +sCard('','Formkurve','Trend-Regel für Box 3 im Menü Performance: letzte Wochen gegen die Wochen davor','',
    '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">'
    +f('pkOph','Opt./Std. deutlich schlechter ab','Rückgang in % gegenüber vorher (besser: Anstieg um so viel).','%')
    +f('pkMarge','Marge/Opt. deutlich schlechter ab','Rückgang in % gegenüber vorher.','%')
    +f('pkCr','CR Fokus / CR MY deutlich schlechter ab','Rückgang in Prozentpunkten.','Punkte')
    +f('pkMin','„Fällt ab“ ab','So viele KPIs deutlich schlechter; „steigt“ entsprechend besser und keiner schlechter.','KPIs')
    +f('pkTage','Mindest-Einsatztage vorher','Darunter „zu wenig Daten“.','Tage')
    +f('pkWin','Standard-Fenster','2, 4 oder 8 Wochen.','Wochen')+'</div>');}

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
// def = Standardauswahl {lbl, list} (z. B. Box 2: Olching ohne VLC); ohne def = alle
function pbSel(k,visible,def){var ids=PB.ids[k];return ids?visible.filter(function(e){return ids.indexOf(e.id)>=0;}):(def?def.list.slice():visible.slice());}
function pbSetIds(k,ids){PB.ids[k]=ids;rerenderOverviewContext();}
function pbToggleId(k,id,allIds){var ids=(PB.ids[k]||allIds).slice(),i=ids.indexOf(id);if(i>=0)ids.splice(i,1);else ids.push(id);pbSetIds(k,ids);}
function pbTeamIds(allIds,g){return allIds.filter(function(id){var e=employees.find(function(x){return x.id===id;});if(!e)return false;
  if(g==='DE')return e.role!=='VLC';if(g==='VLC')return e.role==='VLC';if(g==='SR')return e.role==='SR';if(g==='SE')return e.role==='SE';if(g==='OB')return e.phase==='Onboarding'&&e.role!=='VLC';return true;});}
function pbSuche(id,q){q=(q||'').toLowerCase().trim();var w=document.getElementById(id);if(!w)return;w.querySelectorAll('.emp-opt-row').forEach(function(r){r.style.display=!q||r.dataset.search.indexOf(q)>=0?'grid':'none';});}
function pbAgentsHtml(k,visible,def){
  var sel=pbSel(k,visible,def),dd='ag_'+k,wid='pbAg_'+k,ids=function(L){return '['+L.map(function(e){return '\''+e.id+'\'';}).join(',')+']';},all=ids(visible),cur=ids(sel);
  var lbl=def&&!PB.ids[k]?def.lbl+' ('+sel.length+')':sel.length===visible.length?'Alle ('+visible.length+')':sel.length===1?esc(sel[0].name):sel.length+' ausgewählt';
  var h='<div id="'+wid+'" class="pb-dd" style="position:relative" onclick="event.stopPropagation()"><button type="button" onclick="pbDdToggle(\''+dd+'\')" style="'+pfBtn()+'"><span style="color:#6b6b67;font-weight:500">Agents</span>'+lbl+'</button>';
  if(PB.dd!==dd)return h+'</div>';
  var RO={SDM:0,SDC:1,SDL:2,SE:3,SR:4,VLC:5},srt=function(a,b){var ra=RO[a.role]!=null?RO[a.role]:99,rb=RO[b.role]!=null?RO[b.role]:99;return ra-rb||a.name.localeCompare(b.name);};
  var opt=function(e){var on=sel.indexOf(e)>=0;return '<label class="emp-opt-row" data-search="'+esc(e.name).toLowerCase()+'" style="display:grid;grid-template-columns:20px 38px 1fr;align-items:center;gap:8px;padding:5px 12px;font-size:12.5px;cursor:pointer;border-radius:6px;white-space:nowrap">'
    +'<input type="checkbox" '+(on?'checked':'')+' onchange="pbToggleId(\''+k+'\',\''+e.id+'\','+cur+')" style="cursor:pointer;margin:0"><span style="font-size:11px;font-weight:700;color:var(--text3);letter-spacing:.02em">'+esc(e.role||'')+'</span><span style="overflow:hidden;text-overflow:ellipsis">'+esc(e.name)+'</span></label>';};
  var p='<div style="padding:0 8px 6px"><div style="display:flex;align-items:center;gap:6px;background:#F7F5F0;border:1px solid #E4E0D6;border-radius:8px;padding:6px 8px">'
    +'<input placeholder="Mitarbeiter suchen…" oninput="pbSuche(\''+wid+'\',this.value)" style="border:none;background:none;outline:none;font-size:12.5px;width:100%;color:var(--text);height:auto;padding:0"></div></div><div style="max-height:240px;overflow-y:auto;padding-top:4px">';
  visible.filter(function(e){return e.active!==false;}).sort(srt).forEach(function(e){p+=opt(e);});
  var ina=visible.filter(function(e){return e.active===false;}).sort(srt);
  if(ina.length){p+='<div style="font-size:11px;font-weight:700;color:var(--text3);padding:8px 12px 4px">Inaktiv</div>';ina.forEach(function(e){p+=opt(e);});}
  var lk='font-size:11px;font-weight:600;padding:3px 6px;cursor:pointer;border-radius:5px;';
  p+='</div><div style="padding:6px 12px 2px;font-size:11px;color:var(--text3)">Team</div><div style="padding:0 8px 2px;display:flex;flex-wrap:wrap;gap:2px 6px">';
  ['DE','VLC','SR','SE','OB'].forEach(function(t){p+='<span onclick="pbSetIds(\''+k+'\',pbTeamIds('+all+',\''+t+'\'))" style="'+lk+'color:#F08566">'+t+'</span>';});
  if(def)p+='<span onclick="pbSetIds(\''+k+'\',null)" style="'+lk+'color:var(--text2)">'+def.lbl+'</span>';
  p+='<span onclick="pbSetIds(\''+k+'\','+(def?all:'null')+')" style="'+lk+'color:var(--text2)">Alle</span><span onclick="pbSetIds(\''+k+'\',[])" style="'+lk+'color:var(--text2)">Keine</span></div>';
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
function pbN2(v){return (+v||0).toLocaleString('de-DE',{maximumFractionDigits:2});} // Stufen-Faktor wie 3,25
// Tabellenzelle im Standard der Box „Performance“ (58 px, Wert + gerundete Unterzeile, Markierung Koralle)
// Zeilen abwechselnd gefärbt wie Telefonate; KPI-Block leicht dunkler darüber (durchscheinend, damit die Streifen sichtbar bleiben)
function pbZebra(i){return ' style="background:'+(i%2?'#ECE9E3':'#F4F2ED')+'"';}
function pbKpiBg(){return 'rgba(58,54,50,0.045)';}
// schwarzer Trennstrich über Σ (wie Telefonate: Schatten statt Rahmen, sichtbar auch bei zusammenfallenden Rahmen)
function pbSumTop(){return 'box-shadow:inset 0 2px 0 #3A3632;';}
// Beschriftungszelle für Σ und Ø
function pbLabTd(t,sub,css){return '<td style="padding:0 6px;height:58px;box-sizing:border-box;text-align:left;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden;'+(css||'')+'"><div style="font-weight:700;font-size:12.5px">'+t+'</div><div style="font-size:10.5px;color:#8A8078;margin-top:2px;overflow:hidden;text-overflow:ellipsis">'+sub+'</div></td>';}
function pbTd(v,s,o){o=o||{};var bg=o.bad?'background:#F7D7CA;box-shadow:inset 0 0 0 1.5px #F08566;':(o.bg?'background:'+o.bg+';':o.kpi?'background:'+pbKpiBg()+';':'');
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
  R.forEach(function(x,i){s+='<tr class="pf-row"'+pbZebra(i)+'>'+pbNameTd(x.e,esc(x.e.role||'')+(x.e.active===false?' · inaktiv':''))+pqCells(x.o,x.k,c,true).join('')+'</tr>';});
  var T=pqSum(R),top=pbSumTop(),N=R.length,A={};Object.keys(T).forEach(function(k){A[k]=T[k]/N;});
  s+='<tr class="pf-sum">'+pbLabTd('Σ Summe',N+(N===1?' Agent':' Agents')+' · '+pfRangeLabel(r.von,r.bis),top+'background:#E4DFD6')
    +pqCells(Object.assign({},T,{tage:0}),pqKpi(T),c,false,{top:top,bg:'#E4DFD6',bold:true}).join('')+'</tr>';
  // Ø je Agent: Mengen ÷ Anzahl Agents, Quoten wie Σ (erst summieren, dann teilen)
  s+='<tr class="pf-avg">'+pbLabTd('Ø Durchschnitt','je Agent · Quoten wie Summe','background:#F7F5F0')+pqCells(Object.assign({},A,{tage:0}),pqKpi(A),c,false,{bg:'#F7F5F0'}).join('')+'</tr>';
  return s+'</tbody></table></div>';}

// ── Box 2 · Heimgeh-Stufen · Wochenziel ──
// Stufen aus den Einstellungen, aufsteigend nach Opt./Std. (kleinste Menge zuerst)
function phStufen(c){return [1,2,3].map(function(i){return {n:i,f:+c['ph'+i+'f'],o:+c['ph'+i+'o'],m:+c['ph'+i+'m']};}).sort(function(a,b){return a.f-b.f;});}
// erreichbare Stufe = kleinste Menge, deren beide CR-Bedingungen erfüllt sind (CR gerundet wie angezeigt)
function phStufeFuer(cro,crm,ST){var t=null;ST.forEach(function(s){if(!t&&cro!=null&&crm!=null&&Math.round(cro)>=s.o&&Math.round(crm)>=s.m)t=s;});return t;}
function phHoch(opt,hBis,hRest){return hBis>0?opt+opt/hBis*hRest:opt;}
function phStatus(tier,opt,ziel,hoch){if(!tier)return 'CR fehlt';if(opt>=ziel)return 'Ziel erreicht';if(hoch>=ziel)return 'auf Kurs';if(hoch>=ziel*0.9)return 'knapp';return 'nicht auf Kurs';}
// Planstunden eines Tages laut Stammdaten (ohne Krank-Abzug) und Wochenstunden Mo–Fr
function pbPlanTag(emp,d){var wh=workHoursPlanFor(emp,d),key=WEEKDAY_KEYS[new Date(d+'T00:00:00').getDay()],dv=wh[key]||DEFAULT_WORK_HOURS[key];
  if(!dv||!dv.von||!dv.bis)return 0;return Math.max(0,(timeStrToMin(dv.bis)-timeStrToMin(dv.von)-(dv.pause||0))/60);}
function phWochenStd(emp,mo){var s=0;for(var i=0;i<5;i++)s+=pbPlanTag(emp,kalAdd(mo,i));return s;}
// verbleibende Arbeitsstunden bis Freitag: Rest von heute + kommende Tage (workHoursForDate, Krank 50 %)
function phRestStd(emp,mo){var t=today(),s=0;if(t>kalAdd(mo,4))return 0;
  for(var i=0;i<5;i++){var d=kalAdd(mo,i),pl=workHoursForDate(emp,d)||0;if(d>t)s+=pl;else if(d===t&&pl>0)s+=Math.max(0,pl-elapsedWorkHoursTodayFor(emp));}return s;}
function pbKw(ds){var d=new Date(ds+'T12:00:00');d.setDate(d.getDate()+3-((d.getDay()+6)%7));var w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7);}
function pbKwMontag(y,w){var j4=new Date(y,0,4);return pbDs(new Date(y,0,4-((j4.getDay()+6)%7)+(w-1)*7));}
function phMontag(){return PB.hMo||pbRange('woche').von;}
function phSetWeek(v){if(v&&/^\d{4}-W\d{1,2}$/.test(v)){var p=v.split('-W');v=pbKwMontag(+p[0],+p[1]);}PB.hMo=v&&v!==pbRange('woche').von?v:null;PB.dd='';rerenderOverviewContext();}
function phSetSort(s){PB.hSort=s;rerenderOverviewContext();}
// Werte eines Agents in der Woche mo (Mo–Fr); CR wie im Board (perfRowCalc: CR Fokus, CR MY)
function phAgent(e,mo,c,ST){var fr=kalAdd(mo,4),L=(performance[e.id]||[]).filter(function(x){return x.date>=mo&&x.date<=fr;});if(!L.length)return null;
  var agg={};L.forEach(function(r){Object.keys(r).forEach(function(f){if(typeof r[f]==='number')agg[f]=(agg[f]||0)+r[f];});});
  var dates=L.map(function(x){return x.date;}).sort(),h=perfHoursForDates(e,dates),k=perfRowCalc({g:{row:agg,dates:dates,key:mo},emp:e,hours:h});
  var q=k.yes+k.sy+k.my,cro=k.fD>0?k.fN/k.fD*100:null,crm=q>0?k.my/q*100:null,fk=PROV_FOCUS_TAG[k.fc.cr]||'OEM';
  var wh=phWochenStd(e,mo),rest=phRestStd(e,mo),tier=phStufeFuer(cro,crm,ST),t3=ST[ST.length-1],ziel=Math.round((tier||t3).f*wh),hoch=Math.round(phHoch(k.opt,h,rest)),fehlt=Math.max(0,ziel-k.opt);
  var miss=tier?'':[cro==null||Math.round(cro)<t3.o?fk+' +'+(cro==null?t3.o:t3.o-Math.round(cro))+' Pkt':'',crm==null||Math.round(crm)<t3.m?'MY +'+(crm==null?t3.m:t3.m-Math.round(crm))+' Pkt':''].filter(Boolean).join(' · ');
  return {e:e,k:k,tage:L.length,h:h,wh:wh,rest:rest,cro:cro,crm:crm,fk:fk,tier:tier,ziel:ziel,base:ST[0].f*wh,hoch:hoch,fehlt:fehlt,noetig:rest>0?fehlt/rest:(fehlt>0?null:0),stat:phStatus(tier,k.opt,ziel,hoch),miss:miss};}
// Badge nach Status; txt = anderer Text (z. B. „Stufe 2“), Farbe bleibt die des Status
function phBadge(st,txt){var c=st==='Ziel erreicht'||st==='auf Kurs'?'background:#3A3632;color:#fff':st==='knapp'?'background:#D3CBBF;color:#2B2724':'background:#F7D7CA;color:#B4401A;box-shadow:inset 0 0 0 1.5px #F08566';
  return '<span class="ph-badge" style="display:inline-block;border-radius:6px;padding:3px 8px;font-size:11.5px;font-weight:700;white-space:nowrap;'+c+'">'+(txt||st)+'</span>';}
function phDef(visible){return {lbl:'Olching',list:visible.filter(function(e){return e.active!==false&&isAgentEmp(e)&&personOrt(e)==='MUC'&&e.role!=='VLC';})};}
function phBoxHtml(visible){
  var c=pbCfg(),ST=phStufen(c),mo=phMontag(),fr=kalAdd(mo,4),kw=pbKw(mo),def=phDef(visible),sort=PB.hSort||'status';
  var wdd='wo_h',inp='height:30px;border:1px solid #E4E0D6;border-radius:8px;background:#F7F5F0;font:inherit;font-size:12px;padding:0 6px;color:var(--text)';
  var wp='<div style="display:flex;flex-direction:column;gap:10px;padding:2px 10px"><div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#5f594e"><span style="width:38px">KW</span><input type="week" id="pbKw_h" value="'+mo.slice(0,4)+'-W'+('0'+kw).slice(-2)+'" style="'+inp+'"><button type="button" class="btn btn-sm" style="height:30px;padding:0 10px;margin-left:auto" onclick="phSetWeek(document.getElementById(\'pbKw_h\').value)">Übernehmen</button></div>'
    +'<button type="button" class="btn btn-sm" style="height:30px" onclick="phSetWeek(null)">Zurück zur laufenden Woche</button></div>';
  var rechts=pbAgentsHtml('h',visible,def)+telSeg([['status','Nach Status'],['oph','Opt./Std.'],['name','Name']],sort,'phSetSort',11)
    +'<div class="pb-dd" style="position:relative" onclick="event.stopPropagation()"><button type="button" onclick="pbDdToggle(\''+wdd+'\')" style="'+pfBtn()+'"><span style="color:#6b6b67;font-weight:500">Woche</span>KW '+kw+'</button>'+pbPanel(wdd,300,wp)+'</div>';
  var sub='Wochenziel nach Stufe';
  if(!PB.open.h)return pbBox('h','Heimgeh-Stufen',sub,rechts,'');
  var R=pbSel('h',visible,def).map(function(e){return phAgent(e,mo,c,ST);}).filter(Boolean);
  var lab='KW '+kw+' · Mo '+pfDM(mo)+' bis Fr '+pfDM(fr);
  if(!R.length)return pbBox('h','Heimgeh-Stufen',sub,rechts,pbLeer('Keine Daten in '+lab+'.'));
  var rank={'Ziel erreicht':0,'auf Kurs':1,'knapp':2,'nicht auf Kurs':3,'CR fehlt':4};
  if(sort==='oph')R.sort(function(a,b){return (b.h>0?b.k.opt/b.h:0)-(a.h>0?a.k.opt/a.h:0);});
  else if(sort==='name')R.sort(function(a,b){return a.e.name.localeCompare(b.e.name,'de');});
  else R.sort(function(a,b){return rank[a.stat]-rank[b.stat]||a.fehlt-b.fehlt||a.e.name.localeCompare(b.e.name,'de');});
  return pbBox('h','Heimgeh-Stufen',sub,rechts,phDiagramm(R,c,ST,lab)+phKacheln(R,ST)+phInfo(ST,c)+'<div style="margin-top:14px">'+phTabelle(R,c,ST,lab)+'</div>');}
function phDiagramm(R,c,ST,lab){var t3=ST[ST.length-1],ok=R.filter(function(x){return x.stat==='auf Kurs'||x.stat==='Ziel erreicht';}).length,crLow=R.filter(function(x){return !x.tier;}).length;
  var mx=160;R.forEach(function(x){if(x.base>0)mx=Math.max(mx,100*x.hoch/x.base*1.08,100*x.ziel/x.base*1.08);});var stp=mx>240?40:20,ax=Math.ceil(mx/stp)*stp,H=260;
  var leg=telLeg([{bg:'#3A3632',t:'Opt. bisher'},{bg:'#D3CBBF',t:'Hochrechnung bis Fr'},{w:16,h:0,r:0,css:'border-top:2px dashed #D9541E',t:'Ziel der erreichbaren Stufe'}]);
  var s='<div style="display:flex;align-items:center;font-size:11.5px;color:#5f594e"><span><b style="color:#B5513A">'+ok+' von '+R.length+' Agents</b> auf Kurs für „Freitag daheim“ · '+crLow+' erreichen wegen der CR noch keine Stufe · '+lab+'</span>'+leg+'</div>';
  var lin=pbLinie(100*100/ax,'border-top:1px solid #A89C8E','100 % = '+pbN2(ST[0].f)+' Opt./Std. × Wochenstunden','right:0;top:-16px;color:#7A7068;padding:0');
  s+=pbAchse('% VOM BASISZIEL',ax,stp,H,function(v){return v+' %';},R.map(function(x){var a=x.base>0?100*x.k.opt/x.base:0,hh=x.base>0?100*x.hoch/x.base:0,z=x.base>0?100*x.ziel/x.base:0,low=x.stat==='nicht auf Kurs'||x.stat==='CR fehlt';
    var tip=x.e.name+' · '+lab+'\nOpt. bisher: '+pfNum(x.k.opt)+' in '+pfF1(x.h)+' Std. ('+(x.h>0?pfF1(x.k.opt/x.h):'–')+' Opt./Std.)\nHochrechnung bis Fr: '+pfNum(x.hoch)+' (noch '+pfF1(x.rest)+' Std.)\n'+(x.tier?'Stufe '+x.tier.n:'keine Stufe · Ziel Stufe '+t3.n)+': '+pfNum(x.ziel)+' Opt. ('+pfNum(x.wh)+' Std./Woche)\nBasisziel 100 %: '+pfNum(Math.round(x.base))+' Opt.';
    return '<div'+telTip(tip)+' style="flex:1;min-width:0;height:100%;position:relative;cursor:default">'
      +(z>0?'<div style="position:absolute;left:6%;right:6%;bottom:'+Math.min(100,100*z/ax).toFixed(2)+'%;border-top:2px dashed #D9541E;z-index:2"></div>':'')
      +'<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center"><b style="font-size:11.5px;font-weight:700;margin-bottom:3px;white-space:nowrap;color:'+(low?'#B4401A':'#1d1c1a')+'">'+Math.round(a)+'%</b>'
      +'<span style="width:64%;display:flex;flex-direction:column-reverse;border-radius:3px 3px 0 0;overflow:hidden;height:'+Math.min(100,100*Math.max(a,hh)/ax).toFixed(2)+'%">'
      +(a>0?'<i style="display:block;flex-shrink:0;height:'+(100*a/Math.max(a,hh)).toFixed(2)+'%;background:#3A3632"></i>':'')+(hh>a?'<i style="display:block;flex-shrink:0;height:'+(100*(hh-a)/hh).toFixed(2)+'%;background:#D3CBBF"></i>':'')+'</span></div></div>';}).join(''),lin);
  var q=function(v,g){var hit=v!=null&&Math.round(v)>=g;return telPersTxt(v==null?'–':Math.round(v)+' %',hit?'color:#1d1c1a;font-weight:600':'color:#B4401A;font-weight:700');};
  s+='<div style="margin-top:8px;display:flex;flex-direction:column;gap:2px">'+telPersRow('CR Fokus',22,R.map(function(x){return q(x.cro,t3.o);}).join(''))
    +telPersRow('CR MY',22,R.map(function(x){return q(x.crm,t3.m);}).join(''))
    +telPersRow('Stufe',26,R.map(function(x){var st=x.tier?'Stufe '+x.tier.n:'CR fehlt';return '<span style="flex:1;min-width:0;text-align:center;overflow:hidden">'+phBadge(x.stat,st)+'</span>';}).join(''))
    +'<div style="border-top:1px solid #DDD6CA;margin:8px 0 4px"></div>'
    +telPersRow('Agents',24,R.map(function(x){return '<span title="'+esc(x.e.name)+'" style="flex:1;min-width:0;text-align:center;font-weight:700;white-space:nowrap;overflow:hidden;font-size:12px;color:#1d1c1a">'+esc(telVorname(x.e))+'</span>';}).join(''))+'</div>';
  return pbHull(s);}
function phKacheln(R,ST){var t3=ST[ST.length-1],ok=R.filter(function(x){return x.stat==='auf Kurs'||x.stat==='Ziel erreicht';}).length,er=R.filter(function(x){return x.stat==='Ziel erreicht';}).length,crLow=R.filter(function(x){return !x.tier;}).length;
  var O=0,H=0,F=0;R.forEach(function(x){O+=x.k.opt;H+=x.h;F+=x.fehlt;});
  return telTiles([pbTile('Auf Kurs für Freitag daheim',ok+' von '+R.length,'Hochrechnung ≥ Ziel ihrer Stufe'),
    pbTile('Ø Opt./Std. Team',H>0?pfF1(O/H):'–',pfNum(O)+' Opt. in '+pfNum(Math.round(H))+' Std.'),
    pbTile('Ziel schon erreicht',String(er),er===1?'Agent hat das Wochenziel':'Agents haben das Wochenziel'),
    pbTile('Fehlende Optimierungen',pfNum(F),'bis jeder seine Stufe erreicht'),
    pbTile('CR unter Stufe '+t3.n,String(crLow),'CR Fokus < '+t3.o+' % oder CR MY < '+t3.m+' %')]);}
function phInfo(ST,c){var box='background:#EFECE5;border-radius:8px;padding:7px 12px';
  return '<div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:#5E5751;margin-top:14px">'+ST.map(function(s){return '<span style="'+box+'"><b>Stufe '+s.n+'</b> · '+pbN2(s.f)+' Opt./Std. + CR Fokus ≥ '+s.o+' % + CR MY ≥ '+s.m+' % · Vollzeit '+pfNum(s.f*40)+' / Woche</span>';}).join('')
    +'<span style="'+box+'">Teilzeit anteilig nach Wochenstunden · Nötig je Std. über '+pfNum(c.phNoetig)+' markiert</span></div>';}
function phTabelle(R,c,ST,lab){var t3=ST[ST.length-1];
  var cols=['Opt. bisher','Opt./Std.','CR Fokus','CR MY','Erreichbare Stufe','Wochenziel','Fehlen','Nötig je Std.','Hochrechnung','Status'];
  var s='<div style="overflow-x:auto;border:1px solid #E4E0D6;border-radius:12px"><table class="pf-tbl ph-tbl" style="width:100%;min-width:1240px;table-layout:fixed;border-collapse:collapse"><thead><tr>'+pbTh('Mitarbeiter',{left:true,w:170});
  cols.forEach(function(t,i){s+=pbTh(t,{kpi:i>=1&&i<=3,sep:i===1||i===4||i===8});});
  s+='</tr></thead><tbody>';
  var p0=function(v){return v==null?'–':Math.round(v)+' %';};
  R.forEach(function(x,i){var k=x.k,oph=x.h>0?k.opt/x.h:null;
    s+='<tr class="pf-row"'+pbZebra(i)+'>'+pbNameTd(x.e,esc(x.e.role||'')+' · '+pfNum(x.wh)+' Std./Woche')
      +pbTd(pfNum(k.opt),pfNum(x.tage)+(x.tage===1?' Tag':' Tage')+' · '+pfF1(x.h)+' Std.')
      +pbTd(oph==null?'–':pfF1(oph),'Opt./Std.',{sep:true,kpi:true})
      +pbTd(p0(x.cro),(x.fk!=='OEM'?x.fk+' · ':'')+pfNum(k.fN)+'/'+pfNum(k.fD),{kpi:true,bad:x.cro==null||Math.round(x.cro)<t3.o})
      +pbTd(p0(x.crm),pfNum(k.my)+'/'+pfNum(k.yes+k.sy+k.my),{kpi:true,bad:x.crm==null||Math.round(x.crm)<t3.m})
      +pbTd(x.tier?'Stufe '+x.tier.n:'keine',x.tier?pbN2(x.tier.f)+' · '+x.tier.o+'/'+x.tier.m+' %':'bis Stufe '+t3.n+': '+x.miss,{sep:true,bad:!x.tier})
      +pbTd(pfNum(x.ziel),x.tier?'Ziel Woche':'Ziel Stufe '+t3.n)
      +pbTd(pfNum(x.fehlt),'fehlen noch')
      +pbTd(x.noetig==null?'–':pfF1(x.noetig),x.rest>0?'je Std. bis Fr':'Woche vorbei',{bad:x.noetig!=null&&pbR1(x.noetig)>c.phNoetig})
      +pbTd(pfNum(x.hoch),'Hochrechnung Fr',{sep:true})
      +'<td style="padding:0 6px;height:58px;box-sizing:border-box;text-align:right;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden">'+phBadge(x.stat)+'</td></tr>';});
  var O=0,H=0,FN=0,FD=0,MY=0,Q=0,Z=0,F=0,HO=0;R.forEach(function(x){O+=x.k.opt;H+=x.h;FN+=x.k.oem;FD+=x.k.oem+x.k.notSOem;MY+=x.k.my;Q+=x.k.yes+x.k.sy+x.k.my;Z+=x.ziel;F+=x.fehlt;HO+=x.hoch;});
  var top=pbSumTop(),N=R.length,o={top:top,bg:'#E4DFD6',bold:true};
  // Σ und Ø teilen die Quoten; Ø = Mengen ÷ Anzahl Agents
  var zeile=function(d,o,stdTxt,zielTxt){var P=function(e){return Object.assign({},o,e);};
    return pbTd(pfNum(O/d),pfF1(H/d)+' Std.'+stdTxt,o)+pbTd(H>0?pfF1(O/H):'–','Opt./Std.',P({sep:true}))+pbTd(p0(FD>0?FN/FD*100:null),'OEM · '+pfNum(FN/d)+'/'+pfNum(FD/d),o)+pbTd(p0(Q>0?MY/Q*100:null),pfNum(MY/d)+'/'+pfNum(Q/d),o)
      +pbTd('','',P({sep:true}))+pbTd(pfNum(Z/d),zielTxt,o)+pbTd(pfNum(F/d),'fehlen noch',o)+pbTd('','',o)+pbTd(pfNum(HO/d),'Hochrechnung Fr',P({sep:true}))
      +'<td style="border-bottom:1px solid #E6E0D6;'+(o.top||'')+'background:'+o.bg+'"></td>';};
  s+='<tr class="pf-sum">'+pbLabTd('Σ Summe',N+(N===1?' Agent':' Agents')+' · '+lab.split(' · ')[0],top+'background:#E4DFD6')+zeile(1,o,'','Ziele gesamt')+'</tr>';
  s+='<tr class="pf-avg">'+pbLabTd('Ø Durchschnitt','je Agent · Quoten wie Summe','background:#F7F5F0')+zeile(N,{bg:'#F7F5F0'},' je Agent','Ziel je Agent')+'</tr>';
  return s+'</tbody></table></div>';}

// ── Box 3 · Formkurve ──
// Zeiträume: jetzt = letzte N abgeschlossene Wochen (Mo–So), vorher = die N Wochen davor
function pkPerioden(n){var m0=pbRange('woche').von;return {j:{von:kalAdd(m0,-7*n),bis:kalAdd(m0,-1)},v:{von:kalAdd(m0,-14*n),bis:kalAdd(m0,-7*n-1)}};}
function pkSetWin(w){PB.kWin=w;rerenderOverviewContext();}
function pkSetF(f){PB.kF=f;rerenderOverviewContext();}
// Kennzahlen eines Agents in einem Zeitraum (Rohzahlen summiert, CR wie im Board)
function pkKpi(e,r){var L=(performance[e.id]||[]).filter(function(x){return x.date>=r.von&&x.date<=r.bis;});if(!L.length)return null;
  var agg={};L.forEach(function(x){Object.keys(x).forEach(function(f){if(typeof x[f]==='number')agg[f]=(agg[f]||0)+x[f];});});
  var dates=L.map(function(x){return x.date;}).sort(),h=perfHoursForDates(e,dates),k=perfRowCalc({g:{row:agg,dates:dates,key:r.von},emp:e,hours:h}),q=k.yes+k.sy+k.my;
  return {tage:L.length,opt:k.opt,h:h,marge:k.marge,fN:k.fN,fD:k.fD,oN:k.oem,oD:k.oem+k.notSOem,my:k.my,q:q,fk:PROV_FOCUS_TAG[k.fc.cr]||'OEM',oph:h>0?k.opt/h:null,cf:k.fD>0?k.fN/k.fD*100:null,cm:q>0?k.my/q*100:null,mpo:k.opt>0?k.marge/k.opt:null};}
// Δ und Trend: Opt./Std. und Marge/Opt. in %, CR in Punkten; Grenzen gerundet wie angezeigt
function pkTrend(v,j,c){if(!v)return {trend:'neu',d:null};if(v.tage<c.pkTage)return {trend:'zu wenig Daten',d:null};
  var pz=function(a,b){return a!=null&&b!=null&&b!==0?(a-b)/b*100:null;},pp=function(a,b){return a!=null&&b!=null?a-b:null;};
  var d={oph:pz(j.oph,v.oph),cf:pp(j.cf,v.cf),cm:pp(j.cm,v.cm),mpo:pz(j.mpo,v.mpo)},g={oph:c.pkOph,cf:c.pkCr,cm:c.pkCr,mpo:c.pkMarge},dn={},up={},nd=0,nu=0;
  Object.keys(d).forEach(function(k){var x=d[k]==null?null:Math.round(d[k]);dn[k]=x!=null&&x<=-g[k];up[k]=x!=null&&x>=g[k];if(dn[k])nd++;if(up[k])nu++;});
  return {d:d,dn:dn,up:up,nd:nd,nu:nu,trend:nd>=c.pkMin?'fällt ab':nu>=c.pkMin&&nd===0?'steigt':'stabil'};}
function pkPfeil(v,pkt){if(v==null)return '–';var r=Math.round(v);return (r>0?'▲ +':r<0?'▼ −':'± ')+Math.abs(r)+(pkt?' Pkt':' %');}
function pkBadge(t){var c=t==='fällt ab'?'background:#F7D7CA;color:#B4401A;box-shadow:inset 0 0 0 1.5px #F08566':t==='steigt'?'background:#3A3632;color:#fff':t==='stabil'?'background:#D3CBBF;color:#2B2724':'background:#EFECE5;color:#7A7068';
  return '<span class="pk-badge" style="display:inline-block;border-radius:6px;padding:3px 8px;font-size:11.5px;font-weight:700;white-space:nowrap;'+c+'">'+t+'</span>';}
// „Weekly planen“ wie bei den Aufgaben: Neue Session, Art Weekly, Mitarbeiter vorausgewählt
function pkWeekly(id){window._puOpenNew=true;openNeuesCoachingModal(id);setTimeout(function(){puColOpen('ncSecNew');aufgPrefillSession('Weekly');if(typeof sfPreset==='function')sfPreset('Weekly',id);},80);}
function pkBoxHtml(visible){
  var c=pbCfg(),n=+(PB.kWin||c.pkWin||4),P=pkPerioden(n),f=PB.kF||'alle';
  var rechts=pbAgentsHtml('k',visible)+telSeg([['2','2 Wo.'],['4','4 Wo.'],['8','8 Wo.']],String(n),'pkSetWin',11)+telSeg([['alle','Alle'],['ab','Fallen ab'],['auf','Steigen']],f,'pkSetF',11);
  var lab='KW '+pbKw(P.j.von)+'–'+pbKw(P.j.bis)+' gegen KW '+pbKw(P.v.von)+'–'+pbKw(P.v.bis),sub='letzte '+n+' Wochen gegen die '+n+' davor';
  if(!PB.open.k)return pbBox('k','Formkurve',sub,rechts,'');
  var A=pbSel('k',visible).map(function(e){var j=pkKpi(e,P.j);if(!j)return null;var v=pkKpi(e,P.v),t=pkTrend(v,j,c);return {e:e,j:j,v:v,t:t,trend:t.trend};}).filter(Boolean);
  if(!A.length)return pbBox('k','Formkurve',sub,rechts,pbLeer('Keine Daten in '+lab+'.'));
  var rank={'fällt ab':0,'stabil':1,'steigt':2,'zu wenig Daten':3,'neu':4};
  A.sort(function(a,b){return rank[a.trend]-rank[b.trend]||((a.t.d&&a.t.d.oph!=null?a.t.d.oph:0)-(b.t.d&&b.t.d.oph!=null?b.t.d.oph:0))||a.e.name.localeCompare(b.e.name,'de');});
  var R=f==='ab'?A.filter(function(x){return x.trend==='fällt ab';}):f==='auf'?A.filter(function(x){return x.trend==='steigt';}):A;
  var body=R.length?pkDiagramm(R,A,c,lab)+pkKacheln(A)+'<div style="margin-top:14px">'+pkTabelle(R,A,lab)+'</div>':pbLeer('Niemand '+(f==='ab'?'fällt ab':'steigt')+' in '+lab+'.')+pkKacheln(A);
  return pbBox('k','Formkurve',sub,rechts,body);}
function pkDiagramm(R,A,c,lab){var ab=A.filter(function(x){return x.trend==='fällt ab';}).length;
  var mx=1;R.forEach(function(x){mx=Math.max(mx,x.j.oph||0,x.v&&x.v.oph||0);});mx*=1.15;var stp=mx>8?2:mx>4?1:0.5,ax=Math.ceil(mx/stp)*stp,H=240;
  var leg=telLeg([{bg:'#D3CBBF',t:'Opt./Std. vorher'},{bg:'#3A3632',t:'Opt./Std. jetzt'},{bg:'#F08566',t:'fällt ab ('+c.pkMin+'+ KPIs)'}]);
  var s='<div style="display:flex;align-items:center;font-size:11.5px;color:#5f594e"><span><b style="color:#B5513A">'+ab+' von '+A.length+' Agents</b> fallen ab · Grenze: Opt./Std. −'+pfNum(c.pkOph)+' %, Marge/Opt. −'+pfNum(c.pkMarge)+' %, CR −'+pfNum(c.pkCr)+' Punkte · ab '+pfNum(c.pkMin)+' KPIs „Weekly planen“ · '+lab+'</span>'+leg+'</div>';
  s+=pbAchse('OPT. JE STUNDE',ax,stp,H,function(v){return pfNum(v);},R.map(function(x){var w=x.trend==='fällt ab',d=x.t.d,hv=x.v&&x.v.oph!=null&&d?100*x.v.oph/ax:0,hj=x.j.oph!=null?100*x.j.oph/ax:0;
    var tip=x.e.name+' · '+lab+'\nOpt./Std.: '+(x.j.oph!=null?pfF1(x.j.oph):'–')+' (vorher '+(x.v&&x.v.oph!=null?pfF1(x.v.oph):'–')+')\nCR Fokus: '+pbP1(x.j.cf)+' (vorher '+(x.v?pbP1(x.v.cf):'–')+')\nCR MY: '+pbP1(x.j.cm)+' (vorher '+(x.v?pbP1(x.v.cm):'–')+')\nMarge/Opt.: '+(x.j.mpo!=null?pfEur(x.j.mpo):'–')+' (vorher '+(x.v&&x.v.mpo!=null?pfEur(x.v.mpo):'–')+')\nEinsatztage: '+x.j.tage+' (vorher '+(x.v?x.v.tage:0)+')';
    var top=Math.max(hv,hj),lbl=d?pkPfeil(d.oph,false).replace(/^[▲▼±] /,''):x.trend;
    return '<div'+telTip(tip)+' style="flex:1;min-width:0;height:100%;position:relative;cursor:default"><b style="position:absolute;left:0;right:0;bottom:calc('+top.toFixed(2)+'% + 3px);text-align:center;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;color:'+(w?'#B4401A':d?'#1d1c1a':'#9a948a')+'">'+lbl+'</b>'
      +'<div style="position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;gap:3px">'
      +(hv>0?'<i style="display:block;width:30%;height:'+hv.toFixed(2)+'%;background:#D3CBBF;border-radius:3px 3px 0 0"></i>':'')
      +'<i style="display:block;width:30%;height:'+hj.toFixed(2)+'%;background:'+(w?'#F08566':'#3A3632')+';border-radius:3px 3px 0 0"></i></div></div>';}).join(''));
  var zeile=function(k,pkt){return R.map(function(x){var d=x.t.d,dn=x.t.dn&&x.t.dn[k],up=x.t.up&&x.t.up[k];return telPersTxt(d?pkPfeil(d[k],pkt):'–',dn?'color:#B4401A;font-weight:700':up?'color:#1d1c1a;font-weight:600':'color:#8A8078;font-weight:500');}).join('');};
  s+='<div style="margin-top:8px;display:flex;flex-direction:column;gap:2px">'+telPersRow('CR Fokus',22,zeile('cf',true))+telPersRow('CR MY',22,zeile('cm',true))+telPersRow('Marge/Opt.',22,zeile('mpo',false))
    +'<div style="border-top:1px solid #DDD6CA;margin:8px 0 4px"></div>'
    +telPersRow('Agents',24,R.map(function(x){return '<span title="'+esc(x.e.name)+'" style="flex:1;min-width:0;text-align:center;font-weight:700;white-space:nowrap;overflow:hidden;font-size:12px;color:#1d1c1a">'+esc(telVorname(x.e))+'</span>';}).join(''))+'</div>';
  return pbHull(s);}
// Team-Summen über die Agents mit gültigem Vergleich (nicht „neu“ / „zu wenig Daten“): erst summieren, dann teilen
function pkTeam(A){var V={opt:0,h:0,marge:0,my:0,q:0,oN:0,oD:0},J={opt:0,h:0,marge:0,my:0,q:0,oN:0,oD:0};
  A.forEach(function(x){if(!x.t.d)return;Object.keys(V).forEach(function(k){V[k]+=x.v[k];J[k]+=x.j[k];});});
  var k=function(o){return {opt:o.opt,h:o.h,oph:o.h>0?o.opt/o.h:null,cm:o.q>0?o.my/o.q*100:null,cf:o.oD>0?o.oN/o.oD*100:null,mpo:o.opt>0?o.marge/o.opt:null,marge:o.marge,my:o.my,q:o.q,fN:o.oN,fD:o.oD};};return {v:k(V),j:k(J)};}
function pkKacheln(A){var T=pkTeam(A),ab=A.filter(function(x){return x.trend==='fällt ab';}).length,auf=A.filter(function(x){return x.trend==='steigt';}).length;
  var dz=function(a,b){return a!=null&&b?pkPfeil((a-b)/b*100,false):'–';},dp=function(a,b){return a!=null&&b!=null?pkPfeil(a-b,true):'–';};
  return telTiles([pbTile('Fallen ab',String(ab),'2+ KPIs deutlich schlechter'),pbTile('Steigen',String(auf),'2+ KPIs deutlich besser, keiner schlechter'),
    pbTile('Opt./Std. Team',T.j.oph!=null?pfF1(T.j.oph):'–','vorher '+(T.v.oph!=null?pfF1(T.v.oph):'–')+' · '+dz(T.j.oph,T.v.oph)),
    pbTile('CR MY Team',T.j.cm!=null?Math.round(T.j.cm)+' %':'–','vorher '+(T.v.cm!=null?Math.round(T.v.cm)+' %':'–')+' · '+dp(T.j.cm,T.v.cm)),
    pbTile('Marge je Opt. Team',T.j.mpo!=null?pfEur(T.j.mpo):'–','vorher '+(T.v.mpo!=null?pfEur(T.v.mpo):'–')+' · '+dz(T.j.mpo,T.v.mpo))]);}
function pkTabelle(R,A,lab){
  var cols=['Opt./Std.','Δ','CR Fokus','Δ','CR MY','Δ','Marge/Opt.','Δ','Opt. jetzt','Trend','Aktion'];
  var s='<div style="overflow-x:auto;border:1px solid #E4E0D6;border-radius:12px"><table class="pf-tbl pk-tbl" style="width:100%;min-width:1240px;table-layout:fixed;border-collapse:collapse"><thead><tr>'+pbTh('Mitarbeiter',{left:true,w:170});
  cols.forEach(function(t,i){s+=pbTh(t,{kpi:i<=5,sep:i===0||i===2||i===4||i===6||i===8||i===9,w:i===10?124:i===9?110:0});});
  s+='</tr></thead><tbody>';
  var p0=function(v){return v==null?'–':Math.round(v)+' %';},eu=function(v){return v==null?'–':pfEur(v);},f1=function(v){return v==null?'–':pfF1(v);};
  var zeile=function(j,v,t,info,first,o){var d=t.d,dn=t.dn||{};o=o||{};var X=function(e){return Object.assign({},o,e);};
    return first+pbTd(f1(j.oph),'vorher '+(v?f1(v.oph):'–'),X({sep:true,kpi:true}))+pbTd(d?pkPfeil(d.oph,false):'–','',X({kpi:true,bad:dn.oph}))
      +pbTd(p0(j.cf),'vorher '+(v?p0(v.cf):'–')+(info?(j.fk!=='OEM'?' · '+j.fk:''):' · OEM'),X({sep:true,kpi:true}))+pbTd(d?pkPfeil(d.cf,true):'–','',X({kpi:true,bad:dn.cf}))
      +pbTd(p0(j.cm),'vorher '+(v?p0(v.cm):'–'),X({sep:true,kpi:true}))+pbTd(d?pkPfeil(d.cm,true):'–','',X({kpi:true,bad:dn.cm}))
      +pbTd(eu(j.mpo),'vorher '+(v?eu(v.mpo):'–'),X({sep:true}))+pbTd(d?pkPfeil(d.mpo,false):'–','',X({bad:dn.mpo}))
      +pbTd(pfNum(j.opt),j.tage!=null?pfNum(j.tage)+(j.tage===1?' Tag':' Tage'):'',X({sep:true}));};
  var td='padding:0 6px;height:58px;box-sizing:border-box;vertical-align:middle;border-bottom:1px solid #E6E0D6;white-space:nowrap;overflow:hidden;';
  R.forEach(function(x,i){var e=x.e;
    s+='<tr class="pf-row"'+pbZebra(i)+'>'+zeile(x.j,x.v,x.t,true,pbNameTd(e,esc(e.role||'')+(x.j.fk!=='OEM'?' · Fokus '+x.j.fk:'')+(x.trend==='zu wenig Daten'?' · '+x.v.tage+' Tage vorher':'')))
      +'<td style="'+td+'text-align:center;border-left:1px solid #DDD6CC">'+pkBadge(x.trend)+'</td>'
      +'<td style="'+td+'text-align:right">'+(x.trend==='fällt ab'?'<button type="button" class="btn btn-sm btn-primary pk-weekly" style="height:34px;padding:0 12px" onclick="event.stopPropagation();pkWeekly(\''+e.id+'\')">Weekly planen</button>':'')+'</td></tr>';});
  var T=pkTeam(A),tt=pkTrend(Object.assign({tage:1e9},T.v),T.j,Object.assign({},pbCfg(),{pkMin:99})),top=pbSumTop(),n=A.filter(function(x){return x.t.d;}).length;
  tt.dn={};
  s+='<tr class="pf-sum">'+zeile(Object.assign({tage:null,fk:'OEM'},T.j),T.v,tt,false,pbLabTd('Σ Team',n+(n===1?' Agent':' Agents')+' mit Vergleich',top+'background:#E4DFD6'),{top:top,bg:'#E4DFD6',bold:true})
    +'<td style="'+td+top+'background:#E4DFD6;border-left:1px solid #DDD6CC"></td><td style="'+td+top+'background:#E4DFD6"></td></tr>';
  // Ø je Agent: Opt. ÷ Anzahl Agents mit Vergleich, Quoten und Δ wie Σ
  s+='<tr class="pf-avg">'+zeile(Object.assign({},T.j,{tage:null,fk:'OEM',opt:n?T.j.opt/n:0}),T.v,tt,false,pbLabTd('Ø Durchschnitt','je Agent · Quoten wie Summe','background:#F7F5F0'),{bg:'#F7F5F0'})
    +'<td style="'+td+'background:#F7F5F0;border-left:1px solid #DDD6CC"></td><td style="'+td+'background:#F7F5F0"></td></tr>';
  return s+'</tbody></table></div>';}
