# Final Project - CS4804

[Github Pages Link](https://grey-crane.github.io/final/)

### Viewing the Site
Run python3 dev_server.py, and go to [localhost:8000/](http://localhost:8000/)

### Chart format and setup
    export default function someChart(elemId, data, { width, height, options, labels }) { ... }
Chart should go in site/charts/ with the above format. See site/charts/exampleBar.js for an example

- elemId: the id of the <div> the chart will be in
- data: from the data file, in the exact format in the drive (as a JS Object)
  - the reason the overview charts is called 'tree' because it gets converted a bit more before being passed to the function (see 'transform' below)
- width/height: the width and height of the chart, height is set to 600px by default right now
- labels: label info with the exact format in the labels.json file in the drive ( as JS Object)
- options: anything else you want passed in to the chart that you might want to be easy to change
  - for example, the order of the rows in the overview chart is set in the options since it made testing it easier

Once the chart exists, add it to site/charts/index.js to the exported charts file. This is just to have one place to lookup everything

To get a link to the chart, add it to the 'panels' object in site/app.js, with the options below. OPTIONAL values can be left out if not relevant
- title: the heading of the chart
- link: what the link should be named
- url: the link to the data, starting from the site folder (i.e. the overview chart loads data/demographics.json)
- labels: same as 'url' but for the labels file
- (OPTIONAL) options: same as the chart's 'options'. It gets directly passed into the chart without any changes
  - it's also entirely optional
- (OPTIONAL) transform: lets you convert the data bit more after it's filtered but before it's passed to the chart function
  - the transform function (see filter.js partitionTree) should have the shape below, if you want to use it

          transformFunc(data, labels, options)
  - For example, I was testing letting the user change the order of the rows in the overview chart. the transform function I was using let me change the shape of the data so the rows would show up in order the user chose. I dropped it but another chart could have something like that
