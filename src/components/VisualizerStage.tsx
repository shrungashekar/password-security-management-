import React from 'react';
import { ArrowRight, ArrowDown, Eye, Lock, Layers, List, Clock, HardDrive } from 'lucide-react';
import {
  AccountNode,
  MAX_RECENT,
  StackOp,
  bytesToHexPreview,
  hashString,
} from '../engine/dsaVault';

interface VisualizerStageProps {
  isUnlocked: boolean;
  accounts: AccountNode[];
  stack: StackOp[];
  queue: number[];
  nextId: number;
  highlightedIds: number[];
  revealedIds: number[];
  lastActionLabel: string;
  vaultBytes: Uint8Array | null;
  masterKey: string;
}

export const VisualizerStage: React.FC<VisualizerStageProps> = ({
  isUnlocked,
  accounts,
  stack,
  queue,
  nextId,
  highlightedIds,
  revealedIds,
  lastActionLabel,
  vaultBytes,
  masterKey,
}) => {
  const hexBytes = vaultBytes ? bytesToHexPreview(vaultBytes, 48) : [];
  const djb2Hex = masterKey
    ? `0x${hashString(masterKey).toString(16).padStart(8, '0').toUpperCase()}`
    : vaultBytes && vaultBytes.length >= 4
      ? `0x${Array.from(vaultBytes.slice(0, 4))
          .reverse()
          .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
          .join('')}`
      : '—';

  return (
    <div className="space-y-6">
      {/* Stage Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Live Data Structures Stage
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {lastActionLabel}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
          <span>
            State:{' '}
            <strong className={isUnlocked ? 'text-emerald-700' : 'text-amber-700'}>
              {isUnlocked ? 'UNLOCKED' : 'LOCKED'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Accounts: <strong className="text-slate-900">{isUnlocked ? accounts.length : '—'}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            nextId: <strong className="text-slate-900">{isUnlocked ? nextId : '—'}</strong>
          </span>
        </div>
      </div>

      {/* 1. Singly Linked List */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <List className="w-4 h-4 text-sky-600 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900">
              01. Singly Linked List (Account *head)
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            insertHead O(1) · find / detach O(n)
          </span>
        </div>

        {!isUnlocked ? (
          <div className="flex items-center gap-3 py-6 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-sm text-slate-600">
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Vault locked. Authenticate with the master password to decrypt and load nodes into the linked list.
            </span>
          </div>
        ) : accounts.length === 0 ? (
          <div className="flex items-center gap-3 py-5 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg font-mono text-xs text-slate-600">
            <span className="font-semibold text-slate-900">head</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <span className="px-2 py-1 bg-white border border-slate-200 rounded text-slate-500">
              NULL (0 nodes)
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center gap-2 min-w-max">
              <div className="flex flex-col items-center justify-center px-2.5 py-2 bg-slate-900 text-white rounded-lg font-mono text-xs shrink-0">
                <span>head</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

              {accounts.map((acc, index) => {
                const isHighlighted = highlightedIds.includes(acc.id);
                const isRevealed = revealedIds.includes(acc.id);
                return (
                  <React.Fragment key={acc.id}>
                    <div
                      className={`w-52 rounded-lg border p-3 transition-colors shrink-0 ${
                        isHighlighted
                          ? 'bg-sky-50/70 border-sky-400'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/80 font-mono text-xs">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          ID {acc.id}
                        </span>
                        <span className="text-slate-500">
                          {index === 0 ? 'head node' : `node ${index + 1}`}
                        </span>
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-slate-500 shrink-0">Site</span>
                          <span className="font-medium text-slate-900 truncate">
                            {acc.site}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-slate-500 shrink-0">User</span>
                          <span className="font-mono text-slate-700 truncate">
                            {acc.user}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 shrink-0">Pass</span>
                          <span className="font-mono text-slate-900 truncate inline-flex items-center gap-1">
                            {isRevealed ? (
                              <>
                                <Eye className="w-3 h-3 text-sky-600 shrink-0" />
                                <span>{acc.pass}</span>
                              </>
                            ) : (
                              '********'
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </React.Fragment>
                );
              })}

              <div className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg font-mono text-xs text-slate-500 shrink-0">
                NULL
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2 & 3. Stack (Undo) and Queue (Recent) side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Stack */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600 shrink-0" />
              <h3 className="text-base font-semibold text-slate-900">
                02. Undo Stack (Op *top)
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              LIFO · O(1) push/pop
            </span>
          </div>

          {!isUnlocked || stack.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-6 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg font-mono text-xs text-slate-500 text-center">
              {isUnlocked
                ? 'top -> NULL (Stack empty · session history)'
                : 'Session stack initializes empty on unlock'}
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {stack.map((frame, i) => (
                <div key={`${frame.type}-${frame.snap.id}-${i}`}>
                  <div
                    className={`rounded-lg border p-3 font-mono text-xs ${
                      i === 0
                        ? 'bg-sky-50/70 border-sky-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-slate-900">
                        {frame.type}
                      </span>
                      <span className="text-slate-500">
                        {i === 0 ? 'top' : `frame ${i + 1}`}
                      </span>
                    </div>
                    <div className="text-slate-700 truncate">
                      snap: ID {frame.snap.id} · {frame.snap.site}
                      {frame.type === 'OP_UPDATE'
                        ? ` (old: ${frame.snap.pass})`
                        : ''}
                    </div>
                  </div>
                  {i < stack.length - 1 && (
                    <div className="flex justify-center py-0.5">
                      <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Queue */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
              <h3 className="text-base font-semibold text-slate-900">
                03. Recent Queue (Max {MAX_RECENT})
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              FIFO · {isUnlocked ? queue.length : 0}/{MAX_RECENT} used
            </span>
          </div>

          {!isUnlocked || queue.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-6 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg font-mono text-xs text-slate-500 text-center">
              {isUnlocked
                ? 'qfront -> NULL (Search or update an account to enqueue)'
                : 'Session queue initializes empty on unlock'}
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                <span>front (oldest)</span>
                <span>rear (newest)</span>
              </div>
              <div className="space-y-2">
                {Array.from({ length: MAX_RECENT }).map((_, slot) => {
                  const id = queue[slot];
                  const acc = id ? accounts.find((a) => a.id === id) : undefined;
                  const isFront = slot === 0 && id !== undefined;
                  const isRear =
                    slot === queue.length - 1 && id !== undefined;
                  return (
                    <div
                      key={slot}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border font-mono text-xs ${
                        id !== undefined
                          ? 'bg-slate-50 border-slate-200 text-slate-900'
                          : 'bg-white border-dashed border-slate-200 text-slate-400'
                      }`}
                    >
                      <span className="tabular-nums truncate">
                        {id !== undefined
                          ? `${slot + 1}. [ID ${id}] ${acc ? acc.site : 'Unknown'}`
                          : `${slot + 1}. Empty slot`}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {isFront && isRear
                          ? 'front / rear'
                          : isFront
                            ? 'qfront'
                            : isRear
                              ? 'qrear'
                              : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 4. Binary Vault Inspector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-sky-600 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900">
              04. Binary Vault Stream (vault.dat)
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
            <span>
              32-bit djb2: <strong className="text-slate-900">{djb2Hex}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Size:{' '}
              <strong className="text-slate-900">
                {vaultBytes ? `${vaultBytes.length} bytes` : 'Not saved'}
              </strong>
            </span>
          </div>
        </div>

        {vaultBytes ? (
          <div className="space-y-2">
            <div className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-xs leading-relaxed overflow-x-auto">
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                {hexBytes.map((byte, idx) => (
                  <span
                    key={idx}
                    className={
                      idx < 4
                        ? 'text-sky-400 font-semibold'
                        : 'text-slate-300'
                    }
                    title={
                      idx < 4
                        ? '4-byte 32-bit djb2 master hash header'
                        : 'Repeating XOR scrambled payload byte'
                    }
                  >
                    {byte}
                  </span>
                ))}
                {vaultBytes.length > 48 && (
                  <span className="text-slate-500">
                    ... (+{vaultBytes.length - 48} more bytes)
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500">
              First 4 bytes (highlighted in blue) store the little-endian 32-bit djb2 master password hash; remaining bytes store the repeating-XOR scrambled account records.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-3">
            No saved vault stream yet. Create a master password or click Save Vault to inspect the encrypted byte layout.
          </p>
        )}
      </section>
    </div>
  );
};
