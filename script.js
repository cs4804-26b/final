/* Beyond the Listing — D3 3.5.6, no external network dependencies. */
const votes = ['Yes','Maybe','No'];
const colors = { Yes: '#287653', Maybe: '#8a5b00', No: '#687784', Unknown: '#a6a9a6' };
const refs = ['I','II','III','I/II','Mixed reference','Unresolved name','No exact match','Missing name'];
const refColors = {'I':'#a95343','II':'#c08a3d','III':'#557ea0','I/II':'#9574a2','Mixed reference':'#a098a5','Unresolved name':'#8d9c91','No exact match':'#b5bdb5','Missing name':'#d2d8d2'};
const matched = new Set(['I','II','III','I/II','Mixed reference']);
const refLabels = {
  'Unresolved name': 'Incomplete or unclear name',
  'No exact match': 'No exact CITES match',
  'Missing name': 'No scientific name provided'
};
const refLabel = value => refLabels[value] || value;

const fmt = n => Number(n).toLocaleString('en-US');
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : '—';
const $ = id => document.getElementById(id);
const text = (id,v) => {$(id).textContent=v;};
const count = (rows,key,val) => rows.filter(r=>r[key]===val).length;
let records=[], meta={}, flow={vote:'All',ref:'All'}, trail=[], revealed=false, unitVote='All';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const storyHeader = document.querySelector('.top');
const storyMain = $('top');
function sizeStorySections() {
  storyMain.style.setProperty('--story-header-height', storyHeader.getBoundingClientRect().height + 'px');
}
sizeStorySections();
if ('ResizeObserver' in window) new ResizeObserver(sizeStorySections).observe(storyHeader);
const tooltip = document.createElement('div');tooltip.className='tooltip';tooltip.hidden=true;document.body.appendChild(tooltip);
function tip(s){tooltip.textContent=s;tooltip.hidden=false;moveTip();}
function moveTip(){if(!d3.event || !('clientX' in d3.event)) return;tooltip.style.left=Math.min(d3.event.clientX+12,window.innerWidth-tooltip.offsetWidth-8)+'px';tooltip.style.top=Math.max(6,Math.min(d3.event.clientY+15,window.innerHeight-tooltip.offsetHeight-8))+'px';}
function hideTip(){tooltip.hidden=true;}
function svg(id,w,h,label){hideTip();let root=d3.select('#'+id);root.selectAll('*').remove();return root.append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('role','group').attr('aria-label',label);}
function mark(sel,label,action){sel.attr('class','interactive').attr('tabindex',0).attr('role','button').attr('aria-label',label).on('mouseover',()=>tip(label)).on('mousemove',moveTip).on('mouseout',hideTip).on('click',action).on('keydown',()=>{if(d3.event.key==='Enter'||d3.event.key===' '){d3.event.preventDefault();action();}});return sel;}
function label(g,x,y,t,attrs={}){let l=g.append('text').attr('x',x).attr('y',y).text(t);Object.entries(attrs).forEach(([k,v])=>l.attr(k,v));return l;}
function card(parent,cls,big,small,color){const a=document.createElement('div');a.className=cls;const b=document.createElement('strong');b.textContent=big;if(color)b.style.color=color;const s=document.createElement('span');s.textContent=small;a.append(b,s);parent.append(a);}
function init(data){records=data.records;meta=data.meta;
  renderListingStory();
  const named = records.filter(record => record.species);
  const speciesCount = new Set(named.map(record => record.species)).size;
  const namesAvailable = records.some(record => Object.hasOwn(record, 'species'));
  text('species-count-accessible', namesAvailable ? fmt(speciesCount) + ' ' : 'Count unavailable. ');
  if (namesAvailable) animateStoryCount($('species-count'), speciesCount);
  else text('species-count', 'Unavailable');
  text('species-scope', namesAvailable
    ? `Based on ${fmt(named.length)} of ${fmt(records.length)} collected records with an assigned species-level name.`
    : 'Scientific names are unavailable in this export.');
  [[meta.records,'Collected records'],[meta.distinctUrls,'Distinct recorded URLs'],[meta.sellers,'Observed sellers'],[meta.completeReviews,'Complete three-review records']].forEach(d=>card($('metrics'),'metric',fmt(d[0]),d[1]));
  text('market-insight',`Only ${pct(meta.votes.Yes,meta.records)} received a Yes vote. ${pct(meta.votes.Maybe,meta.records)} remained uncertain — a reminder that search results are not ground truth.`);
  ['All agree','Two agree','All differ','Incomplete'].forEach(k=>card($('agreement'),'agree-card',fmt(meta.agreement[k]||0),k+' · '+pct(meta.agreement[k]||0,meta.records)+' of all records'));
  text('review-insight',`${pct((meta.agreement['Two agree']||0)+(meta.agreement['All differ']||0),meta.completeReviews)} of fully reviewed records had at least one reviewer disagree on the score category.`);
  ['I','II','III'].forEach(k=>text('ref-'+k,fmt(meta.referenceCounts[k]||0)+' animal reference records'));
  text('method-stats',`There are ${fmt(meta.records-meta.distinctUrls)} more records than distinct URLs. ${fmt(meta.duplicateVoteConflicts)} URLs have different final votes, and ${fmt(meta.correctionsUsed)} proposed scientific-name corrections were used.`);
  renderUnit();
  renderHeat();
  renderVoteComparison();
  renderFlow();
  renderTax();
  renderFeatures();
  const onlineCount = $('online-ad-count');
  animateStoryCount(onlineCount, Number(onlineCount.dataset.count));
  animatePlatformChart();
  initFloatingStoryLink();
}

