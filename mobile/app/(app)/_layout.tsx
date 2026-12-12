import { Stack } from "expo-router";
import { useStackOptions } from "@/hooks/useStackOptions";

export default function AppLayout() {
  return <Stack screenOptions={useStackOptions()} />;
}
