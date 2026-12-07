import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Products' }} />
        <Stack.Screen name="add-product" options={{ title: 'Add Product' }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
