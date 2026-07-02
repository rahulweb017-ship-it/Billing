import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('kacha-billing.db');

const nowIso = () => new Date().toISOString();

const tableExists = (name: string) =>
  !!db.getFirstSync(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`, name);

const columnExists = (table: string, col: string) =>
  db.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`).some((c) => c.name === col);

const addColumn = (table: string, col: string, def: string) => {
  if (tableExists(table) && !columnExists(table, col)) {
    db.execSync(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
};

export const migrate = () => {
  // Base schema (new multi-business shape). Fresh installs get the full schema here;
  // existing installs are upgraded by the ALTER/migration steps below.
  db.execSync(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS businesses (
      id INTEGER PRIMARY KEY NOT NULL,
      profile_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      gstin TEXT NOT NULL DEFAULT '',
      gst_enabled INTEGER NOT NULL DEFAULT 1,
      address TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      tagline TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      state_code TEXT NOT NULL DEFAULT '',
      logo_uri TEXT,
      bank_name TEXT NOT NULL DEFAULT '',
      bank_account TEXT NOT NULL DEFAULT '',
      ifsc TEXT NOT NULL DEFAULT '',
      terms TEXT NOT NULL DEFAULT '',
      jurisdiction TEXT NOT NULL DEFAULT '',
      invoice_prefix TEXT NOT NULL DEFAULT 'INV',
      created_at TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY NOT NULL,
      business_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      gstin TEXT,
      gst_enabled INTEGER NOT NULL DEFAULT 1,
      state TEXT NOT NULL DEFAULT '',
      state_code TEXT NOT NULL DEFAULT '',
      phone TEXT,
      email TEXT
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY NOT NULL,
      business_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      hsn_code TEXT NOT NULL DEFAULT '',
      unit TEXT NOT NULL DEFAULT '',
      rate REAL NOT NULL DEFAULT 0,
      gst_enabled INTEGER NOT NULL DEFAULT 1,
      tax_percent REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY NOT NULL,
      business_id INTEGER NOT NULL DEFAULT 1,
      invoice_no TEXT NOT NULL,
      invoice_date TEXT NOT NULL,
      customer_id INTEGER NOT NULL,
      gst_enabled INTEGER NOT NULL DEFAULT 1,
      transport TEXT NOT NULL DEFAULT '',
      from_location TEXT NOT NULL DEFAULT '',
      to_location TEXT NOT NULL DEFAULT '',
      sub_total REAL NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      cgst REAL NOT NULL DEFAULT 0,
      sgst REAL NOT NULL DEFAULT 0,
      igst REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      amount_in_words TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'unpaid',
      template_id TEXT NOT NULL DEFAULT 'classic',
      due_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY NOT NULL,
      invoice_id INTEGER NOT NULL,
      s_no INTEGER NOT NULL,
      particulars TEXT NOT NULL,
      hsn_code TEXT NOT NULL DEFAULT '',
      qty REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '',
      rate REAL NOT NULL DEFAULT 0,
      tax_percent REAL NOT NULL DEFAULT 0,
      amount REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY NOT NULL,
      is_pro INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      default_tax REAL NOT NULL DEFAULT 18,
      active_business_id INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Upgrade legacy installs created before multi-business support.
  addColumn('customers', 'business_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('customers', 'gst_enabled', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('products', 'business_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('products', 'gst_enabled', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('invoices', 'business_id', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('invoices', 'gst_enabled', 'INTEGER NOT NULL DEFAULT 1');
  addColumn('invoices', 'discount', 'REAL NOT NULL DEFAULT 0');
  addColumn('invoices', 'paid_amount', 'REAL NOT NULL DEFAULT 0');
  addColumn('invoices', 'due_date', "TEXT NOT NULL DEFAULT ''");
  addColumn('invoices', 'created_at', "TEXT NOT NULL DEFAULT ''");
  addColumn('invoice_items', 'tax_percent', 'REAL NOT NULL DEFAULT 0');
  addColumn('settings', 'active_business_id', 'INTEGER NOT NULL DEFAULT 0');

  // Settings singleton.
  const settingsCount = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM settings');
  if (!settingsCount?.count) {
    db.runSync(
      'INSERT INTO settings (id, is_pro, currency, default_tax, active_business_id) VALUES (1, 0, ?, ?, 0)',
      'INR',
      18
    );
  }

  // Migrate the legacy singular `business` row(s) into `businesses` (one-time).
  if (tableExists('business')) {
    const migrated = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM businesses');
    if (!migrated?.count) {
      const legacy = db.getAllSync<any>('SELECT * FROM business');
      legacy.forEach((b) => {
        db.runSync(
          `INSERT INTO businesses (id, profile_id, name, gstin, gst_enabled, address, mobile, tagline,
             state, state_code, logo_uri, bank_name, bank_account, ifsc, terms, jurisdiction, invoice_prefix, created_at)
           VALUES (?, 1, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INV', ?)`,
          b.id,
          b.name ?? 'My Business',
          b.gstin ?? '',
          b.address ?? '',
          b.mobile ?? '',
          b.tagline ?? '',
          b.state ?? '',
          b.state_code ?? '',
          b.logo_uri ?? null,
          b.bank_name ?? '',
          b.bank_account ?? '',
          b.ifsc ?? '',
          b.terms ?? '',
          b.jurisdiction ?? '',
          nowIso()
        );
      });
    }
  }

  // Normalize legacy invoice statuses to the paid/unpaid/draft model.
  db.execSync("UPDATE invoices SET status='unpaid' WHERE status NOT IN ('paid','unpaid','draft')");

  // Ensure active_business_id points at a real business when one exists.
  const s = db.getFirstSync<{ active_business_id: number }>('SELECT active_business_id FROM settings WHERE id=1');
  if (!s?.active_business_id) {
    const first = db.getFirstSync<{ id: number }>('SELECT id FROM businesses ORDER BY id LIMIT 1');
    if (first?.id) db.runSync('UPDATE settings SET active_business_id=? WHERE id=1', first.id);
  }
};

// Run migrations synchronously at module load so the schema exists before any
// screen imports `db` and queries it during render.
migrate();

// ---------------------------------------------------------------------------
// Active business helpers
// ---------------------------------------------------------------------------

export const getActiveBusinessId = (): number => {
  const s = db.getFirstSync<{ active_business_id: number }>(
    'SELECT active_business_id FROM settings WHERE id = 1'
  );
  if (s?.active_business_id) return s.active_business_id;
  const first = db.getFirstSync<{ id: number }>('SELECT id FROM businesses ORDER BY id LIMIT 1');
  return first?.id ?? 0;
};

export const setActiveBusiness = (id: number) => {
  db.runSync('UPDATE settings SET active_business_id = ? WHERE id = 1', id);
};

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export type ProfileRow = {
  id: number;
  name: string;
  email: string;
  phone: string;
  created_at: string;
};

export const getProfile = () => db.getFirstSync<ProfileRow>('SELECT * FROM profile WHERE id = 1');

export const deleteProfile = () => db.runSync('DELETE FROM profile WHERE id = 1');

export const upsertProfile = (input: { name: string; email: string; phone: string }) => {
  if (getProfile()) {
    db.runSync('UPDATE profile SET name=?, email=?, phone=? WHERE id=1', input.name, input.email, input.phone);
    return;
  }
  db.runSync(
    'INSERT INTO profile (id, name, email, phone, created_at) VALUES (1, ?, ?, ?, ?)',
    input.name,
    input.email,
    input.phone,
    nowIso()
  );
};

// ---------------------------------------------------------------------------
// Businesses
// ---------------------------------------------------------------------------

export type BusinessRow = {
  id: number;
  profile_id: number;
  name: string;
  gstin: string;
  gst_enabled: number;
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
  invoice_prefix: string;
  created_at: string;
};

export const listBusinesses = () =>
  db.getAllSync<BusinessRow>('SELECT * FROM businesses ORDER BY id ASC');

export const getBusinessById = (id: number) =>
  db.getFirstSync<BusinessRow>('SELECT * FROM businesses WHERE id = ?', id);

export const getActiveBusiness = () => getBusinessById(getActiveBusinessId());

// Back-compat alias: callers that asked for "the business" now get the active one.
export const getBusiness = () => getActiveBusiness();

export const upsertBusiness = (input: {
  id?: number;
  name: string;
  gstin: string;
  gstEnabled: boolean;
  address: string;
  mobile: string;
  tagline: string;
  state: string;
  stateCode: string;
  bankName: string;
  bankAccount: string;
  ifsc: string;
  terms: string;
  jurisdiction: string;
  invoicePrefix: string;
  logoUri?: string | null;
}): number => {
  if (input.id) {
    db.runSync(
      `UPDATE businesses SET name=?, gstin=?, gst_enabled=?, address=?, mobile=?, tagline=?,
         state=?, state_code=?, bank_name=?, bank_account=?, ifsc=?, terms=?, jurisdiction=?,
         invoice_prefix=?, logo_uri=? WHERE id=?`,
      input.name,
      input.gstin,
      input.gstEnabled ? 1 : 0,
      input.address,
      input.mobile,
      input.tagline,
      input.state,
      input.stateCode,
      input.bankName,
      input.bankAccount,
      input.ifsc,
      input.terms,
      input.jurisdiction,
      input.invoicePrefix || 'INV',
      input.logoUri ?? null,
      input.id
    );
    return input.id;
  }
  db.runSync(
    `INSERT INTO businesses (profile_id, name, gstin, gst_enabled, address, mobile, tagline,
       state, state_code, logo_uri, bank_name, bank_account, ifsc, terms, jurisdiction, invoice_prefix, created_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.gstin,
    input.gstEnabled ? 1 : 0,
    input.address,
    input.mobile,
    input.tagline,
    input.state,
    input.stateCode,
    input.logoUri ?? null,
    input.bankName,
    input.bankAccount,
    input.ifsc,
    input.terms,
    input.jurisdiction,
    input.invoicePrefix || 'INV',
    nowIso()
  );
  return db.getFirstSync<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0;
};

export const deleteBusiness = (id: number) => {
  db.runSync('DELETE FROM businesses WHERE id = ?', id);
  if (getActiveBusinessId() === id) {
    const first = db.getFirstSync<{ id: number }>('SELECT id FROM businesses ORDER BY id LIMIT 1');
    setActiveBusiness(first?.id ?? 0);
  }
};

// ---------------------------------------------------------------------------
// Customers (scoped to the active business)
// ---------------------------------------------------------------------------

export type CustomerRow = {
  id: number;
  name: string;
  address: string;
  gstin: string;
  gst_enabled: number;
  state: string;
  state_code: string;
  phone: string;
  email: string;
};

export const listCustomers = () =>
  db.getAllSync<CustomerRow>('SELECT * FROM customers WHERE business_id = ? ORDER BY id DESC', getActiveBusinessId());

export const upsertCustomer = (input: {
  id?: number;
  name: string;
  address: string;
  gstin: string;
  gstEnabled: boolean;
  state: string;
  stateCode: string;
  phone: string;
  email: string;
}) => {
  if (input.id) {
    db.runSync(
      'UPDATE customers SET name=?, address=?, gstin=?, gst_enabled=?, state=?, state_code=?, phone=?, email=? WHERE id=?',
      input.name,
      input.address,
      input.gstin,
      input.gstEnabled ? 1 : 0,
      input.state,
      input.stateCode,
      input.phone,
      input.email,
      input.id
    );
    return;
  }
  db.runSync(
    'INSERT INTO customers (business_id, name, address, gstin, gst_enabled, state, state_code, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    getActiveBusinessId(),
    input.name,
    input.address,
    input.gstin,
    input.gstEnabled ? 1 : 0,
    input.state,
    input.stateCode,
    input.phone,
    input.email
  );
};

export const deleteCustomer = (id: number) => db.runSync('DELETE FROM customers WHERE id = ?', id);

export const getCustomerById = (id: number) =>
  db.getFirstSync<CustomerRow>('SELECT * FROM customers WHERE id = ?', id);

// ---------------------------------------------------------------------------
// Products (scoped to the active business)
// ---------------------------------------------------------------------------

export type ProductRow = {
  id: number;
  name: string;
  hsn_code: string;
  unit: string;
  rate: number;
  gst_enabled: number;
  tax_percent: number;
};

export const listProducts = () =>
  db.getAllSync<ProductRow>('SELECT * FROM products WHERE business_id = ? ORDER BY id DESC', getActiveBusinessId());

export const upsertProduct = (input: {
  id?: number;
  name: string;
  hsnCode: string;
  unit: string;
  rate: number;
  gstEnabled: boolean;
  taxPercent: number;
}) => {
  const taxPercent = input.gstEnabled ? input.taxPercent : 0;
  if (input.id) {
    db.runSync(
      'UPDATE products SET name=?, hsn_code=?, unit=?, rate=?, gst_enabled=?, tax_percent=? WHERE id=?',
      input.name,
      input.hsnCode,
      input.unit,
      input.rate,
      input.gstEnabled ? 1 : 0,
      taxPercent,
      input.id
    );
    return;
  }
  db.runSync(
    'INSERT INTO products (business_id, name, hsn_code, unit, rate, gst_enabled, tax_percent) VALUES (?, ?, ?, ?, ?, ?, ?)',
    getActiveBusinessId(),
    input.name,
    input.hsnCode,
    input.unit,
    input.rate,
    input.gstEnabled ? 1 : 0,
    taxPercent
  );
};

export const deleteProduct = (id: number) => db.runSync('DELETE FROM products WHERE id = ?', id);

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const getSettings = () =>
  db.getFirstSync<{ id: number; is_pro: number; currency: string; default_tax: number; active_business_id: number }>(
    'SELECT * FROM settings WHERE id = 1'
  );

export const setIsPro = (isPro: boolean) => {
  db.runSync('UPDATE settings SET is_pro = ? WHERE id = 1', isPro ? 1 : 0);
};

// ---------------------------------------------------------------------------
// Invoices (scoped to the active business)
// ---------------------------------------------------------------------------

export type InvoiceRow = {
  id: number;
  invoice_no: string;
  invoice_date: string;
  customer_id: number;
  customer_name: string;
  grand_total: number;
  status: string;
  template_id: string;
};

export const listInvoices = (status?: string) => {
  const businessId = getActiveBusinessId();
  const statusFilter = status && status !== 'all' ? 'AND i.status = ?' : '';
  const sql = `
    SELECT i.id, i.invoice_no, i.invoice_date, i.customer_id,
           IFNULL(c.name, 'Unknown') AS customer_name,
           i.grand_total, i.status, i.template_id
    FROM invoices i
    LEFT JOIN customers c ON c.id = i.customer_id
    WHERE i.business_id = ? ${statusFilter}
    ORDER BY i.id DESC`;
  return status && status !== 'all'
    ? db.getAllSync<InvoiceRow>(sql, businessId, status)
    : db.getAllSync<InvoiceRow>(sql, businessId);
};

export const countInvoicesByStatus = () =>
  db.getAllSync<{ status: string; count: number }>(
    'SELECT status, COUNT(*) AS count FROM invoices WHERE business_id = ? GROUP BY status',
    getActiveBusinessId()
  );

export const getDashboardTotals = () => {
  const businessId = getActiveBusinessId();
  const q = (clause: string) =>
    db.getFirstSync<{ value: number }>(
      `SELECT IFNULL(SUM(grand_total),0) AS value FROM invoices WHERE business_id = ? ${clause}`,
      businessId
    )?.value ?? 0;
  return {
    total: q("AND status != 'draft'"),
    collected: q("AND status = 'paid'"),
    outstanding: q("AND status = 'unpaid'"),
  };
};

export const nextInvoiceNumber = () => {
  const businessId = getActiveBusinessId();
  const prefix = getBusinessById(businessId)?.invoice_prefix || 'INV';
  const row = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM invoices WHERE business_id = ?',
    businessId
  );
  const seq = (row?.count ?? 0) + 1;
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
};

export const saveInvoice = (
  invoice: {
    invoiceNo: string;
    invoiceDate: string;
    customerId: number;
    gstEnabled?: boolean;
    transport: string;
    fromLocation: string;
    toLocation: string;
    subTotal: number;
    discount?: number;
    cgst: number;
    sgst: number;
    igst: number;
    grandTotal: number;
    amountInWords: string;
    status: string;
    templateId: string;
    dueDate?: string;
    notes: string;
  },
  items: {
    particulars: string;
    hsnCode: string;
    qty: number;
    unit: string;
    rate: number;
    taxPercent?: number;
    amount: number;
  }[]
) => {
  const businessId = getActiveBusinessId();
  db.runSync(
    `INSERT INTO invoices (business_id, invoice_no, invoice_date, customer_id, gst_enabled, transport,
       from_location, to_location, sub_total, discount, cgst, sgst, igst, grand_total, paid_amount,
       amount_in_words, status, template_id, due_date, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    businessId,
    invoice.invoiceNo,
    invoice.invoiceDate,
    invoice.customerId,
    invoice.gstEnabled === false ? 0 : 1,
    invoice.transport,
    invoice.fromLocation,
    invoice.toLocation,
    invoice.subTotal,
    invoice.discount ?? 0,
    invoice.cgst,
    invoice.sgst,
    invoice.igst,
    invoice.grandTotal,
    invoice.status === 'paid' ? invoice.grandTotal : 0,
    invoice.amountInWords,
    invoice.status,
    invoice.templateId,
    invoice.dueDate ?? '',
    invoice.notes,
    nowIso()
  );
  const invoiceId = db.getFirstSync<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0;
  items.forEach((item, index) => {
    db.runSync(
      'INSERT INTO invoice_items (invoice_id, s_no, particulars, hsn_code, qty, unit, rate, tax_percent, amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      invoiceId,
      index + 1,
      item.particulars,
      item.hsnCode,
      item.qty,
      item.unit,
      item.rate,
      item.taxPercent ?? 0,
      item.amount
    );
  });
  return invoiceId;
};

export const setInvoiceStatus = (id: number, status: string) => {
  const paid = status === 'paid';
  const grand = db.getFirstSync<{ grand_total: number }>('SELECT grand_total FROM invoices WHERE id = ?', id)?.grand_total ?? 0;
  db.runSync('UPDATE invoices SET status = ?, paid_amount = ? WHERE id = ?', status, paid ? grand : 0, id);
};

export type InvoiceFullRow = {
  id: number;
  business_id: number;
  invoice_no: string;
  invoice_date: string;
  customer_id: number;
  gst_enabled: number;
  transport: string;
  from_location: string;
  to_location: string;
  sub_total: number;
  discount: number;
  cgst: number;
  sgst: number;
  igst: number;
  grand_total: number;
  paid_amount: number;
  amount_in_words: string;
  status: string;
  template_id: string;
  due_date: string;
  notes: string;
  created_at: string;
};

export type InvoiceItemRow = {
  id: number;
  invoice_id: number;
  s_no: number;
  particulars: string;
  hsn_code: string;
  qty: number;
  unit: string;
  rate: number;
  tax_percent: number;
  amount: number;
};

export const getInvoice = (id: number) =>
  db.getFirstSync<InvoiceFullRow>('SELECT * FROM invoices WHERE id = ?', id);

export const getInvoiceItems = (id: number) =>
  db.getAllSync<InvoiceItemRow>('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY s_no ASC', id);

export const updateInvoice = (
  id: number,
  invoice: {
    customerId: number;
    gstEnabled?: boolean;
    transport: string;
    fromLocation: string;
    toLocation: string;
    subTotal: number;
    discount?: number;
    cgst: number;
    sgst: number;
    igst: number;
    grandTotal: number;
    amountInWords: string;
    status: string;
    templateId: string;
    dueDate?: string;
    notes: string;
  },
  items: {
    particulars: string;
    hsnCode: string;
    qty: number;
    unit: string;
    rate: number;
    taxPercent?: number;
    amount: number;
  }[]
) => {
  db.runSync(
    `UPDATE invoices SET customer_id=?, gst_enabled=?, transport=?, from_location=?, to_location=?,
       sub_total=?, discount=?, cgst=?, sgst=?, igst=?, grand_total=?, paid_amount=?,
       amount_in_words=?, status=?, template_id=?, due_date=?, notes=? WHERE id=?`,
    invoice.customerId,
    invoice.gstEnabled === false ? 0 : 1,
    invoice.transport,
    invoice.fromLocation,
    invoice.toLocation,
    invoice.subTotal,
    invoice.discount ?? 0,
    invoice.cgst,
    invoice.sgst,
    invoice.igst,
    invoice.grandTotal,
    invoice.status === 'paid' ? invoice.grandTotal : 0,
    invoice.amountInWords,
    invoice.status,
    invoice.templateId,
    invoice.dueDate ?? '',
    invoice.notes,
    id
  );
  db.runSync('DELETE FROM invoice_items WHERE invoice_id = ?', id);
  items.forEach((item, index) => {
    db.runSync(
      'INSERT INTO invoice_items (invoice_id, s_no, particulars, hsn_code, qty, unit, rate, tax_percent, amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id,
      index + 1,
      item.particulars,
      item.hsnCode,
      item.qty,
      item.unit,
      item.rate,
      item.taxPercent ?? 0,
      item.amount
    );
  });
};

export const deleteInvoice = (id: number) => {
  db.runSync('DELETE FROM invoice_items WHERE invoice_id = ?', id);
  db.runSync('DELETE FROM invoices WHERE id = ?', id);
};
