import type {
  ActionNodeData,
  ComponentInstanceNodeData,
  CodegenOptions,
  CodegenResult,
  ComponentNodeData,
  ConditionNodeData,
  CustomHookNodeData,
  EventHandlerNodeData,
  GeneratedFile,
  HookNodeData,
  JsCodeNodeData,
  JsFunctionNodeData,
  JsPromiseNodeData,
  JsVarNodeData,
  MarkupNodeData,
  JsxElementNodeData,
  ListMapNodeData,
  StoreNodeData,
  StudioEdge,
  StudioNode,
  StudioProject,
  StyleNodeData,
  SwitchNodeData,
  UseEffectNodeData,
  UseStateNodeData,
} from '../types/flow';
import {
  getReturnExpression,
  hasReturnStatement,
} from '../utils/javascript';

const SELF_CLOSING_TAGS = new Set(['input', 'img', 'br', 'hr', 'meta', 'link']);

function indentLines(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim().length > 0 ? pad + line : line))
    .join('\n');
}

function sanitizeIdent(raw: string, fallback = 'item'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_$]/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

function toPascalCase(raw: string, fallback = 'App'): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  return cleaned || fallback;
}

function buildTailwindClasses(style: StyleNodeData): string {
  const classes: string[] = [];

  if (style.display === 'flex') classes.push('flex');
  else if (style.display === 'inline-flex') classes.push('inline-flex');
  else if (style.display === 'grid') classes.push('grid');

  if (style.display === 'flex' || style.display === 'inline-flex') {
    if (style.flexDirection === 'col') classes.push('flex-col');
    else classes.push('flex-row');

    if (style.alignItems === 'center') classes.push('items-center');
    else if (style.alignItems === 'start') classes.push('items-start');
    else if (style.alignItems === 'end') classes.push('items-end');

    if (style.justifyContent === 'center') classes.push('justify-center');
    else if (style.justifyContent === 'between') classes.push('justify-between');
    else if (style.justifyContent === 'end') classes.push('justify-end');
  }

  if (style.gap && style.gap !== '0' && style.gap !== '0px') {
    classes.push(`gap-[${style.gap}]`);
  }
  if (style.padding && style.padding !== '0' && style.padding !== '0px') {
    classes.push(`p-[${style.padding}]`);
  }
  if (style.bgColor) {
    classes.push(`bg-[${style.bgColor}]`);
  }
  if (style.textColor) {
    classes.push(`text-[${style.textColor}]`);
  }
  if (style.borderRadius && style.borderRadius !== '0' && style.borderRadius !== '0px') {
    classes.push(`rounded-[${style.borderRadius}]`);
  }
  if (style.border && style.border !== 'none') {
    classes.push('border');
  }
  if (style.fontSize) {
    classes.push(`text-[${style.fontSize}]`);
  }
  if (style.fontWeight === '500') classes.push('font-medium');
  else if (style.fontWeight === '600') classes.push('font-semibold');
  else if (style.fontWeight === '700') classes.push('font-bold');

  if (style.customCss.trim()) {
    classes.push(style.customCss.trim());
  }

  return classes.join(' ');
}

function buildInlineStyleObject(style: StyleNodeData): Record<string, string> {
  const obj: Record<string, string> = {};
  if (style.display && style.display !== 'block') obj.display = style.display;
  if (style.display === 'flex' || style.display === 'inline-flex') {
    obj.flexDirection = style.flexDirection === 'col' ? 'column' : 'row';
    if (style.alignItems !== 'stretch') {
      obj.alignItems =
        style.alignItems === 'start'
          ? 'flex-start'
          : style.alignItems === 'end'
            ? 'flex-end'
            : style.alignItems;
    }
    if (style.justifyContent !== 'start') {
      obj.justifyContent =
        style.justifyContent === 'between'
          ? 'space-between'
          : style.justifyContent === 'end'
            ? 'flex-end'
            : style.justifyContent;
    }
  }
  if (style.gap && style.gap !== '0') obj.gap = style.gap;
  if (style.padding && style.padding !== '0') obj.padding = style.padding;
  if (style.bgColor) obj.backgroundColor = style.bgColor;
  if (style.textColor) obj.color = style.textColor;
  if (style.borderRadius && style.borderRadius !== '0') obj.borderRadius = style.borderRadius;
  if (style.border && style.border !== 'none') obj.border = style.border;
  if (style.fontSize) obj.fontSize = style.fontSize;
  if (style.fontWeight && style.fontWeight !== '400') obj.fontWeight = style.fontWeight;
  return obj;
}

function buildCssModuleBlock(style: StyleNodeData): string {
  const name = sanitizeIdent(style.className || 'box', 'box');
  const lines: string[] = [`.${name} {`];
  if (style.display) lines.push(`  display: ${style.display};`);
  if (style.display === 'flex' || style.display === 'inline-flex') {
    lines.push(`  flex-direction: ${style.flexDirection === 'col' ? 'column' : 'row'};`);
    if (style.alignItems !== 'stretch') lines.push(`  align-items: ${style.alignItems};`);
    if (style.justifyContent !== 'start') {
      lines.push(
        `  justify-content: ${
          style.justifyContent === 'between' ? 'space-between' : style.justifyContent
        };`,
      );
    }
  }
  if (style.gap) lines.push(`  gap: ${style.gap};`);
  if (style.padding) lines.push(`  padding: ${style.padding};`);
  if (style.bgColor) lines.push(`  background-color: ${style.bgColor};`);
  if (style.textColor) lines.push(`  color: ${style.textColor};`);
  if (style.borderRadius) lines.push(`  border-radius: ${style.borderRadius};`);
  if (style.border) lines.push(`  border: ${style.border};`);
  if (style.fontSize) lines.push(`  font-size: ${style.fontSize};`);
  if (style.fontWeight) lines.push(`  font-weight: ${style.fontWeight};`);
  if (style.customCss.trim()) {
    for (const rawLine of style.customCss.split(';')) {
      const trimmed = rawLine.trim();
      if (trimmed && trimmed.includes(':')) {
        lines.push(`  ${trimmed};`);
      }
    }
  }
  lines.push('}');
  return lines.join('\n');
}

export function formatStyleAsText(style: StyleNodeData): string {
  if (style.styleMode === 'tailwind') {
    return `className=${JSON.stringify(buildTailwindClasses(style))}`;
  }
  if (style.styleMode === 'cssModule') {
    return buildCssModuleBlock(style);
  }

  const entries = Object.entries(buildInlineStyleObject(style)).map(
    ([key, value]) => `  ${key}: ${JSON.stringify(value)},`,
  );
  return `style={{\n${entries.join('\n')}\n}}`;
}

