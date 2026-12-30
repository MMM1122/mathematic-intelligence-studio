# Continuing the CPSC 340 refinement

Work started at `70823e7` on the local branch `codex/refine-cpsc340`. Check the working tree and the active production deployment before releasing changes. The current release uses Vercel directly from the development branch. GitHub `main` may therefore lag the [live site](https://math-in-motion-xi.vercel.app/). A deployment from an older revision of `main` could replace these features. Read `AGENTS.md` and check the installed Next.js guides before editing. The project uses Next App Router with prerendered pages, React client components and local computation. Keep the existing package lock.

## Production release on 2026-12-30

- Source commit `47b3543c1d34c05dabb694d31bbb4722840dd052` on the local branch `codex/refine-cpsc340`. GitHub `main` remained at `70823e7`. Preserve this branch when reconciling the repository with production.
- Vercel project `yvette5/math-in-motion`. A clean Git archive was built as a staged production deployment and promoted to [math-in-motion-xi.vercel.app](https://math-in-motion-xi.vercel.app/). [Release details](https://vercel.com/yvette5/math-in-motion/4QLJhD9hFD5AwGTEKCzxoFtWccRj). The previous production deployment was `dpl_BFC3FoYcYZ6FTSUGNR9QeMXVYCFh`.
- The public domain was checked in a clean Chrome session after promotion. All six Foundations links loaded with reconstruction tabs, and all 61 topic badges displayed LIVE. The lecture list contained 33 entries. Tree entropy, the kernel grid, all 12 NumPy downloads, the manifold worker and a Chinese mobile PCA reconstruction flow passed without browser errors.

## Where to start

1. Open `/machine-learning/path`. The default view retains the six stages and 29 concepts. `?view=lecture&lecture=22` and `?view=practice&set=A5` select one lecture or one training group. Remove the second parameter to see the whole index.
2. Start from a global question, inspect the local calculation, follow the derivation, change one variable, reconstruct a step, then change an assumption. Exploration is always available. L6 only hides results after an explicit click. L7 asks for a prediction, then offers evidence and self-assessment.
3. Follow the [2020 schedule](https://www.cs.ubc.ca/~fwood/CS340/) by its left-hand numbers. The [public assignment index](https://www.cs.ubc.ca/~fwood/CS340/homework/) is a skills reference. The sets, examples and groupings here are independent study material. Keep the [Schmidt resources](https://www.cs.ubc.ca/~schmidtm/Courses/LecturesOnML/) and [earlier offering](https://ubc-cs.github.io/cpsc340/) linked. Terms vary.

## Routing and data

- `src/data/cpsc340/curriculum.ts` holds the lightweight schedule, mode labels, link helpers and stable concept references. `src/data/learning-path` remains the concept path. Course coverage, graph status and personal understanding are separate. `src/data/knowledge-graph` stores edges from prerequisite to dependent concept.
- `src/data/experiment-registry` provides metadata and `availableIds` for the static routes and sitemap. `src/components/experiments/registry.tsx` lazy-loads components and mode variants. Add new modules in both registries. A mapped page needs a real component and a browser check.
- `src/components/studio/query.ts` uses a server-safe empty search snapshot, client history events and browser back/forward. Valid `?load=<id>` records take priority over mode presets. Both path views and learning tabs use URL parameters. Use `layer=math`, `layer=code`, `layer=reconstruct` or `layer=transfer`. `part=2` selects a second reconstruction step. Unknown modes fall back to the base experiment.
- `Workspace` keeps the canvas, controls and trace mounted during focused reconstruction. The playback loop suspends stepping while the document is hidden or practice is focused. `course/Lab.tsx` shares parameter validation, plots, grids, tables, reset and save wiring. Most new diagrams use SVG and HTML. PNG and WebM remain available on compatible canvas studios.
- `src/data/cpsc340/practice.ts` configures 37 targets with 44 reconstruction steps per variant, including six mathematical prerequisites. Logistic and Trace share the same record. A lecture can link to a related exercise from another lecture. The gaps filter identifies secondary destinations without their own check. The original five tabs remain available.
- `src/stores/practice.ts` uses `mim.practice.v1` and an ID built from target, version, variant and step. L7 uses step −1. Preserve the keys or version changed prompts. The first result, attempt count, hint use, reveal, verification, independent completion, self-check and review flag are tracked separately. An incorrect answer adds a review flag. The first pass after hints remains assisted. The other variant has a separate history.
- Numeric checks validate finite entries and shape, then compare with tolerance `1e-5 + 1e-4 × |expected|`. Free responses live in component state. Learners can save notes explicitly in the scratchpad. Review and clear actions leave `mim.progress.v1` and `mim.library.v1` alone. Practice data is excluded from the URL, research records and analytics. The existing Vercel Analytics component loads only on Vercel.

## Lecture destinations

Use `/machine-learning/<id>` unless the table gives a full path. The query string selects the mode within that page. `/counterexamples` links to the four-point PCA preset. `/foundations` links to the logistic trace for matrix calculus.

| Lecture | Topic | Set | Destinations |
| --- | --- | --- | --- |
| 2 | Exploring data | A1 | `data-exploration` |
| 3 | Decision trees | A1 | `classification?mode=tree` |
| 4 | Learning fundamentals | A1 | `generalization`, `regression` |
| 5 | Probabilistic classifiers | A2 | `classification?mode=bernoulli`, `classification?mode=nb` |
| 6 | Non-parametric models | A2 | `classification?mode=knn`, `high-dimensional` |
| 7 | Ensembles | A2 | `ensembles` |
| 8 | Clustering | A2 | `clustering?mode=kmeans` |
| 9 | More clustering | A2 | `clustering?mode=dbscan`, `clustering?mode=hierarchical` |
| 10 | Outlier detection | A2 | `outlier-detection` |
| 11 | Least squares | A3 | `regression`, `/foundations/vectors-projection` |
| 12 | Nonlinear regression | A3 | `regression` |
| 13 | Gradient descent | A3 | `gradient-descent`, `classification?mode=trace` |
| 14 | Robust regression | A3 | `regression?mode=robust` |
| 15 | Feature selection | A4 | `feature-selection`, `generalization` |
| 16 | Regularization | A4 | `regularization` |
| 17 | More regularization | A4 | `regularization`, `kernels` |
| 18 | Linear classifiers | A4 | `classification?mode=trace`, `classification?mode=perceptron`, `classification?mode=logistic` |
| 19 | More linear classifiers | A4 | `classification?mode=svm`, `multiclass` |
| 20 | Feature engineering | A4 | `data-exploration?mode=features` |
| 21 | Convolutions | A6 | `convolutions` |
| 22 | Kernel trick | A5 | `kernels` |
| 23 | Stochastic gradient | A6 | `/foundations/optimizers`, `neural-networks?mode=training` |
| 24 | Boosting | A2 | `ensembles?mode=boosting` |
| 25 | MLE and MAP | A5 | `/foundations/bayes-mle?mode=map`, `/foundations/bayes-mle`, `regularization` |
| 26 | Principal components | A5 | `pca?mode=quiet`, `pca` |
| 27 | More PCA | A5 | `pca?mode=svd`, `matrix-svd` |
| 28 | Sparse factorization | A5 | `factorization` |
| 29 | Recommender systems | A5 | `factorization?mode=recommendations` |
| 30 | Multidimensional scaling | A6 | `manifold-learning` |
| 31 | Deep learning | A6 | `neural-networks` |
| 32 | Training networks | A6 | `neural-networks?mode=training` |
| 33 | Convolutional networks | A6 | `convolutions?mode=cnn` |
| 34 | Automatic differentiation | A6 | `autodiff` |

## Implementation notes and phase checks

**A · Path, reconstruction and transfer.** Reused classification, PCA, counterexamples, the scratchpad and knowledge map. The mean logistic and hinge losses leave the intercept unpenalized. `src/lib/ml/trace.ts` computes row contributions, Hessian diagonal and the central difference for a selected coefficient. The two-row fixture yields loss log 2, gradient [0, −0.5] and next weights [0, 0.1]. In the quiet direction PCA fits without labels. At default settings the first axis keeps 100/101 of variance and the best deterministic lookup on that finite population is 50%. Scores within 1e−10 are treated as coincident. Noise may separate all four. This accuracy describes those four masses only. The initial four numerical and mapping checks passed, followed by desktop and mobile walkthroughs.

**B · Supervised learning.** Extended the existing tree splitter for per-node feature sampling and added k-NN distances and tie handling. Added ensembles, multiclass classification, kernels, feature selection and data exploration. Existing routes host robust regression, the perceptron, Bernoulli NB and MAP. `npm test -- supervised cpsc340 classification` passed 19 tests during this phase. The classification sandbox retains its exploratory 70/30 split. The kernel classifier uses 20 training, 14 validation and 30 test samples, with 160 full-batch steps and a 3 × 3 RBF grid. Only validation drives the suggested choice. Test evaluation needs explicit confirmation. The degree-two identity uses the √2 cross-term. IRLS uses 50 passes for smooth absolute and Huber losses. Ensemble size is capped at 24. Exhaustive subset comparison is limited to six columns. Only the deliberately labelled leakage comparison selects outside a CV fold.

**C · Representation.** Added outlier detection, factorization and manifold learning, plus DBSCAN, centred SVD, robust low rank and editable masked ratings. `npm test -- representation cpsc340` passed eight tests at the phase checkpoint. DBSCAN counts self. Zero scale makes the corresponding anomaly score undefined. The constrained factor routines run 180 alternating updates and may reach local solutions. The robust fit retains ordinary centring. A missing rating differs from a rating of zero. Cold-start holdouts are counted and excluded. A later regression test ensures manual mask edits preserve every other role. Metric MDS, Isomap, PCA and exact t-SNE share 36 points in a cancellable worker. Disconnected graphs produce a warning. Compare neighbourhood overlap across methods. Stress and KL have different objectives.

**D · Networks and derivatives.** Added the training comparison in Neural Network Studio, sliding windows, tiny CNN and automatic differentiation. `npm test -- deep` passed five phase tests. The GD and mini-batch runs share initialization and data, use 48 training and 24 validation examples, and optionally restore the best weights after four unimproved epochs. The CNN uses one shared filter, local line patterns and a Softmax head with up to 180 updates. The fixed autodiff graph accumulates both paths through u. At x=2, y=3 it yields f=42 and derivatives 39 and 26.

## Foundations follow-up

`/foundations` and `/knowledge-map?focus=<concept>` now use the same mode-aware resolver. The registry still determines the LIVE badge. At this checkpoint all 61 entries on Foundations and all 99 graph nodes have a teaching destination. Keep the definition fallback for future nodes. Do not infer learner progress or standalone exercise availability from that badge.

| Concept | Destination | Check |
| --- | --- | --- |
| `span` | `/foundations/basis-change` | Change the two vectors to span a plane, a line or just the origin. Compare the target distance. |
| `gram-schmidt` | `/foundations/basis-change?mode=gram-schmidt` | Inspect the projection and residual. Parallel columns stop normalization. |
| `qr` | `/foundations/basis-change?mode=qr` | Compare Rx, QRx and Ax. A rank-deficient input uses Householder QR. |
| `diagonalization` | `/foundations/eigen-determinant?mode=diagonalization` | Compare an oblique eigenbasis with a shear and a rotation over the reals. |
| `spectral-decomposition` | `/foundations/eigen-determinant?mode=spectral-decomposition` | Change a symmetric entry, check both eigenvector contributions and the reconstruction residual. |
| `centered-data` | `/machine-learning/pca?mode=centered-data` | Starts at step 2 unless restoring a saved experiment. Compare x₁, μ, x₁−μ and the centred column means. |

The four new modes share `src/components/experiments/foundations/FactorSteps.tsx` and `src/data/learning/factorSteps.ts`. The numerical trace in `src/lib/linear-algebra/factorSteps.ts` reuses the existing Householder, symmetric Jacobi and 2 × 2 eigensolvers. Gram–Schmidt stops when a length is at most 1e−10 times the larger input column norm. This is a numerical threshold. Factor signs and bases of tied eigenspaces can vary. Compare products, projected components and residuals. The diagram fits each step independently, so compare numeric lengths across steps. The inputs are bounded to [−8, 8] and the examples concern real 2 × 2 maps.

The six prerequisite checks are grouped with the related A3 and A5 practice sets, separate from historical lecture claims. To retest the extension use `npm test -- factorSteps cpsc340 practice registry`, then follow the six links above in the production build. Save a changed matrix at step 3 and reopen it from the Library.

**Follow-up verification.** The typecheck, lint, production build (61 static pages), 362 tests in 31 files and both optional NumPy checks passed. Local Chrome found 61 LIVE entries and no Definition labels on Foundations. For all six topics it verified graph links, opened the Foundations links, checked L3 rendering, submitted the first numeric variant, inspected L7 evidence and switched to a 390 px Chinese viewport. For all four decomposition modes it also checked keyboard steps and saved state after reopening from the Library. No page errors, failing HTTP responses or full-page horizontal overflow were observed in these flows. See the [spectral view](screenshots/foundations-spectral.png), [projection step](screenshots/foundations-gram.png) and [mobile view](screenshots/foundations-gram-mobile.png).

## Offline practice

Python 3 with NumPy is optional. Download a starter from the practice view or use `public/practice` directly. Keep answers outside the site. The starter intentionally reports the first TODO until the learner implements it. Its public checks include boundary cases. The separate reference runs the same checks.

```bash
cd public/practice
python3 A1.py
python3 A1-reference.py
```

| Set | Local exercise |
| --- | --- |
| A1 | Entropy, gain and a stump with constant-feature handling |
| A2 | Smoothed Bernoulli word presence and posterior normalization |
| A3 | Polynomial basis and smooth residual gradient with central differences |
| A4 | Stable mean Softmax loss and weight and bias gradients |
| A5 | Rectangular RBF cross-kernels and validation search using kernel ridge. The interactive classifier uses kernel logistic loss. |
| A6 | Raw MDS stress and a mini-batch step on half squared error |

The parity test uses explicit numeric fixtures shared across TypeScript and Python. Random generators need not match. Downloads never grant credit.

## Verification and recovery

The baseline used `npm ci`. The system Node 22.21 produced an engine warning for jsdom. Prefer a compatible LTS such as Node 22.22.2 or later. Baseline lint and all 332 tests passed and the build produced 51 static pages. Direct tsc on a clean checkout lacked route globals. The updated typecheck command runs `next typegen` first.

From the repository root, run sequentially to avoid CPU contention.

```bash
npm run typecheck
npm run lint
npm test
MIM_NUMPY=1 npm test -- numpy-parity
npm run build
npm start -- -H 127.0.0.1 -p 3412
```

Before the Foundations follow-up, typecheck, lint and all 357 tests across 30 files passed. Both optional parity-file tests passed with NumPy available to Python. All six starters produced the expected TODO and all six references passed. The production build generated 61 static pages. An earlier run overlapping the build timed out in the existing XOR test. That test passed on rerun without modifying its limit or assertions. The separate optional Python check allows 30 seconds for cold imports. Next ignored a lockfile outside this repository. Vitest warned about a future configuration loader. Neither warning blocked execution.

The local production build was exercised with headless Chrome using Playwright outside the repository. No browser testing dependency was added to the app.

- At 390 px, 41 distinct lecture destinations rendered successfully, with no detected whole-page overflow, console errors, hydration errors or KaTeX errors in the checked views. An unknown experiment returned 404. Dot Product, Projection, Knowledge Map with `focus=decision-trees`, Library and Lorenz also rendered.
- At 390 and 1440 px, open lecture 3, switch Tree from Gini to entropy and go back. Open lecture 18, change a trace row by keyboard and advance a step. Follow Counterexamples to Quiet, enter L6, open and hide a hint, submit 99, retry with 50, then submit an L7 prediction, inspect evidence and self-assess. Follow the A5 review link back to L3 and refresh.
- At 768 px, all 33 distinct lecture practice URLs opened. The checks entered focus, used the hint ladder, exited, submitted an L7 draft, revealed evidence and switched variants. Practice storage excluded the draft. Dismissing clear preserved records and confirming removed them.
- At 1440 px, lecture 22 opened the kernel lab. With the default seed, moving σ to 2 changed validation error from 0 to about 0.2143. The Library reopened σ=2 after a refresh. Separate save/reopen checks covered the selected Gram cell, convolution window, autodiff node, PCA point and logistic trace row. Importing a legacy bare JSON array preserved Tree and entropy even with a conflicting `mode=trace`.
- Spot checks covered the three themes, English and Simplified Chinese, back/forward, keyboard interaction and a draft retained during language switching.

Screenshots from the local build show the [lecture index](screenshots/cpsc340-lectures.png), [logistic trace](screenshots/cpsc340-trace.png), [kernel lab](screenshots/cpsc340-kernel.png) and [mobile quiet direction](screenshots/cpsc340-quiet-mobile.png).

## Limits and next checks

- The lecture map describes the historical schedule. Individual skills vary in depth. Some secondary legacy modes have no distinct L6 or L7. The older lessons retain their existing English fallbacks. Open-ended arguments are self-assessed.
- These are small teaching datasets. Only the manifold comparison has worker cancellation. Other tightly bounded routines complete synchronously and a reset recomputes them. Benchmark slower devices before increasing the limits.
- The browser checks used local Chrome viewport emulation. Real mobile devices, other browser engines, screen readers, hardware performance, and production analytics were outside those local checks.
- To extend coverage, start with `npm test -- cpsc340 practice deep` and the lecture view’s gaps filter. Add a bilingual problem to the appropriate target, check both variants, then follow its link from the production build. Keep production release separate from local development.
