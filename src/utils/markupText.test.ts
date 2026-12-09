import { describe, expect, test } from 'bun:test';
import type { MarkupElement } from '../types/flow';
import { formatMarkupAsText } from './markupText';

describe('formatMarkupAsText', () => {
  test('shows nested tags, literal attributes, and JavaScript expressions', () => {
    const root: MarkupElement = {
      id: 'root',
      tag: 'section',
      textContent: '',
      textIsExpression: false,
      props: [
        {
          id: 'class',
          key: 'className',
          value: 'card',
          isExpression: false,
        },
      ],
      children: [
        {
          id: 'heading',
          tag: 'h2',
          textContent: 'title',
          textIsExpression: true,
          props: [],
          children: [],
        },
      ],
    };

    expect(formatMarkupAsText(root)).toBe(
      '<section className="card">\n  <h2>{title}</h2>\n</section>',
    );
  });

  test('shows placeholders for JSX connected to nested elements', () => {
    const root: MarkupElement = {
      id: 'root',
      tag: 'section',
      textContent: '',
      textIsExpression: false,
      props: [],
      children: [
        {
          id: 'actions',
          tag: 'div',
          textContent: '',
          textIsExpression: false,
          props: [],
          children: [],
        },
      ],
    };

    expect(
      formatMarkupAsText(root, 0, { actions: ['Increment button'] }),
    ).toContain('{/* connected JSX: Increment button */}');
  });
});