export function generateCodeFromGraph(
  nodes: StudioNode[],
  edges: StudioEdge[],
  options: CodegenOptions,
): CodegenResult {
  const isTs = options.language === 'typescript';
  const warnings: string[] = [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const incoming = (nodeId: string, handle?: string): StudioEdge[] =>
    edges.filter(
      (e) => e.target === nodeId && (handle === undefined || e.targetHandle === handle),
    );

  const outgoing = (nodeId: string, handle?: string): StudioEdge[] =>
    edges.filter(
      (e) => e.source === nodeId && (handle === undefined || e.sourceHandle === handle),
    );
  const functionResultVar = (data: JsFunctionNodeData): string => {
    const fnName = sanitizeIdent(data.fnName || 'fn', 'fn');
    return sanitizeIdent(data.assignResultTo || `${fnName}Result`, 'fnResult');
  };
  const hasThenableReturn = (data: JsFunctionNodeData): boolean =>
    data.fnKind === 'async' || /\b(?:Promise|PromiseLike|Thenable)\b/.test(data.returnType);

  const storeNodes = nodes.filter((n) => n.type === 'store');
  const useStateNodes = nodes.filter((n) => n.type === 'useState');
  const hookNodes = nodes.filter((n) => n.type === 'hook');
  const customHookNodes = nodes.filter((n) => n.type === 'customHook');
  const jsVarNodes = nodes.filter((n) => n.type === 'jsVar');
  const jsFunctionNodes = nodes.filter(
    (n) =>
      n.type === 'jsFunction' ||
      n.type === 'jsAsyncFunction' ||
      n.type === 'jsGenerator',
  );
  const jsCodeNodes = nodes.filter((n) => n.type === 'jsCode');
  const jsPromiseNodes = nodes.filter((n) => n.type === 'jsPromise');
  const componentInstanceNodes = nodes.filter((n) => n.type === 'componentInstance');
  const useEffectNodes = nodes.filter((n) => n.type === 'useEffect');
  const eventHandlerNodes = nodes.filter((n) => n.type === 'eventHandler');
  const componentNodes = nodes.filter((n) => n.type === 'component');
  const styleNodes = nodes.filter((n) => n.type === 'style');

  // Map store ID -> variable names for state & dispatch
  const storeVarNames = new Map<string, { stateVar: string; dispatchVar: string; prefix: string }>();
  storeNodes.forEach((s, idx) => {
    const data = s.data as StoreNodeData;
    const base = sanitizeIdent(data.storeName || `store${idx + 1}`, 'appStore');
    if (storeNodes.length === 1) {
      storeVarNames.set(s.id, {
        stateVar: 'state',
        dispatchVar: 'dispatch',
        prefix: toPascalCase(base),
      });
    } else {
      storeVarNames.set(s.id, {
        stateVar: `${base}State`,
        dispatchVar: `${base}Dispatch`,
        prefix: toPascalCase(base),
      });
    }
  });

  // Resolve a data/state expression from a connected source node
  const resolveStateExpr = (sourceNodeId: string): string => {
    const src = nodeMap.get(sourceNodeId);
    if (!src) return 'value';
    if (src.type === 'useState') {
      return sanitizeIdent((src.data as UseStateNodeData).varName, 'state');
    }
    if (src.type === 'hook') {
      const hd = src.data as HookNodeData;
      const v = sanitizeIdent(hd.varName, 'memoVal');
      return hd.hookKind === 'useRef' ? `${v}.current` : v;
    }
    if (src.type === 'store') {
      const sd = src.data as StoreNodeData;
      const names = storeVarNames.get(src.id);
      const stVar = names?.stateVar || 'state';
      const firstField = sd.fields[0]?.key;
      return firstField ? `${stVar}.${firstField}` : stVar;
    }
    if (src.type === 'component') {
      const cd = src.data as ComponentNodeData;
      return cd.props[0]?.name || 'props';
    }
    if (src.type === 'listMap') {
      return sanitizeIdent((src.data as ListMapNodeData).itemVar, 'item');
    }
    if (src.type === 'jsVar') {
      return sanitizeIdent((src.data as JsVarNodeData).varName, 'val');
    }
    if (
      src.type === 'jsFunction' ||
      src.type === 'jsAsyncFunction' ||
      src.type === 'jsGenerator'
    ) {
      return functionResultVar(src.data as JsFunctionNodeData);
    }
    if (src.type === 'jsPromise') {
      return sanitizeIdent((src.data as JsPromiseNodeData).varName, 'result');
    }
    if (src.type === 'jsCode') {
      const codeData = src.data as JsCodeNodeData;
      return codeData.scope !== 'global'
        ? getReturnExpression(codeData.code) ?? 'undefined'
        : 'undefined';
    }
    if (src.type === 'customHook') {
      const ch = src.data as CustomHookNodeData;
      return ch.destructureReturn.trim() || sanitizeIdent(ch.hookName, 'customVal');
    }
    return 'value';
  };

  const resolveRefExpr = (edge: StudioEdge | undefined): string => {
    if (!edge) return '';
    const source = nodeMap.get(edge.source);
    if (source?.type === 'hook') {
      const hook = source.data as HookNodeData;
      if (hook.hookKind === 'useRef') {
        return sanitizeIdent(hook.varName, 'ref');
      }
    }
    return resolveStateExpr(edge.source);
  };

  const resolvePropsExpr = (edge: StudioEdge | undefined): string => {
    if (!edge) return '';
    const source = nodeMap.get(edge.source);
    if (source?.type === 'store') {
      return storeVarNames.get(source.id)?.stateVar || 'state';
    }
    return resolveStateExpr(edge.source);
  };

  // Resolve connected dependency identifiers for hooks
  const collectDepsForNode = (nodeId: string, manualDeps: string): string[] => {
    const deps = new Set<string>();
    manualDeps
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean)
      .forEach((d) => deps.add(d));

    for (const edge of incoming(nodeId, 'deps-in')) {
      const src = nodeMap.get(edge.source);
      if (!src) continue;
      if (src.type === 'useState') {
        deps.add(sanitizeIdent((src.data as UseStateNodeData).varName, 'state'));
      } else if (src.type === 'hook') {
        deps.add(sanitizeIdent((src.data as HookNodeData).varName, 'val'));
      } else if (src.type === 'store') {
        const names = storeVarNames.get(src.id);
        if (names) {
          const hasSubField = Array.from(deps).some((d) =>
            d.startsWith(`${names.stateVar}.`),
          );
          if (!hasSubField) deps.add(names.stateVar);
        }
      } else if (src.type === 'component') {
        const cd = src.data as ComponentNodeData;
        cd.props.forEach((p) => deps.add(sanitizeIdent(p.name, 'prop')));
      } else if (src.type === 'jsVar') {
        deps.add(sanitizeIdent((src.data as JsVarNodeData).varName, 'val'));
      } else if (src.type === 'jsPromise') {
        deps.add(sanitizeIdent((src.data as JsPromiseNodeData).varName, 'result'));
      }
    }
    return Array.from(deps);
  };

  // Build condition JS expression
  const buildConditionExpr = (condNode: StudioNode): string => {
    const data = condNode.data as ConditionNodeData;
    if (data.operator === 'custom') {
      return data.customExpr.trim() || 'true';
    }
    const stateIn = incoming(condNode.id, 'state-in');
    let left = data.leftOperand.trim();
    if (!left && stateIn.length > 0) {
      left = resolveStateExpr(stateIn[0].source);
    }
    if (!left) left = 'true';

    if (data.operator === 'truthy') return `Boolean(${left})`;
    if (data.operator === 'falsy') return `!${left}`;

    const right = data.rightOperand.trim() || '0';
    return `${left} ${data.operator} ${right}`;
  };

  // Find which store an Action node is connected to
  const findTargetStoreForAction = (actionId: string): StudioNode | undefined => {
    const outs = outgoing(actionId, 'store-out');
    for (const e of outs) {
      const target = nodeMap.get(e.target);
      if (target?.type === 'store') return target;
    }
    return storeNodes[0];
  };

  // Emit imperative flow statements (actions, state setters, if/else, switch, functions, promises)
  const emitFlowFromPort = (
    sourceId: string,
    sourceHandle: string | undefined,
    visited: Set<string>,
    flowCtx: { usesAwait: boolean; hasReturn?: boolean } = { usesAwait: false },
  ): string[] => {
    const outEdges = outgoing(sourceId, sourceHandle);
    const statements: string[] = [];

    for (const edge of outEdges) {
      if (visited.has(edge.id)) continue;
      const nextVisited = new Set(visited);
      nextVisited.add(edge.id);

      const target = nodeMap.get(edge.target);
      if (!target) continue;

      if (target.type === 'action') {
        const ad = target.data as ActionNodeData;
        const targetStore = findTargetStoreForAction(target.id);
        const dispatchVar = targetStore
          ? storeVarNames.get(targetStore.id)?.dispatchVar || 'dispatch'
          : 'dispatch';
        const actionType = (ad.actionType || 'ACTION').trim();
        const payload = ad.payloadExpr.trim();
        if (payload) {
          statements.push(`${dispatchVar}({ type: '${actionType}', payload: ${payload} });`);
        } else {
          statements.push(`${dispatchVar}({ type: '${actionType}' });`);
        }
        statements.push(...emitFlowFromPort(target.id, 'next-out', nextVisited, flowCtx));
      } else if (target.type === 'useState') {
        const sd = target.data as UseStateNodeData;
        const setter = sanitizeIdent(sd.setterName || `set${toPascalCase(sd.varName)}`, 'setState');
        const valueIn = incoming(target.id, 'value-in')[0];
        const legacyReturnIn = incoming(target.id, 'set-in').find(
          (e) => e.sourceHandle === 'result-out',
        );
        const valueEdge = valueIn || legacyReturnIn;
        const expr = valueEdge
          ? resolveStateExpr(valueEdge.source)
          : sd.setterExpression.trim() || 'prev => prev';
        statements.push(`${setter}(${expr});`);
      } else if (target.type === 'jsCode') {
        const codeData = target.data as JsCodeNodeData;
        if (codeData.scope !== 'global') {
          const code = codeData.code.trim();
          if (code) {
            const usesAwait = /\bawait\b/.test(code);
            if (usesAwait) flowCtx.usesAwait = true;
            if (hasReturnStatement(code)) flowCtx.hasReturn = true;
            statements.push(code);
            if (hasReturnStatement(code)) return statements;
          }
        }
        statements.push(...emitFlowFromPort(target.id, 'flow-out', nextVisited, flowCtx));
      } else if (target.type === 'condition') {
        const expr = buildConditionExpr(target);
        const trueStmts = emitFlowFromPort(target.id, 'true-flow', nextVisited, flowCtx);
        const falseStmts = emitFlowFromPort(target.id, 'false-flow', nextVisited, flowCtx);
        if (trueStmts.length > 0 || falseStmts.length > 0) {
          statements.push(`if (${expr}) {`);
          if (trueStmts.length > 0) {
            statements.push(indentLines(trueStmts.join('\n'), 2));
          }
          if (falseStmts.length > 0) {
            statements.push('} else {');
            statements.push(indentLines(falseStmts.join('\n'), 2));
          }
          statements.push('}');
        } else {
          statements.push(`if (${expr}) {\n  // TODO: connect True / False branch\n}`);
        }
      } else if (target.type === 'switchBlock') {
        const sw = target.data as SwitchNodeData;
        const valIn = incoming(target.id, 'value-in')[0];
        const disc =
          sw.discriminant.trim() || (valIn ? resolveStateExpr(valIn.source) : 'value');
        statements.push(`switch (${disc}) {`);
        for (const c of sw.cases) {
          const caseStmts = emitFlowFromPort(target.id, `case-${c.id}`, nextVisited, flowCtx);
          statements.push(`  case ${c.matchValue || "'case'"}: {`);
          if (caseStmts.length > 0) {
            statements.push(indentLines(caseStmts.join('\n'), 4));
          }
          statements.push('    break;');
          statements.push('  }');
        }
        if (sw.includeDefault) {
          const defStmts = emitFlowFromPort(target.id, 'default-flow', nextVisited, flowCtx);
          statements.push('  default: {');
          if (defStmts.length > 0) {
            statements.push(indentLines(defStmts.join('\n'), 4));
          }
          statements.push('  }');
        }
        statements.push('}');
      } else if (
        target.type === 'jsFunction' ||
        target.type === 'jsAsyncFunction' ||
        target.type === 'jsGenerator'
      ) {
        const fd = target.data as JsFunctionNodeData;
        const argIn = incoming(target.id, 'arg-in')[0];
        const argExpr = argIn ? resolveStateExpr(argIn.source) : '';
        const resultEdges = outgoing(target.id, 'result-out');
        const capturesReturn = !hasThenableReturn(fd) && resultEdges.length > 0;
        const resultVar = functionResultVar(fd);
        if (fd.fnKind !== 'iife') {
          const fnName = sanitizeIdent(fd.fnName || 'fn', 'fn');
          if (fd.fnKind === 'async') {
            flowCtx.usesAwait = true;
            statements.push(`await ${fnName}(${argExpr});`);
          } else if (fd.fnKind === 'generator' || fd.fnKind === 'asyncGenerator') {
            const genVar = capturesReturn
              ? resultVar
              : sanitizeIdent(`${fnName}Iter`, 'genIter');
            statements.push(`const ${genVar} = ${fnName}(${argExpr});`);
            if (fd.fnKind === 'asyncGenerator') {
              flowCtx.usesAwait = true;
              statements.push(`await ${genVar}.next();`);
            } else {
              statements.push(`${genVar}.next();`);
            }
          } else if (capturesReturn) {
            statements.push(`const ${resultVar} = ${fnName}(${argExpr});`);
          } else {
            statements.push(`${fnName}(${argExpr});`);
          }

          if (capturesReturn) {
            const handledStateNodes = new Set<string>();
            for (const resultEdge of resultEdges) {
              const resultTarget = nodeMap.get(resultEdge.target);
              if (
                resultTarget?.type !== 'useState' ||
                (resultEdge.targetHandle !== 'value-in' &&
                  resultEdge.targetHandle !== 'set-in') ||
                handledStateNodes.has(resultTarget.id)
              ) {
                continue;
              }
              const hasFlowTrigger = outgoing(target.id, 'flow-out').some(
                (flowEdge) =>
                  flowEdge.target === resultTarget.id && flowEdge.targetHandle === 'set-in',
              );
              if (hasFlowTrigger) continue;

              const stateData = resultTarget.data as UseStateNodeData;
              const setter = sanitizeIdent(
                stateData.setterName || `set${toPascalCase(stateData.varName)}`,
                'setState',
              );
              statements.push(`${setter}(${resultVar});`);
              handledStateNodes.add(resultTarget.id);
            }
          }
        }
        statements.push(...emitFlowFromPort(target.id, 'flow-out', nextVisited, flowCtx));
      } else if (target.type === 'jsPromise') {
        const pd = target.data as JsPromiseNodeData;
        const resVar = sanitizeIdent(pd.varName || 'result', 'result');
        const expr = pd.asyncExpr.trim() || 'Promise.resolve()';
        const thenFlow = emitFlowFromPort(target.id, 'then-flow', nextVisited, flowCtx);
        const catchFlow = emitFlowFromPort(target.id, 'catch-flow', nextVisited, flowCtx);

        if (pd.mode === 'promiseChain') {
          const thenLines = [pd.thenCode.trim(), ...thenFlow].filter(Boolean);
          const catchLines = [pd.catchCode.trim(), ...catchFlow].filter(Boolean);
          statements.push(`${expr}`);
          statements.push(`  .then(${flowCtx.usesAwait ? 'async ' : ''}(${resVar}) => {`);
          if (thenLines.length > 0) statements.push(indentLines(thenLines.join('\n'), 4));
          statements.push('  })');
          statements.push(`  .catch(${flowCtx.usesAwait ? 'async ' : ''}(err) => {`);
          if (catchLines.length > 0) statements.push(indentLines(catchLines.join('\n'), 4));
          statements.push('  })' + (pd.finallyCode.trim() ? '' : ';'));
          if (pd.finallyCode.trim()) {
            statements.push('  .finally(() => {');
            statements.push(indentLines(pd.finallyCode.trim(), 4));
            statements.push('  });');
          }
        } else {
          flowCtx.usesAwait = true;
          const awaitedExpr =
            pd.mode === 'promiseAll' ? `await Promise.all([${expr}])` : `await ${expr}`;
          const thenLines = [pd.thenCode.trim(), ...thenFlow].filter(Boolean);
          const catchLines = [pd.catchCode.trim(), ...catchFlow].filter(Boolean);
          statements.push('try {');
          statements.push(`  const ${resVar} = ${awaitedExpr};`);
          if (thenLines.length > 0) statements.push(indentLines(thenLines.join('\n'), 2));
          statements.push('} catch (err) {');
          if (catchLines.length > 0) statements.push(indentLines(catchLines.join('\n'), 2));
          if (pd.finallyCode.trim()) {
            statements.push('} finally {');
            statements.push(indentLines(pd.finallyCode.trim(), 2));
          }
          statements.push('}');
        }
      }
    }
    return statements;
  };

  // --- 1. Generate Store(s) ---
  const storeBlocks: string[] = [];
  const storeImportsToApp: string[] = [];

  for (const sNode of storeNodes) {
    const data = sNode.data as StoreNodeData;
    const names = storeVarNames.get(sNode.id)!;
    const prefix = storeNodes.length === 1 ? '' : names.prefix;
    const stateTypeName = `${prefix}State`;
    const actionTypeName = `${prefix}Action`;
    const initialConstName = prefix ? `initial${prefix}State` : 'initialState';
    const reducerFnName = prefix ? `${sanitizeIdent(data.storeName, 'app')}Reducer` : 'reducer';

    // Collect cases from node + any wired Action nodes
    const caseMap = new Map<string, { payloadType: string; updaterCode: string }>();
    for (const c of data.cases) {
      if (c.actionType.trim()) {
        caseMap.set(c.actionType.trim(), {
          payloadType: c.payloadType.trim(),
          updaterCode: c.updaterCode.trim() || 'return state;',
        });
      }
    }
    for (const edge of incoming(sNode.id, 'action-in')) {
      const actNode = nodeMap.get(edge.source);
      if (actNode?.type === 'action') {
        const ad = actNode.data as ActionNodeData;
        const key = ad.actionType.trim();
        if (key && !caseMap.has(key)) {
          caseMap.set(key, {
            payloadType: ad.payloadExpr.trim() ? 'any' : '',
            updaterCode: ad.reducerEffect.trim() || 'return state;',
          });
        }
      }
    }

    const lines: string[] = [];
    if (isTs) {
      lines.push(`export interface ${stateTypeName} {`);
      for (const f of data.fields) {
        lines.push(`  ${sanitizeIdent(f.key, 'field')}: ${f.type || 'any'};`);
      }
      lines.push('}');
      lines.push('');

      const actionUnionItems: string[] = [];
      caseMap.forEach((val, actType) => {
        if (val.payloadType) {
          actionUnionItems.push(`  | { type: '${actType}'; payload: ${val.payloadType} }`);
        } else {
          actionUnionItems.push(`  | { type: '${actType}' }`);
        }
      });
      if (actionUnionItems.length === 0) {
        actionUnionItems.push(`  | { type: 'NOOP' }`);
      }
      lines.push(`export type ${actionTypeName} =`);
      lines.push(actionUnionItems.join('\n') + ';');
      lines.push('');
    }

    lines.push(
      `export const ${initialConstName}${isTs ? `: ${stateTypeName}` : ''} = {`,
    );
    for (const f of data.fields) {
      lines.push(`  ${sanitizeIdent(f.key, 'field')}: ${f.initialValue || 'undefined'},`);
    }
    lines.push('};');
    lines.push('');

    lines.push(
      `export function ${reducerFnName}(${
        isTs ? `state: ${stateTypeName}, action: ${actionTypeName}` : 'state, action'
      })${isTs ? `: ${stateTypeName}` : ''} {`,
    );
    lines.push('  switch (action.type) {');
    caseMap.forEach((val, actType) => {
      lines.push(`    case '${actType}': {`);
      const body = val.updaterCode.startsWith('return ')
        ? val.updaterCode
        : `return { ...state, ${val.updaterCode} };`;
      lines.push(indentLines(body, 6));
      lines.push('    }');
    });
    lines.push('    default:');
    lines.push('      return state;');
    lines.push('  }');
    lines.push('}');

    storeBlocks.push(lines.join('\n'));
    storeImportsToApp.push(initialConstName, reducerFnName);
  }

  // --- 2. Collect CSS Module rules ---
  const cssModuleRules: string[] = [];
  const cssModuleUsed = styleNodes.some(
    (s) => (s.data as StyleNodeData).styleMode === 'cssModule',
  );
  if (cssModuleUsed) {
    const seenClasses = new Set<string>();
    for (const sNode of styleNodes) {
      const sd = sNode.data as StyleNodeData;
      if (sd.styleMode === 'cssModule') {
        const cls = sanitizeIdent(sd.className || 'box', 'box');
        if (!seenClasses.has(cls)) {
          seenClasses.add(cls);
          cssModuleRules.push(buildCssModuleBlock(sd));
        }
      }
    }
  }

  // --- 3. JSX Renderer ---
  const renderJsx = (nodeId: string, visited: Set<string>, extraKeyExpr?: string): string => {
    if (visited.has(nodeId)) {
      warnings.push(`Cycle detected in JSX tree at node "${nodeId}"`);
      return '{/* Cycle detected */}';
    }
    const nextVisited = new Set(visited);
    nextVisited.add(nodeId);

    const node = nodeMap.get(nodeId);
    if (!node) return '';

    if (node.type === 'componentInstance') {
      const instance = node.data as ComponentInstanceNodeData;
      const componentName = toPascalCase(instance.componentName || instance.label, 'Child');
      const propsObjectEdge = incoming(node.id, 'props-in')[0];
      const childEdges = incoming(node.id, 'children-in').sort((a, b) => {
        const na = nodeMap.get(a.source);
        const nb = nodeMap.get(b.source);
        return (na?.position.y ?? 0) - (nb?.position.y ?? 0);
      });
      const keyEdge = incoming(node.id, 'key-in')[0];
      const refEdge = incoming(node.id, 'ref-in')[0];
      const props = [
        ...(propsObjectEdge
          ? [`{...${resolvePropsExpr(propsObjectEdge)}}`]
          : []),
        ...instance.props
          .filter(
            (prop) =>
              prop.name !== 'key' &&
              !(prop.name === 'children' && childEdges.length > 0) &&
              !(prop.name === 'ref' && refEdge),
          )
          .map((prop) => {
            const valueEdge = incoming(node.id, `prop-${prop.id}`)[0];
            const value =
              (valueEdge ? resolveStateExpr(valueEdge.source) : prop.expression.trim()) ||
              prop.defaultValue.trim();
            return value
              ? `${sanitizeIdent(prop.name, 'prop')}={${value}}`
              : '';
          })
          .filter(Boolean),
      ];
      const keyExpr = keyEdge ? resolveStateExpr(keyEdge.source) : extraKeyExpr || '';
      const refExpr = resolveRefExpr(refEdge);
      if (keyExpr) props.push(`key={${keyExpr}}`);
      if (refExpr) props.push(`ref={${refExpr}}`);

      const renderedChildren = childEdges
        .map((edge) => renderJsx(edge.source, nextVisited))
        .filter(Boolean);
      const attrStr = props.length > 0 ? ` ${props.join(' ')}` : '';
      if (renderedChildren.length === 0) return `<${componentName}${attrStr} />`;
      return `<${componentName}${attrStr}>\n${indentLines(
        renderedChildren.join('\n'),
        2,
      )}\n</${componentName}>`;
    }

    if (node.type === 'markup') {
      const data = node.data as MarkupNodeData;
      const rootPropsExpr = resolvePropsExpr(
        incoming(node.id, 'props-in')[0],
      );
      const rootKeyEdge = incoming(node.id, 'key-in')[0];
      const rootKeyExpr = rootKeyEdge
        ? resolveStateExpr(rootKeyEdge.source)
        : extraKeyExpr;
      const rootRefExpr = resolveRefExpr(incoming(node.id, 'ref-in')[0]);
      const connectedRootChildren = incoming(node.id, 'children-in');

      const renderElement = (
        element: MarkupNodeData['root'],
        isRoot: boolean,
      ): string => {
        const tag = element.tag.trim() || 'div';
        const styleClassNames: string[] = [];
        const inlineStyleObject: Record<string, string> = {};
        const manualClassProps = element.props.filter(
          (prop) => prop.key.trim() === 'className',
        );
        const manualStyleProp = element.props.find(
          (prop) => prop.key.trim() === 'style' && prop.isExpression,
        );
        if (isRoot) {
          for (const styleEdge of incoming(node.id, 'style-in')) {
            const styleNode = nodeMap.get(styleEdge.source);
            if (styleNode?.type !== 'style') continue;
            const styleData = styleNode.data as StyleNodeData;
            if (styleData.styleMode === 'tailwind') {
              const classes = buildTailwindClasses(styleData);
              if (classes) styleClassNames.push(JSON.stringify(classes));
            } else if (styleData.styleMode === 'inline') {
              Object.assign(inlineStyleObject, buildInlineStyleObject(styleData));
            } else {
              styleClassNames.push(
                `styles.${sanitizeIdent(styleData.className || 'box', 'box')}`,
              );
            }
          }
        }
        const classNameParts = [
          ...styleClassNames,
          ...manualClassProps.map((prop) =>
            prop.isExpression ? `(${prop.value})` : JSON.stringify(prop.value),
          ),
        ];
        const hasGeneratedClass = isRoot && classNameParts.length > 0;
        const styleEntries = Object.entries(inlineStyleObject).map(
          ([key, value]) => `${key}: ${JSON.stringify(value)}`,
        );
        const hasGeneratedStyle =
          isRoot && (styleEntries.length > 0 || Boolean(manualStyleProp));
        const attrs = element.props
          .filter((prop) => {
            const key = prop.key.trim();
            if (!key) return false;
            if (isRoot && hasGeneratedClass && key === 'className') return false;
            if (isRoot && hasGeneratedStyle && key === 'style') return false;
            if (isRoot && key === 'key' && rootKeyExpr) return false;
            if (isRoot && key === 'ref' && rootRefExpr) return false;
            return true;
          })
          .map((prop) => {
            const key = prop.key.trim();
            return prop.isExpression
              ? `${key}={${prop.value}}`
              : `${key}="${prop.value.replace(/"/g, '&quot;')}"`;
          });
        if (hasGeneratedClass) {
          if (classNameParts.length === 1) {
            const className = classNameParts[0];
            attrs.push(
              className.startsWith('"')
                ? `className=${className}`
                : `className={${className}}`,
            );
          } else {
            attrs.push(
              `className={[${classNameParts.join(', ')}].filter(Boolean).join(' ')}`,
            );
          }
        }
        if (hasGeneratedStyle) {
          const styleParts = [
            ...(manualStyleProp ? [`...(${manualStyleProp.value})`] : []),
            ...styleEntries,
          ];
          attrs.push(`style={{ ${styleParts.join(', ')} }}`);
        }
        if (isRoot && rootPropsExpr) attrs.unshift(`{...${rootPropsExpr}}`);
        if (isRoot && rootKeyExpr) attrs.push(`key={${rootKeyExpr}}`);
        if (isRoot && rootRefExpr) attrs.push(`ref={${rootRefExpr}}`);
        const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
        const connectedChildren = [
          ...incoming(node.id, `children-in-${element.id}`),
          ...(isRoot ? connectedRootChildren : []),
        ]
          .sort((a, b) => {
            const na = nodeMap.get(a.source);
            const nb = nodeMap.get(b.source);
            return (na?.position.y ?? 0) - (nb?.position.y ?? 0);
          })
          .map((edge) => renderJsx(edge.source, nextVisited))
          .filter(Boolean);
        const children = [
          ...element.children.map((child) => renderElement(child, false)),
          ...connectedChildren,
        ];
        const text = element.textContent
          ? element.textIsExpression
            ? `{${element.textContent}}`
            : element.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;')
          : '';
        if (
          SELF_CLOSING_TAGS.has(tag.toLowerCase()) &&
          children.length === 0 &&
          !text
        ) {
          return `<${tag}${attrStr} />`;
        }
        const bodyParts = [text, ...children].filter(Boolean);
        if (bodyParts.length === 0) return `<${tag}${attrStr}></${tag}>`;
        return `<${tag}${attrStr}>\n${indentLines(
          bodyParts.join('\n'),
          2,
        )}\n</${tag}>`;
      };

      return renderElement(data.root, true);
    }

    if (node.type === 'jsxElement') {
      const jd = node.data as JsxElementNodeData;
      const tag = jd.tag.trim() || 'div';
      const attrs: string[] = [];
      const propsObjectEdge =
        incoming(node.id, 'props-in')[0] || incoming(node.id, 'data-in')[0];
      const propsObjectExpr = resolvePropsExpr(propsObjectEdge);
      const keyEdge = incoming(node.id, 'key-in')[0];
      const keyExpr = keyEdge
        ? resolveStateExpr(keyEdge.source)
        : extraKeyExpr;
      const refExpr = resolveRefExpr(incoming(node.id, 'ref-in')[0]);
      const hasManualKey = jd.props.some((prop) => prop.key.trim() === 'key');

      // Attached Styles
      let styleClassNames: string[] = [];
      let inlineStyleObj: Record<string, string> | null = null;
      let cssModuleClass: string | null = null;

      for (const sEdge of incoming(node.id, 'style-in')) {
        const sNode = nodeMap.get(sEdge.source);
        if (sNode?.type === 'style') {
          const sd = sNode.data as StyleNodeData;
          if (sd.styleMode === 'tailwind') {
            const cls = buildTailwindClasses(sd);
            if (cls) styleClassNames.push(cls);
          } else if (sd.styleMode === 'inline') {
            inlineStyleObj = { ...(inlineStyleObj || {}), ...buildInlineStyleObject(sd) };
          } else if (sd.styleMode === 'cssModule') {
            cssModuleClass = sanitizeIdent(sd.className || 'box', 'box');
          }
        }
      }

      // Attached Event Handlers
      const eventHandlerIds = new Set([
        ...outgoing(node.id, 'event-out')
          .filter((edge) => nodeMap.get(edge.target)?.type === 'eventHandler')
          .map((edge) => edge.target),
        ...incoming(node.id, 'event-in')
          .filter((edge) => nodeMap.get(edge.source)?.type === 'eventHandler')
          .map((edge) => edge.source),
      ]);
      for (const eventHandlerId of eventHandlerIds) {
        const eventHandler = nodeMap.get(eventHandlerId)!;
        const ed = eventHandler.data as EventHandlerNodeData;
        const evAttr = ed.eventType === 'custom' ? 'onClick' : ed.eventType;
        const fnName = sanitizeIdent(ed.handlerName || 'handleEvent', 'handleEvent');
        attrs.push(`${evAttr}={${fnName}}`);
      }

      // Custom JSX Props
      let customClassName = '';
      for (const prop of jd.props) {
        const key = prop.key.trim();
        if (!key) continue;
        if (key === 'key' && keyEdge) continue;
        if (key === 'ref' && incoming(node.id, 'ref-in').length > 0) continue;
        if (key === 'children' && incoming(node.id, 'children-in').length > 0) continue;
        if (key === 'className' && !prop.isExpression) {
          customClassName = prop.value;
          continue;
        }
        if (prop.isExpression) {
          attrs.push(`${key}={${prop.value}}`);
        } else {
          attrs.push(`${key}="${prop.value}"`);
        }
      }

      const combinedTailwind = [...styleClassNames, customClassName].filter(Boolean).join(' ');
      if (cssModuleClass && combinedTailwind) {
        attrs.unshift(`className={\`\${styles.${cssModuleClass}} ${combinedTailwind}\`}`);
      } else if (cssModuleClass) {
        attrs.unshift(`className={styles.${cssModuleClass}}`);
      } else if (combinedTailwind) {
        attrs.unshift(`className="${combinedTailwind}"`);
      }

      if (inlineStyleObj && Object.keys(inlineStyleObj).length > 0) {
        const entries = Object.entries(inlineStyleObj)
          .map(([k, v]) => `${k}: '${v.replace(/'/g, "\\'")}'`)
          .join(', ');
        attrs.push(`style={{ ${entries} }}`);
      }

      if (keyExpr && (keyEdge || !hasManualKey)) attrs.push(`key={${keyExpr}}`);
      if (refExpr) attrs.push(`ref={${refExpr}}`);

      const allAttrs = [
        ...(propsObjectExpr ? [`{...${propsObjectExpr}}`] : []),
        ...attrs,
      ];
      const attrStr = allAttrs.length > 0 ? ' ' + allAttrs.join(' ') : '';

      // Children sorted top-to-bottom by canvas Y coordinate
      const childEdges = incoming(node.id, 'children-in').sort((a, b) => {
        const na = nodeMap.get(a.source);
        const nb = nodeMap.get(b.source);
        return (na?.position.y ?? 0) - (nb?.position.y ?? 0);
      });

      const renderedChildren = childEdges
        .map((ce) => renderJsx(ce.source, nextVisited))
        .filter(Boolean);

      const text = jd.textContent;
      const isSelfClosing =
        SELF_CLOSING_TAGS.has(tag.toLowerCase()) &&
        renderedChildren.length === 0 &&
        !text;

      if (isSelfClosing) {
        return `<${tag}${attrStr} />`;
      }

      if (renderedChildren.length === 0) {
        return `<${tag}${attrStr}>${text}</${tag}>`;
      }

      const bodyParts: string[] = [];
      if (text) bodyParts.push(text);
      bodyParts.push(...renderedChildren);

      return `<${tag}${attrStr}>\n${indentLines(bodyParts.join('\n'), 2)}\n</${tag}>`;
    }

    if (node.type === 'condition') {
      const expr = buildConditionExpr(node);
      const trueEdge = incoming(node.id, 'true-jsx-in')[0];
      const falseEdge = incoming(node.id, 'false-jsx-in')[0];
      const trueJsx = trueEdge ? renderJsx(trueEdge.source, nextVisited, extraKeyExpr) : '';
      const falseJsx = falseEdge ? renderJsx(falseEdge.source, nextVisited, extraKeyExpr) : '';

      if (trueJsx && falseJsx) {
        return `{${expr} ? (\n${indentLines(trueJsx, 2)}\n) : (\n${indentLines(falseJsx, 2)}\n)}`;
      }
      if (trueJsx) {
        return `{${expr} && (\n${indentLines(trueJsx, 2)}\n)}`;
      }
      if (falseJsx) {
        return `{!(${expr}) && (\n${indentLines(falseJsx, 2)}\n)}`;
      }
      return `{/* Branch (${expr}): connect True/False JSX */}`;
    }

    if (node.type === 'switchBlock') {
      const sw = node.data as SwitchNodeData;
      const valIn = incoming(node.id, 'value-in')[0];
      const disc =
        sw.discriminant.trim() || (valIn ? resolveStateExpr(valIn.source) : 'value');
      const swLines: string[] = [`switch (${disc}) {`];
      for (const c of sw.cases) {
        const edge = incoming(node.id, `case-jsx-${c.id}`)[0];
        const jsx = edge
          ? renderJsx(edge.source, nextVisited, extraKeyExpr)
          : `<span>Case ${c.matchValue}</span>`;
        swLines.push(`  case ${c.matchValue || "'case'"}:`);
        swLines.push(`    return (`);
        swLines.push(indentLines(jsx, 6));
        swLines.push(`    );`);
      }
      if (sw.includeDefault) {
        const defEdge = incoming(node.id, 'default-jsx')[0];
        const defJsx = defEdge
          ? renderJsx(defEdge.source, nextVisited, extraKeyExpr)
          : `<span>Default</span>`;
        swLines.push(`  default:`);
        swLines.push(`    return (`);
        swLines.push(indentLines(defJsx, 6));
        swLines.push(`    );`);
      } else {
        swLines.push(`  default:`);
        swLines.push(`    return null;`);
      }
      swLines.push(`}`);
      return `{(() => {\n${indentLines(swLines.join('\n'), 2)}\n})()}`;
    }

    if (node.type === 'listMap') {
      const ld = node.data as ListMapNodeData;
      const arrayIn = incoming(node.id, 'array-in')[0];
      let arrayExpr = ld.arrayExpr.trim();
      if ((!arrayExpr || arrayExpr === 'items') && arrayIn) {
        arrayExpr = resolveStateExpr(arrayIn.source);
      }
      if (!arrayExpr) arrayExpr = '[]';

      const itemVar = sanitizeIdent(ld.itemVar || 'item', 'item');
      const indexVar = ld.indexVar.trim() ? sanitizeIdent(ld.indexVar, 'idx') : '';
      const keyExpr = ld.keyExpr.trim() || indexVar || itemVar;
      const params = indexVar ? `(${itemVar}, ${indexVar})` : `(${itemVar})`;

      const itemEdge = incoming(node.id, 'item-jsx-in')[0];
      const itemJsx = itemEdge
        ? renderJsx(itemEdge.source, nextVisited, keyExpr)
        : `<div key={${keyExpr}}>{String(${itemVar})}</div>`;

      return `{${arrayExpr}.map(${params} => (\n${indentLines(itemJsx, 2)}\n))}`;
    }

    return '';
  };

  // --- 4. Assemble Custom Hooks, JS Primitives & Component Body ---
  const hooksImports = new Set<string>();
  const customHookReactImports = new Set<string>();
  const knownReactHooks = [
    'useState',
    'useEffect',
    'useMemo',
    'useCallback',
    'useRef',
    'useReducer',
  ];

  if (storeNodes.length > 0) hooksImports.add('useReducer');
  if (useStateNodes.length > 0) hooksImports.add('useState');
  if (useEffectNodes.length > 0) hooksImports.add('useEffect');
  for (const h of hookNodes) {
    hooksImports.add((h.data as HookNodeData).hookKind);
  }

  const normalizeHookName = (raw: string): string => {
    const clean = sanitizeIdent(raw || 'useCustom', 'useCustom');
    return clean.startsWith('use') ? clean : `use${toPascalCase(clean)}`;
  };

  const customHookBlocks: string[] = [];
  const customHookNamesToImport: string[] = [];
  for (const chNode of customHookNodes) {
    const ch = chNode.data as CustomHookNodeData;
    const fnName = normalizeHookName(ch.hookName);
    if (options.modularStore && ch.includeCallInComponent) {
      customHookNamesToImport.push(fnName);
    }

    for (const hk of knownReactHooks) {
      if (new RegExp(`\\b${hk}\\b`).test(ch.bodyCode)) {
        customHookReactImports.add(hk);
        if (!options.modularStore) hooksImports.add(hk);
      }
    }

    const shouldExport =
      ch.exportHook || (options.modularStore && ch.includeCallInComponent);
    const expPrefix = shouldExport ? 'export ' : '';
    const chLines: string[] = [`${expPrefix}function ${fnName}(${ch.params}) {`];
    if (ch.bodyCode.trim()) {
      chLines.push(indentLines(ch.bodyCode.trim(), 2));
    }
    chLines.push(`  return ${ch.returnExpr.trim() || 'null'};`);
    chLines.push('}');
    customHookBlocks.push(chLines.join('\n'));
  }

  const emitJsVarLine = (vNode: StudioNode): string => {
    const vd = vNode.data as JsVarNodeData;
    const initIn = incoming(vNode.id, 'init-in')[0];
    const name = sanitizeIdent(vd.varName || 'val', 'val');
    const expr =
      vd.rawValue.trim() || (initIn ? resolveStateExpr(initIn.source) : 'undefined');
    return `${vd.declarationKind} ${name} = ${expr};`;
  };

  const emitJsFunctionBlock = (fNode: StudioNode): string => {
    const fd = fNode.data as JsFunctionNodeData;
    const fnName = sanitizeIdent(fd.fnName || 'fn', 'fn');
    const body = indentLines(fd.bodyCode.trim() || '// body', 2);
    const retAnn = isTs && fd.returnType.trim() ? `: ${fd.returnType.trim()}` : '';

    if (fd.fnKind === 'iife') {
      const needsResult = outgoing(fNode.id, 'result-out').length > 0;
      const resultName = functionResultVar(fd);
      const assign = fd.assignResultTo.trim() || needsResult ? `const ${resultName} = ` : '';
      return `${assign}(() => {\n${body}\n})();`;
    }
    if (fd.fnKind === 'arrow') {
      return `const ${fnName} = (${fd.params})${retAnn} => {\n${body}\n};`;
    }
    if (fd.fnKind === 'async') {
      return `const ${fnName} = async (${fd.params})${retAnn} => {\n${body}\n};`;
    }
    if (fd.fnKind === 'generator') {
      return `function* ${fnName}(${fd.params})${retAnn} {\n${body}\n}`;
    }
    if (fd.fnKind === 'asyncGenerator') {
      return `async function* ${fnName}(${fd.params})${retAnn} {\n${body}\n}`;
    }
    return `function ${fnName}(${fd.params})${retAnn} {\n${body}\n}`;
  };

  const moduleScopeJsVars = jsVarNodes.filter(
    (n) => (n.data as JsVarNodeData).scope === 'module',
  );
  const componentScopeJsVars = jsVarNodes.filter(
    (n) => (n.data as JsVarNodeData).scope !== 'module',
  );

  const buildComponentCode = (compNode?: StudioNode): string => {
    const cd: ComponentNodeData = compNode
      ? (compNode.data as ComponentNodeData)
      : { label: 'App', name: 'App', props: [], exportDefault: true };

    const compName = toPascalCase(cd.name || 'App', 'App');
    const lines: string[] = [];

    // Props interface for TS
    const componentProps = cd.props.filter((prop) => prop.name !== 'key');
    if (isTs && componentProps.length > 0) {
      lines.push(`interface ${compName}Props {`);
      for (const p of componentProps) {
        const opt = p.defaultValue || p.name === 'children' || p.name === 'ref' ? '?' : '';
        lines.push(`  ${sanitizeIdent(p.name, 'prop')}${opt}: ${p.type || 'any'};`);
      }
      lines.push('}');
      lines.push('');
    }

    const propsParam =
      componentProps.length > 0
        ? `{ ${componentProps
            .map((p) => {
              const pname = sanitizeIdent(p.name, 'prop');
              return p.defaultValue ? `${pname} = ${p.defaultValue}` : pname;
            })
            .join(', ')} }${isTs ? `: ${compName}Props` : ''}`
        : '';

    const exportPrefix = cd.exportDefault ? 'export default ' : 'export ';
    lines.push(`${exportPrefix}function ${compName}(${propsParam}) {`);

    const bodyLines: string[] = [];

    // Stores (useReducer)
    for (const sNode of storeNodes) {
      const sd = sNode.data as StoreNodeData;
      const names = storeVarNames.get(sNode.id)!;
      const prefix = storeNodes.length === 1 ? '' : names.prefix;
      const initialConstName = prefix ? `initial${prefix}State` : 'initialState';
      const reducerFnName = prefix ? `${sanitizeIdent(sd.storeName, 'app')}Reducer` : 'reducer';
      bodyLines.push(
        `const [${names.stateVar}, ${names.dispatchVar}] = useReducer(${reducerFnName}, ${initialConstName});`,
      );
    }

    // useState hooks
    for (const uNode of useStateNodes) {
      const ud = uNode.data as UseStateNodeData;
      const varName = sanitizeIdent(ud.varName || 'state', 'state');
      const setterName = sanitizeIdent(
        ud.setterName || `set${toPascalCase(varName)}`,
        'setState',
      );
      const tsGeneric = isTs && ud.valueType.trim() ? `<${ud.valueType.trim()}>` : '';
      bodyLines.push(
        `const [${varName}, ${setterName}] = useState${tsGeneric}(${ud.initialValue || 'undefined'});`,
      );
    }

    // useMemo / useCallback / useRef
    for (const hNode of hookNodes) {
      const hd = hNode.data as HookNodeData;
      const varName = sanitizeIdent(hd.varName || 'memoVal', 'memoVal');
      if (hd.hookKind === 'useRef') {
        const tsGeneric = isTs && hd.tsType.trim() ? `<${hd.tsType.trim()}>` : '';
        bodyLines.push(`const ${varName} = useRef${tsGeneric}(${hd.expression || 'null'});`);
      } else {
        const deps = collectDepsForNode(hNode.id, hd.deps);
        const expr = hd.expression.trim() || 'undefined';
        if (hd.hookKind === 'useMemo') {
          bodyLines.push(
            `const ${varName} = useMemo(() => ${expr}, [${deps.join(', ')}]);`,
          );
        } else {
          bodyLines.push(
            `const ${varName} = useCallback(${expr}, [${deps.join(', ')}]);`,
          );
        }
      }
    }

    // Custom Hooks calls
    for (const chNode of customHookNodes) {
      const ch = chNode.data as CustomHookNodeData;
      if (!ch.includeCallInComponent) continue;
      const fnName = normalizeHookName(ch.hookName);
      const lhs = ch.destructureReturn.trim() || 'customResult';
      bodyLines.push(`const ${lhs} = ${fnName}(${ch.callArgs});`);
    }

    // JS Variables (component scope)
    for (const vNode of componentScopeJsVars) {
      bodyLines.push(emitJsVarLine(vNode));
    }

    // JS Functions / IIFE / Generators
    for (const fNode of jsFunctionNodes) {
      bodyLines.push('');
      bodyLines.push(emitJsFunctionBlock(fNode));
    }

    // Standalone Promise helpers (when not triggered by flow)
    for (const pNode of jsPromiseNodes) {
      if (incoming(pNode.id, 'trigger-in').length === 0) {
        const pd = pNode.data as JsPromiseNodeData;
        const helperName = sanitizeIdent(`run${toPascalCase(pd.varName || 'async')}`, 'runAsync');
        const resVar = sanitizeIdent(pd.varName || 'result', 'result');
        const expr = pd.asyncExpr.trim() || 'Promise.resolve()';
        bodyLines.push('');
        if (pd.mode === 'promiseChain') {
          bodyLines.push(`const ${helperName} = () =>`);
          bodyLines.push(`  ${expr}`);
          bodyLines.push(`    .then((${resVar}) => {`);
          if (pd.thenCode.trim()) bodyLines.push(indentLines(pd.thenCode.trim(), 6));
          bodyLines.push('    })');
          bodyLines.push('    .catch((err) => {');
          if (pd.catchCode.trim()) bodyLines.push(indentLines(pd.catchCode.trim(), 6));
          bodyLines.push('    });');
        } else {
          const awaited =
            pd.mode === 'promiseAll' ? `await Promise.all([${expr}])` : `await ${expr}`;
          bodyLines.push(`const ${helperName} = async () => {`);
          bodyLines.push('  try {');
          bodyLines.push(`    const ${resVar} = ${awaited};`);
          if (pd.thenCode.trim()) bodyLines.push(indentLines(pd.thenCode.trim(), 4));
          bodyLines.push('  } catch (err) {');
          if (pd.catchCode.trim()) bodyLines.push(indentLines(pd.catchCode.trim(), 4));
          bodyLines.push('  }');
          bodyLines.push('};');
        }
      }
    }

    // useEffect hooks
    for (const eNode of useEffectNodes) {
      const ed = eNode.data as UseEffectNodeData;
      const deps = collectDepsForNode(eNode.id, ed.deps);
      const flowCtx = { usesAwait: false };
      const flowStmts = emitFlowFromPort(eNode.id, 'flow-out', new Set(), flowCtx);
      const effectParts: string[] = [];
      if (ed.bodyCode.trim()) effectParts.push(ed.bodyCode.trim());
      if (flowStmts.length > 0) {
        if (flowCtx.usesAwait) {
          effectParts.push(`(async () => {\n${indentLines(flowStmts.join('\n'), 2)}\n})();`);
        } else {
          effectParts.push(...flowStmts);
        }
      }
      if (ed.cleanupCode.trim()) {
        effectParts.push(`return () => {\n${indentLines(ed.cleanupCode.trim(), 2)}\n};`);
      }
      if (effectParts.length === 0) effectParts.push('// side effect');

      bodyLines.push('');
      bodyLines.push(`useEffect(() => {`);
      bodyLines.push(indentLines(effectParts.join('\n'), 2));
      bodyLines.push(`}, [${deps.join(', ')}]);`);
    }

    // Event handlers
    for (const evNode of eventHandlerNodes) {
      const ed = evNode.data as EventHandlerNodeData;
      const fnName = sanitizeIdent(ed.handlerName || 'handleEvent', 'handleEvent');
      const flowCtx = { usesAwait: false };
      const flowStmts = emitFlowFromPort(evNode.id, 'flow-out', new Set(), flowCtx);
      const handlerBody: string[] = [];

      if (ed.preventDefault) {
        handlerBody.push('e.preventDefault();');
      }
      if (ed.customBody.trim()) {
        handlerBody.push(ed.customBody.trim());
      }
      handlerBody.push(...flowStmts);

      const joinedBody = handlerBody.join('\n');
      const usesEventArg = ed.preventDefault || /\be\b/.test(joinedBody);
      let paramStr = '';
      if (usesEventArg) {
        if (!isTs) {
          paramStr = 'e';
        } else if (ed.eventType === 'onChange') {
          paramStr = 'e: React.ChangeEvent<HTMLInputElement>';
        } else if (ed.eventType === 'onSubmit') {
          paramStr = 'e: React.FormEvent';
        } else if (ed.eventType === 'onKeyDown') {
          paramStr = 'e: React.KeyboardEvent';
        } else {
          paramStr = 'e: React.MouseEvent';
        }
      }

      const asyncKw = flowCtx.usesAwait ? 'async ' : '';
      bodyLines.push('');
      bodyLines.push(`const ${fnName} = ${asyncKw}(${paramStr}) => {`);
      if (joinedBody.trim()) {
        bodyLines.push(indentLines(joinedBody, 2));
      }
      bodyLines.push('};');
    }

    let componentHasReturn = false;
    if (compNode) {
      const flowCtx: { usesAwait: boolean; hasReturn: boolean } = {
        usesAwait: false,
        hasReturn: false,
      };
      const renderFlowNode =
        nodes.find(
        (node) => node.type === 'renderFlow' && node.parentId === compNode.id,
        ) ??
        nodes.find(
          (node) => node.type === 'renderFlow' && node.parentId === undefined,
        );
      const flowStmts = emitFlowFromPort(
        renderFlowNode?.id ?? compNode.id,
        'flow-out',
        new Set(),
        flowCtx,
      );
      componentHasReturn = flowCtx.hasReturn;
      if (flowStmts.length > 0) {
        if (flowCtx.usesAwait) {
          bodyLines.push('');
          bodyLines.push(`(async () => {\n${indentLines(flowStmts.join('\n'), 2)}\n})();`);
        } else {
          bodyLines.push(...flowStmts);
        }
      }
    }

    // Root JSX
    let rootJsx = '';
    let rootReturnExpr = '';
    if (compNode) {
      const renderNode = nodes.find((node) => node.type === 'componentRender');
      if (renderNode) {
        const renderEdges = incoming(renderNode.id, 'jsx-in').sort((a, b) => {
          const na = nodeMap.get(a.source);
          const nb = nodeMap.get(b.source);
          return (na?.position.y ?? 0) - (nb?.position.y ?? 0);
        });
        const onlyRenderEdge = renderEdges.length === 1 ? renderEdges[0] : undefined;
        const returnSource = onlyRenderEdge
          ? nodeMap.get(onlyRenderEdge.source)
          : undefined;
        const returnSourceData =
          returnSource?.type === 'jsFunction'
            ? (returnSource.data as JsFunctionNodeData)
            : undefined;
        const returnEdge =
          onlyRenderEdge?.sourceHandle === 'result-out' &&
          returnSourceData !== undefined &&
          ['iife', 'arrow', 'function'].includes(returnSourceData.fnKind)
            ? onlyRenderEdge
            : undefined;
        if (returnEdge) {
          rootReturnExpr = resolveStateExpr(returnEdge.source);
        }
        const renderedRoots = returnEdge
          ? []
          : renderEdges
              .map((edge) => renderJsx(edge.source, new Set()))
              .filter(Boolean);
        if (renderedRoots.length === 1) {
          rootJsx = renderedRoots[0];
        } else if (renderedRoots.length > 1) {
          rootJsx = `<>\n${indentLines(renderedRoots.join('\n'), 2)}\n</>`;
        }
        if (
          renderedRoots.length === 0 &&
          !componentHasReturn &&
          !rootReturnExpr
        ) {
          bodyLines.push('');
          bodyLines.push('return null;');
          lines.push(indentLines(bodyLines.join('\n'), 2));
          lines.push('}');
          return lines.join('\n');
        }
      } else {
        const jsxIn = incoming(compNode.id, 'jsx-in')[0];
        if (jsxIn) rootJsx = renderJsx(jsxIn.source, new Set());
      }
    }
    if (!rootJsx && !rootReturnExpr) {
      // Fallback: find any jsxElement / condition(jsx) not feeding into another jsx node
      const topLevelJsx = nodes.filter(
        (n) =>
          (n.type === 'jsxElement' ||
            (n.type === 'condition' && (n.data as ConditionNodeData).mode === 'jsx') ||
            (n.type === 'switchBlock' && (n.data as SwitchNodeData).mode === 'jsx') ||
            n.type === 'listMap') &&
          outgoing(n.id).length === 0,
      );
      if (topLevelJsx.length === 1) {
        rootJsx = renderJsx(topLevelJsx[0].id, new Set());
      } else if (topLevelJsx.length > 1) {
        const inner = topLevelJsx
          .sort((a, b) => a.position.y - b.position.y)
          .map((n) => renderJsx(n.id, new Set()))
          .join('\n');
        rootJsx = `<>\n${indentLines(inner, 2)}\n</>`;
      } else {
        rootJsx = '<div className="p-4 text-slate-400">Connect a JSX Element to Component</div>';
      }
    }
    if (!componentHasReturn) {
      if (rootReturnExpr) {
        bodyLines.push('');
        bodyLines.push(`return ${rootReturnExpr};`);
      } else {
        if (rootJsx.startsWith('{') && rootJsx.endsWith('}')) {
          rootJsx = `<>\n${indentLines(rootJsx, 2)}\n</>`;
        }

        bodyLines.push('');
        bodyLines.push('return (');
        bodyLines.push(indentLines(rootJsx, 2));
        bodyLines.push(');');
      }
    }

    lines.push(indentLines(bodyLines.join('\n'), 2));
    lines.push('}');
    return lines.join('\n');
  };

  // --- 5. Assemble Files ---
  const files: GeneratedFile[] = [];
  const mainExt = isTs ? 'tsx' : 'jsx';
  const storeExt = isTs ? 'ts' : 'js';

  if (storeNodes.length > 0 && options.modularStore) {
    files.push({
      filename: `store.${storeExt}`,
      language: storeExt,
      content: storeBlocks.join('\n\n') + '\n',
    });
  }

  if (customHookBlocks.length > 0 && options.modularStore) {
    const hookImpList = Array.from(customHookReactImports).sort();
    const hookFileHeader =
      hookImpList.length > 0
        ? `import { ${hookImpList.join(', ')} } from 'react';\n\n`
        : '';
    files.push({
      filename: `hooks.${storeExt}`,
      language: storeExt,
      content: hookFileHeader + customHookBlocks.join('\n\n') + '\n',
    });
  }

  if (cssModuleUsed) {
    files.push({
      filename: 'styles.module.css',
      language: 'css',
      content: cssModuleRules.join('\n\n') + '\n',
    });
  }

  const mainLines: string[] = [];
  const hookList = Array.from(hooksImports).sort();
  if (hookList.length > 0) {
    mainLines.push(`import React, { ${hookList.join(', ')} } from 'react';`);
  } else {
    mainLines.push(`import React from 'react';`);
  }

  const componentImportName = componentNodes[0]
    ? toPascalCase(
        (componentNodes[0].data as ComponentNodeData).name || 'App',
        'App',
      )
    : 'App';
  const componentImports = new Map<string, boolean>();
  for (const instanceNode of componentInstanceNodes) {
    const instance = instanceNode.data as ComponentInstanceNodeData;
    const name = toPascalCase(instance.componentName || instance.label, 'Child');
    if (name !== componentImportName) {
      componentImports.set(name, instance.componentExportDefault ?? true);
    }
  }
  for (const [name, isDefault] of componentImports) {
    mainLines.push(
      isDefault
        ? `import ${name} from './${name}';`
        : `import { ${name} } from './${name}';`,
    );
  }

  if (storeNodes.length > 0 && options.modularStore) {
    mainLines.push(
      `import { ${storeImportsToApp.join(', ')} } from './store';`,
    );
  }
  if (customHookBlocks.length > 0 && options.modularStore) {
    mainLines.push(
      `import { ${customHookNamesToImport.join(', ')} } from './hooks';`,
    );
  }
  if (cssModuleUsed) {
    mainLines.push(`import styles from './styles.module.css';`);
  }

  mainLines.push('');

  if (moduleScopeJsVars.length > 0) {
    for (const mv of moduleScopeJsVars) {
      mainLines.push(emitJsVarLine(mv));
    }
    mainLines.push('');
  }

  const globalCode = jsCodeNodes
    .map((node) => node.data as JsCodeNodeData)
    .filter((data) => data.scope === 'global')
    .map((data) => data.code.trim())
    .filter(Boolean);
  if (globalCode.length > 0) {
    mainLines.push(globalCode.join('\n\n'));
    mainLines.push('');
  }

  if (storeNodes.length > 0 && !options.modularStore) {
    mainLines.push(storeBlocks.join('\n\n'));
    mainLines.push('');
  }

  if (customHookBlocks.length > 0 && !options.modularStore) {
    mainLines.push(customHookBlocks.join('\n\n'));
    mainLines.push('');
  }

  if (componentNodes.length === 0) {
    warnings.push('No Component node on canvas — wrapped JSX in default App().');
    mainLines.push(buildComponentCode(undefined));
  } else {
    componentNodes.forEach((cNode, idx) => {
      if (idx > 0) mainLines.push('');
      mainLines.push(buildComponentCode(cNode));
    });
  }

  const primaryCompName =
    componentNodes.length > 0
      ? toPascalCase((componentNodes[0].data as ComponentNodeData).name || 'App', 'App')
      : 'App';

  files.unshift({
    filename: `${primaryCompName}.${mainExt}`,
    language: mainExt,
    content: mainLines.join('\n') + '\n',
  });

  return { files, warnings };
}

