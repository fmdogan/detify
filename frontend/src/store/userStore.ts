import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserProfile {
  id?: string;
  weight: number;
  height: number;
  age: number;
  target_weight: number;
  language: string;
  daily_water_goal: number;
}

interface UserStore {
  profile: UserProfile | null;
  language: string;
  setProfile: (profile: UserProfile) => Promise<void>;
  setLanguage: (lang: string) => Promise<void>;
  loadProfile: () => Promise<void>;
  clearProfile: () => Promise<void>;
}

export const useUserStore = create<UserStore>((set) => ({
  profile: null,
  language: 'tr',
  
  setProfile: async (profile: UserProfile) => {
    try {
      await AsyncStorage.setItem('userProfile', JSON.stringify(profile));
      set({ profile });
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  },
  
  setLanguage: async (lang: string) => {
    try {
      await AsyncStorage.setItem('appLanguage', lang);
      set({ language: lang });
    } catch (error) {
      console.error('Error saving language:', error);
    }
  },
  
  loadProfile: async () => {
    try {
      const [profileStr, langStr] = await Promise.all([
        AsyncStorage.getItem('userProfile'),
        AsyncStorage.getItem('appLanguage')
      ]);
      
      if (profileStr) {
        set({ profile: JSON.parse(profileStr) });
      }
      
      if (langStr) {
        set({ language: langStr });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  },
  
  clearProfile: async () => {
    try {
      await AsyncStorage.removeItem('userProfile');
      set({ profile: null });
    } catch (error) {
      console.error('Error clearing profile:', error);
    }
  }
}));
