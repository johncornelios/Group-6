import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  getCurrentSupabaseUser,
  loginWithSupabase,
  registerWithSupabase,
} from '../services/emergencyService';
import { EmergencyButton } from '../components/EmergencyButton';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentSupabaseUser().then((user) => {
      if (!active) return;
      setCheckingSession(false);
      if (user.email) {
        const displayName =
          reporterName.trim() || user.email.split('@')[0] || 'Responder';
        router.replace({
          pathname: '/dashboard',
          params: {
            userEmail: user.email,
            userName: displayName,
          },
        });
      }
    });
    return () => {
      active = false;
    };
  }, [router, reporterName]);

  const goToSecondDashboard = (activeEmail: string) => {
    const resolvedName =
      reporterName.trim() ||
      (activeEmail.includes('@') ? activeEmail.split('@')[0] : activeEmail) ||
      'Responder';

    router.replace({
      pathname: '/dashboard',
      params: {
        userEmail: activeEmail,
        userName: resolvedName,
      },
    });
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Login Required', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    const res = await loginWithSupabase(email, password);
    setLoading(false);

    if (res.error) {
      Alert.alert('Login Failed', res.error);
      return;
    }

    setPassword('');
    goToSecondDashboard(res.userEmail);
  };

  const handleRegister = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        'Register Required',
        'Please enter an email and password (at least 6 characters).'
      );
      return;
    }
    setLoading(true);
    const res = await registerWithSupabase(email, password);
    setLoading(false);

    if (res.error) {
      Alert.alert('Register Failed', res.error);
      return;
    }

    setPassword('');
    Alert.alert('Account Ready', `Signed in as ${res.userEmail}`);
    goToSecondDashboard(res.userEmail);
  };

  if (checkingSession) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={styles.helperText}>Checking session...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.badge}>GROUP 6 • IT313 FINAL PIT</Text>
        <Text style={styles.title}>Community Emergency Response Assistant</Text>
        <Text style={styles.subtitle}>
          Enter any name or sign in with your account to open the Dashboard
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Your Name (any name allowed)"
          value={reporterName}
          onChangeText={setReporterName}
        />

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <View style={styles.row}>
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => void handleLogin()}
            disabled={loading}
          >
            <Text style={styles.btnText}>
              {loading ? 'Signing in...' : 'LOGIN'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerBtn}
            onPress={() => void handleRegister()}
            disabled={loading}
          >
            <Text style={styles.btnText}>REGISTER</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.demoBox}>
          <EmergencyButton
            title="CONTINUE TO DASHBOARD"
            onPress={() => {
              const fallbackLabel =
                reporterName.trim() || email.trim() || 'Guest User';
              goToSecondDashboard(email.trim() || fallbackLabel);
            }}
            variant="secondary"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  helperText: { marginTop: 10, color: '#374151', fontSize: 13 },
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    padding: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderTopWidth: 5,
    borderTopColor: '#DC2626',
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    marginBottom: 6,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    color: '#991B1B',
  },
  subtitle: {
    fontSize: 13,
    color: '#4B5563',
    marginTop: 4,
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 14,
  },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
  loginBtn: {
    flex: 2,
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  registerBtn: {
    flex: 1,
    backgroundColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  demoBox: { marginTop: 14 },
});