import { View, Text, StyleSheet } from "react-native";
import React from "react";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import BlurCard from "@/components/BlurCard";
import Badge from "@/components/Badge";
import amount, { splitAmount } from "../../services/amount";
import ProgressBar from "@/components/ProgressBar";
import {
  calculateFinancialPosition,
  type FinancialStatus,
} from "@/services/transactions";

type StatCardProps = {
  label: string;
  value: number;
  /** % vs last month; null hides the badge (nothing to compare with) */
  change: number | null;
  /** true for income (going up is good), false for expenses */
  upIsGood: boolean;
  /** What the % is compared with, for screen readers */
  periodLabel?: string;
  textColor: string;
};

const StatCard = ({
  label,
  value,
  change,
  upIsGood,
  periodLabel,
  textColor,
}: StatCardProps) => {
  const { colors } = useTheme();
  const { whole, fraction } = splitAmount(value);
  return (
    <BlurCard style={styles.card}>
      <View style={styles.card_header}>
        <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>
        <Badge
          change={change}
          higherIsBetter={upIsGood}
          periodLabel={periodLabel}
        />
      </View>
      <View style={styles.amount_row}>
        <Text
          style={[styles.amount, { color: textColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {whole}
        </Text>
        <Text style={[styles.fraction, { color: colors.textMuted }]}>
          {fraction}
        </Text>
      </View>
    </BlurCard>
  );
};

interface IncomeExpenseProps {
  income: number;
  expense: number;
  incomeChange: number | null;
  expenseChange: number | null;
  /** e.g. "the same period last month" (month-to-date) or "last month" */
  periodLabel?: string;
}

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

const IncomeExpense = ({
  income,
  expense,
  incomeChange,
  expenseChange,
  periodLabel,
}: IncomeExpenseProps) => {
  const { colors } = useTheme();

  // Dynamic financial position & overspending calculations
  const pos = calculateFinancialPosition(income, expense);
  const badge = getStatusBadgeConfig(pos.status, colors);

  // Dynamic progress fill color based on financial status
  const progressColor =
    pos.status === "overspending"
      ? colors.expense
      : pos.status === "fully_spent"
        ? colors.warning
        : pos.status === "healthy"
          ? colors.primary
          : colors.surface2;

  // Primary status summary message for the footer
  let summaryText: string;
  if (pos.status === "healthy") {
    summaryText = `${pos.spendingPctRounded}% of income spent`;
  } else if (pos.status === "fully_spent") {
    summaryText = "100% of income spent";
  } else if (pos.status === "overspending") {
    summaryText = `${pos.spendingPctRounded}% spent (${amount(pos.excessSpending)} over)`;
  } else if (pos.status === "no_income") {
    summaryText = "No income recorded";
  } else {
    summaryText = "No transactions recorded";
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* Header with Title and Dynamic Status Badge */}
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.title, { color: colors.text }]}>
            Income & Expenses
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            this month
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: badge.bg },
          ]}
        >
          <MaterialCommunityIcons
            name={badge.icon}
            size={13}
            color={badge.text}
          />
          <Text style={[styles.statusPillText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>
      </View>

      {/* Two Stat Cards */}
      <View style={styles.cards_container}>
        <StatCard
          label="Expenses"
          value={pos.expense}
          change={expenseChange}
          upIsGood={false}
          periodLabel={periodLabel}
          textColor={pos.status === "overspending" ? colors.expense : colors.text}
        />
        <StatCard
          label="Income"
          value={pos.income}
          change={incomeChange}
          upIsGood
          periodLabel={periodLabel}
          textColor={colors.text}
        />
      </View>

      {/* Prominent Overspending Banner when expenses exceed income */}
      {pos.status === "overspending" && (
        <View
          style={[
            styles.alertBanner,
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
          <View style={styles.alertContent}>
            <Text style={[styles.alertTitle, { color: colors.expense }]}>
              Over budget by {amount(pos.excessSpending)}
            </Text>
            <Text style={[styles.alertSubtitle, { color: colors.textMuted }]}>
              {pos.spendingPctRounded}% spent • Net cash flow: -{amount(Math.abs(pos.netCashFlow))}
            </Text>
          </View>
        </View>
      )}

      {/* Informative Notice for No Income State */}
      {pos.status === "no_income" && (
        <View
          style={[
            styles.alertBanner,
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
          <View style={styles.alertContent}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              No income recorded this period
            </Text>
            <Text style={[styles.alertSubtitle, { color: colors.textMuted }]}>
              Total expenses: {amount(pos.expense)} • Net cash flow: -{amount(pos.expense)}
            </Text>
          </View>
        </View>
      )}

      {/* Progress Indicator and Status Footer */}
      <View style={{ gap: 10 }}>
        <ProgressBar
          size={1}
          width={"100%"}
          height={8}
          progress={pos.progress}
          trackColor={colors.background}
          fillColor={progressColor}
        />

        <View style={styles.footer}>
          <Text
            style={[
              styles.footer_text,
              {
                color:
                  pos.status === "overspending"
                    ? colors.expense
                    : colors.textMuted,
                fontWeight: pos.status === "overspending" ? "600" : "400",
              },
            ]}
          >
            {summaryText}
          </Text>

          <Text
            style={[
              styles.footer_text,
              {
                color:
                  pos.netCashFlow < 0
                    ? colors.expense
                    : pos.netCashFlow > 0
                      ? colors.primary
                      : colors.textMuted,
                fontWeight: "600",
              },
            ]}
          >
            {pos.status === "overspending"
              ? `-${amount(Math.abs(pos.netCashFlow))} net`
              : pos.status === "no_income"
                ? `-${amount(pos.expense)} net`
                : pos.status === "fully_spent"
                  ? "All spent"
                  : pos.status === "healthy"
                    ? `${amount(pos.remainingIncome)} left`
                    : "₹0 net"}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    borderRadius: 20,
    width: "100%",
    gap: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitleGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  cards_container: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  card: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    minWidth: 0,
  },
  card_header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 10,
  },
  amount_row: {
    flexDirection: "row",
    alignItems: "baseline",
    width: "100%",
  },
  amount: {
    fontSize: 24,
    fontWeight: "700",
    flexShrink: 1,
  },
  fraction: {
    fontSize: 15,
    fontWeight: "500",
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  alertSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footer_text: {
    fontSize: 12,
  },
});

export default IncomeExpense;
