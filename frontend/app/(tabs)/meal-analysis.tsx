import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useUserStore } from '../../src/store/userStore';
import { analyzeMeal } from '../../src/services/api';

export default function MealAnalysis() {
  const { t } = useTranslation();
  const { profile } = useUserStore();
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const requestPermissions = async () => {
    const camera = await ImagePicker.requestCameraPermissionsAsync();
    const media = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!camera.granted || !media.granted) {
      Alert.alert(t('common.error'), 'Camera and media library permissions are required');
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      analyzeImage(result.assets[0].base64);
    }
  };

  const choosePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      analyzeImage(result.assets[0].base64);
    }
  };

  const analyzeImage = async (base64: string) => {
    if (!profile?.id) return;

    setAnalyzing(true);
    setResult(null);

    try {
      const analysis = await analyzeMeal(profile.id, base64, profile.language);
      setResult(analysis.analysis);
    } catch (error) {
      console.error('Error analyzing meal:', error);
      Alert.alert(t('common.error'), 'Failed to analyze meal');
    } finally {
      setAnalyzing(false);
    }
  };

  const getDietScoreColor = (score: number) => {
    if (score >= 8) return '#10b981';
    if (score >= 5) return '#f59e0b';
    return '#dc2626';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>{t('meal_analysis.title')}</Text>

        {!image ? (
          <View style={styles.actionContainer}>
            <TouchableOpacity style={styles.actionButton} onPress={takePhoto}>
              <MaterialIcons name="photo-camera" size={48} color="#fff" />
              <Text style={styles.actionButtonText}>{t('meal_analysis.take_photo')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={choosePhoto}>
              <MaterialIcons name="photo-library" size={48} color="#fff" />
              <Text style={styles.actionButtonText}>{t('meal_analysis.choose_photo')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.resultContainer}>
            <Image source={{ uri: image }} style={styles.image} />

            {analyzing ? (
              <View style={styles.analyzingCard}>
                <ActivityIndicator size="large" color="#10b981" />
                <Text style={styles.analyzingText}>{t('meal_analysis.analyzing')}</Text>
              </View>
            ) : result ? (
              <View>
                <View style={styles.card}>
                  <View style={styles.scoreContainer}>
                    <Text style={styles.scoreLabel}>{t('meal_analysis.diet_score')}</Text>
                    <Text style={[styles.scoreValue, { color: getDietScoreColor(result.diet_score) }]}>
                      {result.diet_score}/10
                    </Text>
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={styles.detailRow}>
                    <MaterialIcons name="local-fire-department" size={24} color="#f59e0b" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>{t('common.calories')}</Text>
                      <Text style={styles.detailValue}>{result.calories}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={styles.detailRow}>
                    <MaterialIcons name="fitness-center" size={24} color="#3b82f6" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>{t('meal_analysis.exercise_needed')}</Text>
                      <Text style={styles.detailValue}>
                        {result.exercise_minutes} {t('common.minutes')}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.suggestionsLabel}>{t('meal_analysis.suggestions')}</Text>
                  <Text style={styles.suggestionsText}>{result.suggestions}</Text>
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.newAnalysisButton}
              onPress={() => {
                setImage(null);
                setResult(null);
              }}
            >
              <MaterialIcons name="refresh" size={20} color="#fff" />
              <Text style={styles.newAnalysisText}>New Analysis</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  scrollView: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    margin: 20,
  },
  actionContainer: {
    padding: 20,
    gap: 20,
  },
  actionButton: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  resultContainer: {
    padding: 20,
  },
  image: {
    width: '100%',
    height: 250,
    borderRadius: 16,
    marginBottom: 20,
  },
  analyzingCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
  },
  analyzingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  scoreContainer: {
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#9ca3af',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailContent: {
    marginLeft: 16,
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  suggestionsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10b981',
    marginBottom: 12,
  },
  suggestionsText: {
    fontSize: 15,
    color: '#d1d5db',
    lineHeight: 22,
  },
  newAnalysisButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  newAnalysisText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
