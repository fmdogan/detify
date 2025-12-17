import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../src/store/userStore';
import { getMealPlansByDay } from '../../src/services/api';
import { getYouTubeEmbedUrl } from '../../src/utils/youtube';

export default function Meals() {
  const { t } = useTranslation();
  const { profile } = useUserStore();
  const [selectedDay, setSelectedDay] = useState(1);
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMeals();
  }, [selectedDay]);

  const loadMeals = async () => {
    setLoading(true);
    try {
      const data = await getMealPlansByDay(selectedDay);
      setMeals(data);
    } catch (error) {
      console.error('Error loading meals:', error);
    } finally {
      setLoading(false);
    }
  };

  const openYouTube = (searchQuery: string) => {
    const url = getYouTubeEmbedUrl(searchQuery);
    Linking.openURL(url);
  };

  const getMealsByType = (type: string) => {
    return meals.filter((m: any) => m.meal_type === type);
  };

  const renderMeal = (meal: any) => {
    const lang = profile?.language || 'tr';
    return (
      <View key={meal.id} style={styles.mealCard}>
        <Text style={styles.mealName}>{meal.name[lang]}</Text>
        <Text style={styles.mealDescription}>{meal.description[lang]}</Text>
        <View style={styles.mealDetails}>
          <View style={styles.detailItem}>
            <MaterialIcons name="local-fire-department" size={16} color="#f59e0b" />
            <Text style={styles.detailText}>{meal.calories} {t('common.calories')}</Text>
          </View>
        </View>
        <Text style={styles.ingredientsLabel}>{t('meals.ingredients')}:</Text>
        <Text style={styles.ingredients}>{meal.ingredients[lang]}</Text>
        <TouchableOpacity
          style={styles.youtubeButton}
          onPress={() => openYouTube(meal.youtube_search_query)}
        >
          <MaterialIcons name="play-circle-filled" size={20} color="#fff" />
          <Text style={styles.youtubeText}>{t('meals.watch_recipe')}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('meals.title')}</Text>
        
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.daySelector}
          contentContainerStyle={styles.daySelectorContent}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((day) => (
            <TouchableOpacity
              key={day}
              style={[styles.dayButton, selectedDay === day && styles.dayButtonActive]}
              onPress={() => setSelectedDay(day)}
            >
              <Text style={[styles.dayButtonText, selectedDay === day && styles.dayButtonTextActive]}>
                {t('meals.day')} {day}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#10b981" />
          </View>
        ) : (
          <View style={styles.mealsContainer}>
            <Text style={styles.sectionTitle}>{t('meals.breakfast')}</Text>
            {getMealsByType('breakfast').map(renderMeal)}

            <Text style={styles.sectionTitle}>{t('meals.lunch')}</Text>
            {getMealsByType('lunch').map(renderMeal)}

            <Text style={styles.sectionTitle}>{t('meals.snack')}</Text>
            {getMealsByType('snack').map(renderMeal)}

            <Text style={styles.sectionTitle}>{t('meals.dinner')}</Text>
            {getMealsByType('dinner').map(renderMeal)}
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
    backgroundColor: '#111827',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    margin: 20,
  },
  daySelector: {
    marginBottom: 20,
  },
  daySelectorContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  dayButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1f2937',
  },
  dayButtonActive: {
    backgroundColor: '#10b981',
  },
  dayButtonText: {
    color: '#9ca3af',
    fontWeight: '600',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  mealsContainer: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 12,
  },
  mealCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  mealName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  mealDescription: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 12,
  },
  mealDetails: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  detailText: {
    fontSize: 14,
    color: '#9ca3af',
    marginLeft: 4,
  },
  ingredientsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10b981',
    marginBottom: 4,
  },
  ingredients: {
    fontSize: 14,
    color: '#d1d5db',
    marginBottom: 12,
  },
  youtubeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dc2626',
    padding: 12,
    borderRadius: 8,
  },
  youtubeText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
});
