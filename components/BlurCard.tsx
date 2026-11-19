import { StyleSheet, View, ViewStyle } from "react-native";
//import { BlurView } from "expo-blur";
import React from "react";
import useTheme from "@/hooks/useTheme";

interface BlurCardProps {
  children: React.ReactNode;
  style: ViewStyle;
}

const BlurCard = (props: BlurCardProps) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        props.style,
        {
          backgroundColor: colors.surface2
         },
      ]}
    >
      <View
        style={[StyleSheet.absoluteFill]}
      />
      <View style={{ alignItems: "center" }}>{props.children}</View>
    </View>
  );
};

export default BlurCard;
