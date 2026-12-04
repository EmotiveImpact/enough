import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

// Colours copied from the prototype's tokens.
export const light = {
  dark: false,
  cv: '#F6F5EF', sf: '#FFFFFF', ink: '#202435', mu: '#62677A', fa: '#A4A8B6', ln: '#E7E5DC',
  ac: '#3346D5', aci: '#3346D5', so: '#E8EBFC', soi: '#1E2A8A',
  okb: '#DBF4E6', oki: '#155337', ok: '#22A565', wnb: '#FFF0D9', wni: '#5A3A00', wn: '#D98A00',
  ch: '#EFEDE5', ring: '#FFFFFF',
};
export type Palette = typeof light;
export const dark: Palette = {
  dark: true,
  cv: '#121317', sf: '#1C1E24', ink: '#F2F1EC', mu: '#9A9EAD', fa: '#62667A', ln: '#2C2F37',
  ac: '#4457E6', aci: '#9AA6FF', so: '#20264D', soi: '#C9CFFF',
  okb: '#143326', oki: '#93E2B8', ok: '#2DBE76', wnb: '#3A2A10', wni: '#F5D08F', wn: '#E9A23B',
  ch: '#262830', ring: '#2C2F37',
};
/** Always-dark palette for the "It's happening" moment. */
export const night: Palette = { ...dark, fa: '#5E6275', ring: '#121317' };

export const brand = { blue: '#3346D5', blueLight: '#6E7CFF', dot: '#5B6CFF', red: '#E5484D' };

type Mode = 'system' | 'light' | 'dark';
const Ctx = createContext<{ c: Palette; mode: Mode; setMode: (m: Mode) => void }>({
  c: light,
  mode: 'system',
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const [mode, setMode] = useState<Mode>('system');
  const value = useMemo(() => {
    const isDark = mode === 'dark' || (mode === 'system' && scheme === 'dark');
    return { c: isDark ? dark : light, mode, setMode };
  }, [mode, scheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
