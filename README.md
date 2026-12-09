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

**FlowForge React** lets you visually design React applications by connecting high-level state/component blocks and low-level React primitives on an interactive [`@xyflow/react`](https://reactflow.dev/) canvas. As you wire chains, conditional branches, hooks, styles, and JSX trees, the built-in generator compiles your graph into idiomatic **TypeScript (`.tsx` / `.ts`)** or **JavaScript (`.jsx` / `.js`)** source code and executes it inside a real-time **Live Preview** sandbox.

```mermaid
flowchart LR
  Blocks["Visual Blocks (Store, Hooks, Branch, JSX, Style)"] --> Graph["React Flow Graph (Typed Wires)"]
  Graph --> Generator["AST / Code Generator"]
  Generator --> Code["App.tsx + store.ts + styles.module.css"]
  Generator --> Sucrase["Sucrase Transpiler"]
  Sucrase --> Preview["Interactive Live Preview"]
```

---

## ✨ Features

- **Multi-level Visual Programming** — combine Redux-style `Store / Reducer` + `Action` flows with low-level `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `JSX`, and `Style` blocks.
- **JavaScript Functions & Values** — create typed primitive variables, sync functions with return-value pins, async functions with Promise flow, and generators with `yield`.
- **Chains & Branching (`if / else` and Ternary `? :`)** — connect `Event Handler` nodes through `Condition` blocks to branch imperative reducer/setter logic or render conditional JSX UI (`? :` / `&&`).
- **Real-Time Code Generation** — instant multi-file output with toggles for **TypeScript / JavaScript** and **Modular (`store.ts` + `styles.module.css`) / Single File**.
- **Interactive Live Preview** — transpiles your generated React code in the browser via `sucrase` and mounts a live, clickable component inside an isolated error boundary.
- **Visual Style Builder** — design styles with flex/grid controls, spacing, radius, and colors, exporting as **Inline `style={{}}`**, **Tailwind utility classes**, or **CSS Modules**.
- **Auto-Layout & Persistence** — one-click left-to-right hierarchical layout via `@dagrejs/dagre`, JSON graph export/import, and automatic `localStorage` persistence.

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
| **Chains & Branching** | `Event Handler` | `onClick`, `onChange`, `onSubmit`, `onKeyDown` handlers with optional `e.preventDefault()`. |
| | `Branch (If / Ternary)` | Dual-mode branching: `if / else` for control flow or `? :` / `&&` for JSX rendering. |
| | `Switch / Case` | Routes flow or JSX through matching `case` values and an optional `default`. |
| | `List .map()` | Iterates over arrays/state and renders a keyed JSX template per item. |
| **Component, JSX & Styles** | `React Component` | Visual scope container for component-level hooks, functions, handlers, JSX, and styles; supports typed props and `export default`. |
| | `JSX Element` | Any HTML tag or component (`div`, `button`, `input`, `h2`, `ul`, `li`, etc.) with attributes and `{expr}` text. |
| | `Styles Block` | Visual layout/color/border editor generating Inline styles, Tailwind classes, or CSS Modules. |

### Typed Wire Signals

| Color | Signal | Meaning |
| :--- | :--- | :--- |
| Indigo | **Data / State** | Passes state, props, store state, or memoized values into hooks, conditions, loops, and JSX. |
| Amber *(animated)* | **Event / Flow** | Connects event handlers, `if/else` flow branches, actions, and state setters. |
| Emerald | **JSX Tree** | Builds nested JSX elements (ordered top-to-bottom by canvas Y coordinate), conditional UI, and `.map()` output. |
| Rose | **Styles** | Attaches `Style` blocks to `JSX Element` nodes. |

---

## 📦 Built-in Templates

1. **Store + Branching Counter** — `useReducer` store, `INCREMENT` / `DECREMENT` / `RESET` actions, `if (state.count < 10)` flow branching, `useMemo`, and conditional JSX milestone badge.
2. **Todo List (Hooks + Map)** — `useState`, `useEffect`, form `onSubmit` validation branch, `List .map()`, and empty-state ternary rendering.
3. **Auth Toggle (Branching)** — boolean state toggle switching between Dashboard and Guest views.
4. **Blank Canvas** — clean starting point with a single `App` component node.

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
| `bun test` | Run code generator unit tests (`src/codegen/generator.test.ts`) |
| `bun --bun run build` | Typecheck (`tsc -b`) and build production bundle to `dist/` |
| `bun --bun run build:pages` | Build static GitHub Pages bundle to `docs/` |
| `bun --bun run preview` | Preview production build locally |

---

## 📁 Project Structure

```text
├── docs/                           # Static production build served on GitHub Pages
├── src/
│   ├── codegen/
│   │   ├── generator.ts            # Graph-to-React/TS/CSS code generator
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
│   │   └── layout.ts               # Dagre auto-layout & edge signal styling
│   ├── App.tsx                     # Main 3-pane visual programming studio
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
