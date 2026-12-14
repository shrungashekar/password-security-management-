import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import cSourceCode from '../../password_manager.c?raw';

const SECTION_MARKERS = [
  { id: 'all', label: 'Full File' },
  { id: '1.', label: '1. Headers' },
  { id: '2.', label: '2. Linked List' },
  { id: '3.', label: '3. Stack' },
  { id: '4.', label: '4. Queue' },
  { id: '5.', label: '5. Security' },
  { id: '6.', label: '6. Generator' },
  { id: '7.', label: '7. File I/O' },
  { id: '8.', label: '8. Validation' },
  { id: '9.', label: '9. Accounts' },
  { id: '10.', label: '10. Undo' },
  { id: '11.', label: '11. Menu' },
  { id: '12.', label: '12. Cleanup' },
];

export const SourceCodeSection: React.FC = () => {
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [copied, setCopied] = useState(false);

  const displayedCode = React.useMemo(() => {
    if (selectedSection === 'all') {
      return cSourceCode;
    }
    const marker = `* ${selectedSection} `;
    const startIdx = cSourceCode.indexOf(marker);
    if (startIdx === -1) {
      return cSourceCode;
    }
    const blockStart = cSourceCode.lastIndexOf('/*', startIdx);
    const nextSectionIdx = cSourceCode.indexOf(
      '/* =========================================================================\n * ',
      startIdx
    );
    return nextSectionIdx === -1
      ? cSourceCode.slice(blockStart)
      : cSourceCode.slice(blockStart, nextSectionIdx).trimEnd();
  }, [selectedSection]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownload = () => {
    const blob = new Blob([cSourceCode], { type: 'text/x-csrc;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'password_manager.c';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="source" className="py-14 border-t border-slate-200">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 text-balance">
            04. Standard C99 Source Code (password_manager.c)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Warning-free under{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              gcc -Wall -Wextra -std=c99
            </code>{' '}
            and verified with{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              -fsanitize=address,undefined
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .c</span>
          </button>
        </div>
      </div>

      {/* Section Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-100 rounded-lg mb-4">
        {SECTION_MARKERS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setSelectedSection(sec.id)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSection === sec.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>password_manager.c</span>
          <span>{displayedCode.split('\n').length} lines</span>
        </div>
        <pre className="p-4 overflow-x-auto max-h-[520px] text-xs font-mono leading-relaxed">
          <code>{displayedCode}</code>
        </pre>
      </div>
    </section>
  );
};
