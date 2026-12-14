import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { APP_DARK_BG } from '@/constants/app-surface';
import { SCREEN_HEADER_BG } from '@/constants/screen-header';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function AdminLayout() {
  return (
    <>
      <StatusBar style="light" backgroundColor={SCREEN_HEADER_BG} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: APP_DARK_BG },
        }}
      />
    </>
  );
}
