import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, StatusBadge } from '@/components/ui';
import { colors, font, radius, spacing, StatusKey } from '@/constants/theme';
import { InvoiceRow, listInvoices } from '@/src/db/index';

const money = (n: number) => `₹${(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const normalize = (s: string): StatusKey => (s === 'paid' ? 'paid' : s === 'draft' ? 'draft' : 'unpaid');

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'paid', label: 'Paid' },
  { key: 'draft', label: 'Draft' },
];

export default function InvoicesScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState('all');
  const [rows, setRows] = useState<InvoiceRow[]>([]);

  const load = useCallback(() => setRows(listInvoices(filter)), [filter]);
  useFocusEffect(useCallback(() => load(), [load]));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Invoices</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => router.push('/invoice/new' as never)}>
          <Ionicons name="add" size={20} color={colors.white} />
          <Text style={styles.newBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsWrap}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setFilter(f.key)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {rows.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
            <Ionicons name="receipt-outline" size={36} color={colors.muted} />
            <Text style={styles.emptyTitle}>No invoices here</Text>
            <Text style={styles.emptySub}>Create an invoice to see it in this list.</Text>
          </Card>
        ) : (
          rows.map((inv) => (
            <TouchableOpacity key={inv.id} activeOpacity={0.7} onPress={() => router.push(`/invoice/${inv.id}` as never)}>
              <Card style={styles.card}>
                <View style={styles.cardLeft}>
                  <View style={styles.iconBox}>
                    <Ionicons name="document-text" size={20} color={colors.brandDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>{inv.customer_name}</Text>
                    <Text style={styles.meta}>{inv.invoice_no} · {inv.invoice_date}</Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.amount}>{money(inv.grand_total)}</Text>
                  <StatusBadge status={normalize(inv.status)} />
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.ink },
  newBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.brand,
    paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill,
  },
  newBtnText: { color: colors.white, fontWeight: '700', fontSize: font.small },
  tabsWrap: {
    flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
  },
  tab: {
    flex: 1, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: colors.surface,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontSize: font.small, fontWeight: '600', color: colors.inkSoft },
  tabTextActive: { color: colors.white },
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  iconBox: {
    width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.brandSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  meta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  emptyTitle: { fontSize: font.body, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm },
  emptySub: { fontSize: font.small, color: colors.muted, textAlign: 'center', marginTop: 2 },
});
