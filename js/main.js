// sizes and scales for the court
var width = 600
var height = 447

var xScale = d3.scaleLinear().domain([-25, 25]).range([0, width]);
var yScale = d3.scaleLinear().domain([-5.25, 32]).range([height, 0]);

var minR = 285;
var maxR = 360;
var radius = 285;

var orange = "#f47230";
var blue = "#257de0";
var grayHex = "#dcd7ce";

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

// 3pt line shape, corners stay at 22 ft
function linePath(inches) {
  var r = inches / 12;
  var cy = Math.sqrt(r*r - 22*22);
  return "M " + xScale(-22) + " " + yScale(-5.25) +
    " L " + xScale(-22) + " " + yScale(cy) +
    " A " + ft(r) + " " + ft(r) + " 0 0 1 " + xScale(22) + " " + yScale(cy) +
    " L " + xScale(22) + " " + yScale(-5.25);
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

  // real 3pt line, dashed
    court.append("path").attr("d", linePath(285)).attr("stroke-dasharray","6,5").attr("stroke","#9a958c").attr("stroke-width",2)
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
  handle.attr("transform", "translate(" + xScale(0) + "," + yScale(radius/12) + ")");
  distLabel.attr("x", xScale(0)).attr("y", yScale(radius/12) - 18).text(fmtDist(radius));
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
    setRadius(Math.sqrt(x*x + y*y) * 12);
});

dragLine.call(drag);
handle.call(drag);

function seasonYear(s) {
  return +s.slice(0,4) + 1;
}

function getTeam() { return d3.select("#teamSelect").property("value"); }
function getSeason() { return d3.select("#yearSelect").property("value"); }

// group shots into hexagons
var hexR = 0.65;
var hexW = Math.sqrt(3) * hexR;
var hexH = 1.5 * hexR;

function hexPath() {
  var pts = [];
  for (var i = 0; i < 6; i++) {
    var a = Math.PI / 180 * (60 * i - 90);
    pts.push([ft(hexR) * Math.cos(a), ft(hexR) * Math.sin(a)]);
  }
  return "M" + pts.join("L") + "Z";
}

function buildHexes() {
  var team = getTeam();
  var rows = courtData[getSeason()];
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (team != "All" && d.TEAM_ID != team) continue;
    var row = Math.round(d.y_ft / hexH);
    var off = (Math.abs(row) % 2 == 1) ? hexW / 2 : 0;
    var col = Math.round((d.x_ft - off) / hexW);
    var key = row + "_" + col;
    if (!map[key]) map[key] = {key: key, x: col * hexW + off, y: row * hexH, shots: [], total: 0};
    map[key].shots.push(d);
    map[key].total += d.attempts;
  }
  hexes = Object.values(map);

  var maxAtt = d3.max(hexes, function(h) { return h.total; }) || 1;
  hexColor = d3.scaleSequentialSqrt(d3.interpolateRgb("#fde3d3", "#b44a12")).domain([0, maxAtt]);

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
      var html = "<b>about " + dist.toFixed(1) + " ft out</b><br>";
      if (h.lostAtt > 0) {
        html += h.lostAtt + " threes now count as twos<br>" + h.lostMade + " made (" + Math.round(h.lostMade / h.lostAtt * 100) + "%)";
      } else {
        html += h.total + " threes, still worth 3";
      }
      showTip(event, html);
    })
    .on("mouseout", hideTip);
}

function drawHexes() {
  hexes.forEach(function(h) {
    h.lostAtt = 0;
    h.lostMade = 0;
    for (var i = 0; i < h.shots.length; i++) {
      if (h.shots[i].first_in <= radius) {
        h.lostAtt += h.shots[i].attempts;
        h.lostMade += h.shots[i].makes;
      }
    }
  });
  hexLayer.selectAll("path").attr("fill", function(h) {
    if (h.lostAtt > 0) return hexColor(h.lostAtt);
    return grayHex;
  });
}

