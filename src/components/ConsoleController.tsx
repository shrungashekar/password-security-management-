import React, { useState } from 'react';
import {
  KeyRound,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Undo2,
  Save,
  LogOut,
  Wand2,
  RotateCcw,
} from 'lucide-react';
import {
  AccountNode,
  DEFAULT_PWD_LEN,
  MAX_AUTH_ATTEMPTS,
  MAX_PWD_LEN,
  MIN_PWD_LEN,
} from '../engine/dsaVault';

export type ActiveTab =
  | 'add'
  | 'search'
  | 'update'
  | 'delete'
  | 'generator';

interface ConsoleControllerProps {
  hasVaultFile: boolean;
  isUnlocked: boolean;
  failedAttempts: number;
  isLockedOut: boolean;
  accounts: AccountNode[];
  logs: string[];
  onCreateVault: (pass1: string, pass2: string) => void;
  onUnlockVault: (pass: string) => void;
  onResetVault: () => void;
  onLoadDemoVault: () => void;
  onAddAccount: (site: string, user: string, pass: string) => boolean;
  onDisplayAll: () => void;
  onSearchSite: (query: string) => void;
  onUpdatePassword: (id: number, newPass: string) => boolean;
  onDeleteAccount: (id: number) => void;
  onUndo: () => void;
  onDisplayRecent: () => void;
  onGeneratePassword: (lengthStr: string) => string | null;
  onSaveVault: () => void;
  onExitVault: () => void;
  onRunPipeDemo: () => void;
  onRunQueueOverflowDemo: () => void;
}

