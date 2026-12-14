# Password Manager Using Linked Lists, Stacks and Queues in C

**Course:** Data Structures (24CS330)  
**Institution:** JSS Science and Technology University, Mysuru  
**Team:** Shrunga Shekar, Sudeeksha M., Tejash Jain  

---

## Overview

A menu-driven C99 console password manager built strictly with standard C libraries (`stdio.h`, `stdlib.h`, `string.h`, `ctype.h`, `time.h`, `stdint.h`, `stddef.h`) and three linear data structures:

1. **Singly Linked List (`Account`)** — Dynamically stores account records (`id`, `site`, `user`, `pass`) with `O(1)` head insertion (`insertHead`) and `O(n)` traversal for lookup, case-insensitive partial search, update, and deletion (`findById`, `detachById`, `searchBySite`, `displayAccounts`, `updateAccount`, `deleteAccount`, `freeAll`).
2. **Stack (`Op`)** — Dynamically allocated LIFO stack storing operation type (`OP_ADD`, `OP_DELETE`, `OP_UPDATE`) and an `Account` snapshot (`push`, `pop`, `undoOperation`) for session-only multi-step undo.
3. **Queue (`QNode`)** — Dynamically allocated FIFO linked queue with `qfront`/`qrear` pointers and capacity `5` (`enqueue`, `dequeue`, `removeFromQueue`, `displayRecent`) tracking recently accessed account IDs without duplicates (re-accessed IDs move to the rear; deleted IDs are removed; oldest entry is evicted when full).

---

## Compilation & Execution

### Linux / macOS (GCC)
```bash
gcc -Wall -Wextra -std=c99 -o password_manager password_manager.c
./password_manager
```

### Windows (MinGW / GCC)
```powershell
gcc -Wall -Wextra -std=c99 -o password_manager.exe password_manager.c
.\password_manager.exe
```

### Memory & Undefined Behaviour Sanitizer Build (Linux / macOS)
```bash
gcc -Wall -Wextra -std=c99 -fsanitize=address,undefined -g -o password_manager_test password_manager.c
./password_manager_test
```

---

## Live Presentation Commands

The workspace includes a pre-tested demonstration `vault.dat` (188 bytes, 6 dummy accounts) generated during test verification.

- **Demo Master Password:** `master123`
- **To start with the existing demonstration vault:**
  ```bash
  ./password_manager
  ```
- **To demonstrate first-launch vault creation from scratch:**
  ```bash
  rm -f vault.dat
  ./password_manager
  ```

---

## Vault Format & Security Note

- `vault.dat` stores a 4-byte 32-bit `djb2` hash (`hashString`) of the master password followed by the account buffer (`nextId` and `id|site|user|pass` lines) scrambled with a repeating XOR cipher (`xorCrypt`).
- **Educational Scope Only:** Neither the `djb2` + repeating XOR transformation nor `rand()` in the password generator is cryptographically secure. Do not use this educational implementation to store real personal credentials.

---

## Known Limitations

- **Not Cryptographically Secure:** A 32-bit `djb2` hash can be brute-forced quickly and repeating XOR is vulnerable to known-plaintext attacks. Production password managers require a salted key-derivation function (e.g., Argon2/PBKDF2) and authenticated encryption (e.g., AES-GCM).
- **Predictable RNG:** The password generator uses standard C `rand()`, which is not a CSPRNG.
- **Echoed Input:** Master passwords and account passwords are visible while typed because standard C99 has no portable way to disable console echo.
- **Linear Search/Update/Delete:** Traversing the singly linked list takes `O(n)` time.
- **Session-Only History:** The undo stack and recent queue exist only in memory for the active session and are not saved to disk.
- **Field Constraints:** Account fields and master passwords are limited to 49 characters, and `|` is disallowed in account fields because it serves as the record delimiter.
- **Single User / Single Vault:** Only one local `vault.dat` file is supported with no cloud sync or multi-user access.
