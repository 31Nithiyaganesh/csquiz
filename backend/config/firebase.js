const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let db = null;
let isFirebaseConfigured = false;

const os = require('os');

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'codearena_data')
  : path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'local_firestore.json');

function ensureLocalDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify(
        {
          admins: {},
          questions: {},
          rooms: {},
          participants: {},
          submissions: {},
        },
        null,
        2
      ),
      'utf8'
    );
  }
}

function readLocalStore() {
  ensureLocalDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw || '{}');
}

function writeLocalStore(store) {
  ensureLocalDataFile();
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempFile, DATA_FILE);
}

// Simple async mutex for safe concurrent transactions in local mode
let txQueue = Promise.resolve();
function runWithLock(fn) {
  const next = txQueue.then(() => fn(), () => fn());
  txQueue = next.catch(() => {});
  return next;
}

function resolveFieldValues(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj.__serverTimestamp) return new Date().toISOString();
  if (Array.isArray(obj)) return obj.map(resolveFieldValues);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = resolveFieldValues(v);
  }
  return out;
}

function createLocalDb() {
  class LocalDocSnapshot {
    constructor(id, data) {
      this.id = id;
      this._data = data;
      this.exists = data !== undefined && data !== null;
    }
    data() {
      return this.exists ? JSON.parse(JSON.stringify(this._data)) : undefined;
    }
  }

  class LocalQuerySnapshot {
    constructor(docs) {
      this.docs = docs;
      this.empty = docs.length === 0;
      this.size = docs.length;
    }
    forEach(cb) {
      this.docs.forEach(cb);
    }
  }

  class LocalQuery {
    constructor(collectionName, filters = [], orders = [], limitVal = null) {
      this.collectionName = collectionName;
      this.filters = filters;
      this.orders = orders;
      this.limitVal = limitVal;
    }
    where(field, op, value) {
      return new LocalQuery(
        this.collectionName,
        [...this.filters, { field, op, value }],
        this.orders,
        this.limitVal
      );
    }
    orderBy(field, direction = 'asc') {
      return new LocalQuery(
        this.collectionName,
        this.filters,
        [...this.orders, { field, direction }],
        this.limitVal
      );
    }
    limit(n) {
      return new LocalQuery(this.collectionName, this.filters, this.orders, n);
    }
    async get() {
      const store = readLocalStore();
      const col = store[this.collectionName] || {};
      let items = Object.entries(col).map(([id, data]) => ({ id, data }));

      for (const { field, op, value } of this.filters) {
        items = items.filter(({ data }) => {
          const v = data[field];
          if (op === '==') return v === value;
          if (op === '!=') return v !== value;
          if (op === 'in') return Array.isArray(value) && value.includes(v);
          if (op === 'array-contains') return Array.isArray(v) && v.includes(value);
          if (op === '>') return v > value;
          if (op === '>=') return v >= value;
          if (op === '<') return v < value;
          if (op === '<=') return v <= value;
          return true;
        });
      }

      for (const { field, direction } of this.orders) {
        items.sort((a, b) => {
          const av = a.data[field];
          const bv = b.data[field];
          if (av === bv) return 0;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          const cmp = av < bv ? -1 : 1;
          return direction === 'desc' ? -cmp : cmp;
        });
      }

      if (this.limitVal !== null) {
        items = items.slice(0, this.limitVal);
      }

      return new LocalQuerySnapshot(items.map((i) => new LocalDocSnapshot(i.id, i.data)));
    }
  }

  class LocalDocRef {
    constructor(collectionName, id) {
      this.collectionName = collectionName;
      this.id = id;
    }
    async get() {
      const store = readLocalStore();
      const col = store[this.collectionName] || {};
      return new LocalDocSnapshot(this.id, col[this.id]);
    }
    _set(data, options = {}) {
      const store = readLocalStore();
      if (!store[this.collectionName]) store[this.collectionName] = {};
      const resolved = resolveFieldValues(data);
      if (options.merge && store[this.collectionName][this.id]) {
        store[this.collectionName][this.id] = {
          ...store[this.collectionName][this.id],
          ...resolved,
        };
      } else {
        store[this.collectionName][this.id] = resolved;
      }
      writeLocalStore(store);
    }
    async set(data, options = {}) {
      return runWithLock(() => this._set(data, options));
    }
    _update(data) {
      const store = readLocalStore();
      if (!store[this.collectionName] || !store[this.collectionName][this.id]) {
        throw new Error(`Document ${this.collectionName}/${this.id} not found`);
      }
      const resolved = resolveFieldValues(data);
      store[this.collectionName][this.id] = {
        ...store[this.collectionName][this.id],
        ...resolved,
      };
      writeLocalStore(store);
    }
    async update(data) {
      return runWithLock(() => this._update(data));
    }
    _delete() {
      const store = readLocalStore();
      if (store[this.collectionName]) {
        delete store[this.collectionName][this.id];
        writeLocalStore(store);
      }
    }
    async delete() {
      return runWithLock(() => this._delete());
    }
  }

  class LocalCollectionRef extends LocalQuery {
    constructor(collectionName) {
      super(collectionName);
    }
    doc(id) {
      const docId = id || crypto.randomUUID();
      return new LocalDocRef(this.collectionName, docId);
    }
    async add(data) {
      const id = crypto.randomUUID();
      const ref = this.doc(id);
      await ref.set(data);
      return ref;
    }
  }

  return {
    collection(name) {
      return new LocalCollectionRef(name);
    },
    async runTransaction(updateFn) {
      return runWithLock(async () => {
        const tx = {
          get: async (refOrQuery) => refOrQuery.get(),
          set: (ref, data, opts) => ref._set(data, opts),
          update: (ref, data) => ref._update(data),
          delete: (ref) => ref._delete(),
        };
        return updateFn(tx);
      });
    },
  };
}

function initFirebase() {
  if (db) return { db, isFirebaseConfigured };

  try {
    let serviceAccount = null;
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const resolvedPath = path.resolve(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
      if (fs.existsSync(resolvedPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
      }
    } else {
      const defaultPath = path.join(__dirname, '..', 'serviceAccountKey.json');
      if (fs.existsSync(defaultPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(defaultPath, 'utf8'));
      }
    }

    if (serviceAccount) {
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
      }
      db = admin.firestore();
      isFirebaseConfigured = true;
      console.log('[CodeArena] Connected to Firebase Firestore via Admin SDK.');
    } else {
      db = createLocalDb();
      isFirebaseConfigured = false;
      console.log('[CodeArena] Firebase credentials not found. Running with local JSON Firestore adapter (backend/data/local_firestore.json).');
    }
  } catch (err) {
    console.error('[CodeArena] Failed to initialize Firebase Admin SDK, falling back to local adapter:', err.message);
    db = createLocalDb();
    isFirebaseConfigured = false;
  }

  return { db, isFirebaseConfigured };
}

function getDb() {
  if (!db) initFirebase();
  return db;
}

function serverTimestamp() {
  if (isFirebaseConfigured) {
    return admin.firestore.FieldValue.serverTimestamp();
  }
  return { __serverTimestamp: true };
}

module.exports = {
  initFirebase,
  getDb,
  serverTimestamp,
  isFirebaseConfigured: () => isFirebaseConfigured,
};
