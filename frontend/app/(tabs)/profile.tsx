import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Picker } from '@react-native-picker/picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../src/store/userStore';
import { createUserProfile, updateUserProfile } from '../../src/services/api';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const { profile, setProfile, language, setLanguage } = useUserStore();
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [age, setAge] = useState('');
  const [targetWeight, setTargetWeight] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setWeight(profile.weight.toString());
      setHeight(profile.height.toString());
      setAge(profile.age.toString());
      setTargetWeight(profile.target_weight.toString());
      setSelectedLanguage(profile.language);
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    if (!weight || !height || !age || !targetWeight) {
      Alert.alert(t('common.error'), 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const profileData = {
        weight: parseFloat(weight),
        height: parseFloat(height),
        age: parseInt(age),
        target_weight: parseFloat(targetWeight),
        language: selectedLanguage,
      };

      let result;
      if (profile?.id) {
        result = await updateUserProfile(profile.id, profileData);
      } else {
        result = await createUserProfile(profileData);
      }

      await setProfile(result);
      await setLanguage(selectedLanguage);
      i18n.changeLanguage(selectedLanguage);

      Alert.alert(t('common.success'), profile?.id ? 'Profile updated!' : 'Profile created!');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert(t('common.error'), 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const calculateBMI = () => {
    if (weight && height) {
      const heightInMeters = parseFloat(height) / 100;
      const bmi = parseFloat(weight) / (heightInMeters * heightInMeters);
      return bmi.toFixed(1);
    }
    return '--';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('profile.title')}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{t('profile.weight')} ({t('common.kg')})</Text>
          <TextInput
            style={styles.input}
            value={weight}
            onChangeText={setWeight}
            keyboardType="numeric"
            placeholder="70"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>{t('profile.height')} ({t('common.cm')})</Text>
          <TextInput
            style={styles.input}
            value={height}
            onChangeText={setHeight}
            keyboardType="numeric"
            placeholder="175"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>{t('profile.age')}</Text>
          <TextInput
            style={styles.input}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>{t('profile.target_weight')} ({t('common.kg')})</Text>
          <TextInput
            style={styles.input}
            value={targetWeight}
            onChangeText={setTargetWeight}
            keyboardType="numeric"
            placeholder="65"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>{t('profile.language')}</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedLanguage}
              onValueChange={(value) => setSelectedLanguage(value)}
              style={styles.picker}
              dropdownIconColor="#fff"
            >
              <Picker.Item label="Türkçe" value="tr" />
              <Picker.Item label="English" value="en" />
              <Picker.Item label="Deutsch" value="de" />
            </Picker>
          </View>
        </View>

        {weight && height && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.bmi')}</Text>
            <Text style={styles.bmiValue}>{calculateBMI()}</Text>
          </View>
        )}

        {profile && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.daily_water')}</Text>
            <Text style={styles.waterValue}>{profile.daily_water_goal} {t('water.ml')}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSaveProfile}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {profile ? t('profile.update_profile') : t('profile.create_profile')}
            </Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 30 }} />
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
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
  },
  pickerContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    overflow: 'hidden',
  },
  picker: {
    color: '#fff',
  },
  bmiValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#10b981',
    textAlign: 'center',
  },
  waterValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#3b82f6',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#10b981',
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