function animateStoryCount(counter, total) {
  counter.textContent = fmt(total);
  if (reduceMotion || !('IntersectionObserver' in window) || !total) return;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 900));
      counter.textContent = fmt(Math.round(total * progress * (2 - progress)));
      if (progress < 1) requestAnimationFrame(frame);
    }
    counter.textContent = '0';
    requestAnimationFrame(frame);
  }, {threshold: 0.35});
  observer.observe(counter);
}

function animatePlatformChart() {
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  const chart = $('online-platform-chart');
  chart.classList.add('bars-pending');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    chart.classList.remove('bars-pending');
  }, {threshold: 0.2});
  observer.observe(chart);
}

function initFloatingStoryLink() {
  const bubble = $('story-float-next');
  const previousBubble = $('story-float-prev');
  const sections = [...storyMain.querySelectorAll(':scope > section')];
  storyMain.classList.add('story-floating');
  let scheduled = false;
  function update() {
    scheduled = false;
    const threshold = storyHeader.getBoundingClientRect().bottom + 12;
    const currentIndex = Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold));
    const current = sections[currentIndex];
    const previous = sections[currentIndex - 1];
    const next = current.querySelector('.story-next');
    previousBubble.hidden = !previous;
    if (previous) previousBubble.setAttribute('href', '#' + previous.id);
    bubble.hidden = !next;
    if (next) {
      bubble.setAttribute('href', next.getAttribute('href'));
      bubble.setAttribute('aria-label', next.getAttribute('aria-label'));
    }
  }
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  update();
}

const liveStatuses = [
  ['Live', 'Marked live', 'live'],
  ['Not live', 'Marked not live', 'not-live'],
  ['Unknown', 'Live status unknown', 'unknown']
];

function renderListingStory() {
  const live = count(records, 'live', 'Live');
  text('live-summary', `${fmt(live)} of ${fmt(records.length)} collected records (${pct(live, records.length)}) were marked as live animals.`);
  for (const [value, label, style] of liveStatuses) {
    const total = count(records, 'live', value);
    const segment = document.createElement('span');
    segment.className = style;
    segment.style.flexGrow = total;
    $('live-bar').append(segment);
    const item = document.createElement('li');
    const swatch = document.createElement('i');
    swatch.className = 'swatch ' + style;
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, `${label} · ${fmt(total)} (${pct(total, records.length)})`);
    $('live-legend').append(item);
  }
}

