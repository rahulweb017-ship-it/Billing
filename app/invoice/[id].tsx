import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, StatusBadge } from '@/components/ui';
import { colors, font, radius, spacing, StatusKey } from '@/constants/theme';
import {
  deleteInvoice,
  getBusiness,
  getCustomerById,
  getInvoice,
  getInvoiceItems,
  InvoiceFullRow,
  InvoiceItemRow,
  setInvoiceStatus,
} from '@/src/db/index';
import { createPdf, sendEmail, shareOnWhatsApp, sharePdf } from '@/src/services/pdf';
import { buildClassicInvoiceHtml } from '@/src/templates/classic';

const money = (n: number) => `₹${(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const normalize = (s: string): StatusKey => (s === 'paid' ? 'paid' : s === 'draft' ? 'draft' : 'unpaid');

export default function InvoiceDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const [invoice, setInvoice] = useState<InvoiceFullRow | null | undefined>(null);
  const [items, setItems] = useState<InvoiceItemRow[]>([]);

  const load = useCallback(() => {
    setInvoice(getInvoice(id));
    setItems(getInvoiceItems(id));
  }, [id]);

  useFocusEffect(useCallback(() => load(), [load]));

  if (!invoice) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.title}>Invoice</Text>
          <View style={{ width: 38 }} />
        </View>
        <Text style={styles.missing}>This invoice no longer exists.</Text>
      </SafeAreaView>
    );
  }

  const customer = getCustomerById(invoice.customer_id);
  const business = getBusiness();
  const gstEnabled = invoice.gst_enabled === 1;
  const interState = invoice.igst > 0;

  const toggleStatus = (status: string) => {
    setInvoiceStatus(id, status);
    load();
  };

  const buildHtml = () => {
    if (!business) return null;
    return buildClassicInvoiceHtml({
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
        name: customer?.name ?? 'Unknown',
        address: customer?.address ?? '',
        gstin: customer?.gstin || '-',
        state: customer?.state ?? '',
        stateCode: customer?.state_code ?? '',
      },
      invoice: {
        invoiceNo: invoice.invoice_no,
        invoiceDate: invoice.invoice_date,
        gstEnabled,
        transport: invoice.transport || 'Road',
        fromLocation: invoice.from_location,
        toLocation: invoice.to_location,
        subTotal: invoice.sub_total,
        cgst: invoice.cgst,
        sgst: invoice.sgst,
        igst: invoice.igst,
        grandTotal: invoice.grand_total,
        amountInWords: invoice.amount_in_words,
      },
      items: items.map((it) => ({
        sNo: it.s_no,
        particulars: it.particulars,
        hsnCode: it.hsn_code,
        qty: it.qty,
        unit: it.unit,
        rate: it.rate,
        amount: it.amount,
      })),
    });
  };

  const onShare = async (mode: 'pdf' | 'wa' | 'email') => {
    const html = buildHtml();
    if (!html) return;
    const uri = await createPdf(html);
    if (mode === 'pdf') await sharePdf(uri);
    else if (mode === 'wa') await shareOnWhatsApp(customer?.phone || '', `Invoice ${invoice.invoice_no}`, uri);
    else await sendEmail(customer?.email || '', `Invoice ${invoice.invoice_no}`, 'Please find attached your invoice.', uri);
  };

  const onDelete = () => {
    Alert.alert('Delete invoice?', `${invoice.invoice_no} will be permanently removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteInvoice(id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>Invoice</Text>
        <TouchableOpacity onPress={() => router.push(`/invoice/new?id=${id}`)} style={styles.backBtn}>
          <Ionicons name="create-outline" size={20} color={colors.brandDark} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Card style={styles.topCard}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.invoiceNo}>{invoice.invoice_no}</Text>
              <Text style={styles.invoiceDate}>{invoice.invoice_date}</Text>
            </View>
            <StatusBadge status={normalize(invoice.status)} />
          </View>
          <View style={styles.grandRow}>
            <Text style={styles.grandLabel}>Grand Total</Text>
            <Text style={styles.grandValue}>{money(invoice.grand_total)}</Text>
          </View>
        </Card>

        <Text style={styles.section}>Bill To</Text>
        <Card>
          <Text style={styles.custName}>{customer?.name ?? 'Unknown customer'}</Text>
          {!!customer?.address && <Text style={styles.custMeta}>{customer.address}</Text>}
          <Text style={styles.custMeta}>
            {customer?.gst_enabled ? `GSTIN ${customer?.gstin || '—'}` : 'Non-GST'}
            {customer?.state ? ` · ${customer.state}` : ''}
          </Text>
        </Card>

        <Text style={styles.section}>Items</Text>
        <Card style={{ gap: spacing.sm }}>
          {items.map((it) => (
            <View key={it.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{it.particulars}</Text>
                <Text style={styles.itemMeta}>{it.qty} {it.unit} × {money(it.rate)}{it.hsn_code ? ` · HSN ${it.hsn_code}` : ''}</Text>
              </View>
              <Text style={styles.itemAmount}>{money(it.amount)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <Row label="Subtotal" value={money(invoice.sub_total)} />
          {gstEnabled &&
            (interState ? (
              <Row label="IGST" value={money(invoice.igst)} />
            ) : (
              <>
                <Row label="CGST" value={money(invoice.cgst)} />
                <Row label="SGST" value={money(invoice.sgst)} />
              </>
            ))}
          {!gstEnabled ? <Row label="GST" value="Non-GST" /> : null}
          <Row label="Grand Total" value={money(invoice.grand_total)} bold />
        </Card>

        {!!invoice.notes && (
          <>
            <Text style={styles.section}>Notes</Text>
            <Card>
              <Text style={styles.custMeta}>{invoice.notes}</Text>
            </Card>
          </>
        )}

        <Text style={styles.section}>Payment Status</Text>
        <View style={styles.statusRow}>
          {(['unpaid', 'paid', 'draft'] as const).map((s) => {
            const active = invoice.status === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.statusBtn, active && styles.statusBtnActive]}
                onPress={() => toggleStatus(s)}>
                <Text style={[styles.statusBtnText, active && styles.statusBtnTextActive]}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button label="Edit Invoice" onPress={() => router.push(`/invoice/new?id=${id}`)} />
        <Button label="Share PDF" variant="dark" onPress={() => void onShare('pdf')} />
        <View style={styles.shareRow}>
          <Button label="WhatsApp" variant="dark" onPress={() => void onShare('wa')} style={{ flex: 1 }} />
          <Button label="Email" variant="dark" onPress={() => void onShare('email')} style={{ flex: 1 }} />
        </View>
        <Button label="Delete Invoice" variant="ghost" style={{ borderColor: colors.danger }} onPress={onDelete} />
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
  missing: { textAlign: 'center', marginTop: spacing.xxl, color: colors.muted, fontSize: font.body },
  container: { padding: spacing.lg, gap: spacing.md },
  topCard: { gap: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  invoiceNo: { fontSize: font.h3, fontWeight: '800', color: colors.ink },
  invoiceDate: { fontSize: font.small, color: colors.muted, marginTop: 2 },
  grandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  grandLabel: { fontSize: font.small, color: colors.inkSoft },
  grandValue: { fontSize: font.h2, fontWeight: '800', color: colors.ink },
  section: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  custName: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  custMeta: { fontSize: font.small, color: colors.inkSoft, marginTop: 2 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemName: { fontSize: font.small, fontWeight: '700', color: colors.ink },
  itemMeta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  itemAmount: { fontSize: font.small, fontWeight: '800', color: colors.ink },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: font.small, color: colors.inkSoft },
  totalValue: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  statusBtn: {
    flex: 1, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.surface,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  statusBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  statusBtnText: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft },
  statusBtnTextActive: { color: colors.white },
  shareRow: { flexDirection: 'row', gap: spacing.md },
});
