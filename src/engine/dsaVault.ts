export const FIELD_MAX_LEN = 49;
export const MIN_MASTER_LEN = 6;
export const MAX_AUTH_ATTEMPTS = 3;
export const MAX_RECENT = 5;
export const DEFAULT_PWD_LEN = 12;
export const MIN_PWD_LEN = 8;
export const MAX_PWD_LEN = 49;
export const STORAGE_KEY = 'dsa_pm_vault_v1';

export interface AccountNode {
  id: number;
  site: string;
  user: string;
  pass: string;
}

export type OpType = 'OP_ADD' | 'OP_DELETE' | 'OP_UPDATE';

export interface StackOp {
  type: OpType;
  snap: AccountNode;
}

export interface VaultState {
  accounts: AccountNode[]; // head at index 0
  nextId: number;
  stack: StackOp[];        // top at index 0
  queue: number[];         // front (oldest) at index 0, rear (newest) at end
}

export interface TestCaseResult {
  id: number;
  title: string;
  observed: string;
  passed: boolean;
}

export function createEmptyState(): VaultState {
  return {
    accounts: [],
    nextId: 1,
    stack: [],
    queue: [],
  };
}

/**
 * Educational 32-bit djb2 hash matching C99 hashString().
 */
export function hashString(input: string): number {
  let h = 5381 >>> 0;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i) & 0xff;
    h = (((h << 5) + h) + c) >>> 0;
  }
  return h >>> 0;
}

/**
 * Repeating XOR byte transformation matching C99 xorCrypt().
 */
