import { describe, expect, test } from 'bun:test';
import { transform } from 'sucrase';
import { STUDIO_TEMPLATES } from '../constants/templates';
import { generateCodeFromGraph } from './generator';

describe('generateCodeFromGraph', () => {
  test('generates valid modular TypeScript & compiles with Sucrase for all templates', () => {
    for (const tpl of STUDIO_TEMPLATES) {
      const result = generateCodeFromGraph(tpl.nodes, tpl.edges, {
        language: 'typescript',
        modularStore: true,
      });

      expect(result.files.length).toBeGreaterThan(0);

      for (const file of result.files) {
        if (file.filename.endsWith('.tsx') || file.filename.endsWith('.ts')) {
          const compiled = transform(file.content, {
            transforms: ['typescript', 'jsx', 'imports'],
          });
          expect(compiled.code.length).toBeGreaterThan(0);
        }
      }
    }
  });

  test('counter-store template emits store.ts, if/else branching, ternary JSX, and useMemo', () => {
    const counter = STUDIO_TEMPLATES.find((t) => t.id === 'counter-store')!;
    const result = generateCodeFromGraph(counter.nodes, counter.edges, {
      language: 'typescript',
      modularStore: true,
    });

    const appFile = result.files.find((f) => f.filename === 'App.tsx');
    const storeFile = result.files.find((f) => f.filename === 'store.ts');

    expect(appFile).toBeDefined();
    expect(storeFile).toBeDefined();

    expect(storeFile!.content).toContain("case 'INCREMENT'");
    expect(storeFile!.content).toContain("case 'DECREMENT'");
    expect(storeFile!.content).toContain("case 'RESET'");

    expect(appFile!.content).toContain('useReducer(reducer, initialState)');
    expect(appFile!.content).toContain('useMemo(() => state.count * 2, [state.count])');
    expect(appFile!.content).toContain('if (state.count < 10)');
    expect(appFile!.content).toContain("dispatch({ type: 'INCREMENT' })");
    expect(appFile!.content).toContain("dispatch({ type: 'RESET' })");
    expect(appFile!.content).toContain('{state.count >= 5 ? (');
  });

  test('todo-hooks template emits useState, useEffect, List.map, and conditional rendering', () => {
    const todo = STUDIO_TEMPLATES.find((t) => t.id === 'todo-hooks')!;
    const result = generateCodeFromGraph(todo.nodes, todo.edges, {
      language: 'javascript',
      modularStore: false,
    });

    const appFile = result.files.find((f) => f.filename === 'TodoApp.jsx');
    expect(appFile).toBeDefined();
    expect(appFile!.content).toContain('useState(');
    expect(appFile!.content).toContain('useEffect(');
    expect(appFile!.content).toContain('items.map((item, idx) => (');
    expect(appFile!.content).toContain('{items.length > 0 ? (');
  });
});
