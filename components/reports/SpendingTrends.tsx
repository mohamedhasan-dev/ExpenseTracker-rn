import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, LayoutChangeEvent } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import amount from "@/app/(pages)/services/amount";
import type { TimeBucket } from "@/services/analytics";

interface SpendingTrendsProps {
  buckets: TimeBucket[];
  dailyAverage: number;
  totalExpense: number;
  previousTotalExpense: number;
  expenseChangePct: number | null;
  periodLabel: string;
  isUpdating?: boolean;
}

export const SpendingTrends: React.FC<SpendingTrendsProps> = ({
  buckets,
  dailyAverage,
  totalExpense,
  expenseChangePct,
  periodLabel,
}) => {
  const { colors } = useTheme();
  const [chartWidth, setChartWidth] = useState<number>(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== chartWidth) {
      setChartWidth(w);
    }
  };

  let peakBucket: TimeBucket | undefined = undefined;
  let peakAmount = 0;
  for (const b of buckets) {
    if (b.expense > peakAmount) {
      peakAmount = b.expense;
      peakBucket = b;
    }
  }

  // Calculate headroom for peak
  const rawMax = Math.max(peakAmount, 10);
  const target = rawMax * 1.35;
  const power = Math.pow(10, Math.floor(Math.log10(target)));
  const lineMax = Math.ceil(target / power) * power;

  // Format line data
  const lineData = buckets.map((b, idx) => {
    // Show labels on key intervals so x-axis stays readable
    const showLabel =
      buckets.length <= 7
        ? true
        : idx === 0 ||
          idx === Math.floor(buckets.length / 2) ||
          idx === buckets.length - 1;

    return {
      value: Math.round(b.expense),
      label: showLabel ? b.label : "",
      hideDataPoint: b.expense === 0,
      dataPointColor: colors.expense,
      dataPointRadius: b.expense > 0 ? 3 : 0,
    };
  });

  const yAxisLabelWidth = 48;
  const rightPadding = 18;
  const availableWidth = chartWidth > 32 ? chartWidth - 32 : undefined;
  const plotWidth =
    availableWidth && availableWidth > yAxisLabelWidth + rightPadding
      ? availableWidth - yAxisLabelWidth - rightPadding
      : undefined;
  const rulesLength =
    availableWidth && availableWidth > yAxisLabelWidth
      ? availableWidth - yAxisLabelWidth
      : undefined;

  const yAxisLabelTexts = useMemo(() => {
    const step = lineMax / 3;
    return [
      amount(0, { compact: true }),
      amount(step, { compact: true }),
      amount(step * 2, { compact: true }),
      amount(lineMax, { compact: true }),
    ];
  }, [lineMax]);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.surface2 },
      ]}
      onLayout={onLayout}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            Spending Trends
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Expense momentum across {periodLabel.toLowerCase()}
          </Text>
        </View>

        {/* Change pill vs previous period */}
        {expenseChangePct !== null ? (
          <View
            style={[
              styles.trendBadge,
              {
                backgroundColor:
                  expenseChangePct <= 0
                    ? colors.incomeSoft
                    : colors.expenseSoft,
              },
            ]}
          >
            <MaterialCommunityIcons
              name={expenseChangePct <= 0 ? "arrow-down" : "arrow-up"}
              size={12}
              color={expenseChangePct <= 0 ? colors.primary : colors.expense}
            />
            <Text
              style={[
                styles.trendBadgeText,
                {
                  color:
                    expenseChangePct <= 0 ? colors.primary : colors.expense,
                },
              ]}
            >
              {Math.abs(expenseChangePct) > 999 ? '>999%' : `${Math.abs(expenseChangePct)}%`} vs prior
            </Text>
          </View>
        ) : null}
      </View>

      {/* KPI Highlights: Peak Period & Daily Average */}
      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiBox,
            { backgroundColor: colors.background, borderColor: colors.surface2 },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
            Peak Spending
          </Text>
          <Text style={[styles.kpiValue, { color: colors.expense }]}>
            {peakBucket ? amount(peakBucket.expense, { compact: true }) : "—"}
          </Text>
          <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
            {peakBucket ? peakBucket.label : "None"}
          </Text>
        </View>

        <View
          style={[
            styles.kpiBox,
            { backgroundColor: colors.background, borderColor: colors.surface2 },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
            Daily Average
          </Text>
          <Text style={[styles.kpiValue, { color: colors.text }]}>
            {amount(dailyAverage, { compact: true })}
          </Text>
          <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
            Rate per day
          </Text>
        </View>
      </View>

      {/* Line Chart */}
      {totalExpense <= 0 || buckets.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No expenses recorded to map trends.
          </Text>
        </View>
      ) : (
        <View style={styles.chartWrapper}>
          <LineChart
            data={lineData}
            areaChart
            curved={false}
            color={colors.expense}
            thickness={2.5}
            startFillColor={colors.expense}
            endFillColor={colors.expense}
            startOpacity={0.25}
            endOpacity={0.02}
            hideRules={false}
            rulesColor={colors.surface2}
            rulesType="solid"
            rulesLength={rulesLength}
            xAxisColor="transparent"
            yAxisColor="transparent"
            yAxisTextStyle={{ color: colors.textMuted, fontSize: 9 }}
            yAxisLabelWidth={yAxisLabelWidth}
            yAxisLabelTexts={yAxisLabelTexts}
            yAxisLabelPrefix=""
            yAxisLabelSuffix=""
            isAnimated={false}
            xAxisLabelTextStyle={{
              color: colors.textMuted,
              fontSize: 9,
            }}
            xAxisTextNumberOfLines={1}
            xAxisLabelsHeight={24}
            labelsExtraHeight={20}
            formatYLabel={(val) => amount(Number(val), { compact: true })}
            noOfSections={3}
            maxValue={lineMax}
            overflowTop={20}
            height={135}
            adjustToWidth
            width={plotWidth}
            parentWidth={availableWidth}
            initialSpacing={8}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  trendBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  kpiBox: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: "500",
  },
  kpiValue: {
    fontSize: 14,
    fontWeight: "800",
  },
  kpiSub: {
    fontSize: 10,
  },
  chartWrapper: {
    paddingTop: 8,
    paddingBottom: 8,
    overflow: "hidden",
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 12,
  },
});
