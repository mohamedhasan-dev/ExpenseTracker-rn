import React from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import type { AnalyticsInsight } from "../services/analytics";

interface SpendingInsightsProps {
  insights: AnalyticsInsight[];
}

export const SpendingInsights: React.FC<SpendingInsightsProps> = ({
  insights,
}) => {
  const { colors } = useTheme();

  if (insights.length === 0) return null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.surface2 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name="lightbulb-on-outline"
            size={18}
            color={colors.primary}
          />
          <Text style={[styles.title, { color: colors.text }]}>
            Spending Insights
          </Text>
        </View>
        <Text style={[styles.badgeText, { color: colors.textMuted }]}>
          Dynamic Analysis
        </Text>
      </View>

      <View style={styles.insightsList}>
        {insights.map((item) => {
          let toneBg = colors.background;
          let toneIconColor = colors.primary;

          if (item.tone === "positive") {
            toneBg = colors.incomeSoft;
            toneIconColor = colors.primary;
          } else if (item.tone === "negative") {
            toneBg = colors.expenseSoft;
            toneIconColor = colors.expense;
          } else if (item.tone === "warning") {
            toneBg = colors.surface2;
            toneIconColor = colors.warning;
          }

          return (
            <View
              key={item.id}
              style={[
                styles.insightItem,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.surface2,
                },
              ]}
            >
              <View
                style={[
                  styles.iconTile,
                  { backgroundColor: toneBg },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={18}
                  color={toneIconColor}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text
                  style={[styles.itemDesc, { color: colors.textMuted }]}
                >
                  {item.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "500",
  },
  insightsList: {
    gap: 10,
  },
  insightItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  itemDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
});
