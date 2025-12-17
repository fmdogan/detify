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
import { FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../src/store/userStore';
import { getExercises, getExerciseCategories } from '../../src/services/api';
import { getYouTubeEmbedUrl } from '../../src/utils/youtube';

export default function Exercises() {
  const { t } = useTranslation();
  const { profile } = useUserStore();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0]);
    }
  }, [categories]);

  useEffect(() => {
    if (selectedCategory) {
      loadExercises();
    }
  }, [selectedCategory]);

  const loadData = async () => {
    try {
      const data = await getExerciseCategories();
      setCategories(data.categories);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExercises = async () => {
    if (!selectedCategory) return;
    setLoading(true);
    try {
      const data = await getExercises(selectedCategory);
      setExercises(data);
    } catch (error) {
      console.error('Error loading exercises:', error);
    } finally {
      setLoading(false);
    }
  };

  const openYouTube = (searchQuery: string) => {
    const url = getYouTubeEmbedUrl(searchQuery);
    Linking.openURL(url);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'cardio': return 'running';
      case 'strength': return 'dumbbell';
      case 'flexibility': return 'spa';
      case 'hiit': return 'fire';
      default: return 'heartbeat';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('exercises.title')}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categorySelector}
          contentContainerStyle={styles.categorySelectorContent}
        >
          {categories.map((cat: string) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryButton, selectedCategory === cat && styles.categoryButtonActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <FontAwesome5
                name={getCategoryIcon(cat)}
                size={20}
                color={selectedCategory === cat ? '#fff' : '#9ca3af'}
              />
              <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                {t(`exercises.${cat}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#10b981" />
          </View>
        ) : (
          <View style={styles.exercisesContainer}>
            {exercises.map((exercise: any) => {
              const lang = profile?.language || 'tr';
              return (
                <View key={exercise.id} style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <FontAwesome5 name={getCategoryIcon(exercise.category)} size={24} color="#10b981" />
                    <Text style={styles.exerciseName}>{exercise.name[lang]}</Text>
                  </View>
                  <Text style={styles.exerciseDescription}>{exercise.description[lang]}</Text>
                  <View style={styles.exerciseDetails}>
                    <View style={styles.detailItem}>
                      <MaterialIcons name="timer" size={16} color="#3b82f6" />
                      <Text style={styles.detailText}>
                        {exercise.duration_minutes} {t('common.minutes')}
                      </Text>
                    </View>
                    <View style={styles.detailItem}>
                      <MaterialIcons name="local-fire-department" size={16} color="#f59e0b" />
                      <Text style={styles.detailText}>
                        {exercise.calories_burned} {t('common.calories')}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.youtubeButton}
                    onPress={() => openYouTube(exercise.youtube_search_query)}
                  >
                    <MaterialIcons name="play-circle-filled" size={20} color="#fff" />
                    <Text style={styles.youtubeText}>{t('exercises.watch_video')}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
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
  categorySelector: {
    marginBottom: 20,
  },
  categorySelectorContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1f2937',
    gap: 8,
  },
  categoryButtonActive: {
    backgroundColor: '#10b981',
  },
  categoryText: {
    color: '#9ca3af',
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  exercisesContainer: {
    paddingHorizontal: 20,
  },
  exerciseCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  exerciseDescription: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 12,
  },
  exerciseDetails: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 14,
    color: '#9ca3af',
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
