import React, { Component, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileCode,
  Play,
  RefreshCw,
} from 'lucide-react';
import { transform } from 'sucrase';
import type { CodegenOptions, CodegenResult } from '../types/flow';

interface CodeAndPreviewPanelProps {
  codegen: CodegenResult;
  options: CodegenOptions;
  onChangeOptions: (opts: CodegenOptions) => void;
}

class PreviewErrorBoundary extends Component<
  { children: React.ReactNode; resetKey: string },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode; resetKey: string }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs text-rose-200">
          <div className="mb-1 font-semibold">Runtime Preview Error</div>
          <pre className="whitespace-pre-wrap font-mono text-[11px] text-rose-300">
            {this.state.error.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function compileLiveComponent(
  codegen: CodegenResult,
): { Component: React.ComponentType | null; cssText: string; error: string | null } {
  try {
    const mainFile = codegen.files.find(
      (f) => f.filename.endsWith('.tsx') || f.filename.endsWith('.jsx'),
    );
    const storeFile = codegen.files.find(
      (f) => f.filename.startsWith('store.'),
    );
    const hooksFile = codegen.files.find(
      (f) => f.filename.startsWith('hooks.'),
    );
    const cssFile = codegen.files.find((f) => f.filename.endsWith('.css'));

    if (!mainFile) {
      return { Component: null, cssText: '', error: 'No component file generated.' };
    }

    let storeExports: Record<string, unknown> = {};
    if (storeFile) {
      const storeTransformed = transform(storeFile.content, {
        transforms: ['typescript', 'imports'],
      }).code;
      const storeModule = { exports: {} as Record<string, unknown> };
      const storeFn = new Function('exports', 'module', 'require', storeTransformed);
      storeFn(storeModule.exports, storeModule, () => ({}));
      storeExports = storeModule.exports;
    }

    let hooksExports: Record<string, unknown> = {};
    if (hooksFile) {
      const hooksTransformed = transform(hooksFile.content, {
        transforms: ['typescript', 'imports'],
      }).code;
      const hooksModule = { exports: {} as Record<string, unknown> };
      const hooksFn = new Function('exports', 'module', 'require', hooksTransformed);
      hooksFn(hooksModule.exports, hooksModule, (m: string) =>
        m === 'react' ? React : {},
      );
      hooksExports = hooksModule.exports;
    }

    const stylesProxy = new Proxy(
      {},
      {
        get(_target, prop) {
          return String(prop);
        },
      },
    );

    const customRequire = (mod: string) => {
      if (mod === 'react') return React;
      if (mod === './store') return storeExports;
      if (mod === './hooks') return hooksExports;
      if (mod === './styles.module.css') return { default: stylesProxy, ...stylesProxy };
      return {};
    };

    const appTransformed = transform(mainFile.content, {
      transforms: ['typescript', 'jsx', 'imports'],
    }).code;

    const appModule = { exports: {} as Record<string, unknown> };
    const appFn = new Function('exports', 'module', 'require', 'React', appTransformed);
    appFn(appModule.exports, appModule, customRequire, React);

    const exported =
      (appModule.exports.default as React.ComponentType | undefined) ||
      (Object.values(appModule.exports).find(
        (v) => typeof v === 'function',
      ) as React.ComponentType | undefined);

    if (!exported) {
      return {
        Component: null,
        cssText: cssFile?.content || '',
        error: 'No React component exported from generated module.',
      };
    }

    return {
      Component: exported,
      cssText: cssFile?.content || '',
      error: null,
    };
  } catch (err) {
    return {
      Component: null,
      cssText: '',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export const CodeAndPreviewPanel: React.FC<CodeAndPreviewPanelProps> = ({
  codegen,
  options,
  onChangeOptions,
}) => {
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('code');
  const [selectedFilename, setSelectedFilename] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [previewMountKey, setPreviewMountKey] = useState(0);

  useEffect(() => {
    if (
      codegen.files.length > 0 &&
      !codegen.files.some((f) => f.filename === selectedFilename)
    ) {
      setSelectedFilename(codegen.files[0].filename);
    }
  }, [codegen.files, selectedFilename]);

  const currentFile =
    codegen.files.find((f) => f.filename === selectedFilename) || codegen.files[0];

  const previewSourceKey = JSON.stringify(
    codegen.files.map((file) => [file.filename, file.content]),
  );
  const compiled = useMemo(() => {
    if (activeTab !== 'preview') return null;
    return compileLiveComponent(codegen);
  }, [activeTab, previewSourceKey]);

  const handleCopy = async () => {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadFile = () => {
    if (!currentFile) return;
    const blob = new Blob([currentFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    codegen.files.forEach((f) => {
      const blob = new Blob([f.content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.filename;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  return (
    <div className="flex h-full flex-col bg-slate-950">
      {/* Top Tabs + Options */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-3 py-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-950 p-0.5 border border-slate-800">
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              activeTab === 'code'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              activeTab === 'preview'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            Live Preview
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={options.language}
            onChange={(e) =>
              onChangeOptions({
                ...options,
                language: e.target.value as CodegenOptions['language'],
              })
            }
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="typescript">TypeScript (.tsx)</option>
            <option value="javascript">JavaScript (.jsx)</option>
          </select>

          <button
            onClick={() =>
              onChangeOptions({ ...options, modularStore: !options.modularStore })
            }
            title="Toggle separate store.ts vs single file"
            className={`rounded-md border px-2 py-1 text-[11px] transition ${
              options.modularStore
                ? 'border-indigo-500/50 bg-indigo-950/60 text-indigo-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {options.modularStore ? 'Modular' : 'Single File'}
          </button>
        </div>
      </div>

      {/* Warnings */}
      {codegen.warnings.length > 0 && (
        <div className="border-b border-amber-500/30 bg-amber-950/30 px-3 py-1.5 text-[11px] text-amber-300">
          {codegen.warnings.map((w, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'code' ? (
        <>
          {/* File Tabs + Actions */}
          <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/40 px-2 py-1.5">
            <div className="flex items-center gap-1 overflow-x-auto">
              {codegen.files.map((file) => (
                <button
                  key={file.filename}
                  onClick={() => setSelectedFilename(file.filename)}
                  className={`flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition ${
                    currentFile?.filename === file.filename
                      ? 'bg-slate-800 text-indigo-300 border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileCode className="h-3 w-3" />
                  {file.filename}
                </button>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-1 pl-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                onClick={handleDownloadFile}
                title="Download current file"
                className="rounded border border-slate-700/80 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              {codegen.files.length > 1 && (
                <button
                  onClick={handleDownloadAll}
                  title="Download all generated files"
                  className="rounded border border-indigo-500/40 bg-indigo-950/60 px-2 py-1 text-[10px] font-medium text-indigo-300 hover:bg-indigo-900/60"
                >
                  All ({codegen.files.length})
                </button>
              )}
            </div>
          </div>

          {/* Code Viewer with line numbers */}
          <div className="flex-1 overflow-auto bg-[#060911] p-3 font-mono text-[12px] leading-relaxed">
            {currentFile && (
              <table className="w-full border-collapse">
                <tbody>
                  {currentFile.content.split('\n').map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/50">
                      <td className="w-9 select-none pr-3 text-right text-[11px] text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        /* LIVE PREVIEW */
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/40 px-3 py-1.5 text-[11px] text-slate-400">
            <span>Interactive Sandbox (transpiled live from visual graph)</span>
            <button
              onClick={() => setPreviewMountKey((k) => k + 1)}
              className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
            >
              <RefreshCw className="h-3 w-3" /> Reset State
            </button>
          </div>
          <div className="flex-1 overflow-auto bg-slate-950 p-6">
            {compiled?.cssText && <style>{compiled.cssText}</style>}
            {compiled?.error ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs text-rose-200">
                <div className="mb-1 font-semibold">Compilation Error</div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] text-rose-300">
                  {compiled.error}
                </pre>
              </div>
            ) : compiled?.Component ? (
              <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-slate-800 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] p-6">
                <PreviewErrorBoundary resetKey={`${previewMountKey}-${codegen.files[0]?.content}`}>
                  <compiled.Component key={previewMountKey} />
                </PreviewErrorBoundary>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
