import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field } from '@/components/ui';
import { colors, font, radius, spacing } from '@/constants/theme';
import { listBusinesses, upsertProfile } from '@/src/db/index';
import { useAppStore } from '@/src/store/app';
import { isValidEmail, isValidPhone } from '@/src/utils/validate';

export default function OnboardingScreen() {
  const router = useRouter();
  const refresh = useAppStore((s) => s.refresh);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onContinue = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Please enter your name';
    if (email.trim() && !isValidEmail(email)) next.email = 'Enter a valid email';
    if (phone.trim() && !isValidPhone(phone)) next.phone = 'Enter a valid 10-digit number';
    setErrors(next);
    if (Object.keys(next).length) return;

    upsertProfile({ name: name.trim(), email: email.trim(), phone: phone.trim() });
    refresh();

    // Existing (migrated) users already have a business — skip straight to the app.
    if (listBusinesses().length > 0) {
      router.replace('/(tabs)');
    } else {
      router.replace('/business/edit?onboarding=1');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logo}>
            <Ionicons name="receipt" size={30} color={colors.white} />
          </View>
          <Text style={styles.title}>Welcome to Instant Bill</Text>
          <Text style={styles.subtitle}>Create your account to start sending GST &amp; non-GST invoices for your businesses.</Text>

          <View style={styles.form}>
            <Field label="Your name *" placeholder="e.g. Rahul Sharma" value={name} onChangeText={setName} error={errors.name} />
            <Field label="Email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} error={errors.email} />
            <Field label="Phone" placeholder="10-digit mobile" keyboardType="phone-pad" value={phone} onChangeText={setPhone} error={errors.phone} maxLength={10} />
          </View>

          <View style={{ flex: 1 }} />
          <Button label="Continue" onPress={onContinue} />
          <Text style={styles.footnote}>
            By continuing you agree to our{' '}
            <Text style={styles.link} onPress={() => router.push('/legal?tab=terms')}>Terms</Text> and{' '}
            <Text style={styles.link} onPress={() => router.push('/legal?tab=privacy')}>Privacy Policy</Text>.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, gap: spacing.md, flexGrow: 1 },
  logo: {
    width: 60, height: 60, borderRadius: radius.lg, backgroundColor: colors.brand,
    alignItems: 'center', justifyContent: 'center', marginTop: spacing.xl,
  },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.ink, marginTop: spacing.lg },
  subtitle: { fontSize: font.body, color: colors.inkSoft, lineHeight: 22, marginBottom: spacing.lg },
  form: { gap: spacing.md },
  footnote: { fontSize: font.tiny, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
  link: { color: colors.brand, fontWeight: '700' },
});
