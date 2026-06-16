import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getBusiness, listCustomers, listProducts } from '@/src/db/index';
import { computeGstTotals } from '@/src/utils/gst';
import { numberToIndianWords } from '@/src/utils/numberToWords';
import { buildClassicInvoiceHtml } from '@/src/templates/classic';
import { createPdf, sendEmail, shareOnWhatsApp, sharePdf } from '@/src/services/pdf';

export default function InvoicesScreen() {
  const [customerIndex, setCustomerIndex] = useState(0);
  const [qtyText, setQtyText] = useState('10');
  const [phone, setPhone] = useState('');
  const [refresh, setRefresh] = useState(0);
  const customers = listCustomers();
  const products = listProducts();
  const business = getBusiness();

  const build = () => {
    if (!business || customers.length === 0 || products.length === 0) {
      Alert.alert('Add at least one customer and one product first.');
      return null;
    }
    const customer = customers[Math.min(customerIndex, customers.length - 1)];
    const product = products[0];
    const qty = Number(qtyText || 0);
    const amount = qty * product.rate;
    const sameState = business.state_code === customer.state_code;
    const totals = computeGstTotals(amount, product.tax_percent, sameState);
    const grandTotal = +(amount + totals.tax).toFixed(2);
    const data = {
      business: {
        name: business.name,
        gstin: business.gstin,
        address: business.address,
        mobile: business.mobile,
        tagline: business.tagline,
        bankName: business.bank_name,
        bankAccount: business.bank_account,
        ifsc: business.ifsc,
        terms: business.terms,
        jurisdiction: business.jurisdiction,
      },
      customer: {
        name: customer.name,
        address: customer.address,
        gstin: customer.gstin || '-',
        state: customer.state,
        stateCode: customer.state_code,
      },
      invoice: {
        invoiceNo: `INV-${Date.now().toString().slice(-6)}`,
        invoiceDate: new Date().toLocaleDateString('en-IN'),
        transport: 'Road',
        fromLocation: 'Bilaspur',
        toLocation: customer.state,
        subTotal: amount,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        grandTotal,
        amountInWords: numberToIndianWords(grandTotal),
      },
      items: [{ sNo: 1, particulars: product.name, hsnCode: product.hsn_code, qty, unit: product.unit, rate: product.rate, amount }],
    };
    return data;
  };

  const onShare = async (mode: 'pdf' | 'wa' | 'email') => {
    const data = build();
    if (!data) return;
    const html = buildClassicInvoiceHtml(data);
    const uri = await createPdf(html);
    if (mode === 'pdf') {
      await sharePdf(uri);
    } else if (mode === 'wa') {
      await shareOnWhatsApp(phone || customers[0]?.phone || '', `Invoice ${data.invoice.invoiceNo}`, uri);
    } else {
      await sendEmail(customers[0]?.email || '', `Invoice ${data.invoice.invoiceNo}`, 'Please find attached invoice.', uri);
    }
    setRefresh((v) => v + 1);
  };

  return (
    <ScrollView key={refresh} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Quick Invoice Generator</Text>
      <Text style={styles.text}>Customer: {customers[customerIndex]?.name || 'No customer'}</Text>
      <TextInput
        value={String(customerIndex)}
        onChangeText={(v) => setCustomerIndex(Number(v || 0))}
        keyboardType="numeric"
        placeholder="Customer index (0,1,2...)"
        style={styles.input}
      />
      <Text style={styles.text}>Product: {products[0]?.name || 'No product'}</Text>
      <TextInput value={qtyText} onChangeText={setQtyText} keyboardType="numeric" placeholder="Quantity" style={styles.input} />
      <TextInput value={phone} onChangeText={setPhone} placeholder="WhatsApp phone (optional)" style={styles.input} />
      <View style={styles.row}>
        <TouchableOpacity style={styles.button} onPress={() => void onShare('pdf')}>
          <Text style={styles.buttonText}>Share PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => void onShare('wa')}>
          <Text style={styles.buttonText}>WhatsApp</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.button} onPress={() => void onShare('email')}>
        <Text style={styles.buttonText}>Email Invoice</Text>
      </TouchableOpacity>
      <Text style={styles.text}>Create customers and products first, then share elegant classic invoices.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, backgroundColor: '#f7f4ee' },
  heading: { fontSize: 20, fontFamily: 'serif', fontWeight: '700', color: '#2f241c' },
  text: { color: '#4f3f34' },
  input: { backgroundColor: '#fff', borderColor: '#d9c8b3', borderWidth: 1, borderRadius: 10, padding: 10 },
  row: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, backgroundColor: '#3d2f24', borderRadius: 10, padding: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
});
