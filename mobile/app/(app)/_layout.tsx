import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { NotificationSync } from "@/features/notifications/Sync";
import { useStackOptions } from "@/hooks/useStackOptions";
import { useAuthStore } from "@/store/authStore";

export default function AppLayout() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const incomplete = useAuthStore((s) => !!s.user && (!s.user.gender || !s.user.madhabSet));
  const onSetup = segments.includes("profile-setup");

  // One-time profile completion: new users after registering, and existing users missing gender or madhab.
  useEffect(() => {
    if (incomplete && !onSetup) router.replace("/(app)/profile-setup");
  }, [incomplete, onSetup, router]);

  return (
    <>
      <NotificationSync />
      <Stack screenOptions={useStackOptions()}>
        <Stack.Screen name="profile-setup" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack>
    </>
  );
}
