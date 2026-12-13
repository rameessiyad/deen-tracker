import { Stack } from "expo-router";
import { NotificationSync } from "@/features/notifications/Sync";
import { useStackOptions } from "@/hooks/useStackOptions";

export default function AppLayout() {
  return (
    <>
      <NotificationSync />
      <Stack screenOptions={useStackOptions()} />
    </>
  );
}
