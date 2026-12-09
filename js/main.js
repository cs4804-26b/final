// court size and scales
var width = 600;
var height = 603;
var x = d3.scaleLinear().domain([-25, 25]).range([0, width]);
var y = d3.scaleLinear().domain([-5.25, 45]).range([height, 0]);

var minR = 36;
var maxR = 537;
var real = 285;
var radius = 300

var blue = "#257de0";
var orange = "#f47230"
var seasons = ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25"];

var teamRows = {};
var teamNames = {};
var playerNames = {};
var courtData = {};
var playerData = {};
var hexes = [];
var maxShots = 1;

var tooltip = d3.select("#tooltip");

function showTip(event, text) {
  tooltip.style("display", "block")
    .html(text)
    .style("left", (event.pageX + 12) + "px")
    .style("top", (event.pageY - 10) + "px");
}

function hideTip() {
  tooltip.style("display", "none");
}

function ft(n){
  return x(n) - x(0);
}

function showDist(r) {
  return Math.floor(r / 12) + "' " + (r % 12) + '"';
}

function plus(n) {
  if (n > 0) return "+" + n.toFixed(2);
  return n.toFixed(2);
}

function getTeam() {
  return d3.select("#teamSelect").property("value");
}
function getSeason() {
  return d3.select("#yearSelect").property("value");
}

// draw the court
var svg = d3.select("#court").append("svg")
  .attr("width", width)
  .attr("height", height);

svg.append("rect")
  .attr("width", width)
  .attr("height", height)
  .attr("rx", 8)
  .attr("fill", "#f7f5f1");

var hexGroup = svg.append("g");

var lines = svg.append("g")
  .attr("fill", "none")
  .attr("stroke", "#b9b3a8")
  .attr("stroke-width", 1.5)
  .style("pointer-events", "none");

lines.append("rect")
  .attr("x", x(-8))
  .attr("y", y(13.75))
  .attr("width", ft(16))
  .attr("height", y(-5.25) - y(13.75));
lines.append("circle").attr("cx", x(0)).attr("cy", y(13.75)).attr("r", ft(6));
lines.append("line").attr("x1", x(-3)).attr("x2", x(3)).attr("y1", y(-1.25)).attr("y2", y(-1.25));
lines.append("circle").attr("cx", x(0)).attr("cy", y(0)).attr("r", ft(0.75)).attr("stroke", orange);
lines.append("line").attr("x1", 0).attr("x2", width).attr("y1", y(41.75)).attr("y2", y(41.75));
lines.append("circle").attr("cx", x(0)).attr("cy", y(41.75)).attr("r", ft(6));

function linePath(r) {
  var k = r / real;
  var arc = 23.75 * k;
  var side = 22 * k;
  var top = Math.sqrt(arc*arc - side*side);
  return "M " + x(-side) + " " + y(-5.25) +
    " L " + x(-side) + " " + y(top) +
    " A " + ft(arc) + " " + ft(arc) + " 0 0 1 " + x(side) + " " + y(top) +
    " L " + x(side) + " " + y(-5.25);
}

lines.append("path")
  .attr("d", linePath(real))
  .attr("stroke", "#9a958c")
  .attr("stroke-width", 2)
  .attr("stroke-dasharray", "6,5");

svg.append("clipPath").attr("id", "clip")
  .append("rect").attr("width", width).attr("height", height);

// the line you can drag
var newLine = svg.append("path")
  .attr("clip-path", "url(#clip)")
  .attr("fill", "none")
  .attr("stroke", "#191919")
  .attr("stroke-width", 3.5)
  .style("cursor", "ns-resize");

var knob = svg.append("circle")
  .attr("r", 10)
  .attr("fill", "#191919")
  .attr("stroke", "white")
  .attr("stroke-width", 2)
  .style("cursor", "ns-resize");

var knobText = svg.append("text")
  .attr("text-anchor", "middle")
  .attr("font-size", 13)
  .attr("font-weight", "bold");

