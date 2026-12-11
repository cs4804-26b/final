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
  $('mapTitle').textContent = 'Adult vaping prevalence · 2025';
  $('coverage').textContent = '47 of 50 states + Washington, D.C. · 48 available values';
  eachState((code,x,y) => {
    const v = prevalence[code];
    const bin = v == null ? -1 : prevalenceBin(v);
    makeTile(code,x,y,fmt(v,'share'),bin < 0 ? noDataColor : prevalenceColors[bin],names[code]+': '+(v==null?'no 2025 prevalence data':fmt(v,'share')+' of adults report vaping (2025)'),bin >= 3);
  });
  prevalenceRanges.forEach((range,i) => addLegend(range,prevalenceColors[i]));
  addLegend('No data',noDataColor);
  $('chartTitle').textContent = names[selected]+' · adult vaping prevalence';
  const v = prevalence[selected];
  $('detail').textContent = v == null ? 'No 2025 prevalence estimate is available for this state.' : 'Percentage of adults who reported vaping daily or some days in 2025.';
  const bound = 12;
  if(v != null) addBar(selected,v,bound,'#397fb7',fmt(v,'share'));
  addBar('United States',nationalPrevalence,bound,'#82909b',fmt(nationalPrevalence,'share'));
  const diff = v == null ? null : v-nationalPrevalence;
  $('comparison').textContent = diff == null ? 'The national estimate is shown for reference.' : Math.abs(diff)<0.05 ? 'Matches the national estimate of 8.1%.' : Math.abs(diff).toFixed(1)+' percentage points '+(diff>0?'above':'below')+' the national estimate of 8.1%.';
  const available = rows(names[selected]).length > 0;
  $('switchView').textContent = available ? 'View this state’s flavor sales' : 'Switch to flavor sales map';
  $('sourcePage').innerHTML = 'Source: <a href="https://www.americashealthrankings.org/explore/measures/eciguse" target="_blank" rel="noopener">America’s Health Rankings — E-Cigarette Use</a> (CDC BRFSS, 2025).';
  $('note').textContent = 'Prevalence measures reported use among adults, not sales or flavor preference. The national estimate is 8.1%. California, Mississippi and Nevada have no 2025 values in the supplied dataset.';
  $('extraNote').textContent = 'Colors use the published prevalence ranges. State and national bars use the same 0–12% scale. The national estimate is not a simple average of state percentages.';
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
  $('switchView').textContent = prevalence[selected]!=null ? 'View this state’s adult vaping prevalence' : 'Switch to adult prevalence map';
  $('note').textContent = 'Source: CDC Foundation, Monitoring U.S. E-Cigarette Sales: State Trends, Issue #34, June 2026 (produced October 2026), pp. 3–51. Four-week periods ending on the displayed dates. Retail scanner sales exclude vape shops and online retailers. Other flavors combine fruit, candy, desserts, spices and other flavors. Published shares may not total 100% because of rounding and unknown flavor sales. Unknown is not separately quantified in the endpoint summaries. Units are standardized to five prefilled cartridges, one disposable device, or one e-liquid bottle.';
  $('extraNote').textContent = 'Earlier baseline: February 2, 2020, except CA (December 4, 2022), MA and RI (September 15, 2019), NY (May 24, 2020), and UT (June 21, 2020). Baselines are not time-aligned. Clear/Other Cooling is unavailable at earlier baselines except California. Some cooling values are approximate (≈). Rhode Island’s baseline menthol share is calculated from published rounded units and total.';
}
function render() {
  const isSales = $('view').value === 'sales';
  for(const id of ['flavorFilter','periodFilter','metricFilter']) $(id).hidden = !isSales;
  $('map').replaceChildren();
  $('legend').replaceChildren();
  $('chart').replaceChildren();
  if(isSales) renderSales(); else renderPrevalence();
}
for(const id of ['view','flavor','period','mode']) $(id).onchange = render;
$('switchView').onclick=()=>{$('view').value=$('view').value==='sales'?'prevalence':'sales';render();};
$('reset').onclick=()=>{selected='MA';$('view').value='prevalence';$('flavor').value='Menthol';$('period').value='latest';$('mode').value='share';render();};
render();
