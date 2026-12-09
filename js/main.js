// sizes and scales for the court
var width = 600
var height = 603

var xScale = d3.scaleLinear().domain([-25, 25]).range([0, width]);
var yScale = d3.scaleLinear().domain([-5.25, 45]).range([height, 0]);

var minR = 36;
var maxR = 537;
var real = 285;
var radius = 285;
var cornerY = Math.sqrt(23.75*23.75 - 22*22);

var orange = "#f47230";
var blue = "#257de0";
var grayTwo = "#ebe7e0";
var grayThree = "#d3cdc2";

var seasons = ["2020-21","2021-22","2022-23","2023-24","2024-25"];
var courtData = {};
var playerData = {};
var teamRows = {};
var teamNames = {};
var hexes = [];
var hexColor;

var tooltip = d3.select("#tooltip");

function showTip(event, html) {
  tooltip.style("display", "block").html(html)
    .style("left", (event.pageX + 14) + "px")
    .style("top", (event.pageY - 10) + "px");
}
function hideTip() {
  tooltip.style("display", "none");
}

function ft(n) {
  return xScale(n) - xScale(0);
}

function fmtDist(r) {
  return Math.floor(r/12) + "' " + (r % 12) + '"';
}

function sign(n) {
  if (n > 0) return "+" + n.toFixed(2);
  if (n < 0) return "−" + Math.abs(n).toFixed(2);
  return "0.00";
}

var svg = d3.select("#court").append("svg")
  .attr("width", width)
  .attr("height", height);

svg.append("clipPath").attr("id", "courtClip")
    .append("rect").attr("width",width).attr("height",height);

svg.append("rect").attr("width", width).attr("height", height).attr("rx", 8).attr("fill", "#f7f5f1");

// 3pt line shape, the real line scaled around the hoop
function linePath(inches) {
  var k = inches / real;
  var r = 23.75 * k;
  var cx = 22 * k;
  var cy = cornerY * k;
  return "M " + xScale(-cx) + " " + yScale(-5.25) +
    " L " + xScale(-cx) + " " + yScale(cy) +
    " A " + ft(r) + " " + ft(r) + " 0 0 1 " + xScale(cx) + " " + yScale(cy) +
    " L " + xScale(cx) + " " + yScale(-5.25);
}

// line distance where a spot turns into a two
function lineFor(x, y) {
  var d = Math.sqrt(x*x + y*y) / 23.75;
  var c = Math.abs(x) / 22;
  return Math.max(d, c) * real;
}

var hexLayer = svg.append("g").attr("clip-path","url(#courtClip)");

// draw the court lines
function drawCourt() {
    var court = svg.append("g")
    .attr("fill", "none").attr("stroke","#b9b3a8").attr("stroke-width",1.5)
    .style("pointer-events", "none");

    court.append("rect")
      .attr("x", xScale(-8)).attr("y", yScale(13.75))
      .attr("width", ft(16)).attr("height", yScale(-5.25) - yScale(13.75));
    court.append("circle").attr("cx", xScale(0)).attr("cy", yScale(13.75)).attr("r", ft(6));
    court.append("path")
      .attr("d", "M " + xScale(-4) + " " + yScale(0) + " A " + ft(4) + " " + ft(4) + " 0 0 1 " + xScale(4) + " " + yScale(0));

    court.append("line")
      .attr("x1", xScale(-3)).attr("x2", xScale(3))
      .attr("y1", yScale(-1.25)).attr("y2", yScale(-1.25));
    court.append("circle").attr("cx", xScale(0)).attr("cy", yScale(0)).attr("r", ft(0.75)).attr("stroke", orange);

    // half court
    court.append("line").attr("x1", 0).attr("x2", width).attr("y1", yScale(41.75)).attr("y2", yScale(41.75));
    court.append("circle").attr("cx", xScale(0)).attr("cy", yScale(41.75)).attr("r", ft(6));

  // real 3pt line, dashed
    court.append("path").attr("d", linePath(real)).attr("stroke-dasharray","6,5").attr("stroke","#9a958c").attr("stroke-width",2)
}

drawCourt();

// the line you can drag
var dragLine = svg.append("path")
    .attr("clip-path","url(#courtClip)")
    .attr("fill","none")
    .attr("stroke","#191919")
    .attr("stroke-width",3.5)
    .style("cursor","ns-resize");

