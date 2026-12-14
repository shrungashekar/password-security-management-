import React from 'react';
import { COMPLEXITY_ROWS, KNOWN_LIMITATIONS } from '../data/projectSpec';

export const ArchitectureSection: React.FC = () => {
  return (
    <section id="architecture" className="py-14 border-t border-slate-200">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 text-balance">
          02. System Architecture &amp; Complexity Analysis
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Three fundamental linear data structures linked strictly by integer account IDs so deletions never leave dangling pointers across modules.
        </p>
      </div>

      {/* Complexity Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-10">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Time Complexity Matrix (Table 4.2)
          </h3>
          <span className="text-xs font-mono text-slate-500">
            n = accounts · C = 5 queue capacity
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Operation</th>
                <th className="py-3 px-5">Data Structure</th>
                <th className="py-3 px-5">Complexity</th>
                <th className="py-3 px-5">Engineering Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {COMPLEXITY_ROWS.map((row) => (
                <tr key={row.operation} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5 font-medium text-slate-900">
                    {row.operation}
                  </td>
                  <td className="py-3 px-5 text-slate-600">{row.structure}</td>
                  <td className="py-3 px-5 font-mono tabular-nums font-semibold text-sky-700">
                    {row.timeComplexity}
                  </td>
                  <td className="py-3 px-5 text-slate-600">{row.remark}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vault Format & Known Limitations (2-column whitespace split) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Binary Vault File Format (vault.dat)
          </h3>
          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            On startup, the authentication module reads the first 4 bytes of{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              vault.dat
            </code>{' '}
            and compares them with the 32-bit djb2 hash of the entered master password before touching or loading any account data.
          </p>
          <div className="bg-slate-900 text-slate-100 rounded-lg p-4 font-mono text-xs leading-relaxed space-y-2 overflow-x-auto">
            <div className="text-sky-400">[Bytes 0..3] uint32_t djb2_hash(masterKey)</div>
            <div className="text-slate-300">[Bytes 4..N] xorCrypt(plaintext_buffer, masterKey)</div>
            <div className="pt-2 border-t border-slate-700 text-slate-400">
              Plaintext before XOR:
              <br />
              &lt;nextId&gt;
              <br />
              &lt;id&gt;|&lt;site&gt;|&lt;username&gt;|&lt;password&gt;
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Known Educational Limitations (Chapter 7)
          </h3>
          <dl className="divide-y divide-slate-200/80">
            {KNOWN_LIMITATIONS.map((lim) => (
              <div key={lim.title} className="py-2.5 first:pt-0 last:pb-0">
                <dt className="text-sm font-medium text-slate-900">
                  {lim.title}
                </dt>
                <dd className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {lim.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};
