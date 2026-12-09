// court size and scales
var width = 500
var height = 470

var xScale = d3.scaleLinear().domain([-25, 25]).range([0, width]);
var yScale = d3.scaleLinear().domain([-5.25, 41.75]).range([height, 0]);

var minR = 285;
var maxR = 312;
var radius = 285;

var seasons = ["2020-21","2021-22","2022-23","2023-24","2024-25"];
var courtData = {};
var playerData = {};
var teamData = [];

var svg = d3.select("#court").append("svg")
  .attr("width", width)
  .attr("height", height);

svg.append("clipPath").attr("id", "courtClip")
    .append("rect").attr("x",0).attr("y",0).attr("width",width).attr("height",height);

function ft(n) {
  return xScale(n) - xScale(0);
}

// 3pt line shape, corners stay at 22 ft
function linePath(inches) {
  var r = inches / 12;
  var cy = Math.sqrt(r*r - 22*22);
  return "M " + xScale(-22) + " " + yScale(-5.25) +
    " L " + xScale(-22) + " " + yScale(cy) +
    " A " + ft(r) + " " + ft(r) + " 0 0 1 " + xScale(22) + " " + yScale(cy) +
    " L " + xScale(22) + " " + yScale(-5.25);
}

// draw the court lines
function drawCourt() {
    var court = svg.append("g").attr("class","courtLines")
    .attr("fill", "none").attr("stroke","#555").attr("stroke-width",1.5);

    // paint
    court.append("rect")
      .attr("x", xScale(-8)).attr("y", yScale(13.75))
      .attr("width", ft(16)).attr("height", yScale(-5.25) - yScale(13.75));
    court.append("circle").attr("cx", xScale(0)).attr("cy", yScale(13.75)).attr("r", ft(6));

    // hoop and backboard
    court.append("line")
      .attr("x1", xScale(-3)).attr("x2", xScale(3))
      .attr("y1", yScale(-1.25)).attr("y2", yScale(-1.25));
    court.append("circle").attr("cx", xScale(0)).attr("cy", yScale(0)).attr("r", ft(0.75)).attr("stroke","orange");

  // real 3pt line, dashed
    court.append("path").attr("d", linePath(285)).attr("stroke-dasharray","4,4").attr("stroke","#888")
}

drawCourt();

var shotLayer = svg.append("g");

// the line you can drag
var dragLine = svg.append("path")
    .attr("clip-path","url(#courtClip)")
    .attr("fill","none")
    .attr("stroke","blue")
    .attr("stroke-width",3)
    .style("cursor","move");

var handle = svg.append("rect")
  .attr("width", 14).attr("height", 14)
  .attr("fill", "blue")
  .style("cursor","move")

function moveLine() {
  dragLine.attr("d", linePath(radius));
  handle.attr("x", xScale(0) - 7).attr("y", yScale(radius/12) - 7);
  d3.select("#lineDist").text(Math.floor(radius/12) + " ft " + (radius % 12) + " in");
  d3.select("#slider").property("value", radius);
}

