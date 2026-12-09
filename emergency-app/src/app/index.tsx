import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function WelcomeScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');

  const handleGetStarted = () => {
    const cleanName = fullName.trim();
    if (!cleanName) {
      Alert.alert('Full Name Required', 'Please enter your full name to continue.');
      return;
    }

    router.push({
      pathname: '/dashboard',
      params: { userName: cleanName },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topPill}>
          <Text style={styles.topPillText}>● COMMUNITY SAFETY</Text>
        </View>

        <Text style={styles.kicker}>WELCOME TO</Text>
        <Text style={styles.brandBlack}>Community</Text>
        <Text style={styles.brandRed}>Response</Text>

        <Text style={styles.lead}>
          Stay prepared, stay connected, and keep your emergency information ready when you need it most.
        </Text>

        <View style={styles.infoCard}>
          <View style={styles.iconBadgeBlue}>
            <Text style={styles.shieldIcon}>🛡️</Text>
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Your Safety Matters</Text>
            <Text style={styles.infoDesc}>
              Keep your emergency details and trusted contacts organized in one place.
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Let&apos;s get started</Text>
          <Text style={styles.formSubtitle}>What should we call you?</Text>

          <Text style={styles.fieldLabel}>FULL NAME</Text>
          <View style={styles.inputBox}>
            <Text style={styles.inputIcon}>👤</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
              onSubmitEditing={handleGetStarted}
            />
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleGetStarted}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Get Started  →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { padding: 20, paddingTop: 28, paddingBottom: 40 },
  topPill: {
    alignSelf: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 18,
  },
  topPillText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  kicker: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 2,
    marginBottom: 4,
  },
  brandBlack: {
    textAlign: 'center',
    fontSize: 38,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 42,
  },
  brandRed: {
    textAlign: 'center',
    fontSize: 38,
    fontWeight: '800',
    color: '#C81E1E',
    lineHeight: 44,
    marginBottom: 12,
  },
  lead: {
    textAlign: 'center',
    fontSize: 14,
    color: '#64748B',
    lineHeight: 21,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconBadgeBlue: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  shieldIcon: { fontSize: 20 },
  infoTextWrap: { flex: 1 },
  infoTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  infoDesc: { fontSize: 13, color: '#64748B', marginTop: 2, lineHeight: 18 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  formSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2, marginBottom: 16 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputIcon: { fontSize: 16, marginRight: 8 },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  primaryBtn: {
    backgroundColor: '#B91C1C',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});