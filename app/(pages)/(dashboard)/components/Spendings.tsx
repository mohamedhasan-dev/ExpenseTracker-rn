import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import React from "react";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import useTheme from "@/hooks/useTheme";
import PieChartComponent, { PieChartData } from "@/components/PieChart";
import ProgressBar from "@/components/ProgressBar";
import amount from "../../services/amount";
import {
  getCategorySpendingInsight,
  type CategoryTotal,
} from "@/services/transactions";

const MAX_SLICES = 4; // top 3 categories + "Others"

interface SpendingsProps {
  /** This month's expense totals per category, largest first */
  categories: CategoryTotal[];
  total: number;
}

const Spendings = ({ categories, total }: SpendingsProps) => {
  const { colors } = useTheme();
  const palette = [colors.accent, colors.primary, colors.secondary, colors.surface2];

  // Derive dynamic category spending insight (e.g. highest spending category)
  const insight = getCategorySpendingInsight(categories, total);

  // Keep the chart readable: show the biggest categories and fold the rest into "Others"
  const top =
    categories.length > MAX_SLICES
      ? categories.slice(0, MAX_SLICES - 1)
      : categories;
  const othersTotal = categories
    .slice(top.length)
    .reduce((sum, c) => sum + c.total, 0);

  const data: PieChartData[] = [
    ...top.map((c) => ({ label: c.name, value: c.total })),
    ...(othersTotal > 0 ? [{ label: "Others", value: othersTotal }] : []),
  ].map((item, i) => ({ ...item, color: palette[i % palette.length] }));

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push("/(pages)/(reports)/CategoryAnalytics")}
      style={[styles.container, { backgroundColor: colors.surface }]}
      accessibilityRole="button"
      accessibilityLabel="Open Category Analytics"
    >
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={[styles.title, { color: colors.text }]}>
            Spend by Category
          </Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={18}
            color={colors.textMuted}
          />
        </View>
        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>
          Details
        </Text>
      </View>

      {total <= 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          No expenses this month yet
        </Text>
      ) : (
        <View style={{ gap: 16 }}>
          {/* Subtle spending insight highlighting highest-spending category */}
          {insight.insightText && (
            <View
              style={[
                styles.insightContainer,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.surface2,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="lightbulb-outline"
                size={16}
                color={colors.primary}
              />
              <Text
                style={[styles.insightText, { color: colors.textMuted }]}
                numberOfLines={2}
              >
                {insight.insightText}
              </Text>
            </View>
          )}

          <View style={styles.body}>
            <PieChartComponent
              data={data}
              total={total}
              centerValue={amount(total, { compact: true })}
              radius={66}
              thickness={11}
            />
            <View style={styles.legend}>
              {data.map((item) => {
                const rawPct =
                  total > 0 ? (item.value / total) * 100 : 0;
                const categoryPctStr =
                  rawPct > 0 && rawPct < 1 ? "<1%" : `${Math.round(rawPct)}%`;
                return (
                  <View key={item.label} style={{ gap: 6 }}>
                    <View style={styles.legend_row}>
                      <Text
                        style={{ color: colors.textMuted, fontSize: 13, flexShrink: 1 }}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      <View style={styles.legendValues}>
                        <Text
                          style={{
                            color: colors.text,
                            fontSize: 13,
                            fontWeight: "700",
                          }}
                        >
                          {amount(item.value, { decimals: 0 })}
                        </Text>
                        <Text
                          style={{
                            color: colors.textMuted,
                            fontSize: 11,
                            fontWeight: "500",
                          }}
                        >
                          ({categoryPctStr})
                        </Text>
                      </View>
                    </View>
                    <ProgressBar
                      size={1}
                      height={4}
                      width={"100%"}
                      progress={rawPct > 0 && rawPct < 1 ? 1 : Math.round(rawPct)}
                      trackColor={colors.background}
                      fillColor={item.color}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    borderRadius: 20,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
  },
  insightContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  insightText: {
    fontSize: 12,
    fontWeight: "500",
    flex: 1,
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  legend: {
    flex: 1,
    gap: 12,
  },
  legend_row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  legendValues: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 24,
  },
});

export default Spendings;
