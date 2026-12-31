# Tandas DBD

Tandas DBD is a browser-based study tool for [Database Design (DBD)](https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD)
at the Barcelona School of Informatics (FIB), Universitat Politècnica de
Catalunya (UPC).

A *tanda* is a short round of questions. You can start with five questions,
build a round around specific topics or take a mock exam and review your
answers at the end.

[Open Tandas DBD](https://tandasdbd.pages.dev/)

## Getting started

1. Open [Tandas DBD](https://tandasdbd.pages.dev/) in a modern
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

## Daily achievement and recovery

Brasa unlocks after 100 distinct questions on the same local calendar day
across all topics. Repeats count once. Blanks count as attempts and mock
exams count on submission. The daily practice counter still follows the
selected syllabus. The celebration opens automatically once per day when
leaving a round or seeing its results. Click the stack to reopen it. The
achievement resets at local midnight without removing history or a paused round.

Cloudflare Pages serves the generated `dist/404.html` for unknown paths.
In-app links use fragments, including `#q=428`. Invalid fragments display
the same recovery view in the web and offline editions. A failed question
download or React render offers a reload without clearing browser storage.

## Tech stack & project structure

Built with **React 19**, **Tailwind CSS v4**, strict **TypeScript**, and **Bun**.

```text
.
|-- .github/workflows/
|   |-- ci.yml
|   `-- deploy.yml
|-- .gitattributes
|-- index.html
|-- package.json
|-- tsconfig.json
|-- bunfig.toml
|-- scripts/
|   |-- build.ts
|   |-- css.ts
|   |-- dev.ts
|   |-- notFound.tsx
|   `-- og-image.html
|-- src/
|   |-- main.tsx
|   |-- App.tsx
|   |-- env.d.ts
|   |-- types.ts
|   |-- styles/
|   |   |-- index.css
|   |   |-- tokens.css
|   |   |-- base.css
|   |   `-- native.css
|   |-- catalog/
|   |   `-- topics.ts
|   |-- hooks/
|   |   `-- useQuizShortcuts.ts
|   |-- i18n/
|   |   |-- I18nProvider.tsx
|   |   |-- bank.ts
|   |   |-- index.ts
|   |   |-- ca.json
|   |   |-- en.json
|   |   `-- es.json
|   |-- state/
|   |   |-- prefs.ts
|   |   |-- progress.ts
|   |   |-- routing.ts
|   |   |-- scope.ts
|   |   `-- storage.ts
|   |-- components/
|   |   |-- BuilderDialog.tsx
|   |   |-- DevTools.tsx
|   |   |-- EasterEggDialog.tsx
|   |   |-- Icons.tsx
|   |   |-- ModalDialog.tsx
|   |   |-- SettingsDialog.tsx
|   |   |-- Shell.tsx
|   |   |-- SolutionBlock.tsx
|   |   |-- StatusPage.tsx
|   |   `-- ui.ts
|   |-- views/
|   |   |-- ExamView.tsx
|   |   |-- HomeView.tsx
|   |   |-- QuizView.tsx
|   |   |-- RecapView.tsx
|   |   |-- ReviewView.tsx
|   |   `-- StatsView.tsx
|   `-- utils/
|       |-- format.ts
|       `-- shareCard.ts
|-- data/
|   |-- questions.json
|   `-- bank/
|       |-- ca.json
|       |-- en.json
|       `-- es.json
|-- assets/
|   |-- favicon.svg
|   |-- manrope.woff2
|   |-- og-image.png
|   `-- OFL.txt
|-- tests/
|   |-- app.test.tsx
|   |-- bank.test.ts
|   |-- core.test.ts
|   `-- i18n.test.ts
`-- README.md
```

[`src/main.tsx`](src/main.tsx) loads [the question bank](data/questions.json)
and the active language pack from `data/bank/` in parallel and mounts
[`src/App.tsx`](src/App.tsx), which supports **ES / CA / EN** switching across
the UI, questions, and explanations while delegating pure domain logic to
`src/catalog/`, `src/state/`, `src/i18n/`, and `src/utils/`. Answering a
question requires no network request.

## Running locally

Requires [Bun](https://bun.com/) 1.5 or later.

```bash
bun install
bun run dev
```

Then open [http://127.0.0.1:8765/](http://127.0.0.1:8765/). The dev server
compiles TypeScript/TSX and Tailwind CSS v4 on the fly with `TANDAS_DEV=1`
(enabling the floating DevTools panel). Set `TANDAS_DEV=0` to preview without
DevTools.

To produce production bundles (with DevTools completely tree-shaken out):

```bash
bun run build             # Cloudflare Pages output in dist/ (relative ./ paths)
bun run build:standalone  # Single-file offline HTML in dist/Tandas_DBD.html
```

## Tests & checks

```bash
bun run check
```

This runs formatting (`bun fmt --check`), type-aware linting (`bun lint`),
strict TypeScript checking (`bun check`), unit/component tests (`bun test` with
`happy-dom` and `@testing-library/react`), and the Cloudflare Pages production
build (including relative-path and zero-DevTools assertions).

GitHub Actions runs `ci.yml` on pushes and pull requests to `main`, and
`deploy.yml` builds and publishes `dist/` to Cloudflare Pages (`tandasdbd.pages.dev`,
when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets are configured)
plus the downloadable standalone HTML artifact whenever `main` is updated.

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
workflow and the interface, and reviewed the application through
successive iterations. The application code was written with LLM coding
agents under his direction.

This is an independent student project. It is not affiliated with or
endorsed by FIB or UPC.

## Course materials

The bank uses questions 251–521 and the answer key from the
DBD course question booklet dated 11 July 2026. The explanations draw on
the DBD lecture slides for chapters 6–12.

## Credits

Thanks to [Hugo Nienhausen](https://github.com/HugoNienhausen/Aprueba-DBD)
and [Joel Novio](https://github.com/joelng25/Aprueba-DBD) for their work on
[ApruebaDBD](https://aprueba-dbd-nine.vercel.app/), which inspired Tandas DBD.

Manrope is distributed under the [SIL Open Font License](assets/OFL.txt).
