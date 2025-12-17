import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import * as InAppPurchases from 'expo-in-app-purchases';

// Abonelik ID'leri (Play Console ve App Store Connect'te tanımlanacak)
const SUBSCRIPTION_IDS = {
  monthly: 'premium_monthly_80tl', // Bu ID'yi Play Console'da tanımlayacaksınız
};

function Payment() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    setupIAP();
    return () => {
      InAppPurchases.disconnectAsync();
    };
  }, []);

  const setupIAP = async () => {
    try {
      await InAppPurchases.connectAsync();
      const { results } = await InAppPurchases.getProductsAsync([SUBSCRIPTION_IDS.monthly]);
      setProducts(results ?? []);
    } catch (error) {
      console.log('IAP setup error:', error);
      // Geliştirme modunda veya test ortamında hatalar normal
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    
    try {
      // In-App Purchase başlat
      await InAppPurchases.purchaseItemAsync(SUBSCRIPTION_IDS.monthly);
      
      // Satın alma başarılı
      Alert.alert(
        'Abonelik Başarılı! 🎉',
        'Premium üyeliğiniz aktif edildi.',
        [{ text: 'Tamam', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error: any) {
      setLoading(false);
      
      // Kullanıcı iptal etti veya hata oluştu
      if (error.code === 'E_USER_CANCELLED') {
        // Kullanıcı iptal etti, sessizce geç
        return;
      }
      
      // Diğer hatalar için mock modda devam et (test için)
      Alert.alert(
        'Test Modu',
        'Ödeme sistemi henüz aktif değil. Demo için devam ediyoruz.',
        [{ text: 'Tamam', onPress: () => router.replace('/(tabs)') }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#111827', '#1f2937']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <MaterialIcons name="card-membership" size={80} color="#10b981" />
          
          <Text style={styles.title}>Premium Üyelik</Text>
          <Text style={styles.subtitle}>Tüm özelliklere sınırsız erişim</Text>

          <View style={styles.priceCard}>
            <Text style={styles.priceLabel}>Aylık Ücret</Text>
            <Text style={styles.price}>80 ₺</Text>
            <Text style={styles.priceSubtext}>/ ay</Text>
          </View>

          <View style={styles.features}>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>7 Günlük Özel Beslenme Planı</Text>
            </View>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>AI Yemek Analizi</Text>
            </View>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>Duygusal Destek AI Chatbot</Text>
            </View>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>Egzersiz Programları</Text>
            </View>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>Aralıklı Oruç Takibi</Text>
            </View>
            <View style={styles.feature}>
              <MaterialIcons name="check-circle" size={24} color="#10b981" />
              <Text style={styles.featureText}>Su İçme Hatırlatıcı</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handlePayment}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons name="payment" size={24} color="#fff" />
                <Text style={styles.buttonText}>Ödemeye Geç (Mock)</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.note}>
            * Bu bir demo ekranıdır. Gerçek ödeme yapılmayacaktır.
          </Text>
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
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 24,
  },
  subtitle: {
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 8,
  },
  priceCard: {
    backgroundColor: '#1f2937',
    borderRadius: 20,
    padding: 32,
    marginVertical: 32,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10b981',
  },
  priceLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 8,
  },
  price: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#10b981',
  },
  priceSubtext: {
    fontSize: 18,
    color: '#9ca3af',
    marginTop: 4,
  },
  features: {
    width: '100%',
    marginBottom: 32,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    color: '#d1d5db',
    fontSize: 15,
    marginLeft: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  note: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default Payment;