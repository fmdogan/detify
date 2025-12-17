import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const dietTypes = [
  { id: 'intermittent', name: 'Aralıklı Oruç', description: '16/8 veya 14/10 gibi oruç pencereleri', icon: 'access-time' },
  { id: 'small_meals', name: 'Sık Küçük Öğünler', description: 'Günde 5-6 küçük öğün', icon: 'restaurant' },
  { id: 'balanced', name: 'Dengeli Beslenme', description: '3 ana öğün + 2 ara öğün', icon: 'balance' },
  { id: 'low_carb', name: 'Düşük Karbonhidrat', description: 'Keto veya düşük karbonhidrat diyeti', icon: 'trending-down' },
  { id: 'mediterranean', name: 'Akdeniz Diyeti', description: 'Zeytinyağı, balık, sebze ağırlıklı', icon: 'beach-access' },
  { id: 'vegan', name: 'Vegan/Vejetaryen', description: 'Bitkisel beslenme', icon: 'eco' },
];

export default function DietType() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);

  const handleContinue = () => {
    if (selected) {
      router.push('/(onboarding)/profile-setup');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0f172a', '#1e293b']}
        style={styles.gradient}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <MaterialIcons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.title}>Beslenme Şeklini Seç</Text>
          <Text style={styles.subtitle}>Hangi beslenme düzenini tercih edersin?</Text>

          <View style={styles.optionsContainer}>
            {dietTypes.map((diet) => (
              <TouchableOpacity
                key={diet.id}
                style={[
                  styles.option,
                  selected === diet.id && styles.optionSelected,
                ]}
                onPress={() => setSelected(diet.id)}
              >
                <View style={styles.optionContent}>
                  <MaterialIcons 
                    name={diet.icon as any} 
                    size={32} 
                    color={selected === diet.id ? '#0ea5e9' : '#64748b'} 
                  />
                  <View style={styles.optionText}>
                    <Text style={[styles.optionName, selected === diet.id && styles.optionNameSelected]}>
                      {diet.name}
                    </Text>
                    <Text style={styles.optionDescription}>{diet.description}</Text>
                  </View>
                </View>
                {selected === diet.id && (
                  <MaterialIcons name="check-circle" size={24} color="#0ea5e9" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.button, !selected && styles.buttonDisabled]}
            onPress={handleContinue}
            disabled={!selected}
          >
            <Text style={styles.buttonText}>Devam Et</Text>
            <MaterialIcons name="arrow-forward" size={24} color="#fff" />
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  backButton: {
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginHorizontal: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginHorizontal: 20,
    marginTop: 8,
  },
  optionsContainer: {
    padding: 20,
    marginTop: 24,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionSelected: {
    borderColor: '#0ea5e9',
    backgroundColor: '#0c4a6e',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionText: {
    marginLeft: 16,
    flex: 1,
  },
  optionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 4,
  },
  optionNameSelected: {
    color: '#fff',
  },
  optionDescription: {
    fontSize: 13,
    color: '#64748b',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0ea5e9',
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 12,
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
});
