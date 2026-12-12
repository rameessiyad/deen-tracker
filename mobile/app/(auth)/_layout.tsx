import { Stack } from "expo-router";
import { useStackOptions } from "@/hooks/useStackOptions";

export default function AuthLayout() {
  return <Stack screenOptions={useStackOptions()} />;
}
