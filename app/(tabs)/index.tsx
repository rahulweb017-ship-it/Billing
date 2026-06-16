import { View, Text, StyleSheet } from 'react-native';
import { db } from '@/src/db/index';

export default function DashboardScreen() {
  const total = db.getFirstSync<{ value: number }>('SELECT IFNULL(SUM(grand_total), 0) AS value FROM invoices');
  const paid = db.getFirstSync<{ value: number }>(
    "SELECT IFNULL(SUM(grand_total), 0) AS value FROM invoices WHERE status = 'paid'"
  );
  const pending = db.getFirstSync<{ value: number }>(
    "SELECT IFNULL(SUM(grand_total), 0) AS value FROM invoices WHERE status != 'paid'"
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Kacha Billing</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Total Sales</Text>
        <Text style={styles.value}>₹ {total?.value?.toFixed(2) ?? '0.00'}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.smallCard}>
          <Text style={styles.label}>Paid</Text>
          <Text style={styles.value}>₹ {paid?.value?.toFixed(2) ?? '0.00'}</Text>
        </View>
        <View style={styles.smallCard}>
          <Text style={styles.label}>Pending</Text>
          <Text style={styles.value}>₹ {pending?.value?.toFixed(2) ?? '0.00'}</Text>
        </View>
      </View>
      <Text style={styles.note}>Elegant classic GST billing, ready for WhatsApp and Email sharing.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12, backgroundColor: '#f7f4ee' },
  heading: { fontSize: 28, fontFamily: 'serif', fontWeight: '700', color: '#2f241c' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#d9c8b3' },
  row: { flexDirection: 'row', gap: 12 },
  smallCard: { flex: 1, backgroundColor: '#fff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#d9c8b3' },
  label: { color: '#6a5547', fontSize: 14 },
  value: { color: '#2f241c', fontSize: 20, fontWeight: '700' },
  note: { color: '#5a4a3f', marginTop: 4 },
});