var handle = svg.append("g").style("cursor","ns-resize");
handle.append("circle").attr("r", 11).attr("fill", "#191919");
handle.append("path").attr("d", "M -4 -2 L 0 -6 L 4 -2 M -4 2 L 0 6 L 4 2")
  .attr("stroke", "white").attr("stroke-width", 1.8).attr("fill", "none");

var distLabel = svg.append("text")
  .attr("text-anchor", "middle")
  .attr("font-size", 13)
  .attr("font-weight", "bold")
  .attr("fill", "#191919");

function moveLine() {
  dragLine.attr("d", linePath(radius));
  var top = 23.75 * radius / real;
  handle.attr("transform", "translate(" + xScale(0) + "," + yScale(top) + ")");
  distLabel.attr("x", xScale(0)).attr("y", yScale(top) - 18).text(fmtDist(radius));
  d3.select("#lineDist").text(fmtDist(radius));
  d3.select("#slider").property("value", radius);
}

function setRadius(r) {
  r = Math.round(r);
  if (r < minR) r = minR;
  if (r > maxR) r = maxR;
  if (r == radius) return;
  radius = r;
  moveLine();
  redraw();
}

var drag = d3.drag().on("drag", function(event) {
    var x = xScale.invert(event.x);
    var y = yScale.invert(event.y);
    setRadius(lineFor(x, y));
});

dragLine.call(drag);
handle.call(drag);

function seasonYear(s) {
  return +s.slice(0,4) + 1;
}

function getTeam() { return d3.select("#teamSelect").property("value"); }
function getSeason() { return d3.select("#yearSelect").property("value"); }

// hexagons come grouped from the python script
var hexR = 0.75;

function hexPath() {
  var pts = [];
  for (var i = 0; i < 6; i++) {
    var a = Math.PI / 180 * (60 * i - 90);
    pts.push([ft(hexR) * Math.cos(a), ft(hexR) * Math.sin(a)]);
  }
  return "M" + pts.join("L") + "Z";
}

var gainColor, loseColor;

function buildHexes() {
  var team = getTeam();
  var rows = courtData[getSeason()];
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (team != "All" && d.TEAM_ID != team) continue;
    var key = d.x_ft + "_" + d.y_ft;
    if (!map[key]) map[key] = {key: key, x: d.x_ft, y: d.y_ft, f: d.first_two, att: 0, made: 0};
    map[key].att += d.attempts;
    map[key].made += d.makes;
  }
  hexes = Object.values(map);

  // use the 95th percentile so a few huge spots at the rim dont wash out the rest
  var counts = hexes.map(function(h) { return h.att; }).sort(d3.ascending);
  var maxAtt = d3.quantile(counts, 0.95) || 1;
  gainColor = d3.scaleSequentialSqrt(d3.interpolateRgb("#d6e7fb", "#0f4a96")).domain([0, maxAtt]).clamp(true);
  loseColor = d3.scaleSequentialSqrt(d3.interpolateRgb("#fde3d3", "#b44a12")).domain([0, maxAtt]).clamp(true);

  hexLayer.selectAll("path").remove();
  hexLayer.selectAll("path")
    .data(hexes)
    .enter().append("path")
    .attr("d", hexPath())
    .attr("transform", function(h) { return "translate(" + xScale(h.x) + "," + yScale(h.y) + ")"; })
    .attr("stroke", "#f7f5f1")
    .attr("stroke-width", 0.6)
    .on("mousemove", function(event, h) {
      var dist = Math.sqrt(h.x*h.x + h.y*h.y);
      var html = "<b>about " + dist.toFixed(1) + " ft from the hoop</b><br>" +
        h.att + " shots, " + h.made + " made (" + Math.round(h.made / h.att * 100) + "%)<br>";
      var was = h.f > real ? 3 : 2;
      var now = h.f > radius ? 3 : 2;
      if (was == now) html += "still worth " + now;
      else html += "was worth " + was + ", now worth " + now;
      showTip(event, html);
    })
    .on("mouseout", hideTip);
}

function hexFill(h) {
  var was = h.f > real;
  var now = h.f > radius;
  if (now && !was) return gainColor(h.att);
  if (was && !now) return loseColor(h.att);
  if (now) return grayThree;
  return grayTwo;
}

function drawHexes() {
  hexLayer.selectAll("path").attr("fill", hexFill);
}

