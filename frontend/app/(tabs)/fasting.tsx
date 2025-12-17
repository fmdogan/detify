import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../src/store/userStore';
import { startFasting, getFastingStatus, stopFasting, logWater, getTodayWater } from '../../src/services/api';

export default function Fasting() {
  const { t } = useTranslation();
  const { profile } = useUserStore();
  const [fastingActive, setFastingActive] = useState(false);
  const [elapsedHours, setElapsedHours] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [waterProgress, setWaterProgress] = useState({ total_ml: 0, goal_ml: 2000, glasses: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 60000);
    return () => clearInterval(interval);
  }, [profile]);

  const loadStatus = async () => {
    if (!profile?.id) return;
    try {
      const [fasting, water] = await Promise.all([
        getFastingStatus(profile.id),
        getTodayWater(profile.id)
      ]);

      setFastingActive(fasting.active);
      setElapsedHours(fasting.elapsed_hours || 0);
      if (fasting.session) {
        setSessionId(fasting.session.id);
      }
      setWaterProgress(water);
    } catch (error) {
      console.error('Error loading status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartFasting = async () => {
    if (!profile?.id) return;
    try {
      await startFasting(profile.id);
      loadStatus();
      Alert.alert(t('common.success'), 'Fasting started!');
    } catch (error: any) {
      Alert.alert(t('common.error'), error.response?.data?.detail || 'Failed to start fasting');
    }
  };

  const handleStopFasting = async () => {
    if (!sessionId) return;
    try {
      await stopFasting(sessionId);
      setFastingActive(false);
      setElapsedHours(0);
      setSessionId(null);
      Alert.alert(t('common.success'), 'Fasting completed!');
    } catch (error) {
      Alert.alert(t('common.error'), 'Failed to stop fasting');
    }
  };

  const handleDrinkWater = async () => {
    if (!profile?.id) return;
    try {
      await logWater(profile.id);
      loadStatus();
    } catch (error) {
      console.error('Error logging water:', error);
    }
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>Please create a profile first</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('fasting.title')}</Text>

        <View style={styles.card}>
          {fastingActive ? (
            <>
              <Ionicons name="timer" size={64} color="#10b981" style={styles.icon} />
              <Text style={styles.elapsedTime}>{elapsedHours.toFixed(1)}</Text>
              <Text style={styles.hoursLabel}>{t('fasting.hours')}</Text>

              {elapsedHours >= 3 && (
                <View style={styles.fatBurningBadge}>
                  <MaterialIcons name="local-fire-department" size={24} color="#fff" />
                  <Text style={styles.fatBurningText}>{t('fasting.fat_burning')}</Text>
                </View>
              )}

              <TouchableOpacity style={styles.stopButton} onPress={handleStopFasting}>
                <Text style={styles.buttonText}>{t('fasting.stop_fasting')}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Ionicons name="time-outline" size={64} color="#6b7280" style={styles.icon} />
              <Text style={styles.noSessionText}>{t('fasting.no_active_session')}</Text>
              <TouchableOpacity style={styles.startButton} onPress={handleStartFasting}>
                <Text style={styles.buttonText}>{t('fasting.start_fasting')}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.waterHeader}>
            <MaterialIcons name="water-drop" size={32} color="#3b82f6" />
            <Text style={styles.waterTitle}>{t('water.title')}</Text>
          </View>

          <View style={styles.waterStats}>
            <View style={styles.waterStatItem}>
              <Text style={styles.waterStatValue}>{waterProgress.glasses}</Text>
              <Text style={styles.waterStatLabel}>{t('water.glasses_today')}</Text>
            </View>
            <View style={styles.waterStatItem}>
              <Text style={styles.waterStatValue}>{waterProgress.total_ml}ml</Text>
              <Text style={styles.waterStatLabel}>/ {waterProgress.goal_ml}ml</Text>
            </View>
          </View>

          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min((waterProgress.total_ml / waterProgress.goal_ml) * 100, 100)}%` }
              ]}
            />
          </View>

          <TouchableOpacity style={styles.waterButton} onPress={handleDrinkWater}>
            <MaterialIcons name="water-drop" size={24} color="#fff" />
            <Text style={styles.waterButtonText}>{t('water.drink_water')} (250ml)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  icon: {
    marginBottom: 16,
  },
  elapsedTime: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#10b981',
  },
  hoursLabel: {
    fontSize: 18,
    color: '#9ca3af',
    marginBottom: 20,
  },
  fatBurningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  fatBurningText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 16,
  },
  noSessionText: {
    fontSize: 16,
    color: '#9ca3af',
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200,
  },
  stopButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  waterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  waterTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 12,
  },
  waterStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  waterStatItem: {
    alignItems: 'center',
  },
  waterStatValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  waterStatLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  progressBar: {
    width: '100%',
    height: 12,
    backgroundColor: '#374151',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 6,
  },
  waterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  waterButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 16,
  },
});