function renderUnit(){const w=970,cols=90,step=10.6,h=Math.ceil(records.length/cols)*step+12;let s=d3.select('#unit svg');if(s.empty()){s=svg('unit',w,h,'Unit chart of collected listing records');s.selectAll('rect').data(records).enter().append('rect').attr('width',8.4).attr('height',8.4).attr('rx',1).attr('x',(d,i)=>7+i%cols*step).attr('y',(d,i)=>6+Math.floor(i/cols)*step).attr('fill','#b6c2b8');}
  const ordered=records.slice().sort((a,b)=>votes.indexOf(a.vote)-votes.indexOf(b.vote));const positions=new Map(ordered.map((r,i)=>[r,i]));
  let squares=s.selectAll('rect');if(!reduceMotion)squares=squares.transition().duration(500);
  squares.attr('x',(d,i)=>7+(revealed?positions.get(d):i)%cols*step).attr('y',(d,i)=>6+Math.floor((revealed?positions.get(d):i)/cols)*step).attr('fill',d=>revealed?colors[d.vote]:'#b6c2b8').attr('opacity',d=>unitVote==='All'||unitVote===d.vote?1:.13);
  $('reveal').setAttribute('aria-pressed',revealed);text('reveal',revealed?'Return to raw view':'Reveal labels');
  const legend=$('unit-legend');legend.replaceChildren();['All',...votes].forEach(v=>{const b=document.createElement('button');b.setAttribute('aria-pressed',v===unitVote);if(v!=='All'){const sw=document.createElement('i');sw.className='swatch';sw.style.background=colors[v];b.append(sw);}b.append(document.createTextNode(`${v} · ${fmt(v==='All'?records.length:meta.votes[v]||0)}`));b.onclick=()=>{unitVote=v;if(v!=='All')revealed=true;renderUnit();};legend.append(b);});
  text('unit-detail',unitVote==='All'?(revealed?'The same records, grouped by their stored human vote.':'Before human review, these records have no revealed classification in this view.'):`${unitVote}: ${fmt(meta.votes[unitVote])} records (${pct(meta.votes[unitVote],meta.records)} of the sample).`);
}
$('reveal').onclick=()=>{revealed=!revealed;unitVote='All';renderUnit();};
function renderHeat(){const pair=$('pair').value.split(',').map(Number),v=$('review-vote').value;const rows=records.filter(r=>r.agreement!=='Incomplete'&&(v==='All'||r.vote===v));const matrix=[];for(let y=1;y<=10;y++)for(let x=1;x<=10;x++){const subset=rows.filter(r=>r.scores[pair[0]]===x&&r.scores[pair[1]]===y);matrix.push({x,y,subset});}
  const s=svg('heatmap',490,460,'Reviewer score agreement heatmap'),size=35,left=57,top=22,max=d3.max(matrix,d=>d.subset.length)||1,shade=d3.scale.sqrt().domain([0,max]).range([0,1]);
  for(let n=1;n<=10;n++){label(s,left+(n-.5)*size,top+10*size+16,n,{'text-anchor':'middle','font-size':11});label(s,left-10,top+(10-n+.55)*size,n,{'text-anchor':'end','font-size':11});}
  matrix.forEach(d=>{let color=d3.interpolateRgb('#edf1ea','#22624d')(shade(d.subset.length));const r=s.append('rect').attr('x',left+(d.x-1)*size).attr('y',top+(10-d.y)*size).attr('width',size-2).attr('height',size-2).attr('rx',3).attr('fill',color).attr('stroke',d.x===d.y?'#71937c':'none');const msg=`Reviewer ${pair[0]+1}: ${d.x}; Reviewer ${pair[1]+1}: ${d.y} — ${fmt(d.subset.length)} records`;mark(r,msg,()=>{s.selectAll('rect').attr('stroke-width',1);r.attr('stroke','#b57b25').attr('stroke-width',3);text('heat-detail',`${msg}. ${votes.map(k=>k+': '+count(d.subset,'vote',k)).join(' · ')}.`);});if(d.subset.length)label(s,left+(d.x-.5)*size-1,top+(10-d.y+.55)*size,d.subset.length,{'text-anchor':'middle','font-size':10,'style':`fill:${shade(d.subset.length)>.64?'white':'#254438'};pointer-events:none`});});
  label(s,left+175,top+350+39,`Reviewer ${pair[0]+1} score`,{'text-anchor':'middle','font-size':12});label(s,0,0,`Reviewer ${pair[1]+1} score`,{'transform':'translate(15 197) rotate(-90)','text-anchor':'middle','font-size':12});
  for(let i=0;i<6;i++)s.append('rect').attr('x',left+i*28).attr('y',426).attr('width',28).attr('height',10).attr('fill',d3.interpolateRgb('#edf1ea','#22624d')(i/5));label(s,left,449,'0',{'font-size':10});label(s,left+168,449,fmt(max),{'font-size':10,'text-anchor':'end'});label(s,left+184,436,'records (sqrt color scale)',{'font-size':10});
  text('heat-detail',`${fmt(rows.length)} complete records in this view. Select a cell to inspect the count and final votes.`);
}

