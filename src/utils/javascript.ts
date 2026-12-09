const identifierCharacter = /[A-Za-z0-9_$]/;

function skipQuoted(source: string, start: number, quote: string): number {
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
    } else if (source[index] === quote) {
      return index + 1;
    } else {
      index += 1;
    }
  }
  return index;
}

function skipRegularExpression(source: string, start: number): number {
  let index = start + 1;
  let inCharacterClass = false;
  while (index < source.length) {
    const character = source[index];
    if (character === '\\') {
      index += 2;
    } else if (character === '[') {
      inCharacterClass = true;
      index += 1;
    } else if (character === ']') {
      inCharacterClass = false;
      index += 1;
    } else if (character === '/' && !inCharacterClass) {
      index += 1;
      while (identifierCharacter.test(source[index] ?? '')) index += 1;
      return index;
    } else if (character === '\n' || character === '\r') {
      return index;
    } else {
      index += 1;
    }
  }
  return index;
}

function findReturnStatementIndex(source: string): number {
  let index = 0;
  let previousToken = '';
  let parenDepth = 0;
  let functionParameterDepth: number | undefined;
  let pendingFunctionBaseDepth: number | undefined;
  let pendingFunctionBody = false;
  let pendingArrowBody = false;
  let pendingControlParen = false;
  let lastClosedParenIsControl = false;
  let functionDepth = 0;
  const controlParens: boolean[] = [];
  const functionBlocks: boolean[] = [];

  while (index < source.length) {
    const character = source[index];

    if (/\s/.test(character)) {
      index += 1;
      continue;
    }
    if (character === '/' && source[index + 1] === '/') {
      index += 2;
      while (index < source.length && source[index] !== '\n') index += 1;
      continue;
    }
    if (character === '/' && source[index + 1] === '*') {
      index += 2;
      while (
        index < source.length &&
        !(source[index] === '*' && source[index + 1] === '/')
      ) {
        index += 1;
      }
      index = Math.min(index + 2, source.length);
      continue;
    }
    if (character === "'" || character === '"' || character === '`') {
      index = skipQuoted(source, index, character);
      previousToken = 'literal';
      pendingControlParen = false;
      continue;
    }
    if (pendingArrowBody && character !== '{') pendingArrowBody = false;
    if (
      character === '/' &&
      /^(?:|[([{,:;=!?&|+\-*%^~<>]|=>|return|case|throw|else|typeof|void|delete|new|in|of|yield|await)$/.test(
        previousToken,
      )
    ) {
      index = skipRegularExpression(source, index);
      previousToken = 'literal';
      continue;
    }
    if (/[A-Za-z_$]/.test(character)) {
      const start = index;
      index += 1;
      while (identifierCharacter.test(source[index] ?? '')) index += 1;
      const token = source.slice(start, index);
      if (
        token === 'return' &&
        functionDepth === 0 &&
        previousToken !== '.' &&
        previousToken !== '?.'
      ) {
        let next = index;
        while (/\s/.test(source[next] ?? '')) next += 1;
        if (source[next] !== ':') return start;
      }
      if (token === 'function') pendingFunctionBaseDepth = parenDepth;
      pendingControlParen = ['if', 'for', 'while', 'switch', 'catch', 'with'].includes(
        token,
      );
      previousToken = token;
      continue;
    }

    if (character === '?' && source[index + 1] === '.') {
      previousToken = '?.';
      index += 2;
    } else if (character === '=' && source[index + 1] === '>') {
      pendingArrowBody = true;
      pendingControlParen = false;
      previousToken = '=>';
      index += 2;
    } else if (character === '(') {
      controlParens.push(pendingControlParen);
      if (pendingFunctionBaseDepth !== undefined) {
        functionParameterDepth = parenDepth + 1;
        pendingFunctionBaseDepth = undefined;
      }
      pendingControlParen = false;
      parenDepth += 1;
      previousToken = character;
      index += 1;
    } else if (character === ')') {
      lastClosedParenIsControl = controlParens.pop() ?? false;
      parenDepth = Math.max(0, parenDepth - 1);
      if (functionParameterDepth === parenDepth + 1) {
        pendingFunctionBody = true;
        functionParameterDepth = undefined;
      }
      previousToken = character;
      index += 1;
    } else if (character === '{') {
      const isFunctionBody =
        pendingArrowBody ||
        pendingFunctionBody ||
        (previousToken === ')' && !lastClosedParenIsControl);
      functionBlocks.push(isFunctionBody);
      if (isFunctionBody) functionDepth += 1;
      pendingArrowBody = false;
      pendingFunctionBody = false;
      pendingControlParen = false;
      previousToken = character;
      index += 1;
    } else if (character === '}') {
      if (functionBlocks.pop()) functionDepth = Math.max(0, functionDepth - 1);
      pendingControlParen = false;
      previousToken = character;
      index += 1;
    } else {
      pendingControlParen = false;
      previousToken = character;
      index += 1;
    }
  }

  return -1;
}

export function hasReturnStatement(source: string): boolean {
  return findReturnStatementIndex(source) >= 0;
}

export function getReturnExpression(source: string): string | undefined {
  const returnIndex = findReturnStatementIndex(source);
  if (returnIndex < 0) return undefined;

  let index = returnIndex + 'return'.length;
  while (/\s/.test(source[index] ?? '')) index += 1;
  if (source[index] === ';' || index >= source.length) return 'undefined';

  const expressionStart = index;
  const nesting: string[] = [];
  while (index < source.length) {
    const character = source[index];
    if (character === "'" || character === '"' || character === '`') {
      index = skipQuoted(source, index, character);
      continue;
    }
    if (character === '/' && source[index + 1] === '/') {
      while (index < source.length && source[index] !== '\n') index += 1;
      if (nesting.length === 0) break;
      continue;
    }
    if (character === '/' && source[index + 1] === '*') {
      index += 2;
      while (
        index < source.length &&
        !(source[index] === '*' && source[index + 1] === '/')
      ) {
        index += 1;
      }
      index = Math.min(index + 2, source.length);
      continue;
    }
    if (character === '(' || character === '[' || character === '{') {
      nesting.push(character);
    } else if (character === ')' || character === ']' || character === '}') {
      nesting.pop();
    } else if (character === ';' && nesting.length === 0) {
      break;
    } else if ((character === '\n' || character === '\r') && nesting.length === 0) {
      break;
    }
    index += 1;
  }

  const expression = source.slice(expressionStart, index).trim();
  return expression || 'undefined';
}
