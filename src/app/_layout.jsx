import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Admin Panel' }} />
        <Stack.Screen name="add-product" options={{ title: 'Product Form' }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