function scoreCategory(score) {
  if (score === 1) return 'No';
  if (score >= 7) return 'Yes';
  return 'Maybe';
}

function renderVoteComparison() {
  const categories = ['Yes', 'Maybe', 'No'];

  const rows = records.filter(record =>
    Array.isArray(record.scores) &&
    record.scores.length === 3 &&
    record.scores.every(Number.isFinite) &&
    categories.includes(record.vote)
  );

  const matrix = {};
  categories.forEach(actual => {
    matrix[actual] = {};
    categories.forEach(average => {
      matrix[actual][average] = [];
    });
  });

  rows.forEach(record => {
    const averageScore = d3.mean(record.scores);
    const averageCategory = scoreCategory(averageScore);
    matrix[record.vote][averageCategory].push(record);
  });

  const mismatchCount = rows.filter(record =>
    record.vote !== scoreCategory(d3.mean(record.scores))
  ).length;

  const s = svg(
    'vote-comparison',
    700,
    485,
    'Comparison of tertiary vote and category derived from average score'
  );

  if (!rows.length) {
    label(s, 20, 45, 'No complete review records available.', {
      'font-size': 15
    });
    text('vote-comparison-detail', 'No records could be compared.');
    return;
  }

  const left = 170;
  const top = 90;
  const cell = 130;
  const maxCount = d3.max(categories.flatMap(actual =>
    categories.map(average => matrix[actual][average].length)
  )) || 1;

  label(s, left + cell * 1.5, 25, 'CATEGORY FROM AVERAGE SCORE', {
    'text-anchor': 'middle',
    'font-size': 13,
    'font-weight': 700
  });

  label(s, 25, top + cell * 1.5, 'STORED TERTIARY VOTE', {
    'text-anchor': 'middle',
    'font-size': 13,
    'font-weight': 700,
    'transform': `rotate(-90 25 ${top + cell * 1.5})`
  });

  categories.forEach((category, column) => {
    label(s, left + column * cell + cell / 2, top - 14, category, {
      'text-anchor': 'middle',
      'font-size': 13,
      'font-weight': 700
    });
  });

  categories.forEach((actual, row) => {
    const rowTotal = categories.reduce(
      (sum, average) => sum + matrix[actual][average].length,
      0
    );
    label(s, left - 16, top + row * cell + cell / 2 - 3, actual, {
      'text-anchor': 'end',
      'font-size': 13,
      'font-weight': 700
    });
    label(s, left - 16, top + row * cell + cell / 2 + 15, `n = ${fmt(rowTotal)}`, {
      'text-anchor': 'end',
      'font-size': 10
    });

    categories.forEach((average, column) => {
      const subset = matrix[actual][average];
      const n = subset.length;
      const rowPercent = rowTotal ? 100 * n / rowTotal : 0;
      const intensity = Math.sqrt(n / maxCount);
      const fill = d3.interpolateRgb('#f2f4ef', colors[average])(intensity);
      const x = left + column * cell;
      const y = top + row * cell;

      const rect = s.append('rect')
        .attr('x', x + 3)
        .attr('y', y + 3)
        .attr('width', cell - 6)
        .attr('height', cell - 6)
        .attr('rx', 10)
        .attr('fill', fill)
        .attr('stroke', actual === average ? '#203b32' : '#d9e1d7')
        .attr('stroke-width', actual === average ? 2.5 : 1)

      const message =
        `Tertiary vote: ${actual}; average-score category: ${average}. ` +
        `${fmt(n)} records (${rowPercent.toFixed(1)}% of the ${actual} vote group).`;

      mark(rect, message, () => {
        text('vote-comparison-detail', message);
      });

      const textColor = intensity > 0.62 ? '#ffffff' : '#203b32';

      label(s, x + cell / 2, y + 57, fmt(n), {
        'text-anchor': 'middle',
        'font-size': 27,
        'font-weight': 700,
        'style': `fill:${textColor};pointer-events:none`
      });

      label(s, x + cell / 2, y + 82, `${rowPercent.toFixed(1)}% of row`, {
        'text-anchor': 'middle',
        'font-size': 11,
        'style': `fill:${textColor};pointer-events:none`
      });
    });
  });

  const mismatchPercent = 100 * mismatchCount / rows.length;
  text(
    'vote-comparison-detail',
    `${fmt(mismatchCount)} of ${fmt(rows.length)} complete records ` +
    `(${mismatchPercent.toFixed(1)}%) received different categories from ` +
    `the tertiary vote and average score. Cell color shows the average-score category; darker cells contain more records. The outlined diagonal shows matching categories.`
  );
}