function moveLine() {
  var top = 23.75*radius/real;
  newLine.attr("d", linePath(radius));
  knob.attr("cx", x(0)).attr("cy", y(top));
  knobText.attr("x", x(0)).attr("y", y(top) - 16).text(showDist(radius));
  d3.select("#lineDist").text(showDist(radius));
  d3.select("#slider").property("value", radius);
}

function setRadius(r) {
  r = Math.round(r);
  if (r < minR) r = minR;
  if (r > maxR) r = maxR;
  if (r == radius) return
  radius = r;
  moveLine();
  update();
}

function lineFor(px, py) {
  var a = Math.sqrt(px*px + py*py) / 23.75;
  var b = Math.abs(px) / 22;
  return Math.max(a, b) * real;
}

var drag = d3.drag().on("drag", function(event) {
  setRadius(lineFor(x.invert(event.x), y.invert(event.y)));
});
newLine.call(drag);
knob.call(drag);

// make hexagons for this filter
function makeHexes() {
  var team = getTeam();
  var rows = courtData[getSeason()];
  var spots = {};
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (team != "All" && d.TEAM_ID != team) continue;
    var key = d.x_ft+","+d.y_ft;
    if (!spots[key]) {
      spots[key] = {x: d.x_ft, y: d.y_ft, f: d.first_two, shots: 0, made: 0};
    }
    spots[key].shots += d.attempts;
    spots[key].made += d.makes;
  }
  hexes = Object.values(spots);

  var counts = hexes.map(function(h) { return h.shots; }).sort(d3.ascending);
  maxShots = d3.quantile(counts, 0.95);

  var size = ft(0.75);
  var shape = "";
  for (var j = 0; j < 6; j++) {
    var angle = Math.PI / 3 * j - Math.PI / 2;
    shape += (j == 0 ? "M" : "L") + (size * Math.cos(angle)) + "," + (size * Math.sin(angle));
  }
  shape += "Z";

  hexGroup.selectAll("path").remove();
  hexGroup.selectAll("path")
    .data(hexes)
    .enter()
    .append("path")
    .attr("d", shape)
    .attr("transform", function(h) { return "translate(" + x(h.x) + "," + y(h.y) + ")"; })
    .attr("stroke", "#f7f5f1")
    .attr("stroke-width", 0.6)
    .on("mousemove", function(event, h) {
      var was = h.f > real ? 3 : 2;
      var now = h.f > radius ? 3 : 2;
      var text = "<b>" + Math.sqrt(h.x*h.x + h.y*h.y).toFixed(1) + " ft from the hoop</b><br>" +
        h.shots + " shots, " + h.made + " made<br>";
      if (was == now) text += "still worth " + now;
      else text += "was worth " + was + ", now worth " + now;
      showTip(event, text);
    })
    .on("mouseout", hideTip);
}

var blueScale = d3.scaleSqrt().range(["#d6e7fb", "#0f4a96"]).clamp(true);
var orangeScale = d3.scaleSqrt().range(["#fde3d3", "#b44a12"]).clamp(true);

// color each hexagon
function colorHexes() {
  blueScale.domain([0, maxShots]);
  orangeScale.domain([0, maxShots]);
  hexGroup.selectAll("path").attr("fill", function(h) {
    var was3 = h.f > real;
    var now3 = h.f > radius;
    if (now3 && !was3) return blueScale(h.shots);
    if (was3 && !now3) return orangeScale(h.shots);
    if (now3) return "#d3cdc2";
    return "#ebe7e0";
  });
}

function netPerGame(d) {
  return (d.own_points_change - d.opponent_points_change) / d.games;
}


