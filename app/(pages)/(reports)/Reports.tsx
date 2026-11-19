import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { router } from "expo-router";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useQueryClient } from "@tanstack/react-query";
import useTheme from "@/hooks/useTheme";
import ProgressBar from "@/components/ProgressBar";
import PieChartComponent, { PieChartData } from "@/components/PieChart";
import ErrorBanner from "@/components/ErrorBanner";
import amount from "../services/amount";
import {
  useTransactions,
  errorMessage,
  staleDataMessage,
} from "@/services/queries";
import { monthRange } from "@/services/date";
import {
  summarize,
  calculateFinancialPosition,
  getCategorySpendingInsight,
  type FinancialStatus,
} from "@/services/transactions";

const getStatusBadgeConfig = (status: FinancialStatus, colors: any) => {
  switch (status) {
    case "healthy":
      return {
        label: "Healthy",
        bg: colors.incomeSoft,
        text: colors.primary,
        icon: "check-circle-outline" as const,
      };
    case "fully_spent":
      return {
        label: "Fully spent",
        bg: colors.surface2,
        text: colors.warning,
        icon: "alert-outline" as const,
      };
    case "overspending":
      return {
        label: "Overspending",
        bg: colors.expenseSoft,
        text: colors.expense,
        icon: "alert-circle-outline" as const,
      };
    case "no_income":
      return {
        label: "No income",
        bg: colors.surface2,
        text: colors.textMuted,
        icon: "wallet-outline" as const,
      };
    case "no_activity":
    default:
      return {
        label: "No activity",
        bg: colors.surface2,
        text: colors.textMuted,
        icon: "circle-outline" as const,
      };
  }
};

