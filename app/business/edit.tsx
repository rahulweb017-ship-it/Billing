import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field, Select } from '@/components/ui';
import { INDIAN_STATES, stateByCode } from '@/constants/states';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getBusinessById, setActiveBusiness, upsertBusiness } from '@/src/db/index';
import { useAppStore } from '@/src/store/app';
import { isValidGstin } from '@/src/utils/validate';

const STATE_OPTIONS = INDIAN_STATES.map((s) => ({ label: `${s.name} (${s.code})`, value: s.code }));

export default function BusinessEditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; onboarding?: string }>();
  const refresh = useAppStore((s) => s.refresh);

  const editId = params.id ? Number(params.id) : undefined;
  const onboarding = params.onboarding === '1';
  const existing = useMemo(() => (editId ? getBusinessById(editId) : null), [editId]);

  const [name, setName] = useState(existing?.name ?? '');
  const [gstEnabled, setGstEnabled] = useState(existing ? existing.gst_enabled === 1 : true);
  const [gstin, setGstin] = useState(existing?.gstin ?? '');
  const [tagline, setTagline] = useState(existing?.tagline ?? '');
  const [mobile, setMobile] = useState(existing?.mobile ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [stateCode, setStateCode] = useState(existing?.state_code ?? '');
  const [invoicePrefix, setInvoicePrefix] = useState(existing?.invoice_prefix ?? 'INV');
  const [bankName, setBankName] = useState(existing?.bank_name ?? '');
  const [bankAccount, setBankAccount] = useState(existing?.bank_account ?? '');
  const [ifsc, setIfsc] = useState(existing?.ifsc ?? '');
  const [terms, setTerms] = useState(existing?.terms ?? '');
  const [jurisdiction, setJurisdiction] = useState(existing?.jurisdiction ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Entering a GSTIN auto-selects the state from its first two digits (GST state code).
  const onGstinChange = (v: string) => {
    setGstin(v);
    const code = v.trim().slice(0, 2);
    if (stateByCode(code)) setStateCode(code);
  };

  const onSave = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Business name is required';
    if (!stateCode) next.state = 'Select your state';
    if (gstEnabled && !isValidGstin(gstin)) next.gstin = 'Enter a valid 15-character GSTIN';
    setErrors(next);
    if (Object.keys(next).length) return;

    const state = stateByCode(stateCode)?.name ?? '';
    const id = upsertBusiness({
      id: editId,
      name: name.trim(),
      gstin: gstEnabled ? gstin.trim().toUpperCase() : '',
      gstEnabled,
      address: address.trim(),
      mobile: mobile.trim(),
      tagline: tagline.trim(),
      state,
      stateCode,
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      ifsc: ifsc.trim().toUpperCase(),
      terms: terms.trim(),
      jurisdiction: jurisdiction.trim(),
      invoicePrefix: invoicePrefix.trim() || 'INV',
    });

    if (!editId) setActiveBusiness(id);
    refresh();

    if (onboarding) {
      router.replace('/(tabs)');
    } else {
      Alert.alert('Saved', editId ? 'Business updated.' : 'Business created.');
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        {!onboarding ? (
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 38 }} />
        )}
        <Text style={styles.title}>{editId ? 'Edit Business' : onboarding ? 'Your Business' : 'New Business'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {onboarding ? (
            <Text style={styles.intro}>Set up the business you&apos;ll bill from. You can add more businesses later.</Text>
          ) : null}

          <Card style={{ gap: spacing.md }}>
            <Field label="Business name *" placeholder="e.g. Swastik Global" value={name} onChangeText={setName} error={errors.name} />
            <Field label="Tagline" placeholder="What you sell (optional)" value={tagline} onChangeText={setTagline} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchLabel}>Registered under GST</Text>
                <Text style={styles.switchHint}>Turn off for non-GST (composition/unregistered) billing</Text>
              </View>
              <Switch
                value={gstEnabled}
                onValueChange={setGstEnabled}
                trackColor={{ true: colors.brand, false: colors.border }}
                thumbColor={colors.white}
              />
            </View>
            {gstEnabled ? (
              <Field
                label="GSTIN *"
                placeholder="22AAAAA0000A1Z5"
                autoCapitalize="characters"
                value={gstin}
                onChangeText={onGstinChange}
                error={errors.gstin}
                hint="State is auto-set from the GSTIN's first 2 digits"
                maxLength={15}
              />
            ) : null}
          </Card>

          <Text style={styles.section}>Location & Contact</Text>
          <Card style={{ gap: spacing.md }}>
            <Select label="State *" placeholder="Select your state" options={STATE_OPTIONS} value={stateCode} onChange={setStateCode} error={errors.state} />
            <Field label="Address" placeholder="Street, city, pincode" value={address} onChangeText={setAddress} multiline />
            <Field label="Mobile" placeholder="10-digit number" keyboardType="phone-pad" value={mobile} onChangeText={setMobile} maxLength={10} />
          </Card>

          <Text style={styles.section}>Invoice & Bank</Text>
          <Card style={{ gap: spacing.md }}>
            <Field label="Invoice prefix" placeholder="INV" autoCapitalize="characters" value={invoicePrefix} onChangeText={setInvoicePrefix} hint="Invoice numbers look like PREFIX-2026-0001" />
            <Field label="Bank name" placeholder="e.g. ICICI Bank" value={bankName} onChangeText={setBankName} />
            <Field label="Account number" keyboardType="number-pad" value={bankAccount} onChangeText={setBankAccount} />
            <Field label="IFSC" autoCapitalize="characters" value={ifsc} onChangeText={setIfsc} />
          </Card>

          <Text style={styles.section}>Terms</Text>
          <Card style={{ gap: spacing.md }}>
            <Field label="Terms & conditions" placeholder="Shown at the bottom of invoices" value={terms} onChangeText={setTerms} multiline />
            <Field label="Jurisdiction" placeholder="e.g. Bilaspur Jurisdiction Only" value={jurisdiction} onChangeText={setJurisdiction} />
          </Card>

          <Button label={editId ? 'Save Changes' : onboarding ? 'Finish Setup' : 'Create Business'} onPress={onSave} />
          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  container: { padding: spacing.lg, gap: spacing.md },
  intro: { fontSize: font.small, color: colors.inkSoft, lineHeight: 20 },
  section: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchLabel: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  switchHint: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
});
