import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { useUserStore } from '../../src/store/userStore';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function FridgeDiet() {
  const { profile } = useUserStore();
  const [fridgeItems, setFridgeItems] = useState('');
  const [mealType, setMealType] = useState('lunch');
  const [targetProtein, setTargetProtein] = useState('60');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Hata', 'Kamera izni gerekli');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleAnalyze = async () => {
    if ((!fridgeItems.trim() && !image) || !profile?.id) return;

    setLoading(true);
    try {
      const payload: any = {
        user_id: profile.id,
        fridge_items: fridgeItems,
        meal_type: mealType,
        target_protein: parseInt(targetProtein),
        language: profile.language || 'tr',
      };

      if (image) {
        const base64 = image.split(',')[1];
        payload.image_base64 = base64;
      }

      const response = await axios.post(`${BACKEND_URL}/api/ai/fridge-analysis`, payload);
      setAnalysis(response.data);
    } catch (error) {
      console.error('Error analyzing fridge:', error);
      Alert.alert('Hata', 'Analiz yapılamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MaterialIcons name="kitchen" size={48} color="#0ea5e9" />
          <Text style={styles.title}>Buzdolabımla Diyet</Text>
          <Text style={styles.subtitle}>Elindeki malzemelerle sağlıklı öğün öner</Text>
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

          <Text style={styles.label}>Hedef Protein (gram)</Text>
          <TextInput
            style={styles.input}
            value={targetProtein}
            onChangeText={setTargetProtein}
            keyboardType="numeric"
            placeholder="60"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>Buzdolabındaki Malzemeler</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={fridgeItems}
            onChangeText={setFridgeItems}
            placeholder="Örn: Tavuk göğsü, salatalık, domates, yumurta..."
            placeholderTextColor="#6b7280"
            multiline
            numberOfLines={4}
          />

          <Text style={styles.orText}>VEYA</Text>

          <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
            <MaterialIcons name="photo-camera" size={24} color="#fff" />
            <Text style={styles.photoButtonText}>Buzdolabı Fotoğrafı Çek</Text>
          </TouchableOpacity>

          {image && (
            <Image source={{ uri: image }} style={styles.image} />
          )}

          <TouchableOpacity
            style={[styles.button, ((!fridgeItems.trim() && !image) || loading) && styles.buttonDisabled]}
            onPress={handleAnalyze}
            disabled={(!fridgeItems.trim() && !image) || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons name="analytics" size={24} color="#fff" />
                <Text style={styles.buttonText}>Analiz Et</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {analysis && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <MaterialIcons 
                name={analysis.is_sufficient ? "check-circle" : "warning"} 
                size={32} 
                color={analysis.is_sufficient ? "#10b981" : "#f59e0b"} 
              />
              <Text style={styles.resultTitle}>Analiz Sonucu</Text>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Protein Miktarı</Text>
              <Text style={styles.infoValue}>{analysis.protein_amount}g / {targetProtein}g</Text>
            </View>

            <Text style={styles.sectionTitle}>Önerilen Öğün:</Text>
            <Text style={styles.mealText}>{analysis.meal_suggestion}</Text>

            {!analysis.is_sufficient && analysis.missing_items && (
              <View style={styles.warningBox}>
                <MaterialIcons name="info" size={20} color="#f59e0b" />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.warningTitle}>Eksik Besinler:</Text>
                  <Text style={styles.warningText}>{analysis.missing_items}</Text>
                </View>
              </View>
            )}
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  orText: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
    marginVertical: 16,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#475569',
    borderStyle: 'dashed',
  },
  photoButtonText: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 16,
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
  infoBox: {
    backgroundColor: '#334155',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0ea5e9',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0ea5e9',
    marginBottom: 8,
  },
  mealText: {
    fontSize: 15,
    color: '#e2e8f0',
    lineHeight: 24,
    marginBottom: 16,
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#422006',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f59e0b',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 14,
    color: '#fbbf24',
  },
});
