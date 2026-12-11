
import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

import {
  createEmergencyReport,
  getEmergencyReports,
} from "../services/emergencyReportService";

export default function SupabaseTest() {
  const [loading, setLoading] = useState(false);

  async function testConnection() {
    try {
      setLoading(true);

      const reports = await getEmergencyReports();

      Alert.alert(
        "Connection Successful!",
        `Supabase connected. Reports found: ${reports.length}`
      );
    } catch (error: any) {
      Alert.alert(
        "Connection Failed",
        error.message ?? "Unknown error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function insertTestReport() {
    try {
      setLoading(true);

      await createEmergencyReport({
        user_name: "Test User",
        status: "Pending",
        notes: "Final PIT Supabase connection test",
      });

      Alert.alert(
        "Success!",
        "Test emergency report saved to Supabase."
      );
    } catch (error: any) {
      Alert.alert("Insert Failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Supabase Connection Test
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={testConnection}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          Test Database Connection
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={insertTestReport}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          Insert Test Report
        </Text>
      </TouchableOpacity>

      <Text style={styles.note}>
        {loading ? "Please wait..." : "Ready to test"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
    backgroundColor: "#F8FAFC",
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
  },
  button: {
    backgroundColor: "#B91C1C",
    padding: 17,
    borderRadius: 12,
    marginBottom: 15,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
  },
  note: {
    textAlign: "center",
    color: "#64748B",
  },
});
