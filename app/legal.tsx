import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '@/constants/theme';

const TERMS: { heading: string; body: string }[] = [
  {
    heading: '1. Acceptance',
    body: 'By creating an account and using Instant Bill ("the App") you agree to these Terms & Conditions. If you do not agree, please do not use the App.',
  },
  {
    heading: '2. Your account & data',
    body: 'You are responsible for the accuracy of the business, customer, product and invoice details you enter, and for keeping your device secure. Your data is stored on your device; you are responsible for maintaining your own backups.',
  },
  {
    heading: '3. Invoices & tax',
    body: 'The App helps you generate GST and non-GST invoices, but you remain solely responsible for the correctness of GSTINs, HSN/SAC codes, tax rates and amounts, and for complying with applicable tax laws. The App is a tool and does not provide tax or legal advice.',
  },
  {
    heading: '4. Acceptable use',
    body: 'You agree not to use the App for any unlawful purpose, including issuing fraudulent invoices or misrepresenting tax. You must have the right to bill the customers you add.',
  },
  {
    heading: '5. Availability & liability',
    body: 'The App is provided "as is" without warranties of any kind. To the maximum extent permitted by law, we are not liable for any loss of data, profit, or any indirect or consequential damages arising from your use of the App.',
  },
  {
    heading: '6. Changes',
    body: 'We may update these terms from time to time. Continued use of the App after changes take effect constitutes acceptance of the updated terms.',
  },
];

const PRIVACY: { heading: string; body: string }[] = [
  {
    heading: '1. What we store',
    body: 'Your profile (name, email, phone), business details, customers, products and invoices are stored locally on your device. This content data is not uploaded to our servers.',
  },
  {
    heading: '2. How it is used',
    body: 'Your data is used only to operate the App on your device — to display your dashboard, generate invoices, and share PDFs via the apps you choose (e.g. WhatsApp, email).',
  },
  {
    heading: '3. Sharing',
    body: 'When you share an invoice, its contents are passed to the app or service you select for sharing. We do not sell or share your data with third parties for advertising.',
  },
  {
    heading: '4. Optional cloud features',
    body: 'The app may send anonymous usage metrics (for example app opens, invoice count events, app version, and platform) to help monitor reliability and usage. These metrics do not include customer names, invoice line items, addresses, phone numbers, email addresses, or invoice PDFs.',
  },
  {
    heading: '5. Optional cloud features',
    body: 'If you later enable optional features such as cloud login or backup, the relevant data will be transmitted to the provider you connect. Those services have their own privacy policies.',
  },
  {
    heading: '6. Deleting your data',
    body: 'You can delete businesses, customers, products and invoices in the App. Uninstalling the App removes local data from your device.',
  },
  {
    heading: '7. Contact',
    body: 'For any privacy questions, contact the business that provided you this App.',
  },
];

export default function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'terms' | 'privacy'>(params.tab === 'privacy' ? 'privacy' : 'terms');
  const sections = tab === 'terms' ? TERMS : PRIVACY;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>Legal</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.tabs}>
        {(['terms', 'privacy'] as const).map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.note}>This is a starting template — review with a professional before relying on it legally.</Text>
        {sections.map((s) => (
          <View key={s.heading} style={{ gap: 4 }}>
            <Text style={styles.heading}>{s.heading}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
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
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  tab: { flex: 1, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft },
  tabTextActive: { color: colors.white },
  container: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  note: { fontSize: font.tiny, color: colors.muted, fontStyle: 'italic' },
  heading: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  body: { fontSize: font.small, color: colors.inkSoft, lineHeight: 20 },
});
