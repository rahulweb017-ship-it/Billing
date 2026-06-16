import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { listCustomers, upsertCustomer } from '@/src/db/index';

export default function CustomersScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [state, setState] = useState('Madhya Pradesh');
  const [stateCode, setStateCode] = useState('23');
  const [refresh, setRefresh] = useState(0);
  const customers = listCustomers();

  const onSave = () => {
    if (!name.trim()) return;
    upsertCustomer({ name, address, gstin, state, stateCode, phone, email });
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setGstin('');
    setRefresh((v) => v + 1);
  };

  return (
    <ScrollView key={refresh} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Add Customer</Text>
      <TextInput value={name} onChangeText={setName} placeholder="M/S Name" style={styles.input} />
      <TextInput value={address} onChangeText={setAddress} placeholder="Address" style={styles.input} />
      <TextInput value={gstin} onChangeText={setGstin} placeholder="GSTIN" style={styles.input} />
      <TextInput value={state} onChangeText={setState} placeholder="State" style={styles.input} />
      <TextInput value={stateCode} onChangeText={setStateCode} placeholder="State Code" style={styles.input} />
      <TextInput value={phone} onChangeText={setPhone} placeholder="Phone" style={styles.input} />
      <TextInput value={email} onChangeText={setEmail} placeholder="Email" style={styles.input} />
      <TouchableOpacity style={styles.button} onPress={onSave}>
        <Text style={styles.buttonText}>Save Customer</Text>
      </TouchableOpacity>
      <Text style={styles.heading}>Customers</Text>
      {customers.map((customer) => (
        <View key={customer.id} style={styles.card}>
          <Text style={styles.name}>{customer.name}</Text>
          <Text>{customer.address}</Text>
          <Text>GSTIN: {customer.gstin || '-'}</Text>
          <Text>Phone: {customer.phone || '-'}</Text>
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
