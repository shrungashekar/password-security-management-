/*
 * Project : Password Manager Using Linked Lists, Stacks and Queues in C
 * Course  : Data Structures (24CS330)
 * Univ    : JSS Science and Technology University, Mysuru
 * Team    : Shrunga Shekar, Sudeeksha M., Tejash Jain
 *
 * Educational console application in standard C99.
 * Note: The vault uses a 32-bit djb2 hash + repeating XOR cipher and rand()
 *       for demonstration purposes only; this is NOT production-grade crypto.
 */

/* =========================================================================
 * 1. HEADER FILES AND CONSTANTS
 * ========================================================================= */

#include <ctype.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define VAULT_FILE        "vault.dat"
#define FIELD_LEN         50    /* Max 49 characters + NUL terminator */
#define INPUT_BUF_LEN     128
#define MIN_MASTER_LEN    6
#define MAX_MASTER_LEN    49
#define MAX_AUTH_ATTEMPTS 3
#define MAX_RECENT        5
#define DEFAULT_PWD_LEN   12
#define MIN_PWD_LEN       8
#define MAX_PWD_LEN       49

/* =========================================================================
 * 2. ACCOUNT STRUCTURE AND LINKED LIST
 * ========================================================================= */

typedef struct Account {
    int id;
    char site[FIELD_LEN];
    char user[FIELD_LEN];
    char pass[FIELD_LEN];
    struct Account *next;
} Account;

static Account *head = NULL;
static int nextId = 1;

static Account *newAccount(int id, const char *site, const char *user,
                           const char *pass)
{
    Account *a = malloc(sizeof *a);
    if (!a) {
        fprintf(stderr, "Error: memory allocation failed for Account.\n");
        exit(1);
    }
    a->id = id;
    snprintf(a->site, FIELD_LEN, "%s", site);
    snprintf(a->user, FIELD_LEN, "%s", user);
    snprintf(a->pass, FIELD_LEN, "%s", pass);
    a->next = NULL;
    return a;
}

static void insertHead(Account *a)
{
    a->next = head;
    head = a;
}

static Account *findById(int id)
{
    Account *c = head;
    while (c) {
        if (c->id == id) {
            return c;
        }
        c = c->next;
    }
    return NULL;
}

static Account *detachById(int id)
{
    Account *prev = NULL;
    Account *c = head;
    while (c && c->id != id) {
        prev = c;
        c = c->next;
    }
    if (!c) {
        return NULL;
    }
    if (prev) {
        prev->next = c->next;
    } else {
        head = c->next;
    }
    c->next = NULL;
    return c;
}

static int countAccounts(void)
{
    int count = 0;
    for (Account *c = head; c; c = c->next) {
        count++;
    }
    return count;
}

/* =========================================================================
 * 3. STACK STRUCTURE AND OPERATIONS (UNDO HISTORY - SESSION ONLY)
 * ========================================================================= */

typedef enum {
    OP_ADD,
    OP_DELETE,
    OP_UPDATE
} OpType;

typedef struct Op {
    OpType type;
    Account snap;
    struct Op *next;
} Op;

static Op *top = NULL;

static void push(OpType t, const Account *a)
{
    Op *o = malloc(sizeof *o);
    if (!o) {
        fprintf(stderr, "Error: memory allocation failed for Stack node.\n");
        exit(1);
    }
    o->type = t;
    o->snap = *a;
    o->snap.next = NULL;
    o->next = top;
    top = o;
}

static int pop(Op *out)
{
    if (!top) {
        return 0;
    }
    Op *o = top;
    top = o->next;
    if (out) {
        *out = *o;
        out->next = NULL;
    }
    free(o);
    return 1;
}

/* =========================================================================
 * 4. QUEUE STRUCTURE AND OPERATIONS (RECENTLY ACCESSED - SESSION ONLY)
 * ========================================================================= */

typedef struct QNode {
    int id;
    struct QNode *next;
} QNode;

static QNode *qfront = NULL;
static QNode *qrear = NULL;
static int qsize = 0;

static void removeFromQueue(int id)
{
    QNode *prev = NULL;
    QNode *c = qfront;
    while (c) {
        if (c->id == id) {
            if (prev) {
                prev->next = c->next;
            } else {
                qfront = c->next;
            }
            if (c == qrear) {
                qrear = prev;
            }
            free(c);
            qsize--;
            return;
        }
        prev = c;
        c = c->next;
    }
}

