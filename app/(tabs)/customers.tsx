import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field, Select } from '@/components/ui';
import { INDIAN_STATES, stateByCode } from '@/constants/states';
import { colors, font, radius, spacing } from '@/constants/theme';
import { CustomerRow, deleteCustomer, listCustomers, upsertCustomer } from '@/src/db/index';
import { isValidGstin } from '@/src/utils/validate';

const STATE_OPTIONS = INDIAN_STATES.map((s) => ({ label: `${s.name} (${s.code})`, value: s.code }));
const EMPTY = { name: '', address: '', gstin: '', stateCode: '23', phone: '', email: '' };

export default function CustomersScreen() {
  const [form, setForm] = useState(EMPTY);
  const [gstEnabled, setGstEnabled] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [gstinErr, setGstinErr] = useState<string | undefined>();
  const [refresh, setRefresh] = useState(0);
  const customers = listCustomers();

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  // GSTIN's first two digits are the GST state code — auto-select the state.
  const onGstinChange = (v: string) => {
    const code = v.trim().slice(0, 2);
    setForm((f) => ({ ...f, gstin: v, stateCode: stateByCode(code) ? code : f.stateCode }));
  };

  const resetForm = () => {
    setForm(EMPTY);
    setGstEnabled(true);
    setEditingId(null);
    setGstinErr(undefined);
  };

  const openNew = () => {
    if (showForm && !editingId) {
      setShowForm(false);
      return;
    }
    resetForm();
    setShowForm(true);
  };

  const openEdit = (c: CustomerRow) => {
    setForm({
      name: c.name,
      address: c.address,
      gstin: c.gstin ?? '',
      stateCode: c.state_code || '23',
      phone: c.phone ?? '',
      email: c.email ?? '',
    });
    setGstEnabled(c.gst_enabled === 1);
    setEditingId(c.id);
    setGstinErr(undefined);
    setShowForm(true);
  };

  const onSave = () => {
    if (!form.name.trim()) return;
    if (gstEnabled && form.gstin.trim() && !isValidGstin(form.gstin)) {
      setGstinErr('Enter a valid 15-character GSTIN');
      return;
    }
    upsertCustomer({
      id: editingId ?? undefined,
      name: form.name.trim(),
      address: form.address.trim(),
      gstin: gstEnabled ? form.gstin.trim().toUpperCase() : '',
      gstEnabled,
      state: stateByCode(form.stateCode)?.name ?? '',
      stateCode: form.stateCode,
      phone: form.phone.trim(),
      email: form.email.trim(),
    });
    resetForm();
    setShowForm(false);
    setRefresh((v) => v + 1);
  };

  const onDelete = () => {
    if (!editingId) return;
    Alert.alert('Delete customer?', 'This removes the customer from this business.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteCustomer(editingId);
          resetForm();
          setShowForm(false);
          setRefresh((v) => v + 1);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Customers</Text>
        <TouchableOpacity style={styles.newBtn} onPress={openNew}>
          <Ionicons name={showForm && !editingId ? 'close' : 'add'} size={20} color={colors.white} />
          <Text style={styles.newBtnText}>{showForm && !editingId ? 'Close' : 'Add'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {showForm && (
          <Card style={{ gap: spacing.md }}>
            <Text style={styles.formTitle}>{editingId ? 'Edit Customer' : 'New Customer'}</Text>
            <Field label="Business / M/S Name" placeholder="Customer name" value={form.name} onChangeText={set('name')} />
            <Field label="Address" placeholder="Address" value={form.address} onChangeText={set('address')} multiline />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchLabel}>GST registered customer</Text>
                <Text style={styles.switchHint}>Turn off for unregistered / B2C customers</Text>
              </View>
              <Switch value={gstEnabled} onValueChange={setGstEnabled} trackColor={{ true: colors.brand, false: colors.border }} thumbColor={colors.white} />
            </View>
            {gstEnabled ? (
              <Field label="GSTIN" placeholder="22AAAAA0000A1Z5" value={form.gstin} onChangeText={onGstinChange} autoCapitalize="characters" maxLength={15} error={gstinErr} hint="State auto-fills from the GSTIN" />
            ) : null}

            <Select label="State" placeholder="Select state" options={STATE_OPTIONS} value={form.stateCode} onChange={set('stateCode')} />
            <Field label="Phone" placeholder="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Field label="Email" placeholder="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />

            <Button label={editingId ? 'Save Changes' : 'Save Customer'} onPress={onSave} />
            {editingId ? <Button label="Delete Customer" variant="ghost" style={{ borderColor: colors.danger }} onPress={onDelete} /> : null}
            {editingId ? <Button label="Cancel" variant="ghost" onPress={() => { resetForm(); setShowForm(false); }} /> : null}
          </Card>
        )}

        {customers.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
            <Ionicons name="people-outline" size={36} color={colors.muted} />
            <Text style={styles.emptyTitle}>No customers yet</Text>
          </Card>
        ) : (
          customers.map((c) => (
            <TouchableOpacity key={c.id} activeOpacity={0.7} onPress={() => openEdit(c)}>
              <Card style={[styles.card, editingId === c.id && styles.cardActive]}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{c.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{c.name}</Text>
                  {!!c.address && <Text style={styles.meta} numberOfLines={1}>{c.address}</Text>}
                  <Text style={styles.meta}>
                    {c.gst_enabled ? `GSTIN ${c.gstin || '—'}` : 'Non-GST'}{c.phone ? ` · ${c.phone}` : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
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
  container: { paddingHorizontal: spacing.lg, gap: spacing.md },
  formTitle: { fontSize: font.h3, fontWeight: '800', color: colors.ink },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchLabel: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  switchHint: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  cardActive: { borderColor: colors.brand },
  avatar: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brandSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.brandDark, fontWeight: '800', fontSize: font.h3 },
  name: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  meta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  emptyTitle: { fontSize: font.body, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm },
});
