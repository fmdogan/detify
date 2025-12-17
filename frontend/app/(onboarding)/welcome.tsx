import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function Welcome() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0c4a6e', '#0ea5e9', '#06b6d4', '#22d3ee']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <MaterialIcons name="waves" size={100} color="#fff" />
          <Text style={styles.title}>{t('common.app_name')}</Text>
          <Text style={styles.subtitle}>AI Destekli Kişisel Diyetisyen 🌊</Text>
          
          <View style={styles.features}>
            <View style={styles.featureItem}>
              <MaterialIcons name="check-circle" size={24} color="#fff" />
              <Text style={styles.featureText}>7 Günlük Özel Beslenme Planı</Text>
            </View>
            <View style={styles.featureItem}>
              <MaterialIcons name="check-circle" size={24} color="#fff" />
              <Text style={styles.featureText}>AI Yemek Analizi</Text>
            </View>
            <View style={styles.featureItem}>
              <MaterialIcons name="check-circle" size={24} color="#fff" />
              <Text style={styles.featureText}>Duygusal Destek Asistanı</Text>
            </View>
            <View style={styles.featureItem}>
              <MaterialIcons name="check-circle" size={24} color="#fff" />
              <Text style={styles.featureText}>Aralıklı Oruç Takibi</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push('/(onboarding)/diet-type')}
          >
            <Text style={styles.buttonText}>Başlayalım</Text>
            <MaterialIcons name="arrow-forward" size={24} color="#0ea5e9" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 24,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
    textAlign: 'center',
  },
  features: {
    marginTop: 48,
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 12,
    fontWeight: '600',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 30,
    marginTop: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
});