function setRadius(r) {
  r = Math.round(r);
  if (r < minR) r = minR;
  if (r > maxR) r = maxR;
  if (r == radius) return;
  radius = r;
  moveLine();
  update();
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

// redraw everything
function update() {
    var team = d3.select("#teamSelect").property("value");
    var season = d3.select("#yearSelect").property("value");

    // court shots, grouped by spot
    var spots = {};
    var rows = courtData[season];
    for (var i = 0; i < rows.length; i++) {
      var d = rows[i];
      if (d.first_in > radius) continue;
      if (team != "All" && d.TEAM_ID != team) continue;
      var key = d.x_ft + "," + d.y_ft;
      if (!spots[key]) spots[key] = {key: key, x: d.x_ft, y: d.y_ft, att: 0, made: 0};
      spots[key].att += d.attempts;
      spots[key].made += d.makes;
    }
    var shots = Object.values(spots);

    shotLayer.selectAll("circle")
      .data(shots, function(d) { return d.key; })
      .join("circle")
      .attr("r", 2.5)
      .attr("cx", function(d) { return xScale(d.x); })
      .attr("cy", function(d) { return yScale(d.y); })
      .attr("fill", function(d) {
        if (d.made / d.att >= 0.5) return "green";
        return "red";
      })
      .attr("opacity", 0.7);

    updateBoxes(team, season);
    updateTeams(team, season);
    updatePlayers(team, season);
}

function updateBoxes(team, season) {
  var rows = teamData.filter(function(d) {
    return d.season == season && d.radius_in == radius;
  });
  if (team != "All") {
    rows = rows.filter(function(d) { return d.team_id == team; });
  }
  var att = d3.sum(rows, function(d) { return d.attempts_affected; });
  var own = d3.sum(rows, function(d) { return d.own_points_lost; });
  var opp = d3.sum(rows, function(d){ return d.opponent_points_lost; });

  d3.select("#statShots").text(att);
  d3.select("#statOwn").text(own);
  d3.select("#statOpp").text(opp);
  if (team == "All") {
    d3.select("#statNet").text("-");
  } else {
    var net = rows[0].net_margin_change_per_game;
    d3.select("#statNet").text((net > 0 ? "+" : "") + net.toFixed(2));
  }
}

function updateTeams(team, season) {
  var list = teamData.filter(function(d) {
    return d.season == season && d.radius_in == radius;
  });
  list.sort(function(a,b) { return b.net_margin_change_per_game - a.net_margin_change_per_game; });

  var table = d3.select("#teamTable tbody");
  table.selectAll("tr").remove();
  list.forEach(function(t, i) {
    var tr = table.append("tr");
    if (t.team_id == team) tr.attr("class", "picked");
    tr.append("td").text(i + 1);
    tr.append("td").text(t.team_name);
    var n = t.net_margin_change_per_game
    tr.append("td").text((n > 0 ? "+" : "") + n.toFixed(2));
  });
}

function updatePlayers(team, season) {
  var counts = {};
  var rows = playerData[season];
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i];
    if (d.first_in > radius) continue;
    if (team != "All" && d.TEAM_ID != team) continue;
    if (!counts[d.PLAYER_ID]) counts[d.PLAYER_ID] = {name: d.PLAYER_NAME, made: 0, att: 0};
    counts[d.PLAYER_ID].att += d.attempts;
    counts[d.PLAYER_ID].made += d.makes;
  }

  var list = Object.values(counts);
  list.sort(function(a,b) { return b.made - a.made; });
  list = list.slice(0, 10);

  var table = d3.select("#playerTable tbody");
  table.selectAll("tr").remove();
  list.forEach(function(p) {
    var tr = table.append("tr");
    tr.append("td").text(p.name);
    tr.append("td").text(p.made);
    tr.append("td").text(p.att);
  });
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
  teamData = results[0];
  courtData["all"] = [];
  playerData["all"] = [];
  seasons.forEach(function(s, i) {
    courtData[s] = results[1 + i*2];
    playerData[s] = results[2 + i*2];
    courtData["all"] = courtData["all"].concat(courtData[s]);
    playerData["all"] = playerData["all"].concat(playerData[s]);
  });

  // team dropdown
  var teams = teamData.filter(function(d) { return d.season == "all" && d.radius_in == 285; });
  teams.sort(function(a,b) { return a.team_name.localeCompare(b.team_name); });
  teams.forEach(function(t) {
    d3.select("#teamSelect").append("option").attr("value", t.team_id).text(t.team_name);
  });
  seasons.forEach(function(s){
    d3.select("#yearSelect").append("option").attr("value", s).text(s);
  });

  moveLine();
  update();
}).catch(function(err) {
  d3.select("#court").insert("p", "svg").attr("class","red")
    .text("Could not load the data. Run python -m http.server in this folder and open localhost:8000");
});

d3.select("#teamSelect").on("change", update);
d3.select("#yearSelect").on("change", update);
d3.select("#slider").on("input", function() {
  setRadius(+this.value);
});
d3.select("#resetBtn").on("click", function() {
  setRadius(285);
});
