import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CodegenResult } from '../types/flow';
import { compileLiveComponent } from './CodeAndPreviewPanel';

describe('compileLiveComponent', () => {
  test('resolves default CSS Module imports for the live preview', () => {
    const codegen: CodegenResult = {
      files: [
        {
          filename: 'App.tsx',
          language: 'tsx',
          content: [
            "import React from 'react';",
            "import styles from './App.styles.module.css';",
            'export default function App() {',
            '  return <div className={styles.card}>Preview</div>;',
            '}',
          ].join('\n'),
        },
        {
          filename: 'App.styles.module.css',
          language: 'css',
          content: '.card { color: red; }',
        },
      ],
      warnings: [],
    };

    const compiled = compileLiveComponent(codegen);

    expect(compiled.error).toBeNull();
    expect(compiled.cssText).toContain('.card { color: red; }');
    expect(
      renderToStaticMarkup(React.createElement(compiled.Component!)),
    ).toContain('class="card"');
  });
});