export function generateCodeFromProject(
  project: StudioProject,
  options: CodegenOptions,
): CodegenResult {
  const definitions = new Map(project.components.map((component) => [component.id, component]));
  const componentNames = new Map<string, string>();
  const usedNames = new Set<string>();
  const warnings: string[] = [];

  for (const component of project.components) {
    const baseName = toPascalCase(component.name || 'Component', 'Component');
    let name = baseName;
    let suffix = 2;
    while (usedNames.has(name)) {
      name = `${baseName}${suffix}`;
      suffix += 1;
    }
    if (name !== baseName) {
      warnings.push(`Component name "${component.name}" is duplicated; generated as "${name}".`);
    }
    usedNames.add(name);
    componentNames.set(component.id, name);
  }

  const files: GeneratedFile[] = [];
  const storeExt = options.language === 'typescript' ? 'ts' : 'js';
  const mainExt = options.language === 'typescript' ? 'tsx' : 'jsx';
  const rootComponent = definitions.get(project.rootComponentId);
  const orderedComponents = rootComponent
    ? [rootComponent, ...project.components.filter((item) => item.id !== rootComponent.id)]
    : project.components;

  for (const component of orderedComponents) {
    const componentName = componentNames.get(component.id) || 'Component';
    const instances = project.components.flatMap((parent) =>
      parent.nodes
        .filter((node) => node.type === 'componentInstance')
        .map((node) => ({
          node,
          edges: parent.edges,
        })),
    ).filter(
      ({ node }) =>
        (node.data as ComponentInstanceNodeData).componentId === component.id,
    );
    const needsChildrenProp = instances.some(({ node, edges }) =>
      edges.some(
        (edge) => edge.target === node.id && edge.targetHandle === 'children-in',
      ),
    );
    const needsRefProp = instances.some(({ node, edges }) =>
      edges.some((edge) => edge.target === node.id && edge.targetHandle === 'ref-in'),
    );
    const componentProps = (component.props ?? []).filter((prop) => prop.name !== 'key');
    if (needsChildrenProp && !componentProps.some((prop) => prop.name === 'children')) {
      componentProps.push({
        id: `${component.id}-children-prop`,
        name: 'children',
        type: 'React.ReactNode',
        defaultValue: '',
      });
    }
    if (needsRefProp && !componentProps.some((prop) => prop.name === 'ref')) {
      componentProps.push({
        id: `${component.id}-ref-prop`,
        name: 'ref',
        type: 'React.Ref<any>',
        defaultValue: '',
      });
    }

    const hydratedNodes = component.nodes.map((node) => {
      if (node.type !== 'componentInstance') return node;

      const instance = node.data as ComponentInstanceNodeData;
      const definition = definitions.get(instance.componentId);
      if (!definition) {
        warnings.push(
          `Component instance "${instance.label}" references a missing component definition.`,
        );
        return node;
      }

      const existingBindings = new Map(
        (instance.props ?? []).map((prop) => [prop.id, prop]),
      );
      const bindingsByName = new Map(
        (instance.props ?? []).map((prop) => [prop.name, prop]),
      );
      const props = (definition.props ?? []).map((prop) => {
        const existing = existingBindings.get(prop.id) || bindingsByName.get(prop.name);
        return {
          ...prop,
          expression:
            existing?.expression === existing?.defaultValue
              ? prop.defaultValue
              : existing?.expression ?? prop.defaultValue,
        };
      });

      return {
        ...node,
        data: {
          ...instance,
          label: componentNames.get(definition.id) || definition.name,
          componentName: componentNames.get(definition.id) || definition.name,
          componentExportDefault: definition.exportDefault,
          props,
        },
      };
    });

    const rootNode: StudioNode = {
      id: `${component.id}-metadata`,
      type: 'component',
      position: { x: -10000, y: -10000 },
      data: {
        label: component.name,
        name: componentName,
        props: componentProps,
        exportDefault: component.exportDefault,
      },
    };
    const generated = generateCodeFromGraph(
      [...hydratedNodes, rootNode],
      component.edges,
      options,
    );
    warnings.push(...generated.warnings);

    for (const file of generated.files) {
      let filename = file.filename;
      let content = file.content;

      if (filename === `store.${storeExt}`) {
        filename = `${componentName}.store.${storeExt}`;
      } else if (filename === `hooks.${storeExt}`) {
        filename = `${componentName}.hooks.${storeExt}`;
      } else if (filename === 'styles.module.css') {
        filename = `${componentName}.styles.module.css`;
      } else if (filename === `${componentName}.${mainExt}`) {
        content = content
          .replace(/from ['"]\.\/store['"]/g, `from './${componentName}.store'`)
          .replace(/from ['"]\.\/hooks['"]/g, `from './${componentName}.hooks'`)
          .replace(
            /from ['"]\.\/styles\.module\.css['"]/g,
            `from './${componentName}.styles.module.css'`,
          );
      }

      files.push({ ...file, filename, content });
    }
  }

  return { files, warnings };
}
