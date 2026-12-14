import { useCallback, useEffect, useState } from 'react';
import { VisualizerStage } from './components/VisualizerStage';
import { ConsoleController } from './components/ConsoleController';
import { ArchitectureSection } from './components/ArchitectureSection';
import { TestSuiteSection } from './components/TestSuiteSection';
import { SourceCodeSection } from './components/SourceCodeSection';
import { TEAM_INFO } from './data/projectSpec';
import {
  DEFAULT_PWD_LEN,
  MAX_AUTH_ATTEMPTS,
  MAX_PWD_LEN,
  MIN_PWD_LEN,
  STORAGE_KEY,
  VaultState,
  addAccountOp,
  createEmptyState,
  deleteAccountOp,
  deserializeVault,
  generateStrongPassword,
  searchAccountsOp,
  serializeVault,
  undoOp,
  updatePasswordOp,
  validateField,
  validateMasterPassword,
} from './engine/dsaVault';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function buildSeededDemoState(): {
  state: VaultState;
  bytes: Uint8Array;
  master: string;
} {
  const master = 'master123';
  let s = createEmptyState();
  s = addAccountOp(s, 'Instagram', 'rahul.dev', 'Insta@2026').state;
  s = addAccountOp(s, 'Gmail', 'rahul@gmail.com', '7y&3O&1jdWzE').state;
  s = addAccountOp(s, 'GitHub', 'rahuldev', 'Git#Hub99').state;
  s = searchAccountsOp(s, 'mail').state;
  s = updatePasswordOp(s, 1, 'NewInsta#77').state;
  const bytes = serializeVault(s.accounts, s.nextId, master);
  return { state: s, bytes, master };
}

