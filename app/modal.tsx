import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing } from '@/constants/theme';

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Instant Bill</Text>
      <Text style={styles.subtitle}>GST invoicing, customers and products in one place.</Text>
      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.bg,
  },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: font.body, color: colors.inkSoft, textAlign: 'center', marginTop: spacing.sm },
});
