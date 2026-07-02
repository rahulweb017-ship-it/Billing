import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, StatusBadge } from '@/components/ui';
import { colors, font, radius, shadow, spacing, StatusKey } from '@/constants/theme';
import { getDashboardTotals, InvoiceRow, listInvoices } from '@/src/db/index';
import { useAppStore } from '@/src/store/app';

const money = (n: number) => `₹${(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const normalizeStatus = (status: string): StatusKey =>
  status === 'paid' ? 'paid' : status === 'draft' ? 'draft' : 'unpaid';

export default function DashboardScreen() {
  const router = useRouter();
  const activeBusiness = useAppStore((s) => s.activeBusiness);
  const refresh = useAppStore((s) => s.refresh);
  const [total, setTotal] = useState(0);
  const [paid, setPaid] = useState(0);
  const [pending, setPending] = useState(0);
  const [recent, setRecent] = useState<InvoiceRow[]>([]);
  const businessName = activeBusiness?.name ?? 'Your Business';

  useFocusEffect(
    useCallback(() => {
      refresh();
      const totals = getDashboardTotals();
      setTotal(totals.total);
      setPaid(totals.collected);
      setPending(totals.outstanding);
      setRecent(listInvoices().slice(0, 5));
    }, [refresh])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Welcome back</Text>
            <Text style={styles.business}>{businessName}</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push('/settings')}>
            <Text style={styles.avatarText}>{businessName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Sales</Text>
          <Text style={styles.heroValue}>{money(total)}</Text>
          <View style={styles.heroSplit}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Paid</Text>
              <Text style={styles.heroStatValue}>{money(paid)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Outstanding</Text>
              <Text style={styles.heroStatValue}>{money(pending)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          {[
            { icon: 'add-circle-outline', label: 'New Invoice', route: '/invoice/new' },
            { icon: 'people-outline', label: 'Customers', route: '/customers' },
            { icon: 'cube-outline', label: 'Products', route: '/products' },
          ].map((a) => (
            <TouchableOpacity key={a.label} style={styles.action} onPress={() => router.push(a.route as never)}>
              <View style={styles.actionIcon}>
                <Ionicons name={a.icon as never} size={22} color={colors.brand} />
              </View>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Invoices</Text>
          <TouchableOpacity onPress={() => router.push('/invoices')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
            <Ionicons name="receipt-outline" size={34} color={colors.muted} />
            <Text style={styles.emptyTitle}>No invoices yet</Text>
            <Text style={styles.emptySub}>Tap the + button to create your first invoice.</Text>
          </Card>
        ) : (
          recent.map((inv) => (
            <TouchableOpacity key={inv.id} activeOpacity={0.7} onPress={() => router.push(`/invoice/${inv.id}` as never)}>
              <Card style={styles.invoiceCard}>
                <View style={styles.invoiceLeft}>
                  <View style={styles.invoiceAvatar}>
                    <Text style={styles.invoiceAvatarText}>{inv.customer_name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.invoiceName} numberOfLines={1}>{inv.customer_name}</Text>
                    <Text style={styles.invoiceMeta}>{inv.invoice_no} · {inv.invoice_date}</Text>
                  </View>
                </View>
                <View style={styles.invoiceRight}>
                  <Text style={styles.invoiceAmount}>{money(inv.grand_total)}</Text>
                  <StatusBadge status={normalizeStatus(inv.status)} />
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 90 }} />
      </ScrollView>

      <TouchableOpacity activeOpacity={0.9} style={styles.fab} onPress={() => router.push('/invoice/new' as never)}>
        <Ionicons name="add" size={28} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, gap: spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { fontSize: font.small, color: colors.inkSoft },
  business: { fontSize: font.h2, fontWeight: '800', color: colors.ink, marginTop: 2 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: font.h3, fontWeight: '800' },
  heroCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadow.card,
  },
  heroLabel: { color: '#A8B3C2', fontSize: font.small, fontWeight: '600' },
  heroValue: { color: colors.white, fontSize: 32, fontWeight: '800', marginTop: 4 },
  heroSplit: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg },
  heroStat: { flex: 1 },
  heroStatLabel: { color: '#A8B3C2', fontSize: font.tiny, fontWeight: '600' },
  heroStatValue: { color: colors.white, fontSize: font.body, fontWeight: '700', marginTop: 2 },
  heroDivider: { width: 1, height: 32, backgroundColor: '#2B3648', marginHorizontal: spacing.md },
  actionsRow: { flexDirection: 'row', gap: spacing.md },
  action: {
    flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.lg,
    alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border,
  },
  actionIcon: {
    width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.brandSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  actionLabel: { fontSize: font.tiny, fontWeight: '600', color: colors.inkSoft },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.ink },
  seeAll: { fontSize: font.small, fontWeight: '600', color: colors.brand },
  invoiceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  invoiceLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  invoiceAvatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  invoiceAvatarText: { color: colors.brandDark, fontWeight: '800', fontSize: font.body },
  invoiceName: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  invoiceMeta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  invoiceRight: { alignItems: 'flex-end', gap: 4 },
  invoiceAmount: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  emptyTitle: { fontSize: font.body, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm },
  emptySub: { fontSize: font.small, color: colors.muted, textAlign: 'center', marginTop: 2 },
  fab: {
    position: 'absolute', right: spacing.lg, bottom: spacing.lg,
    width: 58, height: 58, borderRadius: 29, backgroundColor: colors.brand,
    alignItems: 'center', justifyContent: 'center', ...shadow.card,
    shadowOpacity: 0.25,
  },
});