// points change for a team row at the current line
function perGame(d, col) {
  return d[col] / d.games;
}
function netPerGame(d) {
  return (d.own_points_change - d.opponent_points_change) / d.games;
}

// line chart of points change vs distance
var cm = {top: 14, right: 70, bottom: 34, left: 40};
var cw = 500 - cm.left - cm.right;
var ch = 260 - cm.top - cm.bottom;

var curveSvg = d3.select("#curve").append("svg")
  .attr("width", cw + cm.left + cm.right)
  .attr("height", ch + cm.top + cm.bottom)
  .append("g").attr("transform", "translate(" + cm.left + "," + cm.top + ")");

var cx = d3.scaleLinear().domain([minR, maxR]).range([0, cw]);
var cy = d3.scaleLinear().range([ch, 0]);

var cGrid = curveSvg.append("g").attr("class", "gridline");
var cxAxis = curveSvg.append("g").attr("class", "axis").attr("transform", "translate(0," + ch + ")");
var cyAxis = curveSvg.append("g").attr("class", "axis");
curveSvg.append("text").attr("x", cw).attr("y", ch + 30).attr("text-anchor", "end")
  .attr("font-size", 11).attr("fill", "#666").text("line distance");

var zeroLine = curveSvg.append("line").attr("x1", 0).attr("x2", cw).attr("stroke", "#999");
var realMark = curveSvg.append("line").attr("y1", 0).attr("y2", ch).attr("stroke", "#9a958c").attr("stroke-dasharray", "4,3");
var realText = curveSvg.append("text").attr("y", 10).attr("font-size", 10).attr("fill", "#666").text("real line");
var curveLines = curveSvg.append("g");
var marker = curveSvg.append("line").attr("y1", 0).attr("y2", ch).attr("stroke", "#191919").attr("stroke-width", 1.5);
var markerDots = curveSvg.append("g");
var hoverLine = curveSvg.append("line").attr("y1", 0).attr("y2", ch).attr("stroke", "#aaa").attr("stroke-dasharray", "3,3").style("display", "none");

var curveSeries = [];

function buildCurve() {
  var team = getTeam();
  var season = getSeason();
  var own = [];
  var opp = [];
  for (var r = minR; r <= maxR; r++) {
    var rows = teamRows[season + "|" + r];
    if (team == "All") {
      var games = d3.sum(rows, function(d) { return d.games; });
      own.push({r: r, v: d3.sum(rows, function(d) { return d.own_points_change; }) / games});
    } else {
      var t = rows.find(function(d) { return d.team_id == team; });
      own.push({r: r, v: perGame(t, "own_points_change")});
      opp.push({r: r, v: perGame(t, "opponent_points_change")});
    }
  }

  if (team == "All") {
    curveSeries = [{name: "avg team", color: "#191919", values: own}];
    d3.select("#curveNote").text("average team, points per game compared to the real line");
  } else {
    curveSeries = [
      {name: "team", color: "#191919", values: own},
      {name: "opponents", color: "#9a958c", values: opp}
    ];
    d3.select("#curveNote").text(teamNames[team] + " vs their opponents, points per game compared to the real line");
  }

  var lo = d3.min(curveSeries, function(s) { return d3.min(s.values, function(d) { return d.v; }); });
  var hi = d3.max(curveSeries, function(s) { return d3.max(s.values, function(d) { return d.v; }); });
  cy.domain([Math.min(lo, -1), Math.max(hi, 1)]).nice();

  var ticks = [];
  for (var f = 6; f <= 42; f += 6) ticks.push(f * 12);
  cxAxis.call(d3.axisBottom(cx).tickValues(ticks).tickFormat(function(d) { return (d/12) + " ft"; }).tickSizeOuter(0));
  cyAxis.call(d3.axisLeft(cy).ticks(6).tickFormat(function(d) { return d > 0 ? "+" + d : d; }).tickSizeOuter(0));
  cyAxis.select(".domain").remove();
  cGrid.call(d3.axisLeft(cy).ticks(6).tickSize(-cw).tickFormat(""));
  zeroLine.attr("y1", cy(0)).attr("y2", cy(0));
  realMark.attr("x1", cx(real)).attr("x2", cx(real));
  realText.attr("x", cx(real) + 4);

  var line = d3.line().x(function(d) { return cx(d.r); }).y(function(d) { return cy(d.v); });

  curveLines.selectAll("*").remove();
  // shade gains blue and losses orange under the team line
  var area = d3.area().x(function(d) { return cx(d.r); }).y0(cy(0)).y1(function(d) { return cy(d.v); });
  curveLines.append("path").attr("d", area(own.filter(function(d) { return d.r <= real; }))).attr("fill", blue).attr("opacity", 0.15);
  curveLines.append("path").attr("d", area(own.filter(function(d) { return d.r >= real; }))).attr("fill", orange).attr("opacity", 0.18);

  curveSeries.forEach(function(s) {
    curveLines.append("path").attr("d", line(s.values)).attr("fill", "none")
      .attr("stroke", s.color).attr("stroke-width", 2)
      .attr("stroke-dasharray", s.name == "opponents" ? "5,3" : null);
    var last = s.values[s.values.length - 1];
    curveLines.append("text").attr("x", cw + 6).attr("y", cy(last.v) + 4)
      .attr("font-size", 11).attr("fill", "#191919").text(s.name);
  });
}

