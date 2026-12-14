export interface ComplexityRow {
  operation: string;
  structure: string;
  timeComplexity: string;
  remark: string;
}

export const COMPLEXITY_ROWS: ComplexityRow[] = [
  {
    operation: 'Insert at beginning (Add)',
    structure: 'Singly Linked List',
    timeComplexity: 'O(1)',
    remark: 'Head pointer updated directly; no traversal required',
  },
  {
    operation: 'Display all accounts',
    structure: 'Singly Linked List',
    timeComplexity: 'O(n)',
    remark: 'Single linear pass from head to NULL with masked passwords',
  },
  {
    operation: 'Search by site name',
    structure: 'Singly Linked List',
    timeComplexity: 'O(n)',
    remark: 'Case-insensitive substring scan across all account nodes',
  },
  {
    operation: 'Update password',
    structure: 'Linked List + Stack + Queue',
    timeComplexity: 'O(n)',
    remark: 'O(n) traversal by ID, O(1) snapshot push and queue enqueue',
  },
  {
    operation: 'Delete account',
    structure: 'Linked List + Stack + Queue',
    timeComplexity: 'O(n)',
    remark: 'O(n) traversal with prev pointer, O(1) unlink and free()',
  },
  {
    operation: 'Undo last operation',
    structure: 'Stack (LIFO)',
    timeComplexity: 'O(1) / O(n)',
    remark: 'O(1) stack pop; O(1) restore delete, O(n) find/detach by ID',
  },
  {
    operation: 'Recent queue access',
    structure: 'Queue (FIFO, cap = 5)',
    timeComplexity: 'O(1)',
    remark: 'Duplicate scan bounded by constant capacity C = 5 nodes',
  },
  {
    operation: 'Save / Load vault.dat',
    structure: 'File Handler + XOR',
    timeComplexity: 'O(n)',
    remark: 'Linear serialization pass with 32-bit djb2 hash header',
  },
];

export const KNOWN_LIMITATIONS: { title: string; detail: string }[] = [
  {
    title: 'Educational Cryptography Only',
    detail:
      'The 32-bit djb2 hash and repeating XOR cipher are easily brute-forced or broken via known-plaintext analysis. Real vaults require PBKDF2/Argon2 and AES-GCM.',
  },
  {
    title: 'Predictable Random Source',
    detail:
      'The password generator relies on standard C rand() seeded with time(NULL), which is predictable and not cryptographically secure.',
  },
  {
    title: 'Echoed Console Input',
    detail:
      'Standard C99 provides no portable way to disable terminal echo, so typed master and account passwords appear on screen.',
  },
  {
    title: 'Linear Traversal Lookups',
    detail:
      'Search, update, and delete traverse the singly linked list in O(n) time because hash tables and trees are intentionally excluded by scope.',
  },
  {
    title: 'Session-Only Undo & Recent Queue',
    detail:
      'The undo stack and 5-slot recent queue live strictly in heap memory and reset to empty on restart.',
  },
  {
    title: 'Field Length & Delimiter Constraints',
    detail:
      'All fields are capped at 49 characters, and "|" is disallowed because it separates record columns in vault.dat.',
  },
];

export const TEAM_INFO = {
  project: 'Password Manager Using Linked Lists, Stacks and Queues in C',
  course: 'Data Structures (24CS330)',
  university: 'JSS Science and Technology University, Mysuru',
  department: 'Department of Computer Science and Engineering',
  guide: 'Dr M S Sunitha Patel, Assistant Professor',
  members: [
    { name: 'Shrunga Shekar', usn: '02JST25UCS095' },
    { name: 'Sudeeksha M.', usn: '02JST25UCS106' },
    { name: 'Tejash Jain', usn: '02JST25UCS113' },
  ],
};
