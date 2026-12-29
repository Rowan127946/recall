# Recall

A personal study app. It stores facts and tests you on them at growing intervals.
Plain HTML, CSS and JavaScript: no build step, no server, no accounts, no AI calls.
Your facts are stored only on your device, never in this repository.

- `index.html`: the page
- `css/`: looks (`app.css`) and fonts
- `js/`: the code. Each file starts with a comment saying what it does
- `vendor/katex/`: formula rendering
- `tests/`: automated tests. Run them with `npm test`

To run it on a computer: `python3 -m http.server` in this folder, then open http://localhost:8000