// numbers in the four boxes
function updateBoxes(){
  var team = getTeam();
  var rows = teamRows[getSeason() + "|" + radius];
  if (team != "All") {
    rows = rows.filter(function(d) { return d.team_id == team; });
  }
  var shots = d3.sum(rows, function(d) { return d.shots_changed; });
  var own = d3.sum(rows, function(d) { return d.own_points_change; });
  var opp = d3.sum(rows, function(d) { return d.opponent_points_change; });

  d3.select("#statShots").text(shots.toLocaleString());
  if (radius < real) d3.select("#statShotsLbl").text("twos turned into threes");
  else d3.select("#statShotsLbl").text("threes turned into twos");
  d3.select("#statOwn").text((own > 0 ? "+" : "") + own.toLocaleString());
  d3.select("#statOpp").text((opp > 0 ? "+" : "") + opp.toLocaleString());

  if (team == "All") d3.select("#statNet").text("-");
  else d3.select("#statNet").text(plus(netPerGame(rows[0])));
}

var lm = {top: 14, right: 70, bottom: 34, left: 40};
var lw = 500 - lm.left - lm.right;
var lh = 260 - lm.top - lm.bottom;

var lineSvg = d3.select("#curve").append("svg")
  .attr("width", lw + lm.left + lm.right)
  .attr("height", lh + lm.top + lm.bottom)
  .append("g")
  .attr("transform", "translate(" + lm.left + "," + lm.top + ")");

var lx = d3.scaleLinear().domain([minR, maxR]).range([0, lw]);
var ly = d3.scaleLinear().range([lh, 0]);
var lineData = [];

// draw the line chart
function drawLineChart() {
  var team = getTeam();
  var season = getSeason();
  var mine = [];
  var theirs = [];
  for (var r = minR; r <= maxR; r++) {
    var rows = teamRows[season + "|" + r];
    if (team == "All") {
      var games = d3.sum(rows, function(d) { return d.games; });
      var pts = d3.sum(rows, function(d) { return d.own_points_change; });
      mine.push({r: r, v: pts / games});
    } else {
      var t = rows.find(function(d) { return d.team_id == team; });
      mine.push({r: r, v: t.own_points_change / t.games});
      theirs.push({r: r, v: t.opponent_points_change / t.games});
    }
  }

  lineData = [{name: team == "All" ? "avg team" : "team", values: mine, color: "#191919"}];
  if (team != "All") {
    lineData.push({name: "opponents", values: theirs, color: "#9a958c"});
    d3.select("#curveNote").text(teamNames[team] + " vs their opponents, points per game compared to the real line");
  } else {
    d3.select("#curveNote").text("average team, points per game compared to the real line");
  }

  var all = mine.concat(theirs);
  var low = d3.min(all, function(d) { return d.v; });
  var high = d3.max(all, function(d) { return d.v; });
  ly.domain([Math.min(low, -1), Math.max(high, 1)]).nice();

  lineSvg.selectAll("*").remove();

  lineSvg.append("g")
    .attr("class", "gridline")
    .call(d3.axisLeft(ly).ticks(6).tickSize(-lw).tickFormat(""));
  lineSvg.append("g")
    .attr("class", "axis")
    .attr("transform", "translate(0," + lh + ")")
    .call(d3.axisBottom(lx).tickValues([72, 144, 216, 288, 360, 432, 504]).tickFormat(function(d) { return d / 12 + " ft"; }));
  lineSvg.append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(ly).ticks(6));
  lineSvg.append("text")
    .attr("x", lw)
    .attr("y", lh + 30)
    .attr("text-anchor", "end")
    .attr("font-size", 11)
    .attr("fill", "#666")
    .text("line distance");

  var area = d3.area()
    .x(function(d) { return lx(d.r); })
    .y0(ly(0))
    .y1(function(d) { return ly(d.v); });
  lineSvg.append("path")
    .attr("d", area(mine.filter(function(d) { return d.r <= real; })))
    .attr("fill", blue)
    .attr("opacity", 0.15);
  lineSvg.append("path")
    .attr("d", area(mine.filter(function(d) { return d.r >= real; })))
    .attr("fill", orange)
    .attr("opacity", 0.18);

  lineSvg.append("line")
    .attr("x1", 0).attr("x2", lw)
    .attr("y1", ly(0)).attr("y2", ly(0))
    .attr("stroke", "#999");
  lineSvg.append("line")
    .attr("x1", lx(real)).attr("x2", lx(real))
    .attr("y1", 0).attr("y2", lh)
    .attr("stroke", "#9a958c")
    .attr("stroke-dasharray", "4,3");
  lineSvg.append("text")
    .attr("x", lx(real) + 4)
    .attr("y", 10)
    .attr("font-size", 10)
    .attr("fill", "#666")
    .text("real line");

  var line = d3.line()
    .x(function(d) { return lx(d.r); })
    .y(function(d) { return ly(d.v); });

  for (var i = 0; i < lineData.length; i++) {
    var s = lineData[i];
    lineSvg.append("path")
      .attr("d", line(s.values))
      .attr("fill", "none")
      .attr("stroke", s.color)
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", s.name == "opponents" ? "5,3" : "");
    lineSvg.append("text")
      .attr("x", lw + 6)
      .attr("y", ly(s.values[s.values.length - 1].v) + 4)
      .attr("font-size", 11)
      .text(s.name);
  }

  lineSvg.append("g").attr("id", "marker");
  var hover = lineSvg.append("line")
    .attr("y1", 0).attr("y2", lh)
    .attr("stroke", "#aaa")
    .attr("stroke-dasharray", "3,3")
    .style("display", "none");

  lineSvg.append("rect")
    .attr("width", lw)
    .attr("height", lh)
    .attr("fill", "transparent")
    .style("cursor", "pointer")
    .on("mousemove", function(event) {
        var r = Math.round(lx.invert(d3.pointer(event)[0]));
      r = Math.max(minR, Math.min(maxR, r));
      hover.style("display", null).attr("x1", lx(r)).attr("x2", lx(r));
      var text = "<b>line at " + showDist(r) + "</b>";
      for (var i = 0; i < lineData.length; i++) {
        text += "<br>" + lineData[i].name + ": " + plus(lineData[i].values[r - minR].v) + " pts/game";
      }
      showTip(event, text);
    })
    .on("mouseout", function() {
      hover.style("display", "none");
      hideTip();
    })
    .on("click", function(event) {
      setRadius(lx.invert(d3.pointer(event)[0]));
    });
}

