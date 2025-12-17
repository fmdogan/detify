import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { useUserStore } from '../../src/store/userStore';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function FoodWish() {
  const { t } = useTranslation();
  const { profile } = useUserStore();
  const [foodWish, setFoodWish] = useState('');
  const [mealType, setMealType] = useState('lunch');
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<any>(null);

  const handleGetSuggestion = async () => {
    if (!foodWish.trim() || !profile?.id) return;

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/ai/food-wish`, {
        user_id: profile.id,
        food_wish: foodWish,
        meal_type: mealType,
        language: profile.language || 'tr',
      });

      setSuggestion(response.data);
    } catch (error) {
      console.error('Error getting suggestion:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MaterialIcons name="restaurant" size={48} color="#0ea5e9" />
          <Text style={styles.title}>Ne İstersen Onu Ye</Text>
          <Text style={styles.subtitle}>Canının çektiği yemeği söyle, sağlıklı öneriler al</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Öğün Tipi</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={mealType}
              onValueChange={setMealType}
              style={styles.picker}
              dropdownIconColor="#fff"
            >
              <Picker.Item label="Kahvaltı" value="breakfast" />
              <Picker.Item label="Öğle Yemeği" value="lunch" />
              <Picker.Item label="Akşam Yemeği" value="dinner" />
              <Picker.Item label="Ara Öğün" value="snack" />
            </Picker>
          </View>

          <Text style={styles.label}>Ne Yemek İstiyorsun?</Text>
          <TextInput
            style={styles.input}
            value={foodWish}
            onChangeText={setFoodWish}
            placeholder="Örn: Pizza, hamburger, üzüm..."
            placeholderTextColor="#6b7280"
          />

          <TouchableOpacity
            style={[styles.button, (!foodWish.trim() || loading) && styles.buttonDisabled]}
            onPress={handleGetSuggestion}
            disabled={!foodWish.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons name="lightbulb" size={24} color="#fff" />
                <Text style={styles.buttonText}>Öneri Al</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {suggestion && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <MaterialIcons name="check-circle" size={32} color="#0ea5e9" />
              <Text style={styles.resultTitle}>Önerin Hazır!</Text>
            </View>
            <View style={styles.wishBox}>
              <Text style={styles.wishLabel}>İsteğin:</Text>
              <Text style={styles.wishText}>{suggestion.food_wish}</Text>
            </View>
            <Text style={styles.suggestionText}>{suggestion.suggestion}</Text>
          </View>
        )}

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
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 8,
    marginTop: 12,
  },
  pickerContainer: {
    backgroundColor: '#334155',
    borderRadius: 12,
    overflow: 'hidden',
  },
  picker: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#334155',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0ea5e9',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  resultCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    borderWidth: 2,
    borderColor: '#0ea5e9',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0ea5e9',
    marginLeft: 12,
  },
  wishBox: {
    backgroundColor: '#334155',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  wishLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  wishText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  suggestionText: {
    fontSize: 15,
    color: '#e2e8f0',
    lineHeight: 24,
  },
});