function drawMarker() {
  marker.attr("x1", cx(radius)).attr("x2", cx(radius));
  markerDots.selectAll("*").remove();
  curveSeries.forEach(function(s) {
    var d = s.values[radius - minR];
    markerDots.append("circle").attr("cx", cx(radius)).attr("cy", cy(d.v)).attr("r", 4.5)
      .attr("fill", s.color).attr("stroke", "white").attr("stroke-width", 2);
  });
}

curveSvg.append("rect").attr("width", cw).attr("height", ch).attr("fill", "transparent")
  .style("cursor", "pointer")
  .on("mousemove", function(event) {
    var r = Math.round(cx.invert(d3.pointer(event)[0]));
    if (r < minR) r = minR;
    if (r > maxR) r = maxR;
    hoverLine.style("display", null).attr("x1", cx(r)).attr("x2", cx(r));
    var html = "<b>line at " + fmtDist(r) + "</b>";
    curveSeries.forEach(function(s) {
      html += "<br>" + s.name + ": " + sign(s.values[r - minR].v) + " pts/game";
    });
    showTip(event, html);
  })
  .on("mouseout", function() { hoverLine.style("display", "none"); hideTip(); })
  .on("click", function(event) { setRadius(cx.invert(d3.pointer(event)[0])); });

// team bar chart
var tm = {top: 6, right: 50, bottom: 24, left: 160};
var tw = 540 - tm.left - tm.right;
var th = 30 * 17;

var teamSvg = d3.select("#teams").append("svg")
  .attr("width", tw + tm.left + tm.right)
  .attr("height", th + tm.top + tm.bottom)
  .append("g").attr("transform", "translate(" + tm.left + "," + tm.top + ")");

var tx = d3.scaleLinear().range([0, tw]);
var ty = d3.scaleBand().range([0, th]).padding(0.25);
var txAxis = teamSvg.append("g").attr("class", "axis").attr("transform", "translate(0," + th + ")");
var teamZero = teamSvg.append("line").attr("y1", 0).attr("y2", th).attr("stroke", "#999");

