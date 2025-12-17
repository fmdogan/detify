import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../src/store/userStore';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function EdemaFoods() {
  const { profile } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [profile]);

  const loadData = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/edema-foods`, {
        params: { language: profile?.language || 'tr' }
      });
      setData(response.data);
    } catch (error) {
      console.error('Error loading edema foods:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MaterialIcons name="spa" size={48} color="#0ea5e9" />
          <Text style={styles.title}>Ödem Atıcı Besinler</Text>
          <Text style={styles.subtitle}>Doğal yöntemlerle ödem atmaya yardımcı</Text>
        </View>

        {/* Çaylar */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="local-cafe" size={28} color="#10b981" />
            <Text style={styles.sectionTitle}>Ödem Atıcı Çaylar</Text>
          </View>
          {data?.teas?.map((tea: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <Text style={styles.itemName}>{tea.name}</Text>
              <Text style={styles.itemDescription}>{tea.description}</Text>
              <View style={styles.usageBox}>
                <MaterialIcons name="schedule" size={16} color="#0ea5e9" />
                <Text style={styles.usageText}>{tea.how_to_use}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Yoğurtlar */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="opacity" size={28} color="#f59e0b" />
            <Text style={styles.sectionTitle}>Probiyotik Yoğurtlar</Text>
          </View>
          {data?.yogurts?.map((yogurt: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemName}>{yogurt.name}</Text>
                <View style={styles.proteinBadge}>
                  <Text style={styles.proteinText}>{yogurt.protein}</Text>
                </View>
              </View>
              <Text style={styles.itemDescription}>{yogurt.description}</Text>
            </View>
          ))}
        </View>

        {/* Probiyotikler */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="science" size={28} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>Probiyotik Tozları</Text>
          </View>
          {data?.probiotics?.map((probiotic: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <Text style={styles.itemName}>{probiotic.name}</Text>
              <Text style={styles.itemDescription}>{probiotic.benefits}</Text>
              <View style={styles.dosageBox}>
                <MaterialIcons name="local-pharmacy" size={16} color="#8b5cf6" />
                <Text style={styles.dosageText}>Dozaj: {probiotic.dosage}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Besinler */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="eco" size={28} color="#10b981" />
            <Text style={styles.sectionTitle}>Ödem Atıcı Besinler</Text>
          </View>
          {data?.foods?.map((food: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <Text style={styles.itemName}>{food.name}</Text>
              <Text style={styles.itemDescription}>{food.description}</Text>
              <View style={styles.servingBox}>
                <MaterialIcons name="restaurant" size={16} color="#10b981" />
                <Text style={styles.servingText}>{food.serving}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 12,
  },
  itemCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  itemDescription: {
    fontSize: 14,
    color: '#cbd5e1',
    lineHeight: 20,
    marginBottom: 12,
  },
  proteinBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  proteinText: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '600',
  },
  usageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c4a6e',
    padding: 8,
    borderRadius: 8,
  },
  usageText: {
    color: '#7dd3fc',
    fontSize: 12,
    marginLeft: 8,
    fontWeight: '600',
  },
  dosageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4c1d95',
    padding: 8,
    borderRadius: 8,
  },
  dosageText: {
    color: '#c4b5fd',
    fontSize: 12,
    marginLeft: 8,
    fontWeight: '600',
  },
  servingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#064e3b',
    padding: 8,
    borderRadius: 8,
  },
  servingText: {
    color: '#6ee7b7',
    fontSize: 12,
    marginLeft: 8,
    fontWeight: '600',
  },
});
