import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, LayoutChangeEvent } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import amount from "@/app/(pages)/services/amount";
import type { TimeBucket } from "@/services/analytics";

interface IncomeExpenseComparisonProps {
  buckets: TimeBucket[];
  onSelectBucket?: (bucket: TimeBucket) => void;
  isUpdating?: boolean;
}

export const IncomeExpenseComparison: React.FC<IncomeExpenseComparisonProps> = ({
  buckets,
  onSelectBucket,
  isUpdating,
}) => {
  const { colors } = useTheme();
  const [selectedBucketIndex, setSelectedBucketIndex] = useState<number | null>(
    null,
  );
  const [chartWidth, setChartWidth] = useState<number>(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== chartWidth) {
      setChartWidth(w);
    }
  };

  // Maximum value calculation with headroom
  const maxVal = Math.max(
    ...buckets.map((b) => Math.max(b.income, b.expense)),
    10,
  );
  const target = maxVal * 1.35;
  const power = Math.pow(10, Math.floor(Math.log10(target)));
  const chartMax = Math.ceil(target / power) * power;

  // Interleaved bar pairs for gifted-charts: [Income_1, Expense_1, Income_2, Expense_2, ...]
  const barData: any[] = [];
  const isSparse = buckets.length <= 7;
  const barWidth = isSparse ? 14 : 7;
  const pairSpacing = isSparse ? 4 : 2;
  const groupSpacing = isSparse ? 18 : 12;
  const labelWidth = isSparse ? 44 : 36;

  buckets.forEach((bucket, i) => {
    // Show labels: for sparse, all. For dense, key intervals so it never crowds.
    const showLabel =
      buckets.length <= 10 ||
      i === 0 ||
      i === Math.floor(buckets.length / 2) ||
      i === buckets.length - 1 ||
      i % 5 === 0;

    // Income Bar (hosts label for the bar pair)
    barData.push({
      value: Math.round(bucket.income),
      label: showLabel ? bucket.label : "",
      labelWidth: labelWidth,
      labelTextStyle: {
        color: colors.textMuted,
        fontSize: 9,
        textAlign: "center" as const,
        width: labelWidth,
        marginLeft: isSparse ? -11 : -13,
      },
      spacing: pairSpacing,
      frontColor: colors.primary,
      onPress: () => {
        setSelectedBucketIndex(i);
        onSelectBucket?.(bucket);
      },
    });

    // Expense Bar
    barData.push({
      value: Math.round(bucket.expense),
      spacing: groupSpacing,
      frontColor: colors.expense,
      onPress: () => {
        setSelectedBucketIndex(i);
        onSelectBucket?.(bucket);
      },
    });
  });

  const selectedBucket =
    selectedBucketIndex !== null ? buckets[selectedBucketIndex] : null;

  const yAxisLabelWidth = 48;
  const availableWidth = chartWidth > 32 ? chartWidth - 32 : undefined;
  const plotWidth =
    availableWidth && availableWidth > yAxisLabelWidth
      ? availableWidth - yAxisLabelWidth
      : undefined;
  const rulesLength = plotWidth;

  const yAxisLabelTexts = useMemo(() => {
    const step = chartMax / 3;
    return [
      amount(0, { compact: true }),
      amount(step, { compact: true }),
      amount(step * 2, { compact: true }),
      amount(chartMax, { compact: true }),
    ];
  }, [chartMax]);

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
            Income vs Expenses
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Cash flow over time
          </Text>
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          {isUpdating ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 6 }} />
          ) : null}
          <View style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: colors.primary }]}
            />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>
              Income
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: colors.expense }]}
            />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>
              Expense
            </Text>
          </View>
        </View>
      </View>

      {/* Selected Bucket Details Banner */}
      {selectedBucket ? (
        <View
          style={[
            styles.selectedBanner,
            {
              backgroundColor: colors.background,
              borderColor: colors.surface2,
            },
          ]}
        >
          <View style={styles.selectedBannerHeader}>
            <View style={styles.selectedTitleRow}>
              <MaterialCommunityIcons
                name="calendar-text-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={[styles.selectedLabel, { color: colors.text }]}>
                {selectedBucket.label}
              </Text>
            </View>
            <Pressable
              onPress={() => setSelectedBucketIndex(null)}
              hitSlop={6}
            >
              <MaterialCommunityIcons
                name="close-circle-outline"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          </View>

          <View style={styles.selectedMetricsRow}>
            <View style={styles.selectedMetric}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Income
              </Text>
              <Text style={[styles.metricValue, { color: colors.primary }]}>
                {amount(selectedBucket.income)}
              </Text>
            </View>
            <View style={styles.selectedMetric}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Expense
              </Text>
              <Text style={[styles.metricValue, { color: colors.expense }]}>
                {amount(selectedBucket.expense)}
              </Text>
            </View>
            <View style={styles.selectedMetric}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Net
              </Text>
              <Text
                style={[
                  styles.metricValue,
                  {
                    color:
                      selectedBucket.net >= 0
                        ? colors.primary
                        : colors.expense,
                  },
                ]}
              >
                {selectedBucket.net >= 0 ? "+" : ""}
                {amount(selectedBucket.net)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Interactive Bar Chart */}
      {buckets.length === 0 || maxVal <= 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No income or expense recorded in this period.
          </Text>
        </View>
      ) : (
        <View style={styles.chartWrapper}>
          <BarChart
            data={barData}
            barWidth={barWidth}
            width={plotWidth}
            roundedTop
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
            labelWidth={labelWidth}
            xAxisLabelTextStyle={{
              color: colors.textMuted,
              fontSize: 9,
              textAlign: "center",
            }}
            xAxisTextNumberOfLines={1}
            xAxisLabelsHeight={24}
            labelsExtraHeight={32}
            formatYLabel={(val) => amount(Number(val), { compact: true })}
            noOfSections={3}
            maxValue={chartMax}
            overflowTop={20}
            minHeight={3}
            height={150}
            isAnimated={false}
            initialSpacing={12}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  chartWrapper: {
    paddingTop: 8,
    paddingBottom: 16,
    overflow: "hidden",
  },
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
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: "600",
  },
  selectedBanner: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  selectedBannerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  selectedLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  selectedMetricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  selectedMetric: {
    gap: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "500",
  },
  metricValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 12,
  },
});