function moveMarker() {
  var g = lineSvg.select("#marker");
  g.selectAll("*").remove();
  g.append("line")
    .attr("x1", lx(radius)).attr("x2", lx(radius))
    .attr("y1", 0).attr("y2", lh)
    .attr("stroke", "#191919")
    .attr("stroke-width", 1.5);
  for (var i = 0; i < lineData.length; i++) {
    g.append("circle")
      .attr("cx", lx(radius))
      .attr("cy", ly(lineData[i].values[radius - minR].v))
      .attr("r", 4.5)
      .attr("fill", lineData[i].color)
      .attr("stroke", "white")
      .attr("stroke-width", 2);
  }
}

var tm = {top: 6, right: 50, bottom: 24, left: 160};
var tw = 540 - tm.left - tm.right;
var th = 30 * 17;

var teamSvg = d3.select("#teams").append("svg")
  .attr("width", tw + tm.left + tm.right)
  .attr("height", th + tm.top + tm.bottom)
  .append("g")
  .attr("transform", "translate(" + tm.left + "," + tm.top + ")");

// draw the team bars
function drawTeams() {
  var team = getTeam();
  var list = teamRows[getSeason() + "|" + radius].slice();
  list.sort(function(a, b) { return netPerGame(b) - netPerGame(a); });

  var biggest = d3.max(list, function(d) { return Math.abs(netPerGame(d)); });
  if(biggest < 0.5) biggest = 0.5;
  var bx = d3.scaleLinear().domain([-biggest * 1.2, biggest * 1.2]).range([0, tw]).nice();
  var by = d3.scaleBand().domain(list.map(function(d) { return d.team_id; })).range([0, th]).padding(0.25);

  teamSvg.selectAll("*").remove();

  teamSvg.append("g")
    .attr("class", "axis")
    .attr("transform", "translate(0," + th + ")")
    .call(d3.axisBottom(bx).ticks(6));
  teamSvg.append("line")
    .attr("x1", bx(0)).attr("x2", bx(0))
    .attr("y1", 0).attr("y2", th)
    .attr("stroke", "#999");

  var rows = teamSvg.selectAll(".trow")
    .data(list)
    .enter()
    .append("g")
    .attr("class", "trow")
    .attr("transform", function(d) { return "translate(0," + by(d.team_id) + ")"; })
    .style("cursor", "pointer")
    .on("click", function(event, d) {
      if (getTeam() == d.team_id) d3.select("#teamSelect").property("value", "All");
      else d3.select("#teamSelect").property("value", d.team_id);
      filterChanged();
    })
    .on("mousemove", function(event, d) {
      showTip(event, "<b>" + teamNames[d.team_id] + "</b><br>" +
        "team points: " + plus(d.own_points_change / d.games) + " per game<br>" +
        "opponent points: " + plus(d.opponent_points_change / d.games) + " per game<br>" +
        "margin change: " + plus(netPerGame(d)) + " per game");
    })
    .on("mouseout", hideTip);

  rows.append("rect")
    .attr("x", -tm.left)
    .attr("width", tw + tm.left + tm.right)
    .attr("height", by.bandwidth())
    .attr("fill", "transparent");

  rows.append("text")
    .attr("x", -8)
    .attr("y", by.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .attr("font-size", 11.5)
    .attr("font-weight", function(d) { return d.team_id == team ? "bold" : "normal"; })
    .attr("fill", function(d) { return team == "All" || d.team_id == team ? "#191919" : "#999"; })
    .text(function(d) { return teamNames[d.team_id]; });

  rows.append("rect")
    .attr("x", function(d) { return bx(Math.min(0, netPerGame(d))); })
    .attr("width", function(d) { return Math.abs(bx(netPerGame(d)) - bx(0)); })
    .attr("height", by.bandwidth())
    .attr("rx", 2)
    .attr("fill", function(d) { return netPerGame(d) >= 0 ? blue : orange; })
    .attr("opacity", function(d) { return team == "All" || d.team_id == team ? 1 : 0.3; });

  if (radius != real) {
    rows.append("text")
      .attr("x", function(d) { return netPerGame(d) >= 0 ? bx(netPerGame(d)) + 4 : bx(netPerGame(d)) - 4; })
      .attr("y", by.bandwidth() / 2 + 4)
      .attr("text-anchor", function(d) { return netPerGame(d) >= 0 ? "start" : "end"; })
      .attr("font-size", 11)
      .attr("fill", "#666")
      .text(function(d) { return plus(netPerGame(d)); });
  }
}

var pm = {top: 6, right: 90, bottom: 10, left: 150};
var pw = 540 - pm.left - pm.right;
var ph = 15 * 28;

var playerSvg = d3.select("#players").append("svg")
  .attr("width", pw + pm.left + pm.right)
  .attr("height", ph + pm.top + pm.bottom)
  .append("g")
  .attr("transform", "translate(" + pm.left + "," + pm.top + ")");

// draw the player bars
function drawPlayers() {
  var team = getTeam();
  var rows = playerData[getSeason()];
  var low = Math.min(radius, real);
  var high = Math.max(radius, real);
  var gain = radius < real;

  var points = {};
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (d.first_two <= low || d.first_two > high) continue;
    if (team != "All" && d.TEAM_ID != team) continue;
    if (!points[d.PLAYER_ID]) points[d.PLAYER_ID] = 0;
    points[d.PLAYER_ID] += d.makes;
  }

  var list = [];
  for (var id in points) {
    list.push({name: playerNames[id], pts: points[id]});
  }
  list.sort(function(a,b) { return b.pts - a.pts })
  list = list.slice(0, 15);

  var title = gain ? "Players gaining the most points" : "Players losing the most points";
  if (team != "All") title += " (" + teamNames[team] + ")";
  d3.select("#playerTitle").text(title);
  d3.select("#playerNote").text(gain ? "Made twos that would now count as threes" : "Made threes that would only count as twos");

  playerSvg.selectAll("*").remove();
  if (list.length == 0) {
    playerSvg.append("text")
      .attr("x", -pm.left)
      .attr("y", 20)
      .attr("font-size", 12)
      .attr("fill", "#666")
      .text("Move the line to see players");
    return;
  }

  var bx = d3.scaleLinear().domain([0, list[0].pts]).range([0, pw]);
  var by = d3.scaleBand().domain(d3.range(15)).range([0, ph]).padding(0.3);

  var rowsG = playerSvg.selectAll(".prow")
    .data(list)
    .enter()
    .append("g")
    .attr("transform", function(d, i) { return "translate(0," + by(i) + ")"; });

  rowsG.append("text")
    .attr("x", -8)
    .attr("y", by.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .attr("font-size", 11.5)
    .text(function(d) { return d.name; });
  rowsG.append("rect")
    .attr("width", function(d) { return bx(d.pts); })
    .attr("height", by.bandwidth())
    .attr("rx", 2)
    .attr("fill", gain ? blue : orange);
  rowsG.append("text")
    .attr("x", function(d) { return bx(d.pts) + 5; })
    .attr("y", by.bandwidth() / 2 + 4)
    .attr("font-size", 11)
    .attr("fill", "#666")
    .text(function(d) { return (gain ? "+" : "-") + d.pts + " pts"; });
}

// things that change with the line
function update() {
  colorHexes();
  updateBoxes();
  moveMarker();
  drawTeams();
  drawPlayers();
}

// things that change with the filters
function filterChanged() {
  makeHexes();
  drawLineChart();
  update();
}

// load all the data
var files = [
  d3.csv("data/team_slider.csv"),
  d3.csv("data/teams.csv"),
  d3.csv("data/players.csv")
];
for (var i = 0; i < seasons.length; i++) {
  var year = parseInt(seasons[i].slice(0, 4)) + 1;
  files.push(d3.csv("data/court_" + year + ".csv", d3.autoType));
  files.push(d3.csv("data/players_" + year + ".csv", d3.autoType));
}

Promise.all(files).then(function(data) {
  data[0].forEach(function(d) {
    d.radius_in = +d.radius_in;
    d.games = +d.games;
    d.shots_changed = +d.shots_changed;
    d.own_points_change = +d.own_points_change;
    d.opponent_points_change = +d.opponent_points_change;
    var key = d.season + "|" + d.radius_in;
    if (!teamRows[key]) teamRows[key] = [];
    teamRows[key].push(d);
  });
  data[1].forEach(function(d) { teamNames[d.team_id] = d.team_name; });
  data[2].forEach(function(d) { playerNames[d.PLAYER_ID] = d.PLAYER_NAME; });

  courtData["all"] = [];
  playerData["all"] = [];
  for (var i = 0; i < seasons.length; i++) {
    courtData[seasons[i]] = data[3 + i*2];
    playerData[seasons[i]] = data[4 + i*2];
    courtData["all"] = courtData["all"].concat(data[3 + i*2]);
    playerData["all"] = playerData["all"].concat(data[4 + i*2]);
  }

  var teams = data[1].slice().sort(function(a, b) { return a.team_name.localeCompare(b.team_name); });
  teams.forEach(function(t) {
    d3.select("#teamSelect").append("option").attr("value", t.team_id).text(t.team_name);
  });
  seasons.forEach(function(s) {
    d3.select("#yearSelect").append("option").attr("value", s).text(s);
  });

  moveLine();
  filterChanged();
}).catch(function(error) {
  console.log(error);
  d3.select("#court").insert("p", "svg")
    .attr("class", "red")
    .text("Could not load the data. Run python -m http.server in this folder and open localhost:8000");
});

d3.select("#teamSelect").on("change", filterChanged)
d3.select("#yearSelect").on("change", filterChanged);
d3.select("#slider").on("input", function() { setRadius(+this.value); });
d3.select("#resetBtn").on("click", function() { setRadius(real); });
