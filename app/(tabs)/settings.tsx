import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { getBusiness, getSettings, setIsPro } from '@/src/db/index';

export default function SettingsScreen() {
  const business = getBusiness();
  const [isPro, setPro] = useState(Boolean(getSettings()?.is_pro));

  const onToggle = (value: boolean) => {
    setPro(value);
    setIsPro(value);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Business Profile</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{business?.name}</Text>
        <Text>GSTIN: {business?.gstin}</Text>
        <Text>{business?.address}</Text>
        <Text>Mobile: {business?.mobile}</Text>
      </View>
      <Text style={styles.heading}>Billing Preferences</Text>
      <View style={styles.card}>
        <Text>Template: Classic</Text>
        <Text>Currency: INR</Text>
      </View>
      <View style={[styles.card, styles.row]}>
        <View>
          <Text style={styles.name}>Pro Features</Text>
          <Text>Enable extra templates and branding</Text>
        </View>
        <Switch value={isPro} onValueChange={onToggle} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, backgroundColor: '#f7f4ee' },
  heading: { fontSize: 20, fontFamily: 'serif', fontWeight: '700', marginTop: 8, color: '#2f241c' },
  card: { backgroundColor: '#fff', borderColor: '#d9c8b3', borderWidth: 1, borderRadius: 10, padding: 12, gap: 4 },
  name: { fontWeight: '700', color: '#2f241c' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
