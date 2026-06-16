import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { listProducts, upsertProduct } from '@/src/db/index';

export default function ProductsScreen() {
  const [name, setName] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [unit, setUnit] = useState('KG');
  const [rate, setRate] = useState('');
  const [taxPercent, setTaxPercent] = useState('18');
  const [refresh, setRefresh] = useState(0);
  const products = listProducts();

  const onSave = () => {
    if (!name.trim()) return;
    upsertProduct({
      name,
      hsnCode,
      unit,
      rate: Number(rate || 0),
      taxPercent: Number(taxPercent || 0),
    });
    setName('');
    setHsnCode('');
    setRate('');
    setRefresh((v) => v + 1);
  };

  return (
    <ScrollView key={refresh} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Add Product</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Particulars" style={styles.input} />
      <TextInput value={hsnCode} onChangeText={setHsnCode} placeholder="HSN Code" style={styles.input} />
      <TextInput value={unit} onChangeText={setUnit} placeholder="Unit" style={styles.input} />
      <TextInput value={rate} onChangeText={setRate} keyboardType="numeric" placeholder="Rate" style={styles.input} />
      <TextInput value={taxPercent} onChangeText={setTaxPercent} keyboardType="numeric" placeholder="Tax %" style={styles.input} />
      <TouchableOpacity style={styles.button} onPress={onSave}>
        <Text style={styles.buttonText}>Save Product</Text>
      </TouchableOpacity>
      <Text style={styles.heading}>Products</Text>
      {products.map((product) => (
        <View key={product.id} style={styles.card}>
          <Text style={styles.name}>{product.name}</Text>
          <Text>HSN: {product.hsn_code} | Unit: {product.unit}</Text>
          <Text>₹ {product.rate.toFixed(2)} | Tax: {product.tax_percent}%</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, backgroundColor: '#f7f4ee' },
  heading: { fontSize: 20, fontFamily: 'serif', fontWeight: '700', marginTop: 8, color: '#2f241c' },
  input: { backgroundColor: '#fff', borderColor: '#d9c8b3', borderWidth: 1, borderRadius: 10, padding: 10 },
  button: { backgroundColor: '#3d2f24', borderRadius: 10, padding: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  card: { backgroundColor: '#fff', borderColor: '#d9c8b3', borderWidth: 1, borderRadius: 10, padding: 10 },
  name: { fontWeight: '700', color: '#2f241c' },
});
