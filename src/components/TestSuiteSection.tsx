import React, { useState } from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { TestCaseResult, run18TestVerification } from '../engine/dsaVault';

export const TestSuiteSection: React.FC = () => {
  const [results, setResults] = useState<TestCaseResult[]>(() =>
    run18TestVerification()
  );
  const [lastRunTime, setLastRunTime] = useState<string>('Initial verification');

  const handleRunTests = () => {
    const fresh = run18TestVerification();
    setResults(fresh);
    setLastRunTime(new Date().toLocaleTimeString());
  };

  const passCount = results.filter((r) => r.passed).length;

  return (
    <section id="tests" className="py-14 border-t border-slate-200">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 text-balance">
            03. 18-Case Verification Matrix (Chapter 6)
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Every test case from Sessions A–D executed directly against the in-browser DSA engine, matching the C99 GCC + AddressSanitizer/UBSan test suite.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Passed: <strong className="text-emerald-700">{passCount}/{results.length}</strong> · Last run: {lastRunTime}
          </span>
          <button
            type="button"
            onClick={handleRunTests}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Re-run All 18 Tests</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-14">No.</th>
                <th className="py-3 px-4 w-64">Test Case</th>
                <th className="py-3 px-4">Observed Output</th>
                <th className="py-3 px-4 w-28">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {results.map((tc) => (
                <tr key={tc.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                    {String(tc.id).padStart(2, '0')}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {tc.title}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">
                    {tc.observed}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                        tc.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{tc.passed ? 'PASS' : 'FAIL'}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