function drawTeams() {
  var team = getTeam();
  var list = teamRows[getSeason() + "|" + radius].slice();
  list.sort(function(a,b) { return netPerGame(b) - netPerGame(a) || teamNames[a.team_id].localeCompare(teamNames[b.team_id]); });
  ty.domain(list.map(function(d) { return d.team_id; }));

  // scale follows the current line so small changes are still visible
  var m = d3.max(list, function(d) { return Math.abs(netPerGame(d)); });
  tx.domain([-Math.max(m, 0.5), Math.max(m, 0.5)]).nice();
  txAxis.call(d3.axisBottom(tx).ticks(6).tickFormat(function(d) { return d > 0 ? "+" + d : d; }).tickSizeOuter(0));
  teamZero.attr("x1", tx(0)).attr("x2", tx(0));

  var rows = teamSvg.selectAll("g.trow").data(list, function(d) { return d.team_id; });
  var enter = rows.enter().append("g").attr("class", "trow").style("cursor", "pointer");
  enter.append("rect").attr("class", "hit").attr("x", -tm.left).attr("width", tw + tm.left + tm.right).attr("fill", "transparent");
  enter.append("text").attr("class", "name").attr("x", -8).attr("text-anchor", "end").attr("font-size", 11.5);
  enter.append("rect").attr("class", "bar").attr("rx", 2);
  enter.append("text").attr("class", "val").attr("font-size", 11).attr("fill", "#666");

  enter.on("click", function(event, d) {
    var cur = getTeam();
    d3.select("#teamSelect").property("value", cur == d.team_id ? "All" : d.team_id);
    filterChanged();
  })
  .on("mousemove", function(event, d) {
    showTip(event, "<b>" + teamNames[d.team_id] + "</b><br>own points: " + sign(perGame(d, "own_points_change")) +
      " per game<br>opponent points: " + sign(perGame(d, "opponent_points_change")) +
      " per game<br>margin change: " + sign(netPerGame(d)) + " per game");
  })
  .on("mouseout", hideTip);

  var all = enter.merge(rows);
  all.transition().duration(250).attr("transform", function(d) { return "translate(0," + ty(d.team_id) + ")"; });
  all.select("rect.hit").attr("height", ty.step()).attr("y", -(ty.step() - ty.bandwidth()) / 2);
  all.select("text.name")
    .attr("y", ty.bandwidth() / 2 + 4)
    .attr("font-weight", function(d) { return d.team_id == team ? "bold" : "normal"; })
    .attr("fill", function(d) { return (team == "All" || d.team_id == team) ? "#191919" : "#999"; })
    .text(function(d) { return teamNames[d.team_id]; });
  all.select("rect.bar")
    .attr("height", ty.bandwidth())
    .attr("x", function(d) { return tx(Math.min(0, netPerGame(d))); })
    .attr("width", function(d) { return Math.abs(tx(netPerGame(d)) - tx(0)); })
    .attr("fill", function(d) { return netPerGame(d) >= 0 ? blue : orange; })
    .attr("opacity", function(d) { return (team == "All" || d.team_id == team) ? 1 : 0.3; });
  all.select("text.val")
    .attr("y", ty.bandwidth() / 2 + 4)
    .attr("x", function(d) {
      var v = netPerGame(d);
      return v >= 0 ? tx(v) + 4 : tx(v) - 4;
    })
    .attr("text-anchor", function(d) { return netPerGame(d) >= 0 ? "start" : "end"; })
    .text(function(d) { return radius == real ? "" : sign(netPerGame(d)); });
}

// players bar chart
var pm = {top: 6, right: 90, bottom: 10, left: 150};
var pw = 540 - pm.left - pm.right;
var ph = 15 * 28;

var playerSvg = d3.select("#players").append("svg")
  .attr("width", pw + pm.left + pm.right)
  .attr("height", ph + pm.top + pm.bottom)
  .append("g").attr("transform", "translate(" + pm.left + "," + pm.top + ")");

var px = d3.scaleLinear().range([0, pw]);
var py = d3.scaleBand().range([0, ph]).padding(0.3);

function drawPlayers() {
  var team = getTeam();
  var counts = {};
  var rows = playerData[getSeason()];
  var lo = Math.min(radius, real);
  var hi = Math.max(radius, real);
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (d.first_two <= lo || d.first_two > hi) continue;
    if (team != "All" && d.TEAM_ID != team) continue;
    if (!counts[d.PLAYER_ID]) counts[d.PLAYER_ID] = {id: d.PLAYER_ID, pts: 0};
    counts[d.PLAYER_ID].pts += d.makes;
  }
  var gain = radius < real;
  var list = Object.values(counts);
  list.sort(function(a,b) { return b.pts - a.pts; });
  list = list.slice(0, 15);

  px.domain([0, d3.max(list, function(d) { return d.pts; }) || 1]);
  py.domain(d3.range(15));

  var rowsSel = playerSvg.selectAll("g.prow").data(list, function(d) { return d.id; });
  rowsSel.exit().remove();
  var enter = rowsSel.enter().append("g").attr("class", "prow");
  enter.append("text").attr("class", "name").attr("x", -8).attr("text-anchor", "end").attr("font-size", 11.5).attr("fill", "#191919");
  enter.append("rect").attr("class", "bar").attr("rx", 2);
  enter.append("text").attr("class", "val").attr("font-size", 11).attr("fill", "#666");

  var all = enter.merge(rowsSel);
  all.attr("transform", function(d, i) { return "translate(0," + py(i) + ")"; });
  all.select("text.name").attr("y", py.bandwidth() / 2 + 4).text(function(d) { return playerNames[d.id]; });
  all.select("rect.bar").attr("height", py.bandwidth()).attr("width", function(d) { return px(d.pts); })
    .attr("fill", gain ? blue : orange);
  all.select("text.val").attr("y", py.bandwidth() / 2 + 4).attr("x", function(d) { return px(d.pts) + 5; })
    .text(function(d) { return (gain ? "+" : "−") + d.pts + " pts"; });

  var title = gain ? "Players gaining the most points" : "Players losing the most points";
  if (team != "All") title += " (" + teamNames[team] + ")";
  d3.select("#playerTitle").text(title);
  d3.select("#playerNote").text(gain ? "Made twos that would now count as threes" : "Made threes that would only count as twos");
  playerSvg.selectAll("text.empty").remove();
  if (list.length == 0) {
    playerSvg.append("text").attr("class", "empty").attr("y", 20).attr("x", -pm.left).attr("fill", "#666").attr("font-size", 12)
      .text("Move the line to see players");
  }
}

