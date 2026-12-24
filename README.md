# Math in Motion — Mathematical Intelligence Studio

*See the invisible. Understand the abstract.*

An interactive studio for building mathematical intuition, focused on the mathematics behind machine learning (preparation for a course like UBC CPSC 340). Every number on screen is computed live in your browser from the stated equations. Nothing is pre-rendered or made up.

- **No backend, no accounts, no API keys, no paid services, no external AI.** Saving uses `localStorage`; export and import use JSON files.
- **Three themes:** Forest Laboratory (default), Ivory Gallery and Deep Universe.
- **Two languages:** English and Simplified Chinese. The interface is fully bilingual. Most deep learning content is bilingual too; see *Limitations*.

## Philosophy

1. **Honest mathematics.**
   - Every readout comes from the actual computation.
   - Theorems are stated together with their conditions. For example, the gradient descent condition η < 2/λ_max is only claimed for positive-definite quadratics.
   - λ is described as a penalty weight, not a constraint radius.
   - Bias and variance are estimated from repeated datasets, never from a single fit.
2. **Five learning layers per experiment:**
   - L1 Intuition
   - L2 Mechanism
   - L3 Mathematics
   - L4 Implementation: illustrative NumPy code, mapped line by line to the math.
   - L5 Experiment: predict, what-if, failure, conditions and falsification questions.
3. **Research discipline.** Research experiments sort every result into one of five categories:
   - *observation*
   - *mathematical guarantee*
   - *empirical finding*
   - *hypothesis*
   - *possible explanation*
4. **No fake controls.** Every listed module is implemented. If a module is ever added before it works, it is labelled **planned** with its intended scope and never presented as working.

## What is implemented

| Studio | Route | Modules |
| --- | --- | --- |
| Machine Learning Lab | `/machine-learning` | Gradient Descent landscape (5 objectives, momentum, stability analysis, 3D surface), Matrix Transformation & SVD, PCA Dimension Studio, Regression (OLS/QR, polynomial degree, GD fit, Monte-Carlo bias–variance), Regularization & Constraint Lab (ridge/lasso paths, KKT check), Classification World (k-NN, logistic regression, decision trees, Gaussian naive Bayes, linear SVM with polynomial/RBF feature maps, train/test split), Clustering Garden (k-means step by step, k-means++ vs random restarts, hierarchical dendrograms with Rand index), Neural Network Studio (MLP trained by backprop, forward/backward diagram, per-layer gradient norms, hidden-unit maps), Generalization Lab (k-fold CV, leakage demo on pure noise, covariate shift), High-Dimensional World (distance concentration, ball/cube volume, k-NN with noise dimensions and scaling) |
| CPSC 340 path | `/machine-learning/path` | 6 stages, 29 concepts. Each concept covers why it matters, misconceptions, failure modes and a transfer question, and links to its experiment |
| Foundations | `/foundations` | **Linear algebra:** Dot Product and Projection Laboratory (the two reference modules of the learning workspace, see below), basis/span/linear independence (draggable basis, coordinates c = B⁻¹v), matrices as maps (determinant as area, rank, real/complex eigenvalues, composition). **Calculus:** Taylor approximation, gradient/Jacobian/Hessian & chain rule (critical-point classification, local quadratic model, Jacobian area factor). **Probability & statistics:** Central Limit Theorem, 8 distributions with exact pmf/pdf vs seeded samples, covariance ellipses, conditional probability & Bayes (1000-person diagnostic test, Beta–Bernoulli posterior updating), maximum likelihood (Bernoulli & Gaussian log-likelihoods). **Optimization:** objectives, GD vs SGD vs momentum vs Newton, projected GD under ball/box constraints, cost measured in examples touched. **Information & cryptography:** entropy, Huffman coding, cross-entropy & KL divergence, mutual information; Caesar and Vigenère with frequency/χ² attacks and index of coincidence; toy RSA (key generation, modular exponentiation, factoring small n). **Quantum:** 1–2 qubit state-vector simulator with gates, Bloch spheres, measurement shots, CNOT, Bell states and concurrence |
| Equation Studio | `/equations` | Explicit, parametric and polar plotting with auto-detected sliders and a safe expression evaluator |
| Art Gallery | `/art` | Fourier epicycles (draw your own shape), Lissajous curves with optional sonification, Lorenz attractor (RK4, sensitivity to initial conditions), flow field, Chaos Garden (Hamiltonian double pendulum with symplectic vs RK4 energy error, logistic-map bifurcations, cobweb and Lyapunov exponent), Infinite Worlds (Mandelbrot/Julia click-to-zoom, fractal trees), Emergence Lab (Game of Life with rule variants and period detection, boids with polarisation, Gray–Scott reaction–diffusion), Probability Universe (random walks and the √t law, Brownian motion with mean-squared displacement, Markov chains converging to their stationary distribution in total variation) |
| Research Playground | `/research` | Optimization Race (GD vs momentum on paired random starts), Regularization Battle (OLS / ridge / lasso on identical splits, λ sensitivity). Both export results as CSV and JSON |
| Composer | `/composer` | Up to 4 layers of parametric curves or a Lorenz trajectory; per-layer appear/disappear times, animation speed, x/y offset and a seeded deterministic perturbation; timeline of keyframe segments (own window, easing, chained segments per target); preset scenes including *Order and Chaos*; scrub/loop; optional Web Audio sonification (one voice per layer, pen height → pitch, position → pan); PNG/WebM export; save to Library |
| Counterexample Laboratory | `/counterexamples` | 9 plausible but false claims to break by moving parameters, with the missing assumption, the corrected statement and a “Break the Theorem” mode |
| Research Mode | `/research/representations` | Optional and off by default. Shows Dot Product and Projection in four presentations (static, visual only, linked, linked with reasoning). Records stay in the browser and are exported by hand as CSV or JSON |
| Knowledge Map | `/knowledge-map` | 91 concepts in 8 domains and 128 typed relations (prerequisite, builds-on, applies, generalizes, special case, equivalent under conditions, related) with a “How did we get here?” route tracer, laid out with d3-force. Search, filters, implemented/planned status, progress marks, `?focus=<id>` |
| Library | `/library` | Saved experiments (exact parameters, reopen with `?load=`), notes, hypotheses, versioned JSON export and import |

