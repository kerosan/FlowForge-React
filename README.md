<div align="center">

# FlowForge React

**Visual Programming Studio that compiles React Flow graphs into clean React + TypeScript / JSX source code with an instant Live Preview.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-34d399?style=for-the-badge&logo=githubpages&logoColor=white)](https://kerosan.github.io/FlowForge-React/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![React Flow](https://img.shields.io/badge/React%20Flow-v12-ff0072?style=for-the-badge)](https://reactflow.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[Open Live Demo](https://kerosan.github.io/FlowForge-React/) · [Features](#-features) · [Block Catalog](#-visual-block-catalog) · [Getting Started](#-getting-started)

</div>

---

## Overview

**FlowForge React** lets you visually design React applications by connecting high-level state/component blocks and low-level React primitives on interactive [`@xyflow/react`](https://reactflow.dev/) canvases. The root component is the main canvas; reusable child components open in their own tabs. As you wire chains, conditional branches, hooks, styles, and JSX trees, the built-in generator compiles the project into idiomatic **TypeScript (`.tsx` / `.ts`)** or **JavaScript (`.jsx` / `.js`)** files and executes them inside a real-time **Live Preview** sandbox.

```mermaid
flowchart LR
  Blocks["Visual Blocks (Store, Hooks, Branch, JSX, Style)"] --> Graph["React Flow Graph (Typed Wires)"]
  Graph --> Generator["AST / Code Generator"]
  Generator --> Code["App.tsx + Child.tsx + component helper files"]
  Generator --> Sucrase["Sucrase Transpiler"]
  Sucrase --> Preview["Interactive Live Preview"]
```

---

## ✨ Features

- **Multi-level Visual Programming** — combine Redux-style `Store / Reducer` + `Action` flows with low-level `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `JSX`, and `Style` blocks.
- **JavaScript Functions & Values** — create typed primitive variables, sync functions with return-value pins, async functions with Promise flow, generators with `yield`, and custom statement blocks that continue execution through Flow.
- **Chains & Branching (`if / else` and Ternary `? :`)** — connect `Event Handler` nodes through `Condition` blocks to branch imperative reducer/setter logic or render conditional JSX UI (`? :` / `&&`).
- **Real-Time Code Generation** — instant multi-file output with toggles for **TypeScript / JavaScript** and **Modular (`store.ts` + `styles.module.css`) / Single File**.
- **Interactive Live Preview** — transpiles your generated React code in the browser via `sucrase` and mounts a live, clickable component inside an isolated error boundary.
- **Reusable Component Canvases** — edit component name, default export, and typed props in the Inspector sidebar when no block is selected; open child components in separate tabs. Multiple instances share one component definition and generate separate importable files.
- **Separate Render and Markup** — each canvas has a permanent, draggable `RENDER` entry for its component return value; build nested tags, attributes, text, and expressions inside a dedicated `Markup Tree` block. An unconnected render entry generates `return null;`.
- **Visual Style Builder** — design styles with flex/grid controls, spacing, radius, and colors, exporting as **Inline `style={{}}`**, **Tailwind utility classes**, or **CSS Modules**.
- **Auto-Layout & Persistence** — one-click left-to-right hierarchical layout via `@dagrejs/dagre`, with spacing and overlap checks plus Dagre edge-crossing reduction; JSON graph export/import and automatic `localStorage` persistence.

---

## 🧩 Visual Block Catalog

| Category | Block | Purpose |
| :--- | :--- | :--- |
| **Store & Reducers** | `Store / Reducer` | Defines typed state schema, `initialState`, and `reducer` switch cases (`useReducer`). |
| | `Action / Dispatch` | Dispatches typed actions with optional payload and auto-registers reducer effects. |
| **React Hooks** | `useState` | Local reactive state + setter, triggerable directly from event/condition chains. |
| | `useEffect` | Side effects with dependency array (auto-merged from connected state wires) and cleanup. |
| | `useMemo / useCallback / useRef` | Memoized values, callbacks, and mutable refs wired to state dependencies. |
| | `Custom Hook` | Defines a reusable `useXxx` hook and optionally calls it from the component. |
| **JavaScript** | `JS Variable / Primitive` | Declares `const`, `let`, or `var` values such as strings, numbers, dates, maps, and sets. |
| | `Sync Function / IIFE` | Creates a regular or arrow function, or an IIFE; its return pin can feed `useState`. |
| | `Async Function` | Creates an `async` function that continues through its flow output after awaiting. |
| | `Generator / yield` | Creates a `function*` or `async function*` with generator iteration. |
| | `Promise / async-await` | Builds Promise chains, `async/await`, or `Promise.all()` blocks. |
| | `JavaScript Code` | Runs multiple statements on Flow input, then continues through Flow output; a component-scope `return` exposes its value on a data output. |
| **Chains & Branching** | `Event Handler` | Receives an event from a JSX Element's right-side event pin and runs its `execute` Flow output; supports `onClick`, `onChange`, `onSubmit`, `onKeyDown`, and optional `e.preventDefault()`. |
| | `Branch (If / Ternary)` | Dual-mode branching: `if / else` for control flow or `? :` / `&&` for JSX rendering. |
| | `Switch / Case` | Routes flow or JSX through matching `case` values and an optional `default`. |
| | `List .map()` | Iterates over arrays/state and renders a keyed JSX template per item, including item-specific actions. |
| **Component, JSX & Styles** | `Component Instance` | A reusable child-component block with named prop inputs plus object `props`, `children`, `key`, and `ref` pins; double-click it to open that component's dedicated canvas. |
| | `Root Component Canvas` | The main canvas represents the root component. Edit its name, props, and export mode in the Inspector sidebar when no block is selected. |
| | `Markup Tree` | Builds nested HTML tags, attributes, text, and JavaScript expressions. Connect JSX children to any nested tag; toggle to a read-only JSX text view. |
| | `RENDER` | Permanent, draggable component return entry. Connect JSX here; without an input the component returns `null`. |
| | `JSX Element` | Builds markup one tag at a time; connect `children` pins to construct a tree. Its event output is at the top of the right-side ports to keep event wires clear of JSX connections. |
| | `Styles Block` | Visual layout/color/border editor generating Inline styles, Tailwind classes, or CSS Modules; toggle to a read-only text view of the generated style output. |

### Typed Wire Signals

| Color | Signal | Meaning |
| :--- | :--- | :--- |
| Indigo | **Data / State** | Passes state, props, store state, or memoized values into hooks, conditions, loops, and JSX. |
| Amber *(animated)* | **Event / Flow** | Connects JSX event outputs to Event Handler inputs, then carries execution through `if/else` branches, actions, and state setters. |
| Emerald | **JSX Tree** | Builds nested JSX elements (ordered top-to-bottom by canvas Y coordinate), conditional UI, and `.map()` output. |
| Rose | **Styles** | Attaches `Style` blocks to `JSX Element` nodes. |

Choose Straight, Bezier, Step, Smooth Step, or Simple Bezier from the connection-style selector in the top toolbar; Step and Smooth Step are grouped as orthogonal styles. Auto Layout is also available in the top toolbar. Dagre reduces edge crossings where possible, and a post-layout collision pass separates overlapping nodes. Flow connections are automatically colored by their likely event-loop queue: amber for the main queue, cyan for microtasks, violet for macrotasks, and rose for events. Select a Flow connection to change its queue classification manually; other wire types keep their existing colors.

Each component canvas separates its permanent, draggable `RENDER` return entry from the `START` flow entry. `START` runs connected component-scope code on every render; `RENDER` receives the JSX returned by the component, or generates `return null;` when left unconnected. The root `App` is the canvas itself rather than a node; global-scope code is emitted at module scope and runs when the generated module loads.

---

## 📦 Built-in Templates

1. **Store + Branching Counter** — `useReducer` store, `INCREMENT` / `DECREMENT` / `RESET` actions, `if (state.count < 10)` flow branching, `useMemo`, and conditional JSX milestone badge.
2. **Todo List (Hooks + Map)** — `useState`, `useEffect`, form `onSubmit` validation branch, `List .map()`, and empty-state ternary rendering.
3. **Auth Toggle (Branching)** — boolean state toggle switching between Dashboard and Guest views.
4. **Blank Canvas** — clean starting point with an `App` canvas and its render entry.

---

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 18+

### Installation & Development

```bash
# Install dependencies
bun install

# Start Vite dev server
bun --bun run dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `bun --bun run dev` | Start local development server |
| `bun test` | Run generator and layout unit tests |
| `bun --bun run build` | Typecheck (`tsc -b`) and build production bundle to `dist/` |
| `bun --bun run build:pages` | Build static GitHub Pages bundle to `docs/` |
| `bun --bun run preview` | Preview production build locally |

---

## 📁 Project Structure

```text
├── docs/                           # Static production build served on GitHub Pages
├── src/
│   ├── codegen/
│   │   ├── generator.ts            # Project/graph-to-React/TS/CSS code generator
│   │   └── generator.test.ts       # Unit tests + Sucrase compile checks
│   ├── components/
│   │   ├── nodes/
│   │   │   ├── BaseNodeCard.tsx    # Shared node shell & typed handle rows
│   │   │   └── StudioNodes.tsx     # 11 custom React Flow node components
│   │   ├── CodeAndPreviewPanel.tsx # Multi-file code viewer & live Sucrase sandbox
│   │   ├── NodeInspector.tsx       # Context-sensitive property editor
│   │   └── NodePalette.tsx         # Draggable block palette & signal legend
│   ├── constants/
│   │   ├── nodeRegistry.ts         # Port colors, palette metadata, default node factories
│   │   └── templates.ts            # Starter visual graphs
│   ├── types/
│   │   └── flow.ts                 # TypeScript interfaces for nodes, edges & codegen
│   ├── utils/
│   │   ├── layout.ts               # Dagre auto-layout & edge signal styling
│   │   └── project.ts              # Component definitions and legacy graph migration
│   ├── App.tsx                     # Multi-canvas visual programming studio
│   ├── index.css                   # Tailwind CSS v4 & React Flow theme overrides
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🛠 Tech Stack

- **UI & Canvas**: [React 19](https://react.dev/), [`@xyflow/react`](https://reactflow.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Lucide Icons](https://lucide.dev/)
- **Graph Layout**: [`@dagrejs/dagre`](https://github.com/dagrejs/dagre)
- **In-Browser Transpiler**: [`sucrase`](https://github.com/alangpierce/sucrase)
- **Tooling**: [Vite 6](https://vite.dev/), [TypeScript 5](https://www.typescriptlang.org/), [Bun](https://bun.sh/)