const Reports = () => {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const monthName = now.toLocaleString("en-IN", { month: "long" });
  const year = now.getFullYear();

  // Fetch transactions for the current month
  const transactionsQuery = useTransactions(monthRange(now));
  const transactions = transactionsQuery.data ?? [];
  const { income, expense, expenseByCategory } = summarize(transactions);

  // Exact same financial position calculation as Home
  const pos = calculateFinancialPosition(income, expense);
  const badge = getStatusBadgeConfig(pos.status, colors);
  const categoryInsight = getCategorySpendingInsight(expenseByCategory, pos.expense);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setRefreshing(false);
    }
  };

  const palette = [colors.accent, colors.primary, colors.secondary, colors.surface2];
  const topSlices = expenseByCategory.slice(0, 3);
  const othersTotal = expenseByCategory
    .slice(3)
    .reduce((sum, c) => sum + c.total, 0);

  const pieData: PieChartData[] = [
    ...topSlices.map((c) => ({ label: c.name, value: c.total })),
    ...(othersTotal > 0 ? [{ label: "Others", value: othersTotal }] : []),
  ].map((item, i) => ({ ...item, color: palette[i % palette.length] }));

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.surface}
        />
      }
    >
      <Text style={[styles.periodHeading, { color: colors.textMuted }]}>
        {monthName.toUpperCase()} {year}
      </Text>
      <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>

      {transactionsQuery.isError && (
        <ErrorBanner
          message={
            transactions.length > 0
              ? staleDataMessage(transactionsQuery.error)
              : errorMessage(transactionsQuery.error, "Couldn't load analytics data.")
          }
          onRetry={onRefresh}
          retrying={refreshing}
        />
      )}

      {/* ── Financial Status & Cash Flow Card ── */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Financial Position
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <MaterialCommunityIcons
              name={badge.icon}
              size={13}
              color={badge.text}
            />
            <Text style={[styles.statusBadgeText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>
        </View>

        {/* Prominent Overspending Warning */}
        {pos.status === "overspending" && (
          <View
            style={[
              styles.overspendingCallout,
              {
                backgroundColor: colors.expenseSoft,
                borderColor: colors.expense,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color={colors.expense}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.overspendingTitle, { color: colors.expense }]}>
                Expenses exceed income by {amount(pos.excessSpending)}
              </Text>
              <Text
                style={[styles.overspendingSubtitle, { color: colors.textMuted }]}
              >
                {pos.spendingPctRounded}% of recorded income spent
              </Text>
            </View>
          </View>
        )}

        {/* No Income Warning */}
        {pos.status === "no_income" && (
          <View
            style={[
              styles.overspendingCallout,
              {
                backgroundColor: colors.surface2,
                borderColor: "transparent",
              },
            ]}
          >
            <MaterialCommunityIcons
              name="wallet-outline"
              size={18}
              color={colors.textMuted}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.overspendingTitle, { color: colors.text }]}>
                No income recorded
              </Text>
              <Text
                style={[styles.overspendingSubtitle, { color: colors.textMuted }]}
              >
                Total expenses of {amount(pos.expense)} incurred without recorded income
              </Text>
            </View>
          </View>
        )}

        {/* Progress Indicator */}
        <View style={{ gap: 8 }}>
          <ProgressBar
            size={1}
            width={"100%"}
            height={8}
            progress={pos.progress}
            trackColor={colors.background}
            fillColor={
              pos.status === "overspending"
                ? colors.expense
                : pos.status === "fully_spent"
                  ? colors.warning
                  : pos.status === "healthy"
                    ? colors.primary
                    : colors.surface2
            }
          />
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {pos.status === "no_income"
                ? "No income recorded"
                : pos.status === "no_activity"
                  ? "No activity recorded"
                  : `${pos.spendingPctRounded}% of income spent`}
            </Text>
            <Text
              style={[
                styles.metricValue,
                {
                  color:
                    pos.netCashFlow < 0
                      ? colors.expense
                      : pos.netCashFlow > 0
                        ? colors.primary
                        : colors.textMuted,
                },
              ]}
            >
              {pos.netCashFlow > 0 ? "+" : ""}
              {amount(pos.netCashFlow)} net
            </Text>
          </View>
        </View>

        {/* 4 Financial Metrics Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>
              Income
            </Text>
            <Text style={[styles.statBoxValue, { color: colors.primary }]}>
              {amount(pos.income, { compact: true })}
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>
              Expenses
            </Text>
            <Text
              style={[
                styles.statBoxValue,
                {
                  color:
                    pos.status === "overspending"
                      ? colors.expense
                      : colors.text,
                },
              ]}
            >
              {amount(pos.expense, { compact: true })}
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>
              Net Flow
            </Text>
            <Text
              style={[
                styles.statBoxValue,
                {
                  color:
                    pos.netCashFlow < 0
                      ? colors.expense
                      : pos.netCashFlow > 0
                        ? colors.primary
                        : colors.textMuted,
                },
              ]}
            >
              {pos.netCashFlow > 0 ? "+" : ""}
              {amount(pos.netCashFlow, { compact: true })}
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.statBoxLabel, { color: colors.textMuted }]}>
              {pos.excessSpending > 0 ? "Excess" : "Remaining"}
            </Text>
            <Text
              style={[
                styles.statBoxValue,
                {
                  color:
                    pos.excessSpending > 0
                      ? colors.expense
                      : colors.textMuted,
                },
              ]}
            >
              {pos.excessSpending > 0
                ? amount(pos.excessSpending, { compact: true })
                : amount(pos.remainingIncome, { compact: true })}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Category Spending Insights Card ── */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.push("/(pages)/(reports)/CategoryAnalytics")}
          style={styles.cardHeader}
          accessibilityRole="button"
          accessibilityLabel="Open Category Analytics"
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Category Breakdown
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={colors.textMuted}
            />
          </View>
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>
            Explore
          </Text>
        </TouchableOpacity>

        {categoryInsight.insightText && (
          <View
            style={[
              styles.insightCallout,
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
            <Text style={[styles.insightText, { color: colors.textMuted }]}>
              {categoryInsight.insightText}
            </Text>
          </View>
        )}

        {pos.expense <= 0 ? (
          <Text style={[styles.emptyNotice, { color: colors.textMuted }]}>
            No expenses recorded this month
          </Text>
        ) : (
          <View style={styles.categoryChartContainer}>
            <PieChartComponent
              data={pieData}
              total={pos.expense}
              centerValue={amount(pos.expense, { compact: true })}
              radius={60}
              thickness={10}
            />
            <View style={styles.legendContainer}>
              {pieData.map((item) => {
                const rawPct =
                  pos.expense > 0
                    ? (item.value / pos.expense) * 100
                    : 0;
                const pctStr =
                  rawPct > 0 && rawPct < 1 ? "<1%" : `${Math.round(rawPct)}%`;
                return (
                  <View key={item.label} style={{ gap: 4 }}>
                    <View style={styles.legendRow}>
                      <Text
                        style={{ color: colors.textMuted, fontSize: 12, flexShrink: 1 }}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>
                        {amount(item.value, { compact: true })} ({pctStr})
                      </Text>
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
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingBottom: 32,
    gap: 16,
  },
  periodHeading: {
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 0.5,
    marginTop: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  card: {
    padding: 18,
    borderRadius: 20,
    gap: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  overspendingCallout: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  overspendingTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  overspendingSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 12,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 8,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    alignItems: "center",
    gap: 4,
  },
  statBoxLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
  statBoxValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  insightCallout: {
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
  categoryChartContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  legendContainer: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emptyNotice: {
    textAlign: "center",
    paddingVertical: 18,
    fontSize: 13,
  },
});

export default Reports;
