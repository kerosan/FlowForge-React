import { describe, expect, test } from 'bun:test';
import { getReturnExpression, hasReturnStatement } from './javascript';

describe('hasReturnStatement', () => {
  test('detects return statements in custom code', () => {
    expect(hasReturnStatement('if (ready) return value;')).toBe(true);
    expect(hasReturnStatement('return;')).toBe(true);
    expect(getReturnExpression('alert(11);\nreturn "aaa";')).toBe('"aaa"');
    expect(getReturnExpression('return;')).toBe('undefined');
  });

  test('ignores return text in comments, strings, regular expressions, and properties', () => {
    expect(
      hasReturnStatement(
        `const text = 'return value'; // return comment
/* return comment */
const pattern = /return\\s+/;
const object = { return: true };
console.log(object.return);`,
      ),
    ).toBe(false);
  });

  test('ignores returns inside nested functions', () => {
    expect(
      hasReturnStatement('const getValue = () => { return 1; };'),
    ).toBe(false);
    expect(
      hasReturnStatement('function getValue() { return 1; }\nreturn getValue();'),
    ).toBe(true);
    expect(
      getReturnExpression('function getValue() { return 1; }\nreturn getValue();'),
    ).toBe('getValue()');
  });
});
