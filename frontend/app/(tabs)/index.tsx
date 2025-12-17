import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useUserStore } from '../../src/store/userStore';
import { getTodayWater, getMealPlansByDay } from '../../src/services/api';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { profile } = useUserStore();
  const [waterProgress, setWaterProgress] = useState(0);
  const [todayMeals, setTodayMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [profile]);

  const loadDashboardData = async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }

    try {
      const [waterData, mealsData] = await Promise.all([
        getTodayWater(profile.id),
        getMealPlansByDay(new Date().getDay() || 7),
      ]);

      setWaterProgress(waterData.percentage || 0);
      setTodayMeals(mealsData.slice(0, 4));
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomeContainer}>
          <MaterialIcons name="restaurant-menu" size={80} color="#10b981" />
          <Text style={styles.welcomeTitle}>{t('common.app_name')}</Text>
          <Text style={styles.welcomeText}>
            {t('profile.create_profile')}
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.primaryButtonText}>
              {t('profile.create_profile')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeSmall}>{t('home.welcome')}</Text>
            <Text style={styles.userName}>{t('home.daily_summary')}</Text>
          </View>
          <MaterialIcons name="notifications-none" size={28} color="#fff" />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialIcons name="water-drop" size={24} color="#3b82f6" />
            <Text style={styles.cardTitle}>{t('home.water_progress')}</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(waterProgress, 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {Math.round(waterProgress)}% {t('water.daily_goal')}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>{t('home.quick_actions')}</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/meal-analysis')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#8b5cf6' }]}>
              <MaterialIcons name="photo-camera" size={28} color="#fff" />
            </View>
            <Text style={styles.actionText}>{t('home.analyze_meal')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/exercises')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#f59e0b' }]}>
              <FontAwesome5 name="running" size={24} color="#fff" />
            </View>
            <Text style={styles.actionText}>{t('home.start_workout')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/motivation')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#ec4899' }]}>
              <MaterialIcons name="favorite" size={28} color="#fff" />
            </View>
            <Text style={styles.actionText}>{t('home.view_motivation')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/fasting')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#10b981' }]}>
              <MaterialIcons name="timer" size={28} color="#fff" />
            </View>
            <Text style={styles.actionText}>{t('fasting.title')}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>{t('home.todays_meals')}</Text>
        {todayMeals.map((meal: any, index: number) => (
          <View key={index} style={styles.mealCard}>
            <View style={styles.mealHeader}>
              <MaterialIcons name="restaurant" size={20} color="#10b981" />
              <Text style={styles.mealType}>{t(`meals.${meal.meal_type}`)}</Text>
            </View>
            <Text style={styles.mealName}>{meal.name[profile.language] || meal.name.tr}</Text>
            <Text style={styles.mealCalories}>
              {meal.calories} {t('common.calories')}
            </Text>
          </View>
        ))}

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9ca3af',
    marginTop: 16,
    fontSize: 16,
  },
  welcomeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 24,
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 18,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  welcomeSmall: {
    fontSize: 14,
    color: '#9ca3af',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 12,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#374151',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  actionCard: {
    width: (width - 52) / 2,
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  mealCard: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
    marginLeft: 8,
    textTransform: 'uppercase',
  },
  mealName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  mealCalories: {
    fontSize: 14,
    color: '#9ca3af',
  },
  primaryButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
