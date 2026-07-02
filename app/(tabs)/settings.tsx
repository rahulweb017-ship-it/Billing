import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field } from '@/components/ui';
import { colors, font, radius, spacing } from '@/constants/theme';
import { deleteBusiness, deleteProfile, getSettings, setIsPro, upsertProfile } from '@/src/db/index';
import { useAppStore } from '@/src/store/app';
import { trackProUpgraded } from '@/src/telemetry';
import { isValidEmail } from '@/src/utils/validate';

export default function SettingsScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const businesses = useAppStore((s) => s.businesses);
  const activeBusiness = useAppStore((s) => s.activeBusiness);
  const refresh = useAppStore((s) => s.refresh);
  const switchBusiness = useAppStore((s) => s.switchBusiness);

  const [isPro, setPro] = useState(Boolean(getSettings()?.is_pro));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [emailErr, setEmailErr] = useState<string | undefined>();

  useFocusEffect(useCallback(() => refresh(), [refresh]));

  const onTogglePro = (value: boolean) => {
    if (value && !isPro) trackProUpgraded();
    setPro(value);
    setIsPro(value);
  };

  const startEdit = () => {
    setName(profile?.name ?? '');
    setEmail(profile?.email ?? '');
    setPhone(profile?.phone ?? '');
    setEmailErr(undefined);
    setEditing(true);
  };

  const saveProfile = () => {
    if (email.trim() && !isValidEmail(email)) {
      setEmailErr('Enter a valid email');
      return;
    }
    upsertProfile({ name: name.trim() || 'Me', email: email.trim(), phone: phone.trim() });
    refresh();
    setEditing(false);
  };

  const onSignOut = () => {
    Alert.alert('Sign out?', 'You will return to the sign-up screen. Your businesses and invoices stay on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          deleteProfile();
          refresh();
          router.replace('/onboarding');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <Text style={styles.section}>Account</Text>
        {editing ? (
          <Card style={{ gap: spacing.md }}>
            <Field label="Name" value={name} onChangeText={setName} />
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={emailErr} />
            <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
            <View style={styles.editRow}>
              <Button label="Cancel" variant="ghost" onPress={() => setEditing(false)} style={{ flex: 1 }} />
              <Button label="Save" onPress={saveProfile} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Card style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(profile?.name ?? 'M').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{profile?.name ?? 'Me'}</Text>
              <Text style={styles.profileMeta}>{profile?.email || profile?.phone || 'Tap edit to add details'}</Text>
            </View>
            <TouchableOpacity onPress={startEdit} style={styles.editBtn}>
              <Ionicons name="create-outline" size={18} color={colors.brandDark} />
            </TouchableOpacity>
          </Card>
        )}

        {/* Businesses */}
        <View style={styles.sectionRow}>
          <Text style={styles.section}>Businesses</Text>
          <TouchableOpacity onPress={() => router.push('/business/edit')}>
            <Text style={styles.addLink}>+ Add</Text>
          </TouchableOpacity>
        </View>
        <Card style={{ gap: spacing.sm }}>
          {businesses.length === 0 ? (
            <Text style={styles.empty}>No businesses yet. Tap “+ Add” to create one.</Text>
          ) : (
            businesses.map((b) => {
              const active = b.id === activeBusiness?.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  activeOpacity={0.7}
                  style={[styles.bizRow, active && styles.bizRowActive]}
                  onPress={() => switchBusiness(b.id)}>
                  <View style={[styles.bizDot, active && { backgroundColor: colors.brand }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bizName}>{b.name}</Text>
                    <Text style={styles.bizMeta}>
                      {b.gst_enabled ? `GSTIN ${b.gstin || '—'}` : 'Non-GST'} · {b.state || 'No state'}
                    </Text>
                  </View>
                  {active ? <Text style={styles.activeTag}>Active</Text> : null}
                  <TouchableOpacity onPress={() => router.push(`/business/edit?id=${b.id}`)} style={styles.editBtn}>
                    <Ionicons name="create-outline" size={18} color={colors.brandDark} />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })
          )}
        </Card>

        {/* Active business details */}
        {activeBusiness ? (
          <>
            <Text style={styles.section}>Active Business Details</Text>
            <Card style={{ gap: spacing.md }}>
              <Detail icon="location-outline" label="Address" value={activeBusiness.address || '—'} />
              <Detail icon="call-outline" label="Mobile" value={activeBusiness.mobile || '—'} />
              <Detail icon="business-outline" label="State" value={activeBusiness.state ? `${activeBusiness.state} (${activeBusiness.state_code})` : '—'} />
              <Detail icon="card-outline" label="Bank" value={activeBusiness.bank_name ? `${activeBusiness.bank_name} · ${activeBusiness.ifsc}` : '—'} />
              <Button label="Edit Business" variant="ghost" onPress={() => router.push(`/business/edit?id=${activeBusiness.id}`)} />
              {businesses.length > 1 ? (
                <Button
                  label="Delete Business"
                  variant="ghost"
                  style={{ borderColor: colors.danger }}
                  onPress={() =>
                    Alert.alert('Delete business?', `“${activeBusiness.name}” and its data stay on device but the business is removed from the list.`, [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => {
                          deleteBusiness(activeBusiness.id);
                          refresh();
                        },
                      },
                    ])
                  }
                />
              ) : null}
            </Card>
          </>
        ) : null}

        {/* Pro */}
        <Card style={styles.proCard}>
          <View style={styles.proLeft}>
            <View style={styles.proIcon}>
              <Ionicons name="star" size={20} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.proTitle}>Pro Features</Text>
              <Text style={styles.proSub}>Extra templates, custom branding &amp; reports</Text>
            </View>
          </View>
          <Switch value={isPro} onValueChange={onTogglePro} trackColor={{ true: colors.brand, false: colors.border }} thumbColor={colors.white} />
        </Card>

        {/* Legal & account */}
        <Text style={styles.section}>Legal &amp; Account</Text>
        <Card style={{ gap: spacing.sm }}>
          <TouchableOpacity style={styles.linkRow} onPress={() => router.push('/legal?tab=terms')}>
            <Ionicons name="document-text-outline" size={18} color={colors.brandDark} />
            <Text style={styles.linkText}>Terms &amp; Conditions</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkRow} onPress={() => router.push('/legal?tab=privacy')}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.brandDark} />
            <Text style={styles.linkText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </TouchableOpacity>
        </Card>
        <Button label="Sign Out" variant="ghost" style={{ borderColor: colors.danger }} onPress={onSignOut} />
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Detail({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon as never} size={18} color={colors.brandDark} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.ink },
  container: { paddingHorizontal: spacing.lg, gap: spacing.md },
  section: { fontSize: font.small, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  addLink: { fontSize: font.small, fontWeight: '700', color: colors.brand },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: font.h3, fontWeight: '800' },
  profileName: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  profileMeta: { fontSize: font.small, color: colors.inkSoft, marginTop: 2 },
  editBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  editRow: { flexDirection: 'row', gap: spacing.md },
  empty: { fontSize: font.small, color: colors.muted, paddingVertical: spacing.sm },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  bizRowActive: { backgroundColor: colors.brandSoft },
  bizDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  bizName: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  bizMeta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  activeTag: { fontSize: font.tiny, fontWeight: '800', color: colors.brand, marginRight: spacing.xs },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  detailIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontSize: font.tiny, color: colors.muted },
  detailValue: { fontSize: font.small, fontWeight: '600', color: colors.ink, marginTop: 1 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  linkText: { flex: 1, fontSize: font.small, fontWeight: '600', color: colors.ink },
  proCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  proLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  proIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  proTitle: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  proSub: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
});