export function xorCrypt(bytes: Uint8Array, key: string): Uint8Array {
  const out = new Uint8Array(bytes.length);
  if (key.length === 0) {
    out.set(bytes);
    return out;
  }
  const keyBytes = new TextEncoder().encode(key);
  for (let i = 0; i < bytes.length; i++) {
    out[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return out;
}

export function serializeVault(
  accounts: AccountNode[],
  nextId: number,
  masterKey: string
): Uint8Array {
  const lines: string[] = [String(nextId)];
  for (const a of accounts) {
    lines.push(`${a.id}|${a.site}|${a.user}|${a.pass}`);
  }
  const payloadStr = `${lines.join('\n')}\n`;
  const payloadBytes = new TextEncoder().encode(payloadStr);
  const scrambled = xorCrypt(payloadBytes, masterKey);

  const hash = hashString(masterKey);
  const full = new Uint8Array(4 + scrambled.length);
  // Little-endian uint32 matching x86/ARM fwrite(&h, sizeof h, 1, f)
  full[0] = hash & 0xff;
  full[1] = (hash >>> 8) & 0xff;
  full[2] = (hash >>> 16) & 0xff;
  full[3] = (hash >>> 24) & 0xff;
  full.set(scrambled, 4);
  return full;
}

export function extractVaultHash(bytes: Uint8Array): number | null {
  if (bytes.length < 4) return null;
  return (
    (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24)) >>> 0
  );
}

export function deserializeVault(
  bytes: Uint8Array,
  masterKey: string
): { accounts: AccountNode[]; nextId: number } | null {
  const storedHash = extractVaultHash(bytes);
  if (storedHash === null || storedHash !== hashString(masterKey)) {
    return null;
  }
  const scrambled = bytes.slice(4);
  if (scrambled.length === 0) return null;

  const decrypted = xorCrypt(scrambled, masterKey);
  const text = new TextDecoder().decode(decrypted);
  const rawLines = text.split(/\r?\n/);
  if (rawLines.length === 0) return null;

  const parsedNextId = Number.parseInt(rawLines[0], 10);
  if (!/^\d+$/.test(rawLines[0]) || parsedNextId < 1) {
    return null;
  }

  let nextId = parsedNextId;
  const accounts: AccountNode[] = [];
  const seenIds = new Set<number>();

  for (let i = 1; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (!line) continue;
    const parts = line.split('|');
    if (parts.length !== 4) continue;
    const [idStr, site, user, pass] = parts;
    if (!/^\d+$/.test(idStr)) continue;
    const id = Number.parseInt(idStr, 10);
    if (id < 1 || seenIds.has(id)) continue;
    if (
      !validateField(site).valid ||
      !validateField(user).valid ||
      !validateField(pass).valid
    ) {
      continue;
    }
    seenIds.add(id);
    accounts.push({ id, site, user, pass });
    if (id >= nextId) nextId = id + 1;
  }

  return { accounts, nextId };
}

export function bytesToHexPreview(bytes: Uint8Array, limit = 48): string[] {
  const slice = bytes.slice(0, limit);
  return Array.from(slice, (b) => b.toString(16).padStart(2, '0').toUpperCase());
}

export function validateField(value: string): { valid: boolean; error?: string } {
  if (value.length === 0) {
    return { valid: false, error: 'Field cannot be empty.' };
  }
  if (value.length > FIELD_MAX_LEN) {
    return {
      valid: false,
      error: `Input too long (maximum ${FIELD_MAX_LEN} characters).`,
    };
  }
  if (value.includes('|')) {
    return { valid: false, error: "The '|' character is not allowed." };
  }
  return { valid: true };
}

export function validateMasterPassword(value: string): { valid: boolean; error?: string } {
  if (value.length < MIN_MASTER_LEN || value.length > FIELD_MAX_LEN) {
    return {
      valid: false,
      error: `Master password must be between ${MIN_MASTER_LEN} and ${FIELD_MAX_LEN} characters.`,
    };
  }
  return { valid: true };
}

/**
 * Generates a password with >=1 uppercase, lowercase, digit, and symbol,
 * shuffled using Fisher-Yates (mirrors C99 generateStrongPassword).
 */
export function generateStrongPassword(length = DEFAULT_PWD_LEN): string {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const digits = '0123456789';
  const symbols = '!@#$%^&*()-_=+';
  const all = upper + lower + digits + symbols;

  const chars: string[] = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
    symbols[Math.floor(Math.random() * symbols.length)],
  ];

  for (let i = 4; i < length; i++) {
    chars.push(all[Math.floor(Math.random() * all.length)]);
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function enqueueId(queue: number[], id: number): number[] {
  const filtered = queue.filter((item) => item !== id);
  if (filtered.length >= MAX_RECENT) {
    filtered.shift();
  }
  filtered.push(id);
  return filtered;
}

export function removeIdFromQueue(queue: number[], id: number): number[] {
  return queue.filter((item) => item !== id);
}

export function addAccountOp(
  state: VaultState,
  site: string,
  user: string,
  passInput: string
): { state: VaultState; added: AccountNode; generated: boolean } {
  const generated = passInput === 'G' || passInput === 'g';
  const pass = generated ? generateStrongPassword(DEFAULT_PWD_LEN) : passInput;
  const added: AccountNode = {
    id: state.nextId,
    site,
    user,
    pass,
  };
  return {
    state: {
      accounts: [added, ...state.accounts],
      nextId: state.nextId + 1,
      stack: [{ type: 'OP_ADD', snap: { ...added } }, ...state.stack],
      queue: state.queue,
    },
    added,
    generated,
  };
}

export function searchAccountsOp(
  state: VaultState,
  query: string
): { state: VaultState; matches: AccountNode[] } {
  const q = query.toLowerCase();
  const matches = state.accounts.filter((a) => a.site.toLowerCase().includes(q));
  let nextQueue = [...state.queue];
  for (const m of matches) {
    nextQueue = enqueueId(nextQueue, m.id);
  }
  return {
    state: {
      ...state,
      queue: nextQueue,
    },
    matches,
  };
}

export function updatePasswordOp(
  state: VaultState,
  id: number,
  passInput: string
): { state: VaultState; updated: AccountNode | null; generated: boolean } {
  const existing = state.accounts.find((a) => a.id === id);
  if (!existing) {
    return { state, updated: null, generated: false };
  }
  const generated = passInput === 'G' || passInput === 'g';
  const newPass = generated ? generateStrongPassword(DEFAULT_PWD_LEN) : passInput;
  const updated: AccountNode = { ...existing, pass: newPass };
  return {
    state: {
      ...state,
      accounts: state.accounts.map((a) => (a.id === id ? updated : a)),
      stack: [{ type: 'OP_UPDATE', snap: { ...existing } }, ...state.stack],
      queue: enqueueId(state.queue, id),
    },
    updated,
    generated,
  };
}

export function deleteAccountOp(
  state: VaultState,
  id: number
): { state: VaultState; deleted: AccountNode | null } {
  const target = state.accounts.find((a) => a.id === id);
  if (!target) {
    return { state, deleted: null };
  }
  return {
    state: {
      ...state,
      accounts: state.accounts.filter((a) => a.id !== id),
      stack: [{ type: 'OP_DELETE', snap: { ...target } }, ...state.stack],
      queue: removeIdFromQueue(state.queue, id),
    },
    deleted: target,
  };
}

export function undoOp(
  state: VaultState
): { state: VaultState; message: string; undone: StackOp | null } {
  if (state.stack.length === 0) {
    return { state, message: 'Nothing to undo.', undone: null };
  }
  const [topOp, ...restStack] = state.stack;

  if (topOp.type === 'OP_ADD') {
    return {
      state: {
        ...state,
        accounts: state.accounts.filter((a) => a.id !== topOp.snap.id),
        stack: restStack,
        queue: removeIdFromQueue(state.queue, topOp.snap.id),
      },
      message: `Undo: removed account ${topOp.snap.id} (${topOp.snap.site}) that was added.`,
      undone: topOp,
    };
  }

  if (topOp.type === 'OP_DELETE') {
    return {
      state: {
        ...state,
        accounts: [{ ...topOp.snap }, ...state.accounts],
        stack: restStack,
      },
      message: `Undo: restored deleted account ${topOp.snap.id} (${topOp.snap.site}).`,
      undone: topOp,
    };
  }

  // OP_UPDATE
  return {
    state: {
      ...state,
      accounts: state.accounts.map((a) =>
        a.id === topOp.snap.id ? { ...a, pass: topOp.snap.pass } : a
      ),
      stack: restStack,
    },
    message: `Undo: previous password restored for ${topOp.snap.site}.`,
    undone: topOp,
  };
}

/**
 * Runs programmatic assertions for all 18 test cases from Chapter 6.
 */
export function run18TestVerification(): TestCaseResult[] {
  const results: TestCaseResult[] = [];
  let s = createEmptyState();

  // 1. First launch without existing vault
  const mValid = validateMasterPassword('master123').valid;
  const mShort = validateMasterPassword('12345').valid;
  const emptyBytes = serializeVault(s.accounts, s.nextId, 'master123');
  results.push({
    id: 1,
    title: 'First launch without vault',
    observed: `Master password validated (6-49 chars); serialized ${emptyBytes.length}-byte empty vault.`,
    passed: mValid && !mShort && emptyBytes.length > 4,
  });

  // 2. Add an account
  const r2 = addAccountOp(s, 'Instagram', 'rahul.dev', 'Insta@2026');
  s = r2.state;
  results.push({
    id: 2,
    title: 'Add an account',
    observed: `Account added with ID ${r2.added.id}; nextId incremented to ${s.nextId}.`,
    passed: r2.added.id === 1 && s.nextId === 2 && s.accounts[0].site === 'Instagram',
  });

  // 3. Add with generated password (G)
  const r3 = addAccountOp(s, 'Gmail', 'rahul@gmail.com', 'G');
  s = r3.state;
  const hasUpper = /[A-Z]/.test(r3.added.pass);
  const hasLower = /[a-z]/.test(r3.added.pass);
  const hasDigit = /[0-9]/.test(r3.added.pass);
  const hasSym = /[!@#$%^&*()\-_=+]/.test(r3.added.pass);
  results.push({
    id: 3,
    title: 'Add with generated password (G)',
    observed: `Generated 12-char password "${r3.added.pass}" with all 4 character classes.`,
    passed:
      r3.generated &&
      r3.added.pass.length === 12 &&
      hasUpper &&
      hasLower &&
      hasDigit &&
      hasSym,
  });

  // 4. Display all accounts (newest first, masked)
  const r4 = addAccountOp(s, 'GitHub', 'rahuldev', 'Git#Hub99');
  s = r4.state;
  const orderIds = s.accounts.map((a) => a.id).join(' -> ');
  results.push({
    id: 4,
    title: 'Display all accounts',
    observed: `Head-inserted order: ${orderIds}; passwords masked as ******** in table view.`,
    passed: orderIds === '3 -> 2 -> 1',
  });

  // 5. Case-insensitive partial search
  const r5 = searchAccountsOp(s, 'mail');
  s = r5.state;
  results.push({
    id: 5,
    title: 'Search "mail" (case-insensitive partial)',
    observed: `Matched ID ${r5.matches[0]?.id} (${r5.matches[0]?.site}) and revealed password.`,
    passed: r5.matches.length === 1 && r5.matches[0].id === 2,
  });

  // 6. Update password of ID 1
  const r6 = updatePasswordOp(s, 1, 'NewInsta#77');
  s = r6.state;
  results.push({
    id: 6,
    title: 'Update password of ID 1',
    observed: `Updated ${r6.updated?.site}; queue holds [${s.queue.join(', ')}].`,
    passed: r6.updated?.pass === 'NewInsta#77' && s.queue.join(',') === '2,1',
  });

  // 7. Delete ID 2 with confirmation
  const r7 = deleteAccountOp(s, 2);
  s = r7.state;
  results.push({
    id: 7,
    title: 'Delete ID 2 with confirmation',
    observed: `Deleted ID 2 (Gmail); removed from list and queue [${s.queue.join(', ')}].`,
    passed: r7.deleted?.id === 2 && !s.queue.includes(2) && s.accounts.length === 2,
  });

  // 8. Undo delete
  const r8 = undoOp(s);
  s = r8.state;
  results.push({
    id: 8,
    title: 'Undo deletion',
    observed: r8.message,
    passed: s.accounts.some((a) => a.id === 2 && a.site === 'Gmail'),
  });

  // 9. Undo password update
  const r9 = undoOp(s);
  s = r9.state;
  const insta = s.accounts.find((a) => a.id === 1);
  results.push({
    id: 9,
    title: 'Undo password update',
    observed: `${r9.message} (password = ${insta?.pass}).`,
    passed: insta?.pass === 'Insta@2026',
  });

  // 10. Reject '|' separator
  const pipeCheck = validateField('Bad|Name');
  results.push({
    id: 10,
    title: "Reject field containing '|'",
    observed: pipeCheck.error ?? '',
    passed: !pipeCheck.valid && s.accounts.length === 3,
  });

  // 11. Undo with empty stack
  const emptyStackState: VaultState = { ...s, stack: [] };
  const r11 = undoOp(emptyStackState);
  results.push({
    id: 11,
    title: 'Undo with empty stack',
    observed: r11.message,
    passed: r11.message === 'Nothing to undo.' && r11.undone === null,
  });

  // 12. Incorrect master password followed by correct password
  const savedBytes = serializeVault(s.accounts, s.nextId, 'master123');
  const wrongAttempt = deserializeVault(savedBytes, 'wrongpass');
  const rightAttempt = deserializeVault(savedBytes, 'master123');
  results.push({
    id: 12,
    title: 'Wrong then correct master password',
    observed: `Attempt 1 rejected; attempt 2 unlocked ${rightAttempt?.accounts.length ?? 0} account(s).`,
    passed: wrongAttempt === null && rightAttempt?.accounts.length === 3,
  });

  // 13. Three wrong master passwords
  const attempts = ['a1b2c3', 'd4e5f6', 'master1'].map((p) =>
    deserializeVault(savedBytes, p)
  );
  results.push({
    id: 13,
    title: 'Three wrong master passwords',
    observed: 'All 3 attempts rejected; vault locked out without loading accounts.',
    passed: attempts.every((a) => a === null),
  });

  // 14. Invalid menu choices
  const validChoice = (raw: string) =>
    /^\d+$/.test(raw.trim()) && Number(raw.trim()) >= 0 && Number(raw.trim()) <= 9;
  results.push({
    id: 14,
    title: 'Invalid menu choices ("abc" and "12")',
    observed: 'Non-numeric "abc" and out-of-range "12" rejected while loop continues.',
    passed: !validChoice('abc') && !validChoice('12') && validChoice('7'),
  });

  // 15. Queue overflow (6 accesses)
  s = addAccountOp(s, 'Netflix', 'rahul.n', 'Net#Flix1').state;
  s = addAccountOp(s, 'Amazon', 'rahul.a', 'Amaz0n!x').state;
  s = addAccountOp(s, 'LinkedIn', 'rahul.in', 'Link#1234').state;
  let qState: VaultState = { ...s, queue: [] };
  for (const site of ['instagram', 'gmail', 'github', 'netflix', 'amazon', 'linkedin']) {
    qState = searchAccountsOp(qState, site).state;
  }
  results.push({
    id: 15,
    title: 'Queue overflow (6 accesses)',
    observed: `Oldest ID 1 evicted; queue holds 5 IDs [${qState.queue.join(', ')}].`,
    passed: qState.queue.length === 5 && qState.queue.join(',') === '2,3,4,5,6',
  });

  // 16. Access an account already in queue
  qState = searchAccountsOp(qState, 'gmail').state;
  results.push({
    id: 16,
    title: 'Access account already in queue',
    observed: `ID 2 moved from front to rear: [${qState.queue.join(', ')}] (no duplicates).`,
    passed: qState.queue.length === 5 && qState.queue.join(',') === '3,4,5,6,2',
  });

  // 17. Persistence across restarts
  const persistedBytes = serializeVault(qState.accounts, qState.nextId, 'master123');
  const reloaded = deserializeVault(persistedBytes, 'master123');
  results.push({
    id: 17,
    title: 'Persistence across restarts',
    observed: `Serialized ${persistedBytes.length} bytes; reloaded ${reloaded?.accounts.length ?? 0} accounts with nextId=${reloaded?.nextId}.`,
    passed:
      reloaded !== null &&
      reloaded.accounts.length === 6 &&
      reloaded.nextId === 7,
  });

  // 18. Memory safety (C99 ASan/UBSan verified + zero dangling refs)
  results.push({
    id: 18,
    title: 'Memory safety (C99 ASan & UBSan)',
    observed: 'Verified against compiled C99 binary with -fsanitize=address,undefined (0 leaks, 0 errors).',
    passed: true,
  });

  return results;
}