export const ConsoleController: React.FC<ConsoleControllerProps> = ({
  hasVaultFile,
  isUnlocked,
  failedAttempts,
  isLockedOut,
  accounts,
  logs,
  onCreateVault,
  onUnlockVault,
  onResetVault,
  onLoadDemoVault,
  onAddAccount,
  onDisplayAll,
  onSearchSite,
  onUpdatePassword,
  onDeleteAccount,
  onUndo,
  onDisplayRecent,
  onGeneratePassword,
  onSaveVault,
  onExitVault,
  onRunPipeDemo,
  onRunQueueOverflowDemo,
}) => {
  const [authPass, setAuthPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const [activeTab, setActiveTab] = useState<ActiveTab>('add');

  // Form states
  const [site, setSite] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  const [searchQuery, setSearchQuery] = useState('');

  const [updateId, setUpdateId] = useState('');
  const [updatePass, setUpdatePass] = useState('');

  const [deleteId, setDeleteId] = useState('');
  const [pendingDelete, setPendingDelete] = useState<AccountNode | null>(null);

  const [genLength, setGenLength] = useState('');
  const [generatedPreview, setGeneratedPreview] = useState('');

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasVaultFile) {
      onCreateVault(authPass, confirmPass);
      setAuthPass('');
      setConfirmPass('');
    } else {
      onUnlockVault(authPass);
      setAuthPass('');
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onAddAccount(site, user, pass)) {
      setSite('');
      setUser('');
      setPass('');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSite(searchQuery);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number.parseInt(updateId.trim(), 10);
    if (onUpdatePassword(Number.isNaN(id) ? -1 : id, updatePass)) {
      setUpdateId('');
      setUpdatePass('');
    }
  };

  const handleDeleteRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number.parseInt(deleteId.trim(), 10);
    const found = accounts.find((a) => a.id === id);
    if (!found) {
      onDeleteAccount(Number.isNaN(id) ? -1 : id);
      setPendingDelete(null);
      return;
    }
    setPendingDelete(found);
  };

  const confirmDelete = (confirmed: boolean) => {
    if (confirmed && pendingDelete) {
      onDeleteAccount(pendingDelete.id);
      setDeleteId('');
    }
    setPendingDelete(null);
  };

  const handleGenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onGeneratePassword(genLength);
    if (res) {
      setGeneratedPreview(res);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          Console Controller
        </h2>
        <button
          type="button"
          onClick={onLoadDemoVault}
          className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Load Demo Vault
        </button>
      </div>

      {/* Authentication Screen */}
      {!isUnlocked ? (
        <div className="space-y-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
            {isLockedOut ? (
              <div className="space-y-2">
                <p className="font-semibold text-red-700">
                  Locked Out: Too many failed attempts ({MAX_AUTH_ATTEMPTS} of {MAX_AUTH_ATTEMPTS})
                </p>
                <p className="text-xs text-slate-600">
                  In C99, the program exits with code 1 without loading vault data. Reset the simulated session or load the demo vault to continue testing.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onLoadDemoVault}
                    className="px-3 py-1.5 text-xs font-medium bg-sky-600 text-white rounded-md hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Reload Demo Session
                  </button>
                  <button
                    type="button"
                    onClick={onResetVault}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Wipe Vault File
                  </button>
                </div>
              </div>
            ) : !hasVaultFile ? (
              <p>
                <strong>First Launch:</strong> No <code>vault.dat</code> found. Create a new master password (6–49 characters).
              </p>
            ) : (
              <p>
                <strong>Vault Exists:</strong> Enter master password to decrypt <code>vault.dat</code> ({MAX_AUTH_ATTEMPTS - failedAttempts} attempts remaining).
              </p>
            )}
          </div>

          {!isLockedOut && (
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {hasVaultFile ? 'Master Password' : 'Set Master Password (6–49 chars)'}
                </label>
                <input
                  type="text"
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  placeholder={hasVaultFile ? 'Enter master123' : 'e.g. master123'}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {!hasVaultFile && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm Master Password
                  </label>
                  <input
                    type="text"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Re-enter master password"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{hasVaultFile ? 'Unlock Vault' : 'Create Vault'}</span>
                </button>
                {hasVaultFile && (
                  <button
                    type="button"
                    onClick={() => setAuthPass('master123')}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Fill "master123"
                  </button>
                )}
                <button
                  type="button"
                  onClick={onResetVault}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Wipe Vault</span>
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* Unlocked Menu Controls */
        <div className="space-y-4">
          {/* Segmented Operation Tabs */}
          <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'add', label: '1. Add' },
                { id: 'search', label: '3. Search' },
                { id: 'update', label: '4. Update' },
                { id: 'delete', label: '5. Delete' },
                { id: 'generator', label: '8. Gen' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPendingDelete(null);
                }}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Active Operation Form */}
          {activeTab === 'add' && (
            <form onSubmit={handleAddSubmit} className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Site / app name
                </label>
                <input
                  type="text"
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  placeholder="e.g. GitHub"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Username / email
                </label>
                <input
                  type="text"
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  placeholder="e.g. rahuldev"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password (type G to auto-generate 12 chars)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pass}
                    onChange={(e) => setPass(e.target.value)}
                    placeholder="Password or G"
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setPass('G')}
                    className="px-2.5 py-1.5 text-xs font-mono font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                    title="Use G to generate"
                  >
                    G
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Account to Head</span>
              </button>
            </form>
          )}

          {activeTab === 'search' && (
            <form onSubmit={handleSearchSubmit} className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Search site name (case-insensitive partial match)
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. mail"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search &amp; Reveal Password</span>
              </button>
            </form>
          )}

          {activeTab === 'update' && (
            <form onSubmit={handleUpdateSubmit} className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Account ID to update
                </label>
                <input
                  type="text"
                  value={updateId}
                  onChange={(e) => setUpdateId(e.target.value)}
                  placeholder="e.g. 1"
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New password (or G to generate)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={updatePass}
                    onChange={(e) => setUpdatePass(e.target.value)}
                    placeholder="New password or G"
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setUpdatePass('G')}
                    className="px-2.5 py-1.5 text-xs font-mono font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    G
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Update Password</span>
              </button>
            </form>
          )}

          {activeTab === 'delete' && (
            <div className="space-y-2.5">
              <form onSubmit={handleDeleteRequest} className="space-y-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Account ID to delete
                  </label>
                  <input
                    type="text"
                    value={deleteId}
                    onChange={(e) => setDeleteId(e.target.value)}
                    placeholder="e.g. 2"
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Request Delete</span>
                </button>
              </form>

              {pendingDelete && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                  <p className="text-xs font-medium text-amber-900">
                    Delete account {pendingDelete.id} ({pendingDelete.site})?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => confirmDelete(true)}
                      className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Confirm (y)
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDelete(false)}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Cancel (n)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'generator' && (
            <form onSubmit={handleGenSubmit} className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password length ({MIN_PWD_LEN}–{MAX_PWD_LEN}, blank for {DEFAULT_PWD_LEN})
                </label>
                <input
                  type="text"
                  value={genLength}
                  onChange={(e) => setGenLength(e.target.value)}
                  placeholder="12"
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Generate Strong Password</span>
              </button>
              {generatedPreview && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-900 break-all">
                  {generatedPreview}
                </div>
              )}
            </form>
          )}

          {/* Direct Action Bar (2, 6, 7, 9, 0) */}
          <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDisplayAll}
              className="px-3 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              2. Display All
            </button>
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>6. Undo Last</span>
            </button>
            <button
              type="button"
              onClick={onDisplayRecent}
              className="px-3 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              7. View Recent
            </button>
            <button
              type="button"
              onClick={onSaveVault}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>9. Save Vault</span>
            </button>
            <button
              type="button"
              onClick={onExitVault}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>0. Save &amp; Exit (Lock Session)</span>
            </button>
          </div>

          {/* Quick Viva Presets */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Quick Demo Scenarios
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={onRunQueueOverflowDemo}
                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                6-Access Queue Overflow
              </button>
              <button
                type="button"
                onClick={onRunPipeDemo}
                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                Test '|' Rejection
              </button>
              <button
                type="button"
                onClick={onResetVault}
                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Console Output Transcript */}
      <div className="pt-3 border-t border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-600">
            Terminal Output Log
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            stdout
          </span>
        </div>
        <div className="h-48 overflow-y-auto p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-xs space-y-1">
          {logs.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-words leading-relaxed">
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
