// State names and approximate geographic positions in the tile map.
const names = Object.fromEntries('AK:Alaska,AL:Alabama,AR:Arkansas,AZ:Arizona,CA:California,CO:Colorado,CT:Connecticut,DC:District of Columbia,DE:Delaware,FL:Florida,GA:Georgia,HI:Hawaii,IA:Iowa,ID:Idaho,IL:Illinois,IN:Indiana,KS:Kansas,KY:Kentucky,LA:Louisiana,MA:Massachusetts,MD:Maryland,ME:Maine,MI:Michigan,MN:Minnesota,MO:Missouri,MS:Mississippi,MT:Montana,NC:North Carolina,ND:North Dakota,NE:Nebraska,NH:New Hampshire,NJ:New Jersey,NM:New Mexico,NV:Nevada,NY:New York,OH:Ohio,OK:Oklahoma,OR:Oregon,PA:Pennsylvania,RI:Rhode Island,SC:South Carolina,SD:South Dakota,TN:Tennessee,TX:Texas,UT:Utah,VA:Virginia,VT:Vermont,WA:Washington,WI:Wisconsin,WV:West Virginia,WY:Wyoming'.split(',').map(x => x.split(':')));
const layout = [
  'AK . . . . . . . . . . ME',
  '. WA ID MT ND MN . . . VT NH .',
  '. OR NV WY SD WI MI . NY MA RI .',
  '. CA UT CO NE IA IL IN OH PA NJ CT',
  '. . AZ NM KS MO KY WV VA MD DE .',
  '. . . . OK AR TN NC SC . DC .',
  'HI . . . TX LA MS AL GA . . .',
  '. . . . . . . . FL . . .'
];
const colors = {'Menthol':'#25877e','Mint':'#91b96e','Tobacco':'#a87950','All Other':'#9575cd','Clear/Other Cooling':'#527db8'};
const flavors = Object.keys(colors);
const prevalenceColors = ['#dbe9f5','#aacce5','#77a9d0','#397fb7','#15518c'];
const prevalenceRanges = ['5.2–6.5%','6.6–7.7%','7.8–8.6%','8.7–9.2%','9.3–10.9%'];
const noDataColor = '#e1e5e8';
const $ = id => document.getElementById(id);
let selected = 'MA';

