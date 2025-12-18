import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useUserStore } from '../src/store/userStore';
import '../src/utils/i18n';

export default function RootLayout() {
  const { profile, loadProfile } = useUserStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile().finally(() => setLoading(false));
  }, []);

  if (loading) {
    return null;
  }

  // return (
  //   <Stack screenOptions={{ headerShown: false }}>
  //     {/* Main app - always mounted */}
  //     <Stack.Screen name="(tabs)" />

  //     {/* Onboarding presented as modal if not completed */}
  //     {!profile && (
  //       <Stack.Screen
  //         name="(onboarding)"
  //         options={{
  //           presentation: 'modal',        // or 'fullScreenModal'
  //           headerShown: false,
  //         }}
  //       />
  //     )}
  //   </Stack>
  // );

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!profile ? (
        <Stack.Screen name="(onboarding)" />
      ) : (
        <Stack.Screen name="(tabs)" />
      )}
    </Stack>
  );
}
