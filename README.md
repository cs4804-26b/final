# Final Project - CS4804
### **Team**: Param Amre, Victoria Pan, Alexa Saur, Garrett Campbell

[Github Pages Link](https://grey-crane.github.io/final/)

[Overview Video](https://www.youtube.com/watch?v=cbUw6etij0k)

### Submission Directory

The code and data for the site deployed to Github pages is at [site/](site/), and includes the chart code at [site/charts/](site/charts/), and the processed data at [site/data](site/data).

The unprocssed data, including both the raw data and the data generated while cleaning and processing, is contained in [raw-data/](raw-data/). Please see the README in that folder for more information, including on what data is compressed or stored in Google Drive.

Our process book is in this repo at [process-book.pdf](FILL IN WHEN COMPLETE)

### Code References
Most of the our site is a Single Page Application (SPA) created using the [Mithril](https://mithril.js.org/) framework. We chose this framework due to both time constraints and because it didn't require any additional installs of something like Node.js, and could be used as a ES module from a link, similar to d3. Our group had a varying levels of experience with Javascript and web development in general, so our goal was to make setting up a development environment as easy as possible for everyone.

Mithril js handles the reactivity and routing within the SPA, using the route changes as rendering triggers.

All charts are rendered with [d3](d3js.org). (OPTIONAL, FILL IN IF NEEDED) The following code examples were used as references:

### LLM Usage
LLMs were used to speed up the process of cleaning and splitting the data using Python scripts. This kept our data processing reproducable without requring us to manually look through very large amounts of data with unknown shapes. Please see [scripts/](scripts/) for the various scripts that were generated and used by to process the data.

 They were also used to help brainstorm the site's structure, and providing code debugging and documentation lookup assistance.
