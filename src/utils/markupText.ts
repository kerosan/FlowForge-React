import type { MarkupElement } from '../types/flow';

const SELF_CLOSING_TAGS = new Set(['input', 'img', 'br', 'hr', 'meta', 'link']);

export function formatMarkupAsText(
  element: MarkupElement,
  depth = 0,
  connectedChildren: Record<string, string[]> = {},
): string {
  const tag = element.tag.trim() || 'div';
  const pad = '  '.repeat(depth);
  const attrs = element.props
    .filter((prop) => prop.key.trim())
    .map((prop) =>
      prop.isExpression
        ? `${prop.key.trim()}={${prop.value}}`
        : `${prop.key.trim()}="${prop.value
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')}"`,
    );
  const opening = `<${tag}${attrs.length ? ` ${attrs.join(' ')}` : ''}`;
  const text = element.textContent
    ? element.textIsExpression
      ? `{${element.textContent}}`
      : element.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    : '';
  const children = element.children.map((child) =>
    formatMarkupAsText(child, depth + 1, connectedChildren),
  );
  const connected = (connectedChildren[element.id] ?? []).map(
    (label) => `${'  '.repeat(depth + 1)}{/* connected JSX: ${label} */}`,
  );
  const bodyChildren = [...children, ...connected];
  if (
    SELF_CLOSING_TAGS.has(tag.toLowerCase()) &&
    !text &&
    bodyChildren.length === 0
  ) {
    return `${pad}${opening} />`;
  }
  if (!text && bodyChildren.length === 0) return `${pad}${opening}></${tag}>`;
  if (bodyChildren.length === 0) return `${pad}${opening}>${text}</${tag}>`;
  return `${pad}${opening}>\n${[
    ...(text ? [`${'  '.repeat(depth + 1)}${text}`] : []),
    ...bodyChildren,
  ].join('\n')}\n${pad}</${tag}>`;
}
