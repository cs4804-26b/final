U.S. COVID-19 SEIRS Contagion Map
=

Project overview
-

This project is an interactive data visualization that explores how COVID-19 can spread across the United States over time. Using a geographic SEIRS (Susceptible, Exposed, Infectious, Recovered, Susceptible) model, the application simulates the spread of infections between states and allows users to explore how different factors can influence an outbreak. Our visualization makes use of an interactive map of the U.S. to display infection patterns across each state. Users are able to move through the simulation over a two-year period, view state-level information, and adjust model parameters to experiment with different scenarios. The goal of this project is to make disease transmission easier to understand and investigate through an interactive geographic visualization.

Project Links
-

Interactive Website: https://covid19seirmodel.vercel.app/

Project Screencast: https://www.youtube.com/watch?v=8cwIrVEf4dE

Process Book: https://docs.google.com/document/d/1UtqZGvoKxSoW_SWoFGC2EL2f2-87VsUegQJmwnLkx5w/edit?usp=sharing 

GitHub Repository: https://github.com/jimMC06/final-Creative-Team-Name

Key Features and How to Use the Visualization
-

The application includes several interactive features:

- Interactive Map: This displays the spread of simulated COVID-19 infections across the U.S. Infection markers change based on the simulation data
- Timeline/Progress Bar: Use the timeline slider to move through individual days of the simulation. The Play button automatically advances the simulation.
- State Information: Hover over a state to view additional information, including its estimated cases and infection rate. You can also click on it to see a dedicated graph for that state below the map
- Simulation Settings: Adjust the simulation settings to explore how different conditions affect disease transmission. Below are the different settings:
  - transmissibility (R₀): Changes the expected number of people infected by one infectious person
  - Incubation: Changes the amount of time between exposure and becoming infectious
  - Infectious Period: Changes how long an individual remains infectious
  - Vaccinated: Adjusts the vaccination coverage used in the simulation
  - Vaccine Starts: Adjusts how long it takes for vaccines to start being administered to people
  - Immunity Lasts: Adjusts how long a person is immune to being infected again after recovering
  - Travel Cuts: Changes the level of transmission between states
- Statistics: View national-level information about the simulation, including estimated cases and infection rates.

Note: The visualization is intended for exploration and educational purposes. The simulation is not designed to predict actual future COVID-19 cases.

Source Code
-

- index.html: Contains the structure of the website and loads the visualization
- style.css: Contains the styling and layout of the application
- main.js: Implements the interactive map, timeline, tooltips, controls, and display of simulation results.
- model/model.js: Contains the SEIRS simulation logic and functions used to load the input data and run the model

Data
-

- data/processed/population.json: Contains the processed population data used by the simulation
- data/processed/cases.json: Contains the processed COVID-19 case data used by the simulation
- data/rawData/states-10m.json: Contains the geographic data used to draw the United States map

The map displays all 50 states and U.S. territories are excluded from the visualization.

External Libraries
-

The project uses the following external libraries:

- D3.js (Version 7): Used to create the interactive map and handle data visualization, user interactions, and visual updates.

- TopoJSON Client (Version 3): Used to process the geographic TopoJSON data and convert it into geographic features for the map.

These libraries provide the visualization and geographic functionality, while the project's map, interface, and simulation code were developed as part of this project.

References
-

d3 and Web Documentation:
- https://d3js.org/
- https://d3js.org/d3-geo/conic#geoAlbersUsa 
- https://d3js.org/d3-scale 
- https://d3js.org/d3-interpolate 
- https://d3js.org/d3-shape/line 
- https://developer.mozilla.org/en-US/docs/Web/SVG/Element/marker 

SEIR Model:
- https://www.science.org/doi/10.1126/science.abb5793
- https://medium.com/pythoneers/mastering-the-seir-model-a-comprehensive-guide-with-python-code-and-real-world-applications-da7584a4fb23 

Parameter Tuning and Geographic Structure:
- https://archive.cdc.gov/www_cdc_gov/coronavirus/2019-ncov/hcp/planning-scenarios.html 
- https://archive.cdc.gov/www_cdc_gov/coronavirus/2019-ncov/cases-updates/burden.html 
- https://www.acpjournals.org/doi/10.7326/M20-0504
- https://www.goodrx.com/conditions/covid-19/how-long-do-covid-19-antibodies-stay-in-your-system?srsltid=AY6E962YrEFX_bLjKeZc92rWa63Xb2-l3g2vFpjEK6ubehmKZGGv0SoI 