### The learning workspace

Dot Product and Projection share one state, the vectors **a** and **b**. Six modes (Visual, Formula, Derivation, Numerical, Challenge, Connections) present that state without resetting it.

- **Linked symbols.** Hovering or selecting a symbol highlights its object on the canvas, and the other way round. Every symbol is also a real button, for keyboard and screen-reader use.
- **Live calculations.** General formula, substitution, intermediate values, result and meaning are generated from the current vectors. `=` marks exact decimals and `≈` rounded ones.
- **Derivations.** Every step names its rule and explains why it is valid. Projection is derived through geometry, optimization and matrices, then extended to subspaces.
- **Prediction first.** Challenges hide the result until an answer is committed. Written explanations are self-assessed, never graded by software.
- **Edge cases are explained.** A zero vector gives an undefined angle, and dependent columns switch the subspace formula to the pseudoinverse.

*Basis, Span & Linear Independence* and *Matrices as Maps* use the same formulas, calculations and stepper below their original canvas. The other lessons keep their earlier format, with a scratchpad added.

Every experiment supports play/pause, step forward/back (where meaningful), speed, reset, a reproducible seed, PNG export, JSON state export, WebM recording (where `MediaRecorder` exists), fullscreen and saving to the Library.

## Architecture

```
src/
  app/                    Next.js App Router routes (static, prerendered)
  components/
    experiments/          one client component per experiment (+ registry with ssr:false dynamic imports)
    reasoning/            learning workspace: linked formulas, vector canvas, derivation stepper, challenges, scratchpad
    studio/               Workspace layout, ExperimentControls, Research helpers, StudioIndex
    learning/             five-layer learning engine, KaTeX renderer
    visualizations/       canvas hooks (high-DPI, fixed-rate playback clock), LineChart, Three.js surface
    controls/, layout/
  data/
    experiment-registry/  single source of truth for modules (available vs planned)
    knowledge-graph/      concepts, typed edges, implementation status
    learning-path/        CPSC 340 preparation path
    learning/             L1–L5 content per experiment
    reasoning/            symbols, formulas, derivations, rules, challenges and counterexamples
  lib/                    pure, tested TypeScript (no React)
    reasoning/            vector-pair and subspace analysis, exact/rounded formatting, scenes, hit testing, concept routes
    linear-algebra/       matrix ops, Householder QR, Jacobi SVD & symmetric eigensolver, lstsq / pseudo-inverse, 2×2 maps & eigen
    math/                 numerics, multivariable fields (gradient, Hessian, Jacobian, chain rule)
    optimization/         objectives, GD / heavy-ball momentum, quadratic stability analysis, SGD / Newton / projected GD
    statistics/, ml/      distributions, Bayes & MLE, descriptive stats, PCA, polynomial regression, bias–variance, ridge, lasso (coordinate descent)
    expressions/          safe expression compiler (math.js parser + AST whitelist, never eval / Function)
    simulations/          RK4 Lorenz, DFT / Fourier series, chaos, fractals, emergence, random walks & Markov chains
    info/                 entropy, Huffman, KL, mutual information; classical ciphers and toy RSA (BigInt)
    quantum/              complex state vectors, gates, Bloch vectors, measurement, concurrence
    research/             optimization race, regularization battle
    composer/             generators (incl. Lorenz), keyframes, layer timing, seeded perturbation, sonification
    storage/              versioned library schema + migrations, CSV/JSON/PNG/WebM export
  stores/                 zustand (settings, library, concept progress), persisted to localStorage
  i18n/                   tiny bilingual helper
```