function rows(state) {
  return data.filter(d => d.state === state && ($('period').value === 'latest' ? d.date === '2026-06-14' : d.date !== '2026-06-14'));
}
function fmt(v, metric = $('mode').value) {
  if (v == null) return 'N/A';
  return metric === 'share' ? v.toFixed(1)+'%' : v.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:3})+'k';
}
function display(item, metric) {
  return (item.approximate ? '≈' : '') + fmt(item[metric], metric);
}
function prevalenceBin(v) {
  return v <= 6.5 ? 0 : v <= 7.7 ? 1 : v <= 8.6 ? 2 : v <= 9.2 ? 3 : 4;
}
function makeTile(code,x,y,value,background,tooltip,dark=false) {
  const tile = document.createElement('button');
  tile.className = 'tile' + (code === selected ? ' selected' : '');
  tile.style.gridColumn = x+1;
  tile.style.gridRow = y+1;
  tile.style.background = background;
  tile.style.color = dark ? '#fff' : '#17252d';
  const label = document.createElement('span');
  label.textContent = code;
  tile.append(label);
  const number = document.createElement('span');
  number.className = 'tile-value';
  number.textContent = value;
  tile.append(number);
  tile.title = tooltip;
  tile.setAttribute('aria-label',tooltip);
  tile.setAttribute('aria-pressed',String(code === selected));
  tile.onclick = () => { selected = code; render(); $('map').querySelector('[data-state="'+code+'"]').focus(); };
  tile.dataset.state = code;
  $('map').append(tile);
}
function eachState(callback) {
  layout.forEach((line,y) => line.split(' ').forEach((code,x) => { if(code !== '.') callback(code,x,y); }));
}
function addLegend(label,color) {
  const span = document.createElement('span');
  span.innerHTML = `<i class="swatch" style="background:${color}"></i>${label}`;
  $('legend').append(span);
}
function addBar(label,value,bound,color,text,onClick,active=false) {
  const bar = document.createElement(onClick ? 'button' : 'div');
  bar.className = 'barrow' + (active ? ' active' : '');
  bar.innerHTML = `<span>${label}</span><span class="track"><span class="fill" style="display:block;width:${100*value/bound}%;background:${color}"></span></span><span class="number">${text}</span>`;
  if(onClick) bar.onclick = onClick;
  $('chart').append(bar);
}
function renderPrevalence() {
  const year = $('year').value;
  function get(code) {
    if(year === '2024') return [prevalence2024[code],2024];
    if(year === '2025' || prevalence[code] != null) return [prevalence[code],2025];
    return [prevalence2024[code],2024];
  }
  $('mapTitle').textContent = 'Adult vaping prevalence · '+(year==='recent'?'latest available':year);
  const count = Object.keys(names).filter(c=>c!=='DC'&&get(c)[0]!=null).length;
  $('coverage').textContent = count+' of 50 states'+(get('DC')[0]!=null?' + Washington, D.C.':'')+(year==='recent'?' · * indicates 2024 data':'');
  eachState((code,x,y)=>{
    const [v,ydata] = get(code);
    const bin = v==null?-1:prevalenceBin(v);
    makeTile(code,x,y,fmt(v,'share')+(year==='recent'&&ydata===2024&&v!=null?'*':''),bin<0?noDataColor:prevalenceColors[bin],names[code]+' · '+ydata+': '+fmt(v,'share'),bin>=3);
  });
  ['≤6.5%','6.6–7.7%','7.8–8.6%','8.7–9.2%','≥9.3%'].forEach((r,i)=>addLegend(r,prevalenceColors[i]));
  addLegend('No data',noDataColor);
  $('chartTitle').textContent = names[selected]+' · adult vaping prevalence';
  $('detail').textContent = 'Adults reporting daily or some-day vaping. Each national estimate uses the matching year. Bar scale: 0–12%.';
  const v24=prevalence2024[selected],v25=prevalence[selected];
  for(const [y,v,n] of [[2024,v24,prevalence2024.US],[2025,v25,nationalPrevalence]]) {
    if(v!=null) addBar(selected+' '+y,v,12,'#397fb7',fmt(v,'share'));
    else {const msg=document.createElement('p');msg.className='small';msg.textContent=selected+' '+y+': no data';$('chart').append(msg);}
    addBar('U.S. '+y,n,12,'#82909b',fmt(n,'share'));
  }
  $('comparison').textContent=v24!=null&&v25!=null?'2024 to 2025 change: '+(v25-v24>0?'+':'')+(v25-v24).toFixed(1)+' percentage points (descriptive).':'Only one year is available for this state; no year-to-year change calculated.';
  $('switchView').textContent='View nicotine vaping by age';
  $('sourcePage').innerHTML='Source: <a href="https://www.americashealthrankings.org/explore/measures/eciguse/CA">America’s Health Rankings (CDC BRFSS, 2024)</a> and <a href="https://www.americashealthrankings.org/explore/measures/eciguse">2025 data</a>.';
  $('note').textContent='The 2025 dataset lacks California, Mississippi and Nevada. The 2024 dataset lacks Tennessee. Latest available uses 2025 where available, otherwise 2024 (marked *).';
  $('extraNote').textContent='Both years use the same fixed map color scale. Differences are descriptive, not tests of statistical significance. These prevalence measures do not describe sales or flavor preferences.';
}
function renderAge() {
  const period=$('agePeriod').value, age=$('age').value;
  $('mapTitle').textContent='Past-month nicotine vaping · age '+age+' · '+period;
  $('coverage').textContent='50 of 50 states + Washington, D.C.';
  const labels=['0–5%','>5–10%','>10–15%','>15–20%','>20–35%'];
  eachState((code,x,y)=>{
    const v=agePrevalence[code][period][age];
    const bin=[5,10,15,20,35].findIndex(b=>v<=b);
    makeTile(code,x,y,v.toFixed(2)+'%',prevalenceColors[bin],names[code]+' · age '+age+' · '+period+': '+v.toFixed(2)+'%',bin>=3);
  });
  labels.forEach((r,i)=>addLegend(r,prevalenceColors[i]));
  $('chartTitle').textContent=names[selected]+' · age-group estimates';
  $('detail').textContent='Percent reporting nicotine vaping in the past month. Both survey periods shown; click an age-group bar to update the map. Scale: 0–35%.';
  for(const a of ['12-17','18-25','26+','18+','12+']) {
    const group=document.createElement('p');group.className='age-heading';group.textContent='Age '+a;$('chart').append(group);
    for(const t of ['2022-2023','2023-2024']) {
      const v=agePrevalence[selected][t][a];
      addBar(t,v,35,t==='2023-2024'?'#397fb7':'#82909b',v.toFixed(2)+'%',()=>{$('age').value=a;$('agePeriod').value=t;render();},a===age&&t===period);
    }
  }
  const v=agePrevalence[selected][period][age], n=agePrevalence.US[period][age];
  $('comparison').textContent='Selected age group '+age+' · '+period+' · U.S. estimate '+n.toFixed(2)+'%; state estimate '+v.toFixed(2)+'%.';
  $('switchView').textContent='View adult vaping prevalence';
  $('sourcePage').innerHTML='Source: <a href="https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm">SAMHSA NSDUH, Table 18</a>.';
  $('note').textContent='Model-based estimates from combined two-year surveys. The two periods overlap in 2023. Ages 12+ and 18+ are aggregate categories, not additional disjoint groups.';
  $('extraNote').textContent='NSDUH measures past-month nicotine vaping and is not directly comparable to BRFSS daily or some-day e-cigarette use. Differences are descriptive; see the original table for significance tests.';
}
function renderSales() {
  const flavor = $('flavor').value, metric = $('mode').value, dominant = flavor === 'dominant';
  $('mode').disabled = dominant;
  const max = metric === 'share' ? 100 : Math.max(...data.map(d=>d.units_thousands));
  $('mapTitle').textContent = dominant ? 'Largest reported flavor share' : flavor+' · '+(metric==='share'?'sales share':'units sold');
  const count = Object.values(names).filter(name=>{const r=rows(name);return dominant?r.length:r.some(d=>d.flavor===flavor);}).length;
  $('coverage').textContent = count+' of 50 states have data for this selection · '+($('period').value==='latest'?'June 14, 2026':'earlier baseline');
  eachState((code,x,y)=>{
    const r=rows(names[code]);
    const item=dominant?[...r].sort((a,b)=>b.share-a.share)[0]:r.find(d=>d.flavor===flavor);
    if(item) {
      const color=colors[item.flavor];
      makeTile(code,x,y,dominant?'':display(item,metric),dominant?color:`color-mix(in srgb, ${color} ${10+90*item[metric]/max}%, white)`,names[code]+' · '+item.date+' · '+item.flavor+': '+display(item,dominant?'share':metric));
    } else makeTile(code,x,y,'N/A',noDataColor,names[code]+': no data for this selection');
  });
  if(dominant) flavors.forEach(f=>addLegend(f,colors[f]));
  else $('legend').innerHTML=`<span>0</span><span style="width:120px;height:14px;background:linear-gradient(to right,white,${colors[flavor]});border:1px solid #aaa"></span><span>${fmt(max)}</span>`;
  addLegend('No data',noDataColor);
  $('chartTitle').textContent=names[selected]+' · flavor sales';
  const r=rows(names[selected]);
  $('detail').textContent=r.length?'Four-week period ending '+r[0].date:'No flavor sales data for this state in the supplied report.';
  $('sourcePage').textContent=r.length?'Source: CDC Foundation Issue #34, PDF page '+r[0].page+'.':'Source: CDC Foundation Issue #34.';
  for(const f of flavors) {
    const item=r.find(d=>d.flavor===f);
    if(!item) {
      if(r.length) {const missing=document.createElement('p');missing.className='small';missing.textContent=f+': not reported for this date';$('chart').append(missing);}
      continue;
    }
    const m=dominant?'share':metric;
    addBar(f,item[m],m==='share'?100:max,colors[f],display(item,m),()=>{$('flavor').value=f;render();},f===flavor);
  }
  $('comparison').textContent = 'Click a flavor bar to update the map.';
  $('switchView').textContent = 'View adult vaping prevalence';
  $('note').textContent = 'Source: CDC Foundation, Monitoring U.S. E-Cigarette Sales: State Trends, Issue #34, June 2026 (produced October 2026), pp. 3–51. Four-week periods ending on the displayed dates. Retail scanner sales exclude vape shops and online retailers. Other flavors combine fruit, candy, desserts, spices and other flavors. Published shares may not total 100% because of rounding and unknown flavor sales. Unknown is not separately quantified in the endpoint summaries. Units are standardized to five prefilled cartridges, one disposable device, or one e-liquid bottle.';
  $('extraNote').textContent = 'Earlier baseline: February 2, 2020, except CA (December 4, 2022), MA and RI (September 15, 2019), NY (May 24, 2020), and UT (June 21, 2020). Baselines are not time-aligned. Clear/Other Cooling is unavailable at earlier baselines except California. Some cooling values are approximate (≈). Rhode Island’s baseline menthol share is calculated from published rounded units and total.';
}

