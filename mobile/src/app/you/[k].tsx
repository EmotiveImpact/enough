import { Redirect, useLocalSearchParams } from 'expo-router';
import { PAGE_KEYS, YouScreen, type Page } from '@/components/You';

// A page one or more levels into You: /you/money, /you/crew?id=toy-drive, ...
export default function YouPage() {
  const { k, id, slot, back } = useLocalSearchParams<{ k: string; id?: string; slot?: string; back?: string }>();
  if (!PAGE_KEYS.includes(k as Page['k'])) return <Redirect href="/you" />;
  if ((k === 'crew' || k === 'role') && !id) return <Redirect href="/you" />;
  const page = { k, id, slot } as Page;
  return <YouScreen page={page} back={back} />;
}