function drawTiles() {
  var team = getTeam();
  var rows = teamRows[getSeason() + "|" + radius];
  if (team != "All") rows = rows.filter(function(d) { return d.team_id == team; });
  var f = d3.format(",");
  var own = d3.sum(rows, function(d) { return d.own_points_change; });
  var opp = d3.sum(rows, function(d) { return d.opponent_points_change; });
  d3.select("#statShots").text(f(d3.sum(rows, function(d) { return d.shots_changed; })));
  d3.select("#statShotsLbl").text(radius < real ? "twos turned into threes" : "threes turned into twos");
  d3.select("#statOwn").text((own > 0 ? "+" : own < 0 ? "−" : "") + f(Math.abs(own)));
  d3.select("#statOpp").text((opp > 0 ? "+" : opp < 0 ? "−" : "") + f(Math.abs(opp)));
  if (team == "All") {
    d3.select("#statNet").text("–");
  } else {
    d3.select("#statNet").text(sign(netPerGame(rows[0])));
  }
}

// redraw the parts that change with the line
function redraw() {
  drawHexes();
  drawMarker();
  drawTeams();
  drawPlayers();
  drawTiles();
}

// rebuild when team or season changes
function filterChanged() {
  buildHexes();
  buildCurve();
  redraw();
}

var playerNames = {};

// load all the csv files
// keep season as text, autoType turns it into a date
var files = [
  d3.csv("data/team_slider.csv", function(d) {
    var s = d.season;
    d = d3.autoType(d);
    d.season = s;
    return d;
  }),
  d3.csv("data/teams.csv", d3.autoType),
  d3.csv("data/players.csv", d3.autoType)
];
seasons.forEach(function(s) {
  files.push(d3.csv("data/court_" + seasonYear(s) + ".csv", d3.autoType));
  files.push(d3.csv("data/players_" + seasonYear(s) + ".csv", d3.autoType));
});

Promise.all(files).then(function(results) {
  results[0].forEach(function(d) {
    var key = d.season + "|" + d.radius_in;
    if (!teamRows[key]) teamRows[key] = [];
    teamRows[key].push(d);
  });
  results[1].forEach(function(d) { teamNames[d.team_id] = d.team_name; });
  results[2].forEach(function(d) { playerNames[d.PLAYER_ID] = d.PLAYER_NAME; });
  courtData["all"] = [];
  playerData["all"] = [];
  seasons.forEach(function(s, i) {
    courtData[s] = results[3 + i*2];
    playerData[s] = results[4 + i*2];
    courtData["all"] = courtData["all"].concat(courtData[s]);
    playerData["all"] = playerData["all"].concat(playerData[s]);
  });

  var teams = results[1].slice();
  teams.sort(function(a,b) { return a.team_name.localeCompare(b.team_name); });
  teams.forEach(function(t) {
    d3.select("#teamSelect").append("option").attr("value", t.team_id).text(t.team_name);
  });
  seasons.forEach(function(s){
    d3.select("#yearSelect").append("option").attr("value", s).text(s);
  });

  radius = 300;
  moveLine();
  filterChanged();
}).catch(function(err) {
  console.log(err);
  d3.select("#court").insert("p", "svg").attr("class","red")
    .text("Could not load the data. Run python -m http.server in this folder and open localhost:8000");
});

d3.select("#teamSelect").on("change", filterChanged);
d3.select("#yearSelect").on("change", filterChanged);
d3.select("#slider").on("input", function() {
  setRadius(+this.value);
});
d3.select("#resetBtn").on("click", function() {
  setRadius(real);
});