// Diverging scale: negative change / gap, neutral, positive change / gap.
const diverging = ['#a65b39','#e0bca8','#f1f0ed','#a9c7df','#397fb7'];
function signed(v, digits=1) {return (v>0?'+':'')+v.toFixed(digits);}
function diverge(v,b) {return v < -b ? 0 : v < -0.05 ? 1 : v <= 0.05 ? 2 : v <= b ? 3 : 4;}
function renderChange() {
  $('mapTitle').textContent='Adult vaping prevalence change · 2024 to 2025';
  const changes=Object.keys(names).filter(c=>prevalence[c]!=null&&prevalence2024[c]!=null);
  $('coverage').textContent=changes.filter(c=>c!=='DC').length+' of 50 states have both years'+(changes.includes('DC')?' + Washington, D.C.':'');
  eachState((code,x,y)=>{
    const a=prevalence2024[code],b=prevalence[code],d=a==null||b==null?null:Math.round((b-a)*10)/10;
    makeTile(code,x,y,d==null?'N/A':signed(d)+' pp',d==null?noDataColor:diverging[diverge(d,1)],names[code]+': '+(d==null?'both years unavailable':signed(d)+' percentage points'),d!=null&&diverge(d,1)===4);
  });
  ['Below −1 pp','−1 to −0.1 pp','No change','+0.1 to +1 pp','Above +1 pp'].forEach((v,i)=>addLegend(v,diverging[i]));addLegend('No data',noDataColor);
  $('chartTitle').textContent=names[selected]+' · adult prevalence';
  $('detail').textContent='Compare the two annual estimates with matching national values. Scale: 0–12%.';
  const a=prevalence2024[selected],b=prevalence[selected];
  for(const [year,v,n] of [[2024,a,prevalence2024.US],[2025,b,nationalPrevalence]]){
    if(v!=null)addBar(selected+' '+year,v,12,'#397fb7',fmt(v,'share'));else {const e=document.createElement('p');e.textContent=year+': no data';$('chart').append(e);}
    addBar('U.S. '+year,n,12,'#82909b',fmt(n,'share'));
  }
  $('comparison').textContent=a==null||b==null?'Both years are required to calculate change.': 'Change: '+signed(Math.round((b-a)*10)/10)+' percentage points.';
  $('switchView').textContent='View adult vaping prevalence';
  $('sourcePage').innerHTML='Source: <a href="https://www.americashealthrankings.org/explore/measures/eciguse">America’s Health Rankings / CDC BRFSS</a>.';
  $('note').textContent='Change is the 2025 estimate minus the 2024 estimate. Missing years are not replaced with zero. Gray states lack one of the two estimates.';
  $('extraNote').textContent='Changes are descriptive differences, not tests of statistical significance.';
}
function renderCompare() {
  const period=$('agePeriod').value, age=$('age').value, metric=$('compareMetric').value;
  const get=(code)=>[agePrevalence[code][period][age],smokingPrevalence[code][period][age]];
  const title={vaping:'Past-month nicotine vaping',smoking:'Past-month cigarette use',gap:'Vaping minus cigarette use'}[metric];
  $('mapTitle').textContent=title+' · age '+age+' · '+period;
  $('coverage').textContent='50 of 50 states + Washington, D.C. · matched survey estimates';
  eachState((code,x,y)=>{
    const [v,s]=get(code);const val=metric==='gap'?Math.round((v-s)*100)/100:metric==='vaping'?v:s;
    const bin=metric==='gap'?diverge(val,5):[5,10,15,20,100].findIndex(b=>val<=b);
    makeTile(code,x,y,metric==='gap'?signed(val,2)+' pp':val.toFixed(2)+'%',(metric==='gap'?diverging:prevalenceColors)[bin],names[code]+' · vaping '+v.toFixed(2)+'% · cigarette use '+s.toFixed(2)+'% · gap '+signed(v-s,2)+' pp',bin>=3);
  });
  (metric==='gap'?['Below −5 pp','−5 to below −0.05 pp','Within ±0.05 pp','Above 0.05 to +5 pp','Above +5 pp']:['0–5%','>5–10%','>10–15%','>15–20%','>20%']).forEach((label,i)=>addLegend(label,(metric==='gap'?diverging:prevalenceColors)[i]));
  $('chartTitle').textContent=names[selected]+' · age-group comparison';
  $('detail').textContent='Matched past-month estimates, '+period+'. Click an age-group bar to change the map and scatterplot. Scale: 0–35%.';
  addLegend('Nicotine vaping','#397fb7');addLegend('Cigarette use','#a65b39');
  for(const a of ['12-17','18-25','26+','18+','12+']){
    const group=document.createElement('p');group.className='age-heading';group.textContent='Age '+a;$('chart').append(group);
    const v=agePrevalence[selected][period][a],s=smokingPrevalence[selected][period][a];
    addBar('Vaping',v,35,'#397fb7',v.toFixed(2)+'%',()=>{$('age').value=a;render();},a===age);
    addBar('Cigarette use',s,35,'#a65b39',s.toFixed(2)+'%',()=>{$('age').value=a;render();},a===age);
  }
  const [v,s]=get(selected),[nv,ns]=get('US');
  $('comparison').textContent='Age '+age+' gap: '+signed(v-s,2)+' pp. National estimates: vaping '+nv.toFixed(2)+'%; cigarette use '+ns.toFixed(2)+'%.';
  $('switchView').textContent='View nicotine vaping by age';
  $('sourcePage').innerHTML='Source: <a href="https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm">SAMHSA NSDUH, Tables 17 and 18</a>.';
  $('note').textContent='Cigarette use and nicotine vaping are separate past-month measures from the same survey periods. People may report both; percentages should not be added.';
  $('extraNote').textContent='These are published 2022–2024 estimates, not a causal analysis or individual transitions. The two survey periods overlap in 2023.';
  renderScatter(get,period,age);
}
function renderScatter(get,period,age){
  const root=$('scatter');root.replaceChildren();
  const ns='http://www.w3.org/2000/svg', W=720,H=370, left=70,right=690,top=20,bottom=307,limit=35;
  const X=v=>left+v/limit*(right-left),Y=v=>bottom-v/limit*(bottom-top);
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','group');svg.setAttribute('aria-label','Interactive scatterplot, x cigarette use, y nicotine vaping');root.append(svg);
  function el(tag,attrs,text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!=null)e.textContent=text;svg.append(e);return e;}
  for(let i=0;i<=35;i+=5){el('line',{x1:X(i),x2:X(i),y1:top,y2:bottom,stroke:'#dce3e6'});el('line',{x1:left,x2:right,y1:Y(i),y2:Y(i),stroke:'#dce3e6'});el('text',{x:X(i),y:bottom+20,'text-anchor':'middle'},i+'%');el('text',{x:left-10,y:Y(i)+4,'text-anchor':'end'},i+'%');}
  el('line',{x1:left,y1:bottom,x2:right,y2:top,stroke:'#7d8991','stroke-dasharray':'6 4'});
  el('text',{x:(left+right)/2,y:355,'text-anchor':'middle'},'Past-month cigarette use (%)');el('text',{x:17,y:(top+bottom)/2,transform:`rotate(-90 17 ${(top+bottom)/2})`,'text-anchor':'middle'},'Past-month nicotine vaping (%)');
  const codes=Object.keys(names).sort((a,b)=>(a===selected)-(b===selected));
  for(const code of codes){const [v,s]=get(code),active=code===selected;const dot=el('circle',{cx:X(s),cy:Y(v),r:active?7:4.5,fill:active?'#17252d':'#397fb7',opacity:active?1:0.7,stroke:'#fff','stroke-width':1,tabindex:0,role:'button','aria-label':names[code]+': cigarette use '+s+'%, nicotine vaping '+v+'%','data-code':code});const title=document.createElementNS(ns,'title');title.textContent=names[code]+': cigarette use '+s+'%, nicotine vaping '+v+'%';dot.append(title);const select=()=>{selected=code;render();$('scatter').querySelector('[data-code="'+code+'"]').focus();};dot.addEventListener('click',select);dot.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});if(active)el('text',{x:X(s)+9,y:Y(v)-9,'font-weight':'bold','pointer-events':'none'},code);}
  $('scatterSummary').textContent='Age '+age+' · '+period+' · 51 points (50 states and D.C.). Each point represents a state-level survey estimate.';
}

