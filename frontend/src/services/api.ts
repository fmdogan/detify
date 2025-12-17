import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// User Profile
export const createUserProfile = async (data: any) => {
  const response = await api.post('/users/profile', data);
  return response.data;
};

export const getUserProfile = async (userId: string) => {
  const response = await api.get(`/users/profile/${userId}`);
  return response.data;
};

export const updateUserProfile = async (userId: string, data: any) => {
  const response = await api.put(`/users/profile/${userId}`, data);
  return response.data;
};

// Meal Plans
export const getMealPlans = async (language: string = 'tr') => {
  const response = await api.get('/meal-plans', { params: { language } });
  return response.data;
};

export const getMealPlansByDay = async (day: number) => {
  const response = await api.get(`/meal-plans/day/${day}`);
  return response.data;
};

// Exercises
export const getExercises = async (category?: string) => {
  const response = await api.get('/exercises', { params: category ? { category } : {} });
  return response.data;
};

export const getExerciseCategories = async () => {
  const response = await api.get('/exercises/categories');
  return response.data;
};

// Fasting
export const startFasting = async (userId: string) => {
  const response = await api.post('/fasting/start', { user_id: userId });
  return response.data;
};

export const getFastingStatus = async (userId: string) => {
  const response = await api.get(`/fasting/status/${userId}`);
  return response.data;
};

export const stopFasting = async (sessionId: string) => {
  const response = await api.post(`/fasting/stop/${sessionId}`);
  return response.data;
};

// Water Tracking
export const logWater = async (userId: string, amount_ml: number = 250) => {
  const response = await api.post('/water/log', { user_id: userId, amount_ml });
  return response.data;
};

export const getTodayWater = async (userId: string) => {
  const response = await api.get(`/water/today/${userId}`);
  return response.data;
};

// AI Meal Analysis
export const analyzeMeal = async (userId: string, imageBase64: string, language: string = 'tr') => {
  const response = await api.post('/ai/analyze-meal', {
    user_id: userId,
    image_base64: imageBase64,
    language
  });
  return response.data;
};

export const getMealAnalysisHistory = async (userId: string, limit: number = 10) => {
  const response = await api.get(`/ai/meal-history/${userId}`, { params: { limit } });
  return response.data;
};

// Motivation Images
export const getMotivationImages = async () => {
  const response = await api.get('/motivation/images');
  return response.data;
};

// Subscription
export const getSubscriptionStatus = async (userId: string) => {
  const response = await api.get(`/subscription/status/${userId}`);
  return response.data;
};

export default api;
