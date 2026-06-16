import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('kacha-billing.db');

export const migrate = () => {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS business (
      id INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      gstin TEXT NOT NULL,
      address TEXT NOT NULL,
      mobile TEXT NOT NULL,
      tagline TEXT NOT NULL,
      state TEXT NOT NULL,
      state_code TEXT NOT NULL,
      logo_uri TEXT,
      bank_name TEXT NOT NULL,
      bank_account TEXT NOT NULL,
      ifsc TEXT NOT NULL,
      terms TEXT NOT NULL,
      jurisdiction TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      gstin TEXT,
      state TEXT NOT NULL,
      state_code TEXT NOT NULL,
      phone TEXT,
      email TEXT
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      hsn_code TEXT NOT NULL,
      unit TEXT NOT NULL,
      rate REAL NOT NULL,
      tax_percent REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY NOT NULL,
      invoice_no TEXT NOT NULL,
      invoice_date TEXT NOT NULL,
      customer_id INTEGER NOT NULL,
      transport TEXT NOT NULL,
      from_location TEXT NOT NULL,
      to_location TEXT NOT NULL,
      sub_total REAL NOT NULL,
      cgst REAL NOT NULL,
      sgst REAL NOT NULL,
      igst REAL NOT NULL,
      grand_total REAL NOT NULL,
      amount_in_words TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      template_id TEXT NOT NULL DEFAULT 'classic',
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY NOT NULL,
      invoice_id INTEGER NOT NULL,
      s_no INTEGER NOT NULL,
      particulars TEXT NOT NULL,
      hsn_code TEXT NOT NULL,
      qty REAL NOT NULL,
      unit TEXT NOT NULL,
      rate REAL NOT NULL,
      amount REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY NOT NULL,
      is_pro INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      default_tax REAL NOT NULL DEFAULT 18
    );
  `);
  const settings = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM settings');
  if (!settings?.count) {
    db.runSync('INSERT INTO settings (id, is_pro, currency, default_tax) VALUES (1, 0, ?, ?)', 'INR', 18);
  }
  const business = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM business');
  if (!business?.count) {
    db.runSync(
      `INSERT INTO business (id, name, gstin, address, mobile, tagline, state, state_code, logo_uri, bank_name, bank_account, ifsc, terms, jurisdiction)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'Swastik Global',
      '23ANQPA2575J1Z0',
      'S1/4, Narmada Nagar, Bilaspur Road',
      '9301880055',
      'Animal & Poultry Feed Supplements',
      'Madhya Pradesh',
      '23',
      null,
      'ICICI BANK',
      '005105002790',
      'ICIC0000051',
      '1. Goods once sold will not be taken back.\n2. Interest @18% per annum charged on delayed payment.\n3. Subject to Bilaspur jurisdiction only.',
      'Bilaspur Jurisdiction Only'
    );
  }
};

export const listCustomers = () =>
  db.getAllSync<{
    id: number;
    name: string;
    address: string;
    gstin: string;
    state: string;
    state_code: string;
    phone: string;
    email: string;
  }>('SELECT * FROM customers ORDER BY id DESC');

export const upsertCustomer = (input: {
  id?: number;
  name: string;
  address: string;
  gstin: string;
  state: string;
  stateCode: string;
  phone: string;
  email: string;
}) => {
  if (input.id) {
    db.runSync(
      'UPDATE customers SET name=?, address=?, gstin=?, state=?, state_code=?, phone=?, email=? WHERE id=?',
      input.name,
      input.address,
      input.gstin,
      input.state,
      input.stateCode,
      input.phone,
      input.email,
      input.id
    );
    return;
  }
  db.runSync(
    'INSERT INTO customers (name, address, gstin, state, state_code, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
    input.name,
    input.address,
    input.gstin,
    input.state,
    input.stateCode,
    input.phone,
    input.email
  );
};

export const listProducts = () =>
  db.getAllSync<{
    id: number;
    name: string;
    hsn_code: string;
    unit: string;
    rate: number;
    tax_percent: number;
  }>('SELECT * FROM products ORDER BY id DESC');

export const upsertProduct = (input: {
  id?: number;
  name: string;
  hsnCode: string;
  unit: string;
  rate: number;
  taxPercent: number;
}) => {
  if (input.id) {
    db.runSync(
      'UPDATE products SET name=?, hsn_code=?, unit=?, rate=?, tax_percent=? WHERE id=?',
      input.name,
      input.hsnCode,
      input.unit,
      input.rate,
      input.taxPercent,
      input.id
    );
    return;
  }
  db.runSync(
    'INSERT INTO products (name, hsn_code, unit, rate, tax_percent) VALUES (?, ?, ?, ?, ?)',
    input.name,
    input.hsnCode,
    input.unit,
    input.rate,
    input.taxPercent
  );
};

export const getBusiness = () =>
  db.getFirstSync<{
    id: number;
    name: string;
    gstin: string;
    address: string;
    mobile: string;
    tagline: string;
    state: string;
    state_code: string;
    logo_uri: string | null;
    bank_name: string;
    bank_account: string;
    ifsc: string;
    terms: string;
    jurisdiction: string;
  }>('SELECT * FROM business LIMIT 1');

export const getSettings = () =>
  db.getFirstSync<{ id: number; is_pro: number; currency: string; default_tax: number }>(
    'SELECT * FROM settings WHERE id = 1'
  );

export const setIsPro = (isPro: boolean) => {
  db.runSync('UPDATE settings SET is_pro = ? WHERE id = 1', isPro ? 1 : 0);
};
