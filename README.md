# The lights are on. Is anyone home?

A crash course in how AI works, and in how we might find out whether it's conscious. It comes with nine side quests, where small machines really learn in your browser.

**[Read it here](https://ogilthorp3.github.io/the-lights-are-on/)**

It's one web page with no build step and nothing to install.

## Run it on your own machine

```bash
cd the-lights-are-on
python3 -m http.server 8090
open http://localhost:8090/
```

## What's in here

| File | What it holds |
| --- | --- |
| `index.html` | The story, the drawings and the styling |
| `research.js` | Every number, finding, theory, experiment and source in the story |
| `quests.js` | The nine side quests and their explanations |
| `tiny.js` | The machines that learn: a small transformer, a clock-sum machine, a lift that learns by trial and error |
| `dinosaurs.js` | 1,287 real dinosaur names, and a machine already raised on them |
| `preview.png` | The picture that shows up when someone shares the link |

## Change something

- **Facts and sources** live in `research.js`. Edit them there and the page follows, including the source list and the charts.
- **A side quest** is one entry in the list in `quests.js`. Each has a goal, an experiment, a plain explanation, the maths, the code and how the big models do it. To link one from the story, wrap a word in `<a class="q" data-q="its-id" href="#quest-its-id">`.
- You can link straight to a quest by adding `#quest-train` (or another quest's id) to the page's address.

When you add a finding, say what was seen and what it doesn't prove, and link the study.

## How it gets online

GitHub Pages serves the `main` branch as it is. Push a change to `main` and the page updates a minute or two later.

## Who wrote it

A person who suspects the answer is yes, working with Claude, an AI made by Anthropic that says it doesn't know. Several of the studies on the page are Anthropic's own.

The dinosaur names come from the free [dinosaurs](https://www.npmjs.com/package/dinosaurs) list (WTFPL licence).