function render() {
  const isSales = $('view').value === 'sales';
  const isAge = $('view').value === 'age';
  const isCompare = $('view').value === 'compare';
  const isChange = $('view').value === 'change';
  $('yearFilter').hidden = isSales || isAge || isCompare || isChange;
  $('ageFilter').hidden = !(isAge || isCompare);
  $('agePeriodFilter').hidden = !(isAge || isCompare);
  $('compareFilter').hidden = !isCompare;
  $('scatterSection').hidden = !isCompare;
  for(const id of ['flavorFilter','periodFilter','metricFilter']) $(id).hidden = !isSales;
  $('map').replaceChildren();
  $('legend').replaceChildren();
  $('chart').replaceChildren();
  if(isSales) renderSales(); else if(isAge) renderAge(); else if(isCompare) renderCompare(); else if(isChange) renderChange(); else renderPrevalence();
}
for(const id of ['view','flavor','period','mode','year','age','agePeriod','compareMetric']) $(id).onchange = render;
$('switchView').onclick=()=>{$('view').value=({prevalence:'age',age:'prevalence',compare:'age',change:'prevalence',sales:'prevalence'})[$('view').value];render();};
$('reset').onclick=()=>{selected='MA';$('year').value='recent';$('compareMetric').value='vaping';$('age').value='18+';$('agePeriod').value='2023-2024';$('view').value='prevalence';$('flavor').value='Menthol';$('period').value='latest';$('mode').value='share';render();};
render();
