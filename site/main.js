import * as d3 from 'd3'
import { createApp, ref } from 'vue'

createApp({
  setup() {
    console.log("d3 version -", d3.version)
    const message = ref('Hello from Github Pages!')
    return {
      message
    }
  }
}).mount('#app')
