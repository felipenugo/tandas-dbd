# Tandas DBD

Tandas DBD is a browser-based study tool for [Database Design (DBD)](https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD)
at the Barcelona School of Informatics (FIB), Universitat Politècnica de
Catalunya (UPC).

A *tanda* is a short round of questions. You can start with five questions,
build a round around specific topics or take a mock exam and review your
answers at the end.

[Open Tandas DBD](https://felipenugo.github.io/tandas-dbd/)

## Getting started

1. Open [Tandas DBD](https://felipenugo.github.io/tandas-dbd/) in a modern
   browser. All 271 questions are available immediately.
2. Select **Empezar 5 preguntas** for a quick round or **Personalizar tanda**
   to choose the topics and number of questions.
3. Use **Repaso** to revisit mistakes, unanswered questions and bookmarks.
4. Open **Progreso** to check your coverage, accuracy and recent mock exams.

For example, select sections 6.4 and 6.5 and choose **Todas** to practise
all 11 questions from those sections in a single round.

## Practice modes

- **Daily practice** prioritizes new questions and scheduled reviews. The
  daily goal counts 30 distinct questions from the active scope (chapters
  6–12 by default, or **Parcial 2** / **Personalizado** from settings).
- **Custom rounds** combine whole chapters and individual sections. Choose
  5, 10, 20, a custom number or every question in the selection.
- **Mock exams** draw 10, 15, 20 or 30 questions from the active scope.
  You can change answers before submitting. The practice score is the
  proportion of correct answers scaled to 10.

## Project structure

```text
.
|-- index.html
|-- src/
|   |-- main.js
|   |-- app.js
|   `-- style.css
|-- data/
|   `-- questions.json
|-- assets/
|   |-- favicon.svg
|   |-- manrope.woff2
|   `-- OFL.txt
|-- tests/
|   `-- bank.test.mjs
`-- README.md
```

[`src/main.js`](src/main.js) loads [the question bank](data/questions.json)
once per page load. Each record contains the question ID, chapter, section,
options, zero-based correct option index, explanation and source references.
[`src/app.js`](src/app.js) indexes the records in memory and handles practice,
review scheduling and progress. Answering a question requires no network
request.

## Running locally

GitHub Pages serves the files directly from the root of `main`. There is
no build step. To run the same site locally, start a static HTTP server
from the repository root. For example, with Python 3, run

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open [localhost:8000](http://localhost:8000/). Opening the repository's
`index.html` directly from disk can block module and JSON loading.

## Tests

With Node.js 22 or later, run

```bash
node --test tests/bank.test.mjs
```

The tests check question IDs, chapter boundaries, option indexes, explanations
and references. No package installation is required.

## Limitations

- The current edition supports 271 questions, numbered 251–521.
- Browser storage is specific to the site, device and browser profile.
  To transfer attempts and bookmarks, use **Exportar** and **Importar**
  under **Progreso**.
- Paused rounds and the last answer review stay in the original browser.
  Clearing site data removes locally saved progress.
- Explanations were generated with AI and may contain errors. Check the
  course materials if an explanation conflicts with the official answer key.

## Development

[Felipe Núñez Gómez](https://github.com/felipenugo) defined the study
workflow, guided the interface design and reviewed the application through
successive iterations. OpenAI Codex wrote the application code.

This is an independent student project. It is not affiliated with or
endorsed by FIB or UPC.

## Course materials

The bank uses questions 251–521 and the answer key from the
DBD course question booklet dated 11 July 2026. The explanations draw on
lecture slides for chapters 6–12 by Alberto Abelló Gamazo.

## Credits

Thanks to [Hugo Nienhausen](https://github.com/HugoNienhausen/Aprueba-DBD)
and [Joel Novio](https://github.com/joelng25/Aprueba-DBD) for their work on
[ApruebaDBD](https://aprueba-dbd-nine.vercel.app/), which inspired Tandas DBD.

Manrope is distributed under the [SIL Open Font License](assets/OFL.txt).