export default function App() {
  const [vaultBytes, setVaultBytes] = useState<Uint8Array | null>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = base64ToBytes(stored);
      if (parsed) return parsed;
    }
    const seeded = buildSeededDemoState();
    localStorage.setItem(STORAGE_KEY, bytesToBase64(seeded.bytes));
    return seeded.bytes;
  });

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [masterKey, setMasterKey] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [state, setState] = useState<VaultState>(() => createEmptyState());

  const [highlightedIds, setHighlightedIds] = useState<number[]>([]);
  const [revealedIds, setRevealedIds] = useState<number[]>([]);
  const [lastActionLabel, setLastActionLabel] = useState(
    'Vault locked. Unlock with master123 or click Load Demo Session to inspect live data structures.'
  );
  const [logs, setLogs] = useState<string[]>([
    'WELCOME TO DSA PASSWORD MANAGER',
    'Vault file detected in browser storage. Enter master password (demo: master123).',
  ]);

  const appendLog = useCallback((...lines: string[]) => {
    setLogs((prev) => [...prev.slice(-45), ...lines]);
  }, []);

  useEffect(() => {
    if (vaultBytes) {
      localStorage.setItem(STORAGE_KEY, bytesToBase64(vaultBytes));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [vaultBytes]);

  const handleCreateVault = (pass1: string, pass2: string) => {
    const check = validateMasterPassword(pass1);
    if (!check.valid) {
      appendLog(check.error ?? 'Invalid master password.');
      setLastActionLabel(check.error ?? 'Invalid master password.');
      return;
    }
    if (pass1 !== pass2) {
      appendLog('Master passwords do not match. Try again.');
      setLastActionLabel('Master password confirmation mismatch.');
      return;
    }

    const fresh = createEmptyState();
    const bytes = serializeVault(fresh.accounts, fresh.nextId, pass1);
    setVaultBytes(bytes);
    setMasterKey(pass1);
    setState(fresh);
    setIsUnlocked(true);
    setFailedAttempts(0);
    setHighlightedIds([]);
    setRevealedIds([]);
    setLastActionLabel('New vault created and unlocked (0 accounts).');
    appendLog('New vault created.');
  };

  const handleUnlockVault = (pass: string) => {
    if (!vaultBytes) return;
    const loaded = deserializeVault(vaultBytes, pass);
    if (!loaded) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      appendLog(
        `Incorrect master password (attempt ${nextAttempts} of ${MAX_AUTH_ATTEMPTS}).`
      );
      if (nextAttempts >= MAX_AUTH_ATTEMPTS) {
        appendLog('Too many failed attempts. Exiting.');
        setLastActionLabel('Authentication locked out after 3 failed attempts.');
      } else {
        setLastActionLabel(
          `Incorrect master password (${nextAttempts} of ${MAX_AUTH_ATTEMPTS} attempts).`
        );
      }
      return;
    }

    setMasterKey(pass);
    setState({
      accounts: loaded.accounts,
      nextId: loaded.nextId,
      stack: [],
      queue: [],
    });
    setIsUnlocked(true);
    setFailedAttempts(0);
    setHighlightedIds([]);
    setRevealedIds([]);
    setLastActionLabel(
      `Access granted. Loaded ${loaded.accounts.length} account(s); session Stack and Queue initialized empty.`
    );
    appendLog(`Access granted. ${loaded.accounts.length} account(s) loaded.`);
  };

  const handleLoadDemoSession = () => {
    const seeded = buildSeededDemoState();
    setVaultBytes(seeded.bytes);
    setMasterKey(seeded.master);
    setState(seeded.state);
    setIsUnlocked(true);
    setFailedAttempts(0);
    setHighlightedIds([1]);
    setRevealedIds([]);
    setLastActionLabel(
      'Demo session unlocked (master123): 3 accounts in Linked List, 5 ops on Stack, IDs [2, 1] in Queue.'
    );
    appendLog(
      'Demo session loaded with master password "master123" (3 accounts).'
    );
    const el = document.getElementById('simulator');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetVault = () => {
    setVaultBytes(null);
    setMasterKey('');
    setIsUnlocked(false);
    setFailedAttempts(0);
    setState(createEmptyState());
    setHighlightedIds([]);
    setRevealedIds([]);
    setLastActionLabel('Vault wiped. Create a new master password to test first launch.');
    appendLog('No vault found. Create a new master password.');
  };

  const handleAddAccount = (
    site: string,
    user: string,
    passInput: string
  ): boolean => {
    const vSite = validateField(site);
    if (!vSite.valid) {
      appendLog(vSite.error ?? 'Invalid site.');
      setLastActionLabel(`Rejected add: ${vSite.error}`);
      return false;
    }
    const vUser = validateField(user);
    if (!vUser.valid) {
      appendLog(vUser.error ?? 'Invalid username.');
      setLastActionLabel(`Rejected add: ${vUser.error}`);
      return false;
    }
    const vPass = validateField(passInput);
    if (!vPass.valid) {
      appendLog(vPass.error ?? 'Invalid password.');
      setLastActionLabel(`Rejected add: ${vPass.error}`);
      return false;
    }

    const res = addAccountOp(state, site, user, passInput);
    setState(res.state);
    setHighlightedIds([res.added.id]);
    setRevealedIds([]);
    if (res.generated) {
      appendLog(`Generated password: ${res.added.pass}`);
    }
    appendLog(`Account added with ID ${res.added.id}.`);
    setLastActionLabel(
      `Inserted ID ${res.added.id} (${res.added.site}) at head in O(1) and pushed OP_ADD onto Stack.`
    );
    return true;
  };

  const handleDisplayAll = () => {
    setHighlightedIds([]);
    setRevealedIds([]);
    if (state.accounts.length === 0) {
      appendLog('No accounts in vault.');
      setLastActionLabel('Displayed linked list: 0 accounts.');
      return;
    }
    const lines = [
      'ID    Site                 Username             Password',
      ...state.accounts.map(
        (a) =>
          `${String(a.id).padEnd(5)} ${a.site.padEnd(20)} ${a.user.padEnd(20)} ********`
      ),
    ];
    appendLog(...lines);
    setLastActionLabel(
      `Traversed ${state.accounts.length} node(s) from head to NULL with masked passwords.`
    );
  };

  const handleSearchSite = (query: string) => {
    const v = validateField(query);
    if (!v.valid) {
      appendLog(v.error ?? 'Invalid search query.');
      setLastActionLabel(`Search rejected: ${v.error}`);
      return;
    }
    const res = searchAccountsOp(state, query);
    setState(res.state);
    if (res.matches.length === 0) {
      setHighlightedIds([]);
      setRevealedIds([]);
      appendLog('No matching account found.');
      setLastActionLabel(`Searched "${query}": no matching accounts found.`);
      return;
    }
    const matchIds = res.matches.map((m) => m.id);
    setHighlightedIds(matchIds);
    setRevealedIds(matchIds);
    appendLog(
      ...res.matches.map(
        (m) => `ID ${m.id} | ${m.site} | ${m.user} | ${m.pass}`
      )
    );
    setLastActionLabel(
      `Matched ${res.matches.length} account(s) for "${query}", revealed password(s), and enqueued ID(s) [${matchIds.join(', ')}].`
    );
  };

  const handleUpdatePassword = (id: number, newPassInput: string): boolean => {
    if (id < 1) {
      appendLog('Invalid account ID.');
      setLastActionLabel('Update rejected: invalid account ID.');
      return false;
    }
    const vPass = validateField(newPassInput);
    if (!vPass.valid) {
      appendLog(vPass.error ?? 'Invalid password.');
      setLastActionLabel(`Update rejected: ${vPass.error}`);
      return false;
    }
    const res = updatePasswordOp(state, id, newPassInput);
    if (!res.updated) {
      appendLog(`Account ID ${id} not found.`);
      setLastActionLabel(`Account ID ${id} not found.`);
      return false;
    }
    setState(res.state);
    setHighlightedIds([res.updated.id]);
    setRevealedIds([]);
    if (res.generated) {
      appendLog(`Generated password: ${res.updated.pass}`);
    }
    appendLog(`Password updated for ${res.updated.site}.`);
    setLastActionLabel(
      `Pushed old password snapshot onto Stack, updated ID ${res.updated.id}, and enqueued to Queue rear.`
    );
    return true;
  };

  const handleDeleteAccount = (id: number) => {
    if (id < 1) {
      appendLog('Invalid account ID.');
      setLastActionLabel('Delete rejected: invalid account ID.');
      return;
    }
    const res = deleteAccountOp(state, id);
    if (!res.deleted) {
      appendLog(`Account ID ${id} not found.`);
      setLastActionLabel(`Account ID ${id} not found.`);
      return;
    }
    setState(res.state);
    setHighlightedIds([]);
    setRevealedIds([]);
    appendLog(`Account ${res.deleted.id} (${res.deleted.site}) deleted.`);
    setLastActionLabel(
      `Unlinked ID ${res.deleted.id} (${res.deleted.site}), pushed OP_DELETE snapshot to Stack, and removed ID from Queue.`
    );
  };

  const handleUndo = () => {
    const res = undoOp(state);
    setState(res.state);
    setHighlightedIds(res.undone ? [res.undone.snap.id] : []);
    setRevealedIds([]);
    appendLog(res.message);
    setLastActionLabel(res.message);
  };

  const handleDisplayRecent = () => {
    if (state.queue.length === 0) {
      appendLog('No recently accessed accounts.');
      setLastActionLabel('Recent queue is empty.');
      return;
    }
    const lines = ['Recently accessed (oldest -> newest):'];
    state.queue.forEach((id, i) => {
      const a = state.accounts.find((acc) => acc.id === id);
      if (a) {
        lines.push(`  ${i + 1}. [ID ${a.id}] ${a.site} (${a.user})`);
      }
    });
    appendLog(...lines);
    setHighlightedIds([...state.queue]);
    setLastActionLabel(
      `Queue holds ${state.queue.length}/5 recent ID(s): [${state.queue.join(' -> ')}].`
    );
  };

  const handleGeneratePassword = (lengthStr: string): string | null => {
    const trimmed = lengthStr.trim();
    let len = DEFAULT_PWD_LEN;
    if (trimmed !== '') {
      if (!/^\d+$/.test(trimmed)) {
        appendLog(
          `Invalid length. Enter a number from ${MIN_PWD_LEN} to ${MAX_PWD_LEN}.`
        );
        return null;
      }
      len = Number.parseInt(trimmed, 10);
      if (len < MIN_PWD_LEN || len > MAX_PWD_LEN) {
        appendLog(
          `Invalid length. Enter a number from ${MIN_PWD_LEN} to ${MAX_PWD_LEN}.`
        );
        return null;
      }
    }
    const pwd = generateStrongPassword(len);
    appendLog(`Generated password (${len} chars): ${pwd}`);
    setLastActionLabel(
      `Generated ${len}-character password with all 4 classes + Fisher-Yates shuffle.`
    );
    return pwd;
  };

  const handleSaveVault = () => {
    const bytes = serializeVault(state.accounts, state.nextId, masterKey);
    setVaultBytes(bytes);
    appendLog(`Vault saved to vault.dat (${bytes.length} bytes).`);
    setLastActionLabel(`Serialized and XOR-scrambled ${bytes.length} bytes to vault.dat.`);
  };

  const handleExitVault = () => {
    const bytes = serializeVault(state.accounts, state.nextId, masterKey);
    setVaultBytes(bytes);
    setIsUnlocked(false);
    setMasterKey('');
    setState(createEmptyState());
    setHighlightedIds([]);
    setRevealedIds([]);
    appendLog(`Vault saved to vault.dat (${bytes.length} bytes). Goodbye!`);
    setLastActionLabel(
      'Session exited and locked. Vault persisted; session Stack & Queue freed.'
    );
  };

  const handleRunPipeDemo = () => {
    const check = validateField('Bad|Name');
    appendLog('Site / app name: Bad|Name', check.error ?? '');
    setLastActionLabel(
      `Input validation rejected "Bad|Name": ${check.error} (vault unchanged).`
    );
  };

  const handleRunQueueOverflowDemo = () => {
    let s = state;
    const ensureList = [
      { site: 'Instagram', user: 'rahul.dev', pass: 'Insta@2026' },
      { site: 'Gmail', user: 'rahul@gmail.com', pass: '7y&3O&1jdWzE' },
      { site: 'GitHub', user: 'rahuldev', pass: 'Git#Hub99' },
      { site: 'Netflix', user: 'rahul.n', pass: 'Net#Flix1' },
      { site: 'Amazon', user: 'rahul.a', pass: 'Amaz0n!x' },
      { site: 'LinkedIn', user: 'rahul.in', pass: 'Link#1234' },
    ];
    for (const item of ensureList) {
      if (!s.accounts.some((a) => a.site.toLowerCase() === item.site.toLowerCase())) {
        s = addAccountOp(s, item.site, item.user, item.pass).state;
      }
    }
    s = { ...s, queue: [] };
    for (const item of ensureList) {
      s = searchAccountsOp(s, item.site).state;
    }
    setState(s);
    setHighlightedIds([...s.queue]);
    setRevealedIds([]);
    appendLog(
      'Accessed 6 accounts in sequence -> oldest (Instagram) evicted at capacity 5.',
      `Queue (oldest -> newest): [${s.queue.join(', ')}]`
    );
    setLastActionLabel(
      `Queue overflow demo: 6 accesses kept latest 5 IDs [${s.queue.join(', ')}] in FIFO order.`
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            DSA Password Manager
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#simulator"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Simulator
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#tests"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Test Suite
            </a>
            <a
              href="#source"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Source Code
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLoadDemoSession}
              className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run Demo Session
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-6">
        {/* Hero Header */}
        <section className="py-12 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
            <span>{TEAM_INFO.course}</span>
            <span aria-hidden="true">·</span>
            <span>{TEAM_INFO.university}</span>
            <span aria-hidden="true">·</span>
            <span>{TEAM_INFO.department}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 max-w-3xl text-balance leading-tight">
            {TEAM_INFO.project}
          </h1>

          <p className="text-base text-slate-600 mt-3 max-w-2xl leading-relaxed">
            An interactive simulation and technical presentation of our C99 console password manager demonstrating how a singly linked list, a LIFO undo stack, and a 5-slot FIFO recent-access queue cooperate around a binary vault file.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="font-medium text-slate-900">Team Group 1:</span>
            {TEAM_INFO.members.map((m, idx) => (
              <span key={m.usn} className="font-mono tabular-nums">
                {m.name} ({m.usn})
                {idx < TEAM_INFO.members.length - 1 ? ' ·' : ''}
              </span>
            ))}
            <span aria-hidden="true">·</span>
            <span>Guide: {TEAM_INFO.guide}</span>
          </div>
        </section>

        {/* Section 1: Two-Zone Interactive DSA Simulator */}
        <section id="simulator" className="py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 xl:col-span-8">
              <VisualizerStage
                isUnlocked={isUnlocked}
                accounts={state.accounts}
                stack={state.stack}
                queue={state.queue}
                nextId={state.nextId}
                highlightedIds={highlightedIds}
                revealedIds={revealedIds}
                lastActionLabel={lastActionLabel}
                vaultBytes={vaultBytes}
                masterKey={masterKey}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-22">
              <ConsoleController
                hasVaultFile={vaultBytes !== null}
                isUnlocked={isUnlocked}
                failedAttempts={failedAttempts}
                isLockedOut={failedAttempts >= MAX_AUTH_ATTEMPTS}
                accounts={state.accounts}
                logs={logs}
                onCreateVault={handleCreateVault}
                onUnlockVault={handleUnlockVault}
                onResetVault={handleResetVault}
                onLoadDemoVault={handleLoadDemoSession}
                onAddAccount={handleAddAccount}
                onDisplayAll={handleDisplayAll}
                onSearchSite={handleSearchSite}
                onUpdatePassword={handleUpdatePassword}
                onDeleteAccount={handleDeleteAccount}
                onUndo={handleUndo}
                onDisplayRecent={handleDisplayRecent}
                onGeneratePassword={handleGeneratePassword}
                onSaveVault={handleSaveVault}
                onExitVault={handleExitVault}
                onRunPipeDemo={handleRunPipeDemo}
                onRunQueueOverflowDemo={handleRunQueueOverflowDemo}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Architecture & Complexity */}
        <ArchitectureSection />

        {/* Section 3: 18-Case Verification Matrix */}
        <TestSuiteSection />

        {/* Section 4: C99 Source Code */}
        <SourceCodeSection />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {TEAM_INFO.project} · {TEAM_INFO.course}
          </span>
          <span>
            {TEAM_INFO.university} · Shrunga Shekar, Sudeeksha M., Tejash Jain
          </span>
        </div>
      </footer>
    </div>
  );
}
