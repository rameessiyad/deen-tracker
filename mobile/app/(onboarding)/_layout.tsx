import { Stack } from "expo-router";
import { useStackOptions } from "@/hooks/useStackOptions";

export default function OnboardingLayout() {
  return <Stack screenOptions={useStackOptions()} />;
}