// line chart of points lost vs distance
var cm = {top: 14, right: 70, bottom: 34, left: 40};
var cw = 500 - cm.left - cm.right;
var ch = 250 - cm.top - cm.bottom;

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
      own.push({r: r, v: d3.sum(rows, function(d) { return d.own_points_lost; }) / games});
    } else {
      var t = rows.find(function(d) { return d.team_id == team; });
      own.push({r: r, v: t.own_points_lost_per_game});
      opp.push({r: r, v: t.opponent_points_lost_per_game});
    }
  }

  if (team == "All") {
    curveSeries = [{name: "points lost", color: orange, values: own}];
    d3.select("#curveNote").text("average team, per game");
  } else {
    curveSeries = [
      {name: "own", color: orange, values: own},
      {name: "opponents", color: blue, values: opp}
    ];
    d3.select("#curveNote").text(teamNames[team] + " vs their opponents, per game");
  }

  var top = d3.max(curveSeries, function(s) { return d3.max(s.values, function(d) { return d.v; }); });
  cy.domain([0, Math.max(top, 0.5)]).nice();

  cxAxis.call(d3.axisBottom(cx).tickValues([288, 300, 312, 324, 336, 348, 360]).tickFormat(function(d) { return (d/12) + " ft"; }).tickSizeOuter(0));
  cyAxis.call(d3.axisLeft(cy).ticks(5).tickSizeOuter(0));
  cyAxis.select(".domain").remove();
  cGrid.call(d3.axisLeft(cy).ticks(5).tickSize(-cw).tickFormat(""));

  var line = d3.line().x(function(d) { return cx(d.r); }).y(function(d) { return cy(d.v); });

  curveLines.selectAll("*").remove();
  curveSeries.forEach(function(s) {
    curveLines.append("path").attr("d", line(s.values)).attr("fill", "none")
      .attr("stroke", s.color).attr("stroke-width", 2);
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
  .on("mousemove", function(event) {
    var r = Math.round(cx.invert(d3.pointer(event)[0]));
    if (r < minR) r = minR;
    if (r > maxR) r = maxR;
    hoverLine.style("display", null).attr("x1", cx(r)).attr("x2", cx(r));
    var html = "<b>line at " + fmtDist(r) + "</b>";
    curveSeries.forEach(function(s) {
      html += "<br><span style='color:" + s.color + "'>&#9632;</span> " + s.name + ": " + s.values[r - minR].v.toFixed(2) + " pts/game";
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

function setTeamScale() {
  var season = getSeason();
  var m = 0;
  for (var r = minR; r <= maxR; r++) {
    teamRows[season + "|" + r].forEach(function(d) {
      if (Math.abs(d.net_margin_change_per_game) > m) m = Math.abs(d.net_margin_change_per_game);
    });
  }
  tx.domain([-m, m]).nice();
  txAxis.call(d3.axisBottom(tx).ticks(6).tickFormat(function(d) { return d > 0 ? "+" + d : d; }).tickSizeOuter(0));
  teamZero.attr("x1", tx(0)).attr("x2", tx(0));
}

function drawTeams() {
  var team = getTeam();
  var list = teamRows[getSeason() + "|" + radius].slice();
  list.sort(function(a,b) { return b.net_margin_change_per_game - a.net_margin_change_per_game || a.team_name.localeCompare(b.team_name); });
  ty.domain(list.map(function(d) { return d.team_id; }));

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
    showTip(event, "<b>" + d.team_name + "</b><br>own points lost: " + d.own_points_lost +
      "<br>opponent points lost: " + d.opponent_points_lost +
      "<br>margin change: " + sign(d.net_margin_change_per_game) + " per game");
  })
  .on("mouseout", hideTip);

  var all = enter.merge(rows);
  all.transition().duration(250).attr("transform", function(d) { return "translate(0," + ty(d.team_id) + ")"; });
  all.select("rect.hit").attr("height", ty.step()).attr("y", -(ty.step() - ty.bandwidth()) / 2);
  all.select("text.name")
    .attr("y", ty.bandwidth() / 2 + 4)
    .attr("font-weight", function(d) { return d.team_id == team ? "bold" : "normal"; })
    .attr("fill", function(d) { return (team == "All" || d.team_id == team) ? "#191919" : "#999"; })
    .text(function(d) { return d.team_name; });
  all.select("rect.bar")
    .attr("height", ty.bandwidth())
    .attr("x", function(d) { return tx(Math.min(0, d.net_margin_change_per_game)); })
    .attr("width", function(d) { return Math.abs(tx(d.net_margin_change_per_game) - tx(0)); })
    .attr("fill", function(d) { return d.net_margin_change_per_game >= 0 ? blue : orange; })
    .attr("opacity", function(d) { return (team == "All" || d.team_id == team) ? 1 : 0.3; });
  all.select("text.val")
    .attr("y", ty.bandwidth() / 2 + 4)
    .attr("x", function(d) {
      var v = d.net_margin_change_per_game;
      return v >= 0 ? tx(v) + 4 : tx(v) - 4;
    })
    .attr("text-anchor", function(d) { return d.net_margin_change_per_game >= 0 ? "start" : "end"; })
    .text(function(d) { return radius == minR ? "" : sign(d.net_margin_change_per_game); });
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
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (d.first_in > radius) continue;
    if (team != "All" && d.TEAM_ID != team) continue;
    if (!counts[d.PLAYER_ID]) counts[d.PLAYER_ID] = {id: d.PLAYER_ID, name: d.PLAYER_NAME, made: 0, att: 0};
    counts[d.PLAYER_ID].att += d.attempts;
    counts[d.PLAYER_ID].made += d.makes;
  }
  var list = Object.values(counts);
  list.sort(function(a,b) { return b.made - a.made; });
  list = list.slice(0, 15);

  px.domain([0, d3.max(list, function(d) { return d.made; }) || 1]);
  py.domain(d3.range(15));

  var rowsSel = playerSvg.selectAll("g.prow").data(list, function(d) { return d.id; });
  rowsSel.exit().remove();
  var enter = rowsSel.enter().append("g").attr("class", "prow");
  enter.append("text").attr("class", "name").attr("x", -8).attr("text-anchor", "end").attr("font-size", 11.5).attr("fill", "#191919");
  enter.append("rect").attr("class", "bar").attr("rx", 2).attr("fill", orange);
  enter.append("text").attr("class", "val").attr("font-size", 11).attr("fill", "#666");

  var all = enter.merge(rowsSel);
  all.attr("transform", function(d, i) { return "translate(0," + py(i) + ")"; })
    .on("mousemove", function(event, d) {
      showTip(event, "<b>" + d.name + "</b><br>" + d.att + " threes inside the new line<br>" + d.made + " made (" + Math.round(d.made / d.att * 100) + "%)");
    })
    .on("mouseout", hideTip);
  all.select("text.name").attr("y", py.bandwidth() / 2 + 4).text(function(d) { return d.name; });
  all.select("rect.bar").attr("height", py.bandwidth()).attr("width", function(d) { return px(d.made); });
  all.select("text.val").attr("y", py.bandwidth() / 2 + 4).attr("x", function(d) { return px(d.made) + 5; })
    .text(function(d) { return d.made + " pts"; });

  var title = "Players losing the most points";
  if (team != "All") title += " (" + teamNames[team] + ")";
  d3.select("#playerTitle").text(title);
  playerSvg.selectAll("text.empty").remove();
  if (list.length == 0) {
    playerSvg.append("text").attr("class", "empty").attr("y", 20).attr("x", -pm.left).attr("fill", "#666").attr("font-size", 12)
      .text("Drag the line back to see players");
  }
}

function drawTiles() {
  var team = getTeam();
  var rows = teamRows[getSeason() + "|" + radius];
  if (team != "All") rows = rows.filter(function(d) { return d.team_id == team; });
  var f = d3.format(",");
  d3.select("#statShots").text(f(d3.sum(rows, function(d) { return d.attempts_affected; })));
  d3.select("#statOwn").text(f(d3.sum(rows, function(d) { return d.own_points_lost; })));
  d3.select("#statOpp").text(f(d3.sum(rows, function(d) { return d.opponent_points_lost; })));
  if (team == "All") {
    d3.select("#statNet").text("–");
  } else {
    d3.select("#statNet").text(sign(rows[0].net_margin_change_per_game));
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
  setTeamScale();
  redraw();
}

// load all the csv files
// keep season as text, autoType turns it into a date
var files = [d3.csv("data/team_slider.csv", function(d) {
  var s = d.season;
  d = d3.autoType(d);
  d.season = s;
  return d;
})];
seasons.forEach(function(s) {
  files.push(d3.csv("data/court_" + seasonYear(s) + ".csv", d3.autoType));
  files.push(d3.csv("data/players_" + seasonYear(s) + ".csv", d3.autoType));
});

Promise.all(files).then(function(results) {
  results[0].forEach(function(d) {
    var key = d.season + "|" + d.radius_in;
    if (!teamRows[key]) teamRows[key] = [];
    teamRows[key].push(d);
    teamNames[d.team_id] = d.team_name;
  });
  courtData["all"] = [];
  playerData["all"] = [];
  seasons.forEach(function(s, i) {
    courtData[s] = results[1 + i*2];
    playerData[s] = results[2 + i*2];
    courtData["all"] = courtData["all"].concat(courtData[s]);
    playerData["all"] = playerData["all"].concat(playerData[s]);
  });

  var teams = teamRows["all|285"].slice();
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
  setRadius(285);
});