static void dequeue(void)
{
    if (!qfront) {
        return;
    }
    QNode *n = qfront;
    qfront = qfront->next;
    if (!qfront) {
        qrear = NULL;
    }
    free(n);
    qsize--;
}

static void enqueue(int id)
{
    removeFromQueue(id);
    if (qsize == MAX_RECENT) {
        dequeue();
    }
    QNode *n = malloc(sizeof *n);
    if (!n) {
        fprintf(stderr, "Error: memory allocation failed for Queue node.\n");
        exit(1);
    }
    n->id = id;
    n->next = NULL;
    if (qrear) {
        qrear->next = n;
    } else {
        qfront = n;
    }
    qrear = n;
    qsize++;
}

static void displayRecent(void)
{
    if (!qfront) {
        printf("No recently accessed accounts.\n");
        return;
    }
    printf("Recently accessed (oldest -> newest):\n");
    int idx = 1;
    for (QNode *c = qfront; c; c = c->next) {
        Account *a = findById(c->id);
        if (a) {
            printf("  %d. [ID %d] %s (%s)\n", idx++, a->id, a->site, a->user);
        }
    }
}

/* =========================================================================
 * 5. MASTER PASSWORD AND SECURITY FUNCTIONS
 * ========================================================================= */

/*
 * Educational security helpers only:
 * - hashString() computes a 32-bit djb2 hash.
 * - xorCrypt() applies a repeating XOR key stream.
 * These are NOT cryptographically secure and should not protect real secrets.
 */
static char masterKey[FIELD_LEN] = "";

static uint32_t hashString(const char *s)
{
    uint32_t h = 5381u;
    unsigned char c;
    while ((c = (unsigned char)*s++) != '\0') {
        h = ((h << 5) + h) + c;
    }
    return h;
}

static void xorCrypt(char *buf, size_t len, const char *key)
{
    size_t klen = strlen(key);
    if (klen == 0) {
        return;
    }
    for (size_t i = 0; i < len; i++) {
        buf[i] ^= key[i % klen];
    }
}

/* =========================================================================
 * 6. PASSWORD GENERATOR
 * ========================================================================= */

/*
 * Generates a random password containing at least one uppercase letter,
 * lowercase letter, digit, and special character, then shuffles using
 * Fisher-Yates.
 *
 * NOTE: Standard C rand() is NOT cryptographically secure.
 */
