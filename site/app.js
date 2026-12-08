import m from "mithril"
import { Panel } from "./components.js"

// setup
m.route.prefix = "#"

// define all panels here with the same keys
// id is chart id, title is title
// query is a list of filters for the data (might change later)
// options is passed as is to the chart function
const panels = {
  age: {
    title: "Example", chart: "bar",
    url: "data/overview.json", query: undefined, options: { x: "label", y: "value" }
  },
}

const Example = {
  view: () => [
    m("h2", "Example Wrapper Sections"),
    Object.entries(panels).map(([id, panel]) => m(Panel, { id, panel })),
  ],
}
const appContainer = document.createElement("div")
appContainer.id = "app"
document.body.appendChild(appContainer)
m.route(appContainer, "example", { "/example": Example })
