import React from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import Badge from "@/components/Badge";
import amount from "@/app/(pages)/services/amount";
import type { FinancialAnalyticsSummary } from "@/services/analytics";

interface FinancialSummaryCardsProps {
  summary: FinancialAnalyticsSummary;
  periodLabel: string;
}

export const FinancialSummaryCards: React.FC<FinancialSummaryCardsProps> = ({
  summary,
  periodLabel,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* 2-Column Row for Income & Expense */}
      <View style={styles.twoColumnRow}>
        {/* Total Income */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconDot,
                  { backgroundColor: colors.incomeSoft },
                ]}
              >
                <MaterialCommunityIcons
                  name="arrow-bottom-left"
                  size={16}
                  color={colors.primary}
                />
              </View>
              <Text style={[styles.cardTitle, { color: colors.textMuted }]}>
                Income
              </Text>
            </View>
            <Badge
              change={summary.incomeChangePct}
              higherIsBetter={true}
              periodLabel={periodLabel}
            />
          </View>

          <Text style={[styles.amountValue, { color: colors.primary }]}>
            {amount(summary.income)}
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textMuted }]}>
            Recorded earnings
          </Text>
        </View>

        {/* Total Expenses */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconDot,
                  { backgroundColor: colors.expenseSoft },
                ]}
              >
                <MaterialCommunityIcons
                  name="arrow-top-right"
                  size={16}
                  color={colors.expense}
                />
              </View>
              <Text style={[styles.cardTitle, { color: colors.textMuted }]}>
                Expenses
              </Text>
            </View>
            <Badge
              change={summary.expenseChangePct}
              higherIsBetter={false}
              periodLabel={periodLabel}
            />
          </View>

          <Text style={[styles.amountValue, { color: colors.expense }]}>
            {amount(summary.expense)}
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textMuted }]}>
            Total spent
          </Text>
        </View>
      </View>

      {/* Full-Width Net Savings / Deficit Card */}
      <View
        style={[
          styles.netCard,
          {
            backgroundColor: colors.surface,
            borderColor: summary.isDeficit ? colors.expense : colors.surface2,
          },
        ]}
      >
        <View style={styles.netCardHeader}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name={
                summary.isDeficit
                  ? "alert-circle-outline"
                  : "shield-check-outline"
              }
              size={20}
              color={summary.isDeficit ? colors.expense : colors.primary}
            />
            <Text style={[styles.netTitle, { color: colors.text }]}>
              {summary.isDeficit ? "Net Deficit (Overspending)" : "Net Savings"}
            </Text>
          </View>

          {/* Savings rate tag or deficit status */}
          <View
            style={[
              styles.savingsRateTag,
              {
                backgroundColor: summary.isDeficit
                  ? colors.expenseSoft
                  : colors.incomeSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.savingsRateText,
                { color: summary.isDeficit ? colors.expense : colors.primary },
              ]}
            >
              {summary.isDeficit
                ? "Deficit"
                : summary.income > 0
                ? `${summary.savingsRate}% Saved`
                : "No Income"}
            </Text>
          </View>
        </View>

        <View style={styles.netAmountRow}>
          <Text
            style={[
              styles.netAmountText,
              {
                color:
                  summary.netSavings > 0
                    ? colors.primary
                    : summary.netSavings < 0
                    ? colors.expense
                    : colors.textMuted,
              },
            ]}
          >
            {summary.netSavings > 0 ? "+" : ""}
            {amount(summary.netSavings)}
          </Text>
          <Text style={[styles.netSubtitle, { color: colors.textMuted }]}>
            {summary.isDeficit
              ? `Expenses exceed income by ${amount(summary.expense - summary.income)}`
              : summary.income > 0
              ? `${amount(summary.netSavings)} preserved from recorded earnings`
              : "Track both income and expenses to view savings"}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  twoColumnRow: {
    flexDirection: "row",
    gap: 12,
  },
  card: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
  },
  amountValue: {
    fontSize: 18,
    fontWeight: "800",
  },
  cardSubtitle: {
    fontSize: 11,
  },
  netCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  netCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  netTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  savingsRateTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  savingsRateText: {
    fontSize: 11,
    fontWeight: "700",
  },
  netAmountRow: {
    gap: 2,
  },
  netAmountText: {
    fontSize: 22,
    fontWeight: "800",
  },
  netSubtitle: {
    fontSize: 12,
  },
});