static void generateStrongPassword(char *out, int length)
{
    static const char upper[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    static const char lower[] = "abcdefghijklmnopqrstuvwxyz";
    static const char digits[] = "0123456789";
    static const char symbols[] = "!@#$%^&*()-_=+";
    static const char all[] =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        "abcdefghijklmnopqrstuvwxyz"
        "0123456789"
        "!@#$%^&*()-_=+";

    int allLen = (int)(sizeof(all) - 1);

    out[0] = upper[rand() % (int)(sizeof(upper) - 1)];
    out[1] = lower[rand() % (int)(sizeof(lower) - 1)];
    out[2] = digits[rand() % (int)(sizeof(digits) - 1)];
    out[3] = symbols[rand() % (int)(sizeof(symbols) - 1)];

    for (int i = 4; i < length; i++) {
        out[i] = all[rand() % allLen];
    }

    for (int i = length - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        char tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }

    out[length] = '\0';
}

/* =========================================================================
 * 7. FILE HANDLING (SAVE / LOAD VAULT)
 * ========================================================================= */

static int parseStrictPositiveInt(const char *s, int *out)
{
    if (!s || s[0] == '\0') {
        return 0;
    }
    for (const char *p = s; *p; p++) {
        if (!isdigit((unsigned char)*p)) {
            return 0;
        }
    }
    if (strlen(s) > 10) {
        return 0;
    }
    char *end = NULL;
    long v = strtol(s, &end, 10);
    if (!end || *end != '\0' || v < 1 || v > (long)INT32_MAX) {
        return 0;
    }
    *out = (int)v;
    return 1;
}

static int validRecordField(const char *s)
{
    if (!s || s[0] == '\0') {
        return 0;
    }
    size_t len = strlen(s);
    if (len >= FIELD_LEN) {
        return 0;
    }
    if (strchr(s, '|') != NULL || strchr(s, '\r') != NULL ||
        strchr(s, '\n') != NULL) {
        return 0;
    }
    return 1;
}

static int saveVault(void)
{
    int count = countAccounts();
    size_t cap = (size_t)count * (FIELD_LEN * 3 + 24) + 64;
    size_t len = 0;
    char *buf = malloc(cap);
    if (!buf) {
        return 0;
    }

    int written = snprintf(buf + len, cap - len, "%d\n", nextId);
    if (written < 0 || (size_t)written >= cap - len) {
        free(buf);
        return 0;
    }
    len += (size_t)written;

    for (Account *c = head; c; c = c->next) {
        written = snprintf(buf + len, cap - len, "%d|%s|%s|%s\n",
                           c->id, c->site, c->user, c->pass);
        if (written < 0 || (size_t)written >= cap - len) {
            free(buf);
            return 0;
        }
        len += (size_t)written;
    }

    xorCrypt(buf, len, masterKey);

    FILE *f = fopen(VAULT_FILE, "wb");
    if (!f) {
        free(buf);
        return 0;
    }

    uint32_t h = hashString(masterKey);
    if (fwrite(&h, sizeof h, 1, f) != 1 ||
        fwrite(buf, 1, len, f) != len) {
        fclose(f);
        free(buf);
        return 0;
    }

    if (fclose(f) != 0) {
        free(buf);
        return 0;
    }
    free(buf);
    return 1;
}

static int loadVault(int *outCount)
{
    *outCount = 0;
    FILE *f = fopen(VAULT_FILE, "rb");
    if (!f) {
        return 0;
    }

    if (fseek(f, 0, SEEK_END) != 0) {
        fclose(f);
        return 0;
    }
    long fsize = ftell(f);
    if (fsize < (long)sizeof(uint32_t)) {
        fclose(f);
        return 0;
    }
    if (fseek(f, 0, SEEK_SET) != 0) {
        fclose(f);
        return 0;
    }

    uint32_t storedHash = 0;
    if (fread(&storedHash, sizeof storedHash, 1, f) != 1) {
        fclose(f);
        return 0;
    }
    if (storedHash != hashString(masterKey)) {
        fclose(f);
        return 0;
    }

    size_t dataLen = (size_t)fsize - sizeof(uint32_t);
    if (dataLen == 0) {
        fclose(f);
        return 0;
    }

    char *buf = malloc(dataLen + 1);
    if (!buf) {
        fclose(f);
        return 0;
    }
    if (fread(buf, 1, dataLen, f) != dataLen) {
        free(buf);
        fclose(f);
        return 0;
    }
    fclose(f);

    xorCrypt(buf, dataLen, masterKey);
    buf[dataLen] = '\0';

    char *cursor = buf;
    char *nl = strchr(cursor, '\n');
    if (!nl) {
        free(buf);
        return 0;
    }
    *nl = '\0';
    size_t lineLen = strlen(cursor);
    if (lineLen > 0 && cursor[lineLen - 1] == '\r') {
        cursor[lineLen - 1] = '\0';
    }

    int parsedNextId = 0;
    if (!parseStrictPositiveInt(cursor, &parsedNextId)) {
        free(buf);
        return 0;
    }
    nextId = parsedNextId;

    Account *tail = NULL;
    int loaded = 0;
    cursor = nl + 1;

    while (*cursor != '\0') {
        char *nextLine = strchr(cursor, '\n');
        if (nextLine) {
            *nextLine = '\0';
        }
        size_t len = strlen(cursor);
        if (len > 0 && cursor[len - 1] == '\r') {
            cursor[len - 1] = '\0';
        }

        if (cursor[0] != '\0') {
            char *p1 = strchr(cursor, '|');
            char *p2 = p1 ? strchr(p1 + 1, '|') : NULL;
            char *p3 = p2 ? strchr(p2 + 1, '|') : NULL;
            char *p4 = p3 ? strchr(p3 + 1, '|') : NULL;

            if (p1 && p2 && p3 && !p4) {
                *p1 = '\0';
                *p2 = '\0';
                *p3 = '\0';
                const char *idStr = cursor;
                const char *site = p1 + 1;
                const char *user = p2 + 1;
                const char *pass = p3 + 1;

                int id = 0;
                if (parseStrictPositiveInt(idStr, &id) &&
                    validRecordField(site) &&
                    validRecordField(user) &&
                    validRecordField(pass) &&
                    findById(id) == NULL) {
                    Account *node = newAccount(id, site, user, pass);
                    if (!head) {
                        head = node;
                        tail = node;
                    } else {
                        tail->next = node;
                        tail = node;
                    }
                    if (id >= nextId) {
                        nextId = id + 1;
                    }
                    loaded++;
                }
            }
        }

        if (!nextLine) {
            break;
        }
        cursor = nextLine + 1;
    }

    free(buf);
    *outCount = loaded;
    return 1;
}

/* =========================================================================
 * 8. INPUT VALIDATION
 * ========================================================================= */

/*
 * Reads one line from stdin using fgets().
 * Returns:
 *   1  on success,
 *  -1  if the line exceeded size - 1 characters (remainder discarded),
 *   0  on EOF.
 */
static int readLine(char *buf, size_t size)
{
    if (!fgets(buf, (int)size, stdin)) {
        buf[0] = '\0';
        return 0;
    }
    size_t len = strlen(buf);
    if (len > 0 && buf[len - 1] == '\n') {
        buf[len - 1] = '\0';
        return 1;
    }

    int ch;
    int truncated = 0;
    while ((ch = getchar()) != '\n' && ch != EOF) {
        truncated = 1;
    }
    return truncated ? -1 : 1;
}

/*
 * Reads a validated account field (1..49 chars, no '|' separator).
 * Returns 1 on valid input, 0 if rejected, -1 on EOF.
 */
static int readField(const char *prompt, char *out, size_t maxBufSize)
{
    char tmp[INPUT_BUF_LEN];
    printf("%s", prompt);
    fflush(stdout);

    int status = readLine(tmp, sizeof tmp);
    if (status == 0) {
        return -1;
    }
    if (status == -1 || strlen(tmp) >= maxBufSize) {
        printf("Input too long (maximum %d characters).\n", FIELD_LEN - 1);
        return 0;
    }
    if (tmp[0] == '\0') {
        printf("Field cannot be empty.\n");
        return 0;
    }
    if (strchr(tmp, '|') != NULL) {
        printf("The '|' character is not allowed.\n");
        return 0;
    }

    size_t len = strlen(tmp);
    memcpy(out, tmp, len + 1);
    return 1;
}

/*
 * Reads an integer strictly using strtol().
 * Returns 1 if a valid integer was parsed into *out, 0 if invalid, -1 on EOF.
 */
static int readInt(const char *prompt, int *out)
{
    char tmp[INPUT_BUF_LEN];
    printf("%s", prompt);
    fflush(stdout);

    int status = readLine(tmp, sizeof tmp);
    if (status == 0) {
        return -1;
    }
    if (status == -1) {
        return 0;
    }

    const char *p = tmp;
    while (*p && isspace((unsigned char)*p)) {
        p++;
    }
    if (*p == '\0') {
        return 0;
    }

    const char *digitsStart = (*p == '+' || *p == '-') ? p + 1 : p;
    if (!isdigit((unsigned char)*digitsStart)) {
        return 0;
    }

    int digitCount = 0;
    for (const char *q = digitsStart; *q && !isspace((unsigned char)*q); q++) {
        if (!isdigit((unsigned char)*q)) {
            return 0;
        }
        digitCount++;
    }
    if (digitCount > 10) {
        return 0;
    }

    char *end = NULL;
    long val = strtol(p, &end, 10);
    if (!end || end == p) {
        return 0;
    }
    while (*end && isspace((unsigned char)*end)) {
        end++;
    }
    if (*end != '\0') {
        return 0;
    }
    if (val < (long)INT32_MIN || val > (long)INT32_MAX) {
        return 0;
    }

    *out = (int)val;
    return 1;
}

static int readMasterPasswordInput(const char *prompt, char *out)
{
    char tmp[INPUT_BUF_LEN];
    printf("%s", prompt);
    fflush(stdout);

    int status = readLine(tmp, sizeof tmp);
    if (status == 0) {
        return -1;
    }
    if (status == -1 || strlen(tmp) > MAX_MASTER_LEN) {
        printf("Master password must be between %d and %d characters.\n",
               MIN_MASTER_LEN, MAX_MASTER_LEN);
        return 0;
    }
    size_t len = strlen(tmp);
    if (len < MIN_MASTER_LEN) {
        printf("Master password must be between %d and %d characters.\n",
               MIN_MASTER_LEN, MAX_MASTER_LEN);
        return 0;
    }

    memcpy(out, tmp, len + 1);
    return 1;
}

static int authenticateUser(void)
{
    FILE *f = fopen(VAULT_FILE, "rb");
    if (!f) {
        printf("No vault found. Create a new master password.\n");
        while (1) {
            char p1[FIELD_LEN];
            char p2[FIELD_LEN];

            int r1 = readMasterPasswordInput("Set master password: ", p1);
            if (r1 == -1) {
                return 0;
            }
            if (r1 == 0) {
                continue;
            }

            printf("Confirm master password: ");
            fflush(stdout);
            char tmp[INPUT_BUF_LEN];
            int r2 = readLine(tmp, sizeof tmp);
            if (r2 == 0) {
                return 0;
            }
            size_t len2 = strlen(tmp);
            if (r2 == -1 || len2 >= FIELD_LEN) {
                printf("Master passwords do not match. Try again.\n");
                continue;
            }
            memcpy(p2, tmp, len2 + 1);

            if (strcmp(p1, p2) != 0) {
                printf("Master passwords do not match. Try again.\n");
                continue;
            }

            memcpy(masterKey, p1, strlen(p1) + 1);
            if (!saveVault()) {
                printf("Error: unable to create vault file.\n");
                return 0;
            }
            printf("New vault created.\n");
            return 1;
        }
    }

    uint32_t storedHash = 0;
    if (fread(&storedHash, sizeof storedHash, 1, f) != 1) {
        fclose(f);
        printf("Error: vault file is corrupted or unreadable.\n");
        return 0;
    }
    fclose(f);

    for (int attempt = 1; attempt <= MAX_AUTH_ATTEMPTS; attempt++) {
        char attemptBuf[INPUT_BUF_LEN];
        printf("Enter master password: ");
        fflush(stdout);

        int status = readLine(attemptBuf, sizeof attemptBuf);
        if (status == 0) {
            return 0;
        }

        size_t alen = strlen(attemptBuf);
        if (status == 1 && alen < FIELD_LEN &&
            hashString(attemptBuf) == storedHash) {
            memcpy(masterKey, attemptBuf, alen + 1);
            int loadedCount = 0;
            if (!loadVault(&loadedCount)) {
                printf("Error: failed to read vault data.\n");
                return 0;
            }
            printf("Access granted. %d account(s) loaded.\n", loadedCount);
            return 1;
        }

        printf("Incorrect master password (attempt %d of %d).\n",
               attempt, MAX_AUTH_ATTEMPTS);
    }

    printf("Too many failed attempts. Exiting.\n");
    return 0;
}

/* =========================================================================
 * 9. ACCOUNT MANAGEMENT FUNCTIONS
 * ========================================================================= */

static int containsIgnoreCase(const char *haystack, const char *needle)
{
    size_t nlen = strlen(needle);
    if (nlen == 0) {
        return 0;
    }
    for (size_t i = 0; haystack[i] != '\0'; i++) {
        size_t j = 0;
        while (j < nlen && haystack[i + j] != '\0' &&
               tolower((unsigned char)haystack[i + j]) ==
               tolower((unsigned char)needle[j])) {
            j++;
        }
        if (j == nlen) {
            return 1;
        }
    }
    return 0;
}

static void addAccount(void)
{
    char site[FIELD_LEN];
    char user[FIELD_LEN];
    char pass[FIELD_LEN];

    int r = readField("Site / app name: ", site, FIELD_LEN);
    if (r <= 0) {
        return;
    }

    r = readField("Username / email: ", user, FIELD_LEN);
    if (r <= 0) {
        return;
    }

    r = readField("Password (type G to generate): ", pass, FIELD_LEN);
    if (r <= 0) {
        return;
    }

    if (strcmp(pass, "G") == 0 || strcmp(pass, "g") == 0) {
        generateStrongPassword(pass, DEFAULT_PWD_LEN);
        printf("Generated password: %s\n", pass);
    }

    Account *a = newAccount(nextId++, site, user, pass);
    insertHead(a);
    push(OP_ADD, a);
    printf("Account added with ID %d.\n", a->id);
}

static void displayAccounts(void)
{
    if (!head) {
        printf("No accounts in vault.\n");
        return;
    }

    printf("%-5s %-22s %-25s %s\n", "ID", "Site", "Username", "Password");
    for (Account *c = head; c; c = c->next) {
        printf("%-5d %-22s %-25s %s\n", c->id, c->site, c->user, "********");
    }
}

static void searchBySite(void)
{
    char query[FIELD_LEN];
    int r = readField("Search site name: ", query, FIELD_LEN);
    if (r <= 0) {
        return;
    }

    int matches = 0;
    for (Account *c = head; c; c = c->next) {
        if (containsIgnoreCase(c->site, query)) {
            printf("ID %d | %s | %s | %s\n", c->id, c->site, c->user, c->pass);
            enqueue(c->id);
            matches++;
        }
    }

    if (matches == 0) {
        printf("No matching account found.\n");
    }
}

static void updateAccount(void)
{
    int id = 0;
    int r = readInt("Account ID to update: ", &id);
    if (r <= 0 || id < 1) {
        if (r == 0 || id < 1) {
            printf("Invalid account ID.\n");
        }
        return;
    }

    Account *a = findById(id);
    if (!a) {
        printf("Account ID %d not found.\n", id);
        return;
    }

    char newPass[FIELD_LEN];
    r = readField("New password (type G to generate): ", newPass, FIELD_LEN);
    if (r <= 0) {
        return;
    }

    if (strcmp(newPass, "G") == 0 || strcmp(newPass, "g") == 0) {
        generateStrongPassword(newPass, DEFAULT_PWD_LEN);
        printf("Generated password: %s\n", newPass);
    }

    push(OP_UPDATE, a);
    snprintf(a->pass, FIELD_LEN, "%s", newPass);
    enqueue(a->id);
    printf("Password updated for %s.\n", a->site);
}

static void deleteAccount(void)
{
    int id = 0;
    int r = readInt("Account ID to delete: ", &id);
    if (r <= 0 || id < 1) {
        if (r == 0 || id < 1) {
            printf("Invalid account ID.\n");
        }
        return;
    }

    Account *a = findById(id);
    if (!a) {
        printf("Account ID %d not found.\n", id);
        return;
    }

    printf("Delete account %d (%s)? (y/n): ", a->id, a->site);
    fflush(stdout);

    char confirm[INPUT_BUF_LEN];
    int status = readLine(confirm, sizeof confirm);
    if (status <= 0) {
        printf("Deletion cancelled.\n");
        return;
    }
    if ((confirm[0] != 'y' && confirm[0] != 'Y') || confirm[1] != '\0') {
        printf("Deletion cancelled.\n");
        return;
    }

    Account *detached = detachById(id);
    if (detached) {
        push(OP_DELETE, detached);
        removeFromQueue(detached->id);
        printf("Account %d (%s) deleted.\n", detached->id, detached->site);
        free(detached);
    }
}

static void handleGeneratePasswordOption(void)
{
    char buf[INPUT_BUF_LEN];
    printf("Password length (%d-%d, Enter for %d): ",
           MIN_PWD_LEN, MAX_PWD_LEN, DEFAULT_PWD_LEN);
    fflush(stdout);

    int status = readLine(buf, sizeof buf);
    if (status == 0) {
        return;
    }

    int length = DEFAULT_PWD_LEN;
    if (status == -1) {
        printf("Invalid length. Enter a number from %d to %d.\n",
               MIN_PWD_LEN, MAX_PWD_LEN);
        return;
    }

    char *p = buf;
    while (*p && isspace((unsigned char)*p)) {
        p++;
    }
    size_t plen = strlen(p);
    while (plen > 0 && isspace((unsigned char)p[plen - 1])) {
        p[--plen] = '\0';
    }

    if (*p != '\0') {
        int parsed = 0;
        if (!parseStrictPositiveInt(p, &parsed) ||
            parsed < MIN_PWD_LEN || parsed > MAX_PWD_LEN) {
            printf("Invalid length. Enter a number from %d to %d.\n",
                   MIN_PWD_LEN, MAX_PWD_LEN);
            return;
        }
        length = parsed;
    }

    char pwd[FIELD_LEN];
    generateStrongPassword(pwd, length);
    printf("Generated password: %s\n", pwd);
}

/* =========================================================================
 * 10. UNDO FUNCTIONALITY
 * ========================================================================= */

static void undoOperation(void)
{
    Op o;
    if (!pop(&o)) {
        printf("Nothing to undo.\n");
        return;
    }

    switch (o.type) {
    case OP_ADD: {
        Account *a = detachById(o.snap.id);
        if (a) {
            removeFromQueue(a->id);
            free(a);
        }
        printf("Undo: removed account %d (%s) that was added.\n",
               o.snap.id, o.snap.site);
        break;
    }
    case OP_DELETE: {
        Account *a = newAccount(o.snap.id, o.snap.site, o.snap.user,
                                o.snap.pass);
        insertHead(a);
        printf("Undo: restored deleted account %d (%s).\n", a->id, a->site);
        break;
    }
    case OP_UPDATE: {
        Account *a = findById(o.snap.id);
        if (a) {
            snprintf(a->pass, FIELD_LEN, "%s", o.snap.pass);
        }
        printf("Undo: previous password restored for %s.\n", o.snap.site);
        break;
    }
    }
}

/* Forward declaration for Section 12 */
static void freeAll(void);

/* =========================================================================
 * 11. MAIN MENU
 * ========================================================================= */

static void printMenu(void)
{
    printf("\n========================================\n");
    printf("          PASSWORD MANAGER\n");
    printf("========================================\n\n");
    printf("1. Add Account\n");
    printf("2. Display All Accounts\n");
    printf("3. Search Account\n");
    printf("4. Update Password\n");
    printf("5. Delete Account\n");
    printf("6. Undo Last Operation\n");
    printf("7. View Recently Accessed Accounts\n");
    printf("8. Generate Strong Password\n");
    printf("9. Save Vault\n");
    printf("0. Exit\n\n");
    printf("========================================\n\n");
}

int main(void)
{
    srand((unsigned int)time(NULL));

    printf("========================================\n");
    printf("  WELCOME TO DSA PASSWORD MANAGER\n");
    printf("========================================\n\n");

    if (!authenticateUser()) {
        freeAll();
        return 1;
    }

    int running = 1;
    while (running) {
        printMenu();
        int choice = -1;
        int r = readInt("Enter your choice: ", &choice);
        if (r == -1) {
            /* EOF reached cleanly */
            saveVault();
            break;
        }
        if (r == 0 || choice < 0 || choice > 9) {
            printf("Invalid choice. Enter a number from 0 to 9.\n");
            continue;
        }

        switch (choice) {
        case 1:
            addAccount();
            break;
        case 2:
            displayAccounts();
            break;
        case 3:
            searchBySite();
            break;
        case 4:
            updateAccount();
            break;
        case 5:
            deleteAccount();
            break;
        case 6:
            undoOperation();
            break;
        case 7:
            displayRecent();
            break;
        case 8:
            handleGeneratePasswordOption();
            break;
        case 9:
            if (saveVault()) {
                printf("Vault saved to %s.\n", VAULT_FILE);
            } else {
                printf("Error: could not save vault.\n");
            }
            break;
        case 0:
            if (saveVault()) {
                printf("Vault saved to %s. Goodbye!\n", VAULT_FILE);
            } else {
                printf("Warning: could not save vault. Goodbye!\n");
            }
            running = 0;
            break;
        default:
            printf("Invalid choice. Enter a number from 0 to 9.\n");
            break;
        }
    }

    freeAll();
    return 0;
}

/* =========================================================================
 * 12. MEMORY CLEANUP
 * ========================================================================= */

static void freeAll(void)
{
    while (head) {
        Account *next = head->next;
        free(head);
        head = next;
    }
    while (top) {
        Op *next = top->next;
        free(top);
        top = next;
    }
    while (qfront) {
        dequeue();
    }
}
