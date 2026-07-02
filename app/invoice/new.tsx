import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field } from '@/components/ui';
import { colors, font, radius, shadow, spacing } from '@/constants/theme';
import {
  getBusiness,
  getInvoice,
  getInvoiceItems,
  listCustomers,
  listProducts,
  nextInvoiceNumber,
  saveInvoice,
  updateInvoice,
} from '@/src/db/index';
import { createPdf, sendEmail, shareOnWhatsApp, sharePdf } from '@/src/services/pdf';
import { buildClassicInvoiceHtml } from '@/src/templates/classic';
import { computeGstTotals } from '@/src/utils/gst';
import { numberToIndianWords } from '@/src/utils/numberToWords';
import { trackInvoiceCreated } from '@/src/telemetry';

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const TEMPLATES = [
  { key: 'modern', label: 'Modern', icon: 'sparkles-outline' },
  { key: 'minimal', label: 'Minimal', icon: 'remove-outline' },
  { key: 'classic', label: 'Classic', icon: 'document-text-outline' },
];

type LineItem = { productId: number; name: string; hsnCode: string; unit: string; rate: number; taxPercent: number; qty: number };

export default function NewInvoiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const editingId = params.id ? Number(params.id) : null;

  const customers = useMemo(() => listCustomers(), []);
  const products = useMemo(() => listProducts(), []);
  const business = useMemo(() => getBusiness(), []);

  // When editing, load the existing invoice + its line items once.
  const existing = useMemo(() => (editingId ? getInvoice(editingId) : null), [editingId]);
  const existingItems = useMemo(() => (editingId ? getInvoiceItems(editingId) : []), [editingId]);

  const [customerId, setCustomerId] = useState<number | null>(
    existing?.customer_id ?? customers[0]?.id ?? null
  );
  const [items, setItems] = useState<LineItem[]>(() => {
    if (!existing) return [];
    const subTotal = existingItems.reduce((s, it) => s + it.qty * it.rate, 0);
    const inferred = subTotal > 0 ? Math.round(((existing.cgst + existing.sgst + existing.igst) / subTotal) * 100) : 0;
    // Loaded items use negative ids so they never collide with product ids.
    return existingItems.map((it, idx) => ({
      productId: -(idx + 1),
      name: it.particulars,
      hsnCode: it.hsn_code,
      unit: it.unit,
      rate: it.rate,
      taxPercent: it.tax_percent > 0 ? it.tax_percent : inferred,
      qty: it.qty,
    }));
  });
  const [template, setTemplate] = useState(existing?.template_id ?? 'modern');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [gstEnabled, setGstEnabled] = useState<boolean>(
    existing ? existing.gst_enabled === 1 : business?.gst_enabled !== 0
  );

  const customer = customers.find((c) => c.id === customerId);
  const sameState = business && customer ? business.state_code === customer.state_code : true;

  const subTotal = items.reduce((sum, it) => sum + it.qty * it.rate, 0);
  const taxPercent = items[0]?.taxPercent ?? 0;
  const totals = gstEnabled
    ? computeGstTotals(subTotal, taxPercent, sameState)
    : { cgst: 0, sgst: 0, igst: 0, tax: 0 };
  const grandTotal = +(subTotal + totals.tax).toFixed(2);

  const addProduct = (p: (typeof products)[number]) => {
    setItems((prev) => {
      const existingLine = prev.find((i) => i.productId === p.id);
      if (existingLine) {
        return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        { productId: p.id, name: p.name, hsnCode: p.hsn_code, unit: p.unit, rate: p.rate, taxPercent: p.tax_percent, qty: 1 },
      ];
    });
  };

  const changeQty = (productId: number, delta: number) =>
    setItems((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );

  const buildData = () => {
    if (!business || !customer) {
      Alert.alert('Missing info', 'Please add a business profile and select a customer.');
      return null;
    }
    if (items.length === 0) {
      Alert.alert('No items', 'Add at least one product to the invoice.');
      return null;
    }
    const invoiceNo = existing?.invoice_no ?? nextInvoiceNumber();
    const invoiceDate = existing?.invoice_date ?? new Date().toLocaleDateString('en-IN');
    const lineItems = items.map((it, idx) => ({
      sNo: idx + 1,
      particulars: it.name,
      hsnCode: it.hsnCode,
      qty: it.qty,
      unit: it.unit,
      rate: it.rate,
      taxPercent: it.taxPercent,
      amount: +(it.qty * it.rate).toFixed(2),
    }));
    return {
      invoiceNo,
      invoiceDate,
      lineItems,
      data: {
        business: {
          name: business.name,
          gstin: business.gstin,
          address: business.address,
          mobile: business.mobile,
          tagline: business.tagline,
          bankName: business.bank_name,
          bankAccount: business.bank_account,
          ifsc: business.ifsc,
          terms: business.terms,
          jurisdiction: business.jurisdiction,
        },
        customer: {
          name: customer.name,
          address: customer.address,
          gstin: customer.gstin || '-',
          state: customer.state,
          stateCode: customer.state_code,
        },
        invoice: {
          invoiceNo,
          invoiceDate,
          gstEnabled,
          transport: 'Road',
          fromLocation: business.state,
          toLocation: customer.state,
          subTotal,
          cgst: totals.cgst,
          sgst: totals.sgst,
          igst: totals.igst,
          grandTotal,
          amountInWords: numberToIndianWords(grandTotal),
        },
        items: lineItems,
      },
    };
  };

  const persist = (status: string, built: NonNullable<ReturnType<typeof buildData>>) => {
    const common = {
      customerId: customer!.id,
      gstEnabled,
      transport: 'Road',
      fromLocation: business!.state,
      toLocation: customer!.state,
      subTotal,
      cgst: totals.cgst,
      sgst: totals.sgst,
      igst: totals.igst,
      grandTotal,
      amountInWords: numberToIndianWords(grandTotal),
      status,
      templateId: template,
      notes,
    };
    const lineItems = built.lineItems.map((li) => ({
      particulars: li.particulars,
      hsnCode: li.hsnCode,
      qty: li.qty,
      unit: li.unit,
      rate: li.rate,
      taxPercent: li.taxPercent,
      amount: li.amount,
    }));
    if (editingId) {
      updateInvoice(editingId, common, lineItems);
    } else {
      saveInvoice({ invoiceNo: built.invoiceNo, invoiceDate: built.invoiceDate, ...common }, lineItems);
    }
  };

  // Editing keeps the invoice's current status; new invoices default to unpaid/draft.
  const persistStatus = (fallback: string) => (editingId ? existing?.status ?? fallback : fallback);

  const onSavePrimary = () => {
    const built = buildData();
    if (!built) return;
    persist(persistStatus('draft'), built);
    if (!editingId) trackInvoiceCreated(grandTotal);
    Alert.alert('Saved', editingId ? 'Invoice updated.' : 'Invoice saved as draft.');
    router.back();
  };

  const onShare = async (mode: 'pdf' | 'wa' | 'email') => {
    const built = buildData();
    if (!built) return;
    persist(persistStatus('unpaid'), built);
    if (!editingId) trackInvoiceCreated(grandTotal);
    const html = buildClassicInvoiceHtml(built.data);
    const uri = await createPdf(html);
    if (mode === 'pdf') await sharePdf(uri);
    else if (mode === 'wa') await shareOnWhatsApp(customer?.phone || '', `Invoice ${built.invoiceNo}`, uri);
    else await sendEmail(customer?.email || '', `Invoice ${built.invoiceNo}`, 'Please find attached your invoice.', uri);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>{editingId ? 'Edit Invoice' : 'Create Invoice'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {editingId && existing ? (
          <Text style={styles.invoiceNoTag}>{existing.invoice_no} · {existing.invoice_date}</Text>
        ) : null}

        <View style={styles.gstToggle}>
          <View style={{ flex: 1 }}>
            <Text style={styles.gstToggleLabel}>GST Invoice</Text>
            <Text style={styles.gstToggleHint}>
              {gstEnabled ? 'Tax invoice — CGST/SGST or IGST applied' : 'Non-GST bill — no tax applied'}
            </Text>
          </View>
          <Switch
            value={gstEnabled}
            onValueChange={setGstEnabled}
            trackColor={{ true: colors.brand, false: colors.border }}
            thumbColor={colors.white}
          />
        </View>

        <Text style={styles.section}>Customer</Text>
        {customers.length === 0 ? (
          <TouchableOpacity style={styles.addCustomer} onPress={() => router.push('/customers')}>
            <Ionicons name="person-add-outline" size={18} color={colors.brand} />
            <Text style={styles.addCustomerText}>Add a customer first</Text>
          </TouchableOpacity>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            {customers.map((c) => {
              const active = c.id === customerId;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCustomerId(c.id)}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <Text style={styles.section}>Items</Text>
        {items.map((it) => (
          <View key={it.productId} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{it.name}</Text>
              <Text style={styles.itemMeta}>{money(it.rate)} / {it.unit}{gstEnabled ? ` · ${it.taxPercent}% GST` : ''}</Text>
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => changeQty(it.productId, -1)} style={styles.stepBtn}>
                <Ionicons name="remove" size={16} color={colors.ink} />
              </TouchableOpacity>
              <Text style={styles.qty}>{it.qty}</Text>
              <TouchableOpacity onPress={() => changeQty(it.productId, 1)} style={styles.stepBtn}>
                <Ionicons name="add" size={16} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <Text style={styles.itemAmount}>{money(it.qty * it.rate)}</Text>
          </View>
        ))}

        {products.length === 0 ? (
          <TouchableOpacity style={styles.addCustomer} onPress={() => router.push('/products')}>
            <Ionicons name="cube-outline" size={18} color={colors.brand} />
            <Text style={styles.addCustomerText}>Add a product first</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.productPicker}>
            {products.map((p) => (
              <TouchableOpacity key={p.id} style={styles.productChip} onPress={() => addProduct(p)}>
                <Ionicons name="add-circle" size={16} color={colors.brand} />
                <Text style={styles.productChipText}>{p.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.section}>Template</Text>
        <View style={styles.templateRow}>
          {TEMPLATES.map((t) => {
            const active = template === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.template, active && styles.templateActive]}
                onPress={() => setTemplate(t.key)}>
                <Ionicons name={t.icon as never} size={22} color={active ? colors.brand : colors.muted} />
                <Text style={[styles.templateText, active && { color: colors.brand }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.section}>Notes</Text>
        <Field placeholder="Optional note for this invoice" value={notes} onChangeText={setNotes} multiline />

        <View style={styles.totals}>
          <Row label="Subtotal" value={money(subTotal)} />
          {gstEnabled &&
            (sameState ? (
              <>
                <Row label="CGST" value={money(totals.cgst)} />
                <Row label="SGST" value={money(totals.sgst)} />
              </>
            ) : (
              <Row label="IGST" value={money(totals.igst)} />
            ))}
          <View style={styles.totalDivider} />
          <Row label="Grand Total" value={money(grandTotal)} bold />
        </View>

        <Button label="Save & Share PDF" onPress={() => void onShare('pdf')} />
        <View style={styles.shareRow}>
          <Button label="WhatsApp" variant="dark" onPress={() => void onShare('wa')} style={{ flex: 1 }} />
          <Button label="Email" variant="dark" onPress={() => void onShare('email')} style={{ flex: 1 }} />
        </View>
        <Button label={editingId ? 'Update Invoice' : 'Save as Draft'} variant="ghost" onPress={onSavePrimary} />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.totalRow}>
      <Text style={[styles.totalLabel, bold && { color: colors.ink, fontWeight: '800' }]}>{label}</Text>
      <Text style={[styles.totalValue, bold && { fontSize: font.h3, fontWeight: '800' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border,
  },
  title: { fontSize: font.h2, fontWeight: '800', color: colors.ink },
  container: { padding: spacing.lg, gap: spacing.md },
  invoiceNoTag: { fontSize: font.small, fontWeight: '700', color: colors.brandDark },
  gstToggle: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface,
    padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  gstToggleLabel: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  gstToggleHint: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  section: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  chip: {
    paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: font.small, fontWeight: '600', color: colors.inkSoft },
  chipTextActive: { color: colors.white },
  addCustomer: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.brandSoft,
    padding: spacing.md, borderRadius: radius.md,
  },
  addCustomerText: { color: colors.brandDark, fontWeight: '600', fontSize: font.small },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface,
    padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  itemName: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepBtn: {
    width: 28, height: 28, borderRadius: 8, backgroundColor: colors.bg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border,
  },
  qty: { fontSize: font.body, fontWeight: '700', color: colors.ink, minWidth: 18, textAlign: 'center' },
  itemAmount: { fontSize: font.small, fontWeight: '800', color: colors.ink, minWidth: 64, textAlign: 'right' },
  productPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  productChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.md, paddingVertical: 8,
    borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  productChipText: { fontSize: font.small, fontWeight: '600', color: colors.ink },
  templateRow: { flexDirection: 'row', gap: spacing.md },
  template: {
    flex: 1, alignItems: 'center', gap: 6, paddingVertical: spacing.lg, borderRadius: radius.lg,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
  },
  templateActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  templateText: { fontSize: font.small, fontWeight: '700', color: colors.muted },
  totals: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border, gap: 8, ...shadow.card,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: font.small, color: colors.inkSoft },
  totalValue: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  totalDivider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  shareRow: { flexDirection: 'row', gap: spacing.md },
});
