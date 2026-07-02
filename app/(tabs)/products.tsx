import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Field } from '@/components/ui';
import { colors, font, radius, spacing } from '@/constants/theme';
import { deleteProduct, listProducts, ProductRow, upsertProduct } from '@/src/db/index';

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const EMPTY = { name: '', hsnCode: '', unit: 'KG', rate: '', taxPercent: '18' };

export default function ProductsScreen() {
  const [form, setForm] = useState(EMPTY);
  const [gstEnabled, setGstEnabled] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const products = listProducts();

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const resetForm = () => {
    setForm(EMPTY);
    setGstEnabled(true);
    setEditingId(null);
  };

  const openNew = () => {
    if (showForm && !editingId) {
      setShowForm(false);
      return;
    }
    resetForm();
    setShowForm(true);
  };

  const openEdit = (p: ProductRow) => {
    setForm({
      name: p.name,
      hsnCode: p.hsn_code,
      unit: p.unit,
      rate: String(p.rate),
      taxPercent: String(p.tax_percent),
    });
    setGstEnabled(p.gst_enabled === 1);
    setEditingId(p.id);
    setShowForm(true);
  };

  const onSave = () => {
    if (!form.name.trim()) return;
    upsertProduct({
      id: editingId ?? undefined,
      name: form.name.trim(),
      hsnCode: form.hsnCode.trim(),
      unit: form.unit.trim() || 'NOS',
      rate: Number(form.rate || 0),
      gstEnabled,
      taxPercent: Number(form.taxPercent || 0),
    });
    resetForm();
    setShowForm(false);
    setRefresh((v) => v + 1);
  };

  const onDelete = () => {
    if (!editingId) return;
    Alert.alert('Delete product?', 'This removes the product from your catalog.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteProduct(editingId);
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
        <Text style={styles.title}>Products</Text>
        <TouchableOpacity style={styles.newBtn} onPress={openNew}>
          <Ionicons name={showForm && !editingId ? 'close' : 'add'} size={20} color={colors.white} />
          <Text style={styles.newBtnText}>{showForm && !editingId ? 'Close' : 'Add'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {showForm && (
          <Card style={{ gap: spacing.md }}>
            <Text style={styles.formTitle}>{editingId ? 'Edit Product' : 'New Product'}</Text>
            <Field label="Particulars" placeholder="Product name" value={form.name} onChangeText={set('name')} />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Field label="Rate" placeholder="0.00" value={form.rate} onChangeText={set('rate')} keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Unit" placeholder="KG" value={form.unit} onChangeText={set('unit')} />
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchLabel}>GST applicable</Text>
                <Text style={styles.switchHint}>Turn off for non-taxable / exempt goods</Text>
              </View>
              <Switch value={gstEnabled} onValueChange={setGstEnabled} trackColor={{ true: colors.brand, false: colors.border }} thumbColor={colors.white} />
            </View>

            {gstEnabled ? (
              <View style={styles.row}>
                <View style={{ flex: 2 }}>
                  <Field label="HSN / SAC Code" placeholder="HSN" value={form.hsnCode} onChangeText={set('hsnCode')} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="GST %" placeholder="18" value={form.taxPercent} onChangeText={set('taxPercent')} keyboardType="numeric" />
                </View>
              </View>
            ) : null}

            <Button label={editingId ? 'Save Changes' : 'Save Product'} onPress={onSave} />
            {editingId ? <Button label="Delete Product" variant="ghost" style={{ borderColor: colors.danger }} onPress={onDelete} /> : null}
            {editingId ? <Button label="Cancel" variant="ghost" onPress={() => { resetForm(); setShowForm(false); }} /> : null}
          </Card>
        )}

        {products.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
            <Ionicons name="cube-outline" size={36} color={colors.muted} />
            <Text style={styles.emptyTitle}>No products yet</Text>
          </Card>
        ) : (
          products.map((p) => (
            <TouchableOpacity key={p.id} activeOpacity={0.7} onPress={() => openEdit(p)}>
              <Card style={[styles.card, editingId === p.id && styles.cardActive]}>
                <View style={styles.iconBox}>
                  <Ionicons name="cube" size={20} color={colors.brandDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.meta}>
                    {p.gst_enabled ? `HSN ${p.hsn_code || '—'} · ${p.tax_percent}% GST` : 'Non-GST'} · {p.unit}
                  </Text>
                </View>
                <Text style={styles.rate}>{money(p.rate)}</Text>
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
  row: { flexDirection: 'row', gap: spacing.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchLabel: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  switchHint: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  cardActive: { borderColor: colors.brand },
  iconBox: {
    width: 46, height: 46, borderRadius: radius.md, backgroundColor: colors.brandSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: font.body, fontWeight: '700', color: colors.ink },
  meta: { fontSize: font.tiny, color: colors.muted, marginTop: 2 },
  rate: { fontSize: font.body, fontWeight: '800', color: colors.ink },
  emptyTitle: { fontSize: font.body, fontWeight: '700', color: colors.inkSoft, marginTop: spacing.sm },
});
