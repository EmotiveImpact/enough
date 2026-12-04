import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MenuProvider } from '@/components/Menu';
import { StoreProvider } from '@/lib/store';
import { ThemeProvider, useTheme } from '@/theme';

function Nav() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.cv } }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <MenuProvider>
            <Nav />
          </MenuProvider>
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