**Adding a module:**
1. Add an entry to `src/data/experiment-registry`.
2. Write a component in `src/components/experiments/`.
3. Register the component in `registry.tsx`.

The studio index pages and the knowledge map pick the new module up automatically.

**Rendering:**
- Canvas 2D is used for experiments. Three.js is used only for the 3D loss surface.
- The simulation advances on a fixed-rate clock, separate from the requestAnimationFrame render loop.
- Animation pauses when the tab is hidden, and `prefers-reduced-motion` is respected.

## Setup

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # 332 mathematical, integrity and interaction tests (Vitest)
npm run lint
npm run typecheck
npm run build && npm start
```

No environment variables or credentials are needed.

## Deployment

The app is fully static (every route is prerendered).

- **Vercel:** import the repository; the defaults work (framework: Next.js, build command `next build`).
- Any Node host can run it with `npm run build && npm start`.

## Mathematical assumptions and conventions

- **Gradient descent:**
  - The stability bound 0 < η < 2/λ_max holds for positive-definite quadratics only.
  - For heavy-ball momentum with 0 ≤ β < 1, the condition shown is 0 < η < 2(1+β)/λ_max, again for quadratics only.
  - On Rosenbrock, saddle and multimodal surfaces, no rate is claimed.
- **Regularization:**
  - Ridge minimises ½‖y − b − Xw‖² + (λ/2)‖w‖².
  - Lasso minimises ½‖y − b − Xw‖² + λ‖w‖₁.
  - The intercept is never penalised.
  - Lasso optimality is checked with the KKT conditions.
- **Regression:**
  - Inputs are scaled to [−1, 1] before polynomial features are built.
  - Fitting uses QR. Rank-deficient systems fall back to the minimum-norm SVD solution.
- **Bias–variance:** estimated by Monte Carlo over many datasets drawn from a known true function.
- **SVD and eigendecomposition:** Jacobi methods. They are exact enough for the small matrices used here, but not intended for large-scale use.
- **Bayes & MLE:** the coin model uses a conjugate Beta prior, so the posterior is exact (Beta(a + k, b + n − k)); credible intervals are computed numerically from that density.
- **Optimizers:** SGD is compared with GD by examples touched, not only by steps. Newton's method uses the exact Hessian of the shown objective with optional damping; no convergence rate is claimed outside the stated conditions.
- **Cryptography:** RSA here uses tiny primes so that every step is visible. It is **not secure** and has no padding; never use it for real data.
- **Quantum canvas:** an ideal noiseless state-vector simulation of at most 2 qubits. Measurement shots are seeded samples from |amplitude|²; it is not a model of real hardware.
- **Composer perturbation:** a seeded sum of sinusoids. The same seed always replays the same picture; it is decoration, not a statistical noise model.
- **Random numbers:** the seeded generator is mulberry32 with Box–Muller. Results are reproducible per seed.

## Known limitations

- Only Dot Product and Projection use the full learning workspace. Basis and Eigenvectors have linked formulas, calculations and derivations, but no challenges or modes. Other lessons are unchanged apart from the scratchpad.
- Knowledge-map concepts marked as definitions (for example Gram–Schmidt, QR and the spectral decomposition) have no lesson of their own.
- “Reconstruct from memory” compares how a formula is written, not whether two formulas are mathematically equal.
- Research Mode is a presentation tool, not a validated instrument. Do not use it to study other people without ethics approval and consent.
- The deeper L2–L5 learning content is not fully translated into Chinese everywhere. English is shown as the fallback.
- The CPSC 340 path draws on the public UBC course pages (Schmidt's *Lectures on ML* and the 2018 offering). It is preparation material and **does not claim to match any particular term's syllabus**.
- Numerical routines are written for clarity and small problem sizes, not for performance on large data.
- WebM recording depends on browser support for `MediaRecorder` and `canvas.captureStream`. The button is hidden where they are unsupported.
- Saved items live in one browser's `localStorage`. Use Library → Export JSON to back up or move them.

## Possible extensions

Everything listed in the app is implemented. Ideas for later, not started: Gaussian mixture models (EM), convolutional networks, recommender systems, and a richer composer audio engine (envelopes and scales).
