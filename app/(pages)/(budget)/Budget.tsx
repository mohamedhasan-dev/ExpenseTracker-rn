import { View, Text } from "react-native";
import React from "react";
import useTheme from "@/hooks/useTheme";

const Budget = () => {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: colors.textMuted }}>Budget Work is Still in Progress</Text>
    </View>
  );
};

export default Budget;