$('pair').onchange=renderHeat;$('review-vote').onchange=renderHeat;$('heat-clear').onclick=renderHeat;
function chooseFlow(v,r){flow={vote:v,ref:r};trail=[];$('tax-vote').value=v;$('feature-ref').value=r;renderFlow();renderTax();renderFeatures();}
function renderFlow(){const s=svg('sankey',1040,420,'Flows from human vote to exact CITES reference match status'),vs=votes.concat(records.some(r=>r.vote==='Unknown')?['Unknown']:[]),rs=refs.filter(k=>count(records,'ref',k)>0),k=(330-11*(rs.length-1))/records.length;
  let left=35,right=35;const a={},b={};vs.forEach(v=>{let n=count(records,'vote',v);a[v]={y:left,n,offset:0};left+=n*k+14;});rs.forEach(r=>{let n=count(records,'ref',r);b[r]={y:right,n,offset:0};right+=n*k+11;});
  label(s,170,17,'HUMAN VOTE',{'font-size':12,'font-weight':700,'text-anchor':'end'});label(s,746,17,'CITES REFERENCE MATCH',{'font-size':12,'font-weight':700});
  const active=(v,r)=>(flow.vote==='All'||flow.vote===v)&&(flow.ref==='All'||flow.ref===r);
  vs.forEach(v=>rs.forEach(r=>{let n=records.filter(d=>d.vote===v&&d.ref===r).length;if(!n)return;let h=n*k,y=a[v].y+a[v].offset,t=b[r].y+b[r].offset;a[v].offset+=h;b[r].offset+=h;const p=s.append('path').attr('d',`M190 ${y} C380 ${y},550 ${t},725 ${t} L725 ${t+h} C550 ${t+h},380 ${y+h},190 ${y+h} Z`).attr('fill',colors[v]).attr('opacity',active(v,r)?(flow.vote==='All'&&flow.ref==='All'?.38:.75):.07).attr('stroke',colors[v]).attr('stroke-width',.35);mark(p,`${v} → ${refLabel(r)}: ${fmt(n)} records (${pct(n,a[v].n)} of ${v})`,()=>chooseFlow(v,r));}));
  vs.forEach(v=>{const d=a[v];let rect=s.append('rect').attr('x',174).attr('y',d.y).attr('width',16).attr('height',Math.max(1,d.n*k)).attr('fill',colors[v]);mark(rect,`${v}: ${fmt(d.n)} records`,()=>chooseFlow(v,'All'));label(s,165,d.y+d.n*k/2-3,v,{'text-anchor':'end','font-size':13,'font-weight':700});label(s,165,d.y+d.n*k/2+13,fmt(d.n),{'text-anchor':'end','font-size':11});});
  rs.forEach(r=>{const d=b[r];let rect=s.append('rect').attr('x',725).attr('y',d.y).attr('width',16).attr('height',Math.max(2,d.n*k)).attr('fill',refColors[r]);mark(rect,`${refLabel(r)}: ${fmt(d.n)} records`,()=>chooseFlow('All',r));label(s,750,d.y+d.n*k/2+4,`${['I','II','III','I/II'].includes(r)?'Appendix ':''}${refLabel(r)} · ${fmt(d.n)}`,{'font-size':12,'font-weight':600});});
  const n=records.filter(d=>active(d.vote,d.ref)).length,exact=records.filter(d=>active(d.vote,d.ref)&&matched.has(d.ref)).length;
  text('flow-detail',flow.vote==='All'&&flow.ref==='All'?`${fmt(exact)} records have an exact scientific-name match (${pct(exact,records.length)}). Select a flow to filter the taxonomy and set the feature explorer's CITES filter.`:`Selection: ${flow.vote==='All'?'All votes':flow.vote} → ${flow.ref==='All'?'all reference statuses':refLabel(flow.ref)}. ${fmt(n)} records; ${fmt(exact)} exact matches. Taxonomy follows both selections; feature explorer compares all votes within the selected CITES status.`);
}
$('reset-flow').onclick=()=>chooseFlow('All','All');
const levels=['class','order','family','genus'];
function renderBreadcrumb(level) {
  const crumb = $('breadcrumb');
  crumb.replaceChildren();

  const names = ['All classes', ...trail];
  names.forEach((name, depth) => {
    if (depth > 0) {
      const separator = document.createElement('span');
      separator.textContent = ' / ';
      separator.setAttribute('aria-hidden', 'true');
      crumb.append(separator);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'crumb-link';
    button.textContent = name;
    button.setAttribute('aria-label', 'Show groups within ' + name);
    if (depth === trail.length) button.setAttribute('aria-current', 'location');
    button.onclick = () => {
      trail = trail.slice(0, depth);
      renderTax();
      const buttons = crumb.querySelectorAll('button');
      if (buttons.length) buttons[buttons.length - 1].focus();
    };
    crumb.append(button);
  });

  const current = document.createElement('span');
  current.className = 'crumb-level';
  current.textContent = ' · Showing ' + level;
  crumb.append(current);
}

function renderTax(){const v=$('tax-vote').value,rows=records.filter(r=>matched.has(r.ref)&&(v==='All'||r.vote===v)&&(flow.ref==='All'||r.ref===flow.ref)&&trail.every((t,i)=>r[levels[i]]===t));const level=levels[Math.min(trail.length,3)];const groups=d3.nest().key(d=>d[level]).entries(rows).sort((a,b)=>b.values.length-a.values.length||a.key.localeCompare(b.key));
  text('tax-sub',`${fmt(rows.length)} exact-matched records · ${v==='All'?'all votes':v+' vote'} · ${flow.ref==='All'?'all reference matches':refLabel(flow.ref)}`);renderBreadcrumb(level);$('tax-up').disabled=!trail.length;
  const show=groups.slice(0,12);const s=svg('taxonomy',960,Math.max(125,show.length*38+40),`Taxonomic ${level} counts`);if(!rows.length){label(s,20,55,'No exact-matched records in this selection.',{'font-size':15});return;}
  const x=d3.scale.linear().domain([0,d3.max(show,d=>d.values.length)||1]).range([0,640]);show.forEach((d,i)=>{let y=12+i*38;label(s,195,y+18,d.key,{'text-anchor':'end','font-size':12});const bar=s.append('rect').attr('x',205).attr('y',y).attr('width',x(d.values.length)).attr('height',25).attr('rx',3).attr('fill','#397c64');if(trail.length<3)mark(bar,`${d.key}: ${fmt(d.values.length)} records. Drill down.`,()=>{trail.push(d.key);renderTax();});else bar.append('title').text(`${d.key}: ${fmt(d.values.length)} records`);label(s,211+x(d.values.length),y+18,`${fmt(d.values.length)} (${pct(d.values.length,rows.length)})`,{'font-size':12});});if(groups.length>12)label(s,205,show.length*38+24,`Showing top 12 of ${groups.length} groups. ${fmt(groups.slice(12).reduce((a,d)=>a+d.values.length,0))} records in smaller groups.`,{'font-size':11});}
$('tax-vote').onchange=()=>{trail=[];renderTax();};$('tax-up').onclick=()=>{trail.pop();renderTax();};
const featureDefs={price:{label:'Price (Rp)',source:'Collected from Tokopedia · log10 scale, positive prices only',log:true,format:n=>'Rp'+fmt(Math.round(n))},sales:{label:'Reported sales',source:'Collected from Tokopedia · log10(1 + sales); values ending in + are lower bounds',log1:true,format:n=>fmt(Math.round(n))},titleLength:{label:'Title length (characters)',source:'Derived from listing title; missing titles excluded'},descriptionLength:{label:'Description length (characters)',source:'Derived from listing description; missing descriptions excluded'},sellerRating:{label:'Seller rating',source:'Collected seller rating, repeated across that seller’s records'},sellerRecords:{label:'Observed records per seller',source:'Derived from sample seller frequencies; repeated per listing; not independent sellers'},category:{label:'Marketplace category',source:'Collected marketplace category · top categories, remaining grouped',cat:true},live:{label:'Live animal status',source:'Human-assigned · not a raw predictive feature',cat:true},productType:{label:'Product type',source:'Human-assigned · not a raw predictive feature',cat:true},ref:{label:'CITES reference match',source:'Derived from human-assigned name and external reference · not a raw feature',cat:true},average:{label:'Average confidence',source:'Derived from three human scores · target, not a predictive feature'},agreement:{label:'Reviewer agreement',source:'Derived from human score categories · not a raw feature',cat:true}};
function renderFeatures(){let key=$('feature').value,rf=$('feature-ref').value,mode=$('feature-view').value,def=featureDefs[key],rows=records.filter(r=>rf==='All'||r.ref===rf);text('feature-source',def.source);text('feature-detail',`Comparing ${fmt(rows.length)} records. Percentages use available values within each vote group; missing numeric values are excluded.`);$('feature-summary').replaceChildren();let grouped=votes.map(v=>({v,total:count(rows,'vote',v),data:rows.filter(r=>r.vote===v&&r[key]!==null&&r[key]!==undefined&&(!def.log||r[key]>0))}));
  grouped.forEach(g=>{const a=document.createElement('div');a.className='feature-stat';let b=document.createElement('strong');b.style.color=colors[g.v];b.textContent=g.v+' · '+fmt(g.data.length)+' / '+fmt(g.total);let p=document.createElement('small');if(!def.cat&&g.data.length){const nums=g.data.map(d=>d[key]).sort(d3.ascending);p.textContent='Median '+(def.format||((n)=>fmt(+n.toFixed(2))))(d3.median(nums))+' · middle 50%: '+(def.format||((n)=>fmt(+n.toFixed(2))))(d3.quantile(nums,.25))+'–'+(def.format||((n)=>fmt(+n.toFixed(2))))(d3.quantile(nums,.75));}else p.textContent='Records with available values';a.append(b,p);$('feature-summary').append(a);});
  if(def.cat){renderCategory(grouped,key,def,mode);return;}renderNumeric(grouped,key,def,mode);
}
function renderCategory(grouped,key,def,mode){const all=grouped.flatMap(g=>g.data),keys=d3.nest().key(d=>d[key]).entries(all).sort((a,b)=>b.values.length-a.values.length).map(d=>d.key),top=keys.slice(0,8);if(keys.length>8)top.push('Other categories');let s=svg('feature-chart',960,Math.max(130,top.length*48+60),`Comparison of ${def.label} across vote groups`);if(!all.length){label(s,20,50,'No records available.',{'font-size':15});return;}
  const vals=top.flatMap(k=>grouped.map(g=>{const n=g.data.filter(d=>k==='Other categories'?!top.slice(0,-1).includes(d[key]):d[key]===k).length;return {k,v:g.v,n,total:g.data.length,y:mode==='percent'?(g.data.length?100*n/g.data.length:0):n};}));let x=d3.scale.linear().domain([0,mode==='percent'?100:d3.max(vals,d=>d.y)||1]).nice().range([0,620]);s.append('g').attr('class','axis').attr('transform','translate(235,30)').call(d3.svg.axis().scale(x).orient('top').ticks(5).tickFormat(n=>n+(mode==='percent'?'%':'')));top.forEach((k,i)=>{let y=40+i*48;const display = key === 'ref' ? refLabel(k) : k;let l=display.length>30?display.slice(0,29)+'…':display;label(s,225,y+21,l,{'font-size':11,'text-anchor':'end'}).append('title').text(display);vals.filter(d=>d.k===k).forEach((d,j)=>{const r=s.append('rect').attr('x',235).attr('y',y+j*12).attr('width',Math.max(d.n?1:0,x(d.y))).attr('height',10).attr('fill',colors[d.v]);mark(r,`${display} · ${d.v}: ${d.n} of ${d.total} (${pct(d.n,d.total)})`,()=>text('feature-detail',`${display} · ${d.v}: ${fmt(d.n)} of ${fmt(d.total)} available records (${pct(d.n,d.total)}).`));});});featureLegend(s,top.length*48+49);}
function featureLegend(s,y){votes.forEach((v,i)=>{s.append('rect').attr('x',235+i*125).attr('y',y-10).attr('width',12).attr('height',12).attr('rx',2).attr('fill',colors[v]);label(s,252+i*125,y,v,{'font-size':11});});}
function renderNumeric(grouped,key,def,mode){const transform=def.log?Math.log10:def.log1?n=>Math.log10(1+n):n=>n,untransform=def.log?n=>Math.pow(10,n):def.log1?n=>Math.pow(10,n)-1:n=>n;let all=grouped.flatMap(g=>g.data.map(d=>transform(d[key]))),s=svg('feature-chart',960,375,`Small multiple histograms of ${def.label}`);if(!all.length){label(s,20,50,'No numeric values available.',{'font-size':15});return;}
  let domain=d3.extent(all);if(domain[0]===domain[1])domain=[domain[0]-.5,domain[1]+.5];const x=d3.scale.linear().domain(domain).nice().range([0,735]);domain=x.domain();const bins=18,delta=(domain[1]-domain[0])/bins;grouped.forEach(g=>{g.bins=Array.from({length:bins},(_,i)=>({lo:domain[0]+i*delta,hi:domain[0]+(i+1)*delta,n:0}));g.data.forEach(d=>{const i=Math.max(0,Math.min(bins-1,Math.floor((transform(d[key])-domain[0])/delta)));g.bins[i].n++;});g.bins.forEach(b=>b.y=mode==='percent'?(g.data.length?100*b.n/g.data.length:0):b.n);});
  const y=d3.scale.linear().domain([0,d3.max(grouped.flatMap(g=>g.bins),b=>b.y)||1]).nice().range([72,0]);const f=def.format||((n)=>fmt(+n.toFixed(1)));grouped.forEach((g,i)=>{const top=20+i*103,plot=s.append('g').attr('transform',`translate(140,${top})`);label(s,78,top+31,g.v,{'text-anchor':'middle','font-size':15,'font-weight':700,'style':'fill:'+colors[g.v]});label(s,78,top+48,'n = '+fmt(g.data.length),{'text-anchor':'middle','font-size':10});plot.append('g').attr('class','axis').call(d3.svg.axis().scale(y).orient('left').ticks(3).tickFormat(n=>n+(mode==='percent'?'%':'')));plot.append('g').attr('class','grid').call(d3.svg.axis().scale(y).orient('left').ticks(3).tickSize(-735).tickFormat(''));g.bins.forEach(b=>{const rect=plot.append('rect').attr('x',x(b.lo)+1).attr('y',y(b.y)).attr('width',Math.max(1,x(b.hi)-x(b.lo)-2)).attr('height',72-y(b.y)).attr('fill',colors[g.v]).attr('opacity',.88);mark(rect,`${g.v} · ${f(untransform(b.lo))}–${f(untransform(b.hi))}: ${fmt(b.n)} records (${pct(b.n,g.data.length)})`,()=>text('feature-detail',`${g.v} · ${f(untransform(b.lo))}–${f(untransform(b.hi))}: ${fmt(b.n)} of ${fmt(g.data.length)} available records (${pct(b.n,g.data.length)}).`));});if(g.data.length){let med=d3.median(g.data,d=>transform(d[key]));plot.append('line').attr('x1',x(med)).attr('x2',x(med)).attr('y1',0).attr('y2',72).attr('stroke','#172e26').attr('stroke-dasharray','4 3').attr('pointer-events','none');}});
  s.append('g').attr('class','axis').attr('transform','translate(140,298)').call(d3.svg.axis().scale(x).orient('bottom').ticks(6).tickFormat(n=>{const a=untransform(n);return def.log||def.log1?d3.format('.2s')(Math.max(0,a)):fmt(+a.toFixed(1));}));label(s,507,342,def.label+(def.log?' · log scale':def.log1?' · log(1 + sales) scale':''),{'text-anchor':'middle','font-size':13});label(s,507,363,'Shared bin boundaries and y-scale · dashed line = median',{'text-anchor':'middle','font-size':11});}
['feature','feature-ref','feature-view'].forEach(id=>$(id).onchange=renderFeatures);
try { if (!window.WILDLIFE_DATA) throw Error('Missing data/listings.js'); init(window.WILDLIFE_DATA); } catch(e) { $('error').hidden=false; text('error','Could not load visualization data. '+e.message); console.error(e); }
