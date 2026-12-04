import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TabBar } from '@/components/TabBar';
import { StoreProvider } from '@/lib/store';
import { ThemeProvider, useTheme } from '@/theme';

// Main screens swap in place under the bottom bar; everything else pushes.
const TAB = { animation: 'none' } as const;

function Nav() {
  const { c } = useTheme();
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.cv } }}>
        <Stack.Screen name="index" options={TAB} />
        <Stack.Screen name="search" options={TAB} />
        <Stack.Screen name="crews" options={TAB} />
        <Stack.Screen name="you/index" options={TAB} />
      </Stack>
      <TabBar />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <Nav />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
