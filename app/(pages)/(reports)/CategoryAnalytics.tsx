import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  RefreshControl,
  Platform,
  UIManager,
  LayoutAnimation,
  LayoutChangeEvent,
} from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { BarChart, LineChart } from "react-native-gifted-charts";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import useTheme from "@/hooks/useTheme";
import BackButton from "@/components/BackButton";
import PieChartComponent, { PieChartData } from "@/components/PieChart";
import ProgressBar from "@/components/ProgressBar";
import ErrorBanner from "@/components/ErrorBanner";
import amount from "../services/amount";
import {
  useTransactions,
  errorMessage,
  staleDataMessage,
  type Transaction,
} from "@/services/queries";
import { monthRange, isSameMonth, formatShortDate } from "@/services/date";
import {
  summarize,
  isIncome,
  toNumber,
  getCategorySpendingInsight,
} from "@/services/transactions";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type ChartType = "donut" | "bar" | "trend";
type SortOption = "amount" | "count" | "name";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const isIconName = (name: string | undefined): name is IconName =>
  !!name && name in MaterialCommunityIcons.glyphMap;

/** Format contribution percentage: show "<1%" when positive but under 1% */
const formatContributionPct = (value: number, total: number) => {
  if (total <= 0 || value <= 0) return "0%";
  const pct = (value / total) * 100;
  if (pct > 0 && pct < 1) return "<1%";
  return `${Math.round(pct)}%`;
};

const getCategoryPalette = (colors: any) => [
  colors.accent,
  colors.primary,
  colors.secondary,
  "#E07A5F",
  "#81B29A",
  "#F2CC8F",
  "#9D4EDD",
  "#457B9D",
  "#E63946",
  "#2A9D8F",
];

const CategoryAnalytics = () => {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // Period state: default to current month
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  // UI state
  const [chartType, setChartType] = useState<ChartType>("donut");
  const [sortBy, setSortBy] = useState<SortOption>("amount");
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);
  const [heroWidth, setHeroWidth] = useState<number>(0);

  const onHeroLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== heroWidth) {
      setHeroWidth(w);
    }
  };

  const yAxisLabelWidth = 48;
  const heroAvailableWidth = heroWidth > 36 ? heroWidth - 36 : undefined;
  const trendRightPadding = 18;
  const trendPlotWidth =
    heroAvailableWidth && heroAvailableWidth > yAxisLabelWidth + trendRightPadding
      ? heroAvailableWidth - yAxisLabelWidth - trendRightPadding
      : undefined;
  const rulesLength =
    heroAvailableWidth && heroAvailableWidth > yAxisLabelWidth
      ? heroAvailableWidth - yAxisLabelWidth
      : undefined;

  const palette = useMemo(() => getCategoryPalette(colors), [colors]);

  // Fetch transactions for the selected month
  const transactionsQuery = useTransactions(monthRange(selectedDate));
  const rawTransactions = transactionsQuery.data;
  const transactions = useMemo(
    () => rawTransactions ?? [],
    [rawTransactions],
  );

  // Filter only expenses
  const expenseTransactions = useMemo(
    () => transactions.filter((t) => !isIncome(t)),
    [transactions],
  );

  const { expense: totalExpense, expenseByCategory } = useMemo(
    () => summarize(transactions),
    [transactions],
  );

  // Category spending insight
  const insight = useMemo(
    () => getCategorySpendingInsight(expenseByCategory, totalExpense),
    [expenseByCategory, totalExpense],
  );

  // Group transactions by category ID for quick inline access
  const txByCategoryId = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of expenseTransactions) {
      const catId = t.category?.id ?? "uncategorised";
      const list = map.get(catId) ?? [];
      list.push(t);
      map.set(catId, list);
    }
    return map;
  }, [expenseTransactions]);

  // Navigation handlers for month selector
  const now = new Date();
  const isCurrentMonth = isSameMonth(selectedDate, now);
  const isFutureMonth =
    selectedDate.getFullYear() > now.getFullYear() ||
    (selectedDate.getFullYear() === now.getFullYear() &&
      selectedDate.getMonth() > now.getMonth());

  const handlePrevMonth = () => {
    setSelectedDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
    setExpandedCategoryId(null);
  };

  const handleNextMonth = () => {
    if (isCurrentMonth || isFutureMonth) return;
    setSelectedDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
    setExpandedCategoryId(null);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setRefreshing(false);
    }
  };

  const toggleCategoryExpand = (catId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedCategoryId((prev) => (prev === catId ? null : catId));
  };

  // Sort categories according to active sort option
  const sortedCategories = useMemo(() => {
    const list = [...expenseByCategory];
    if (sortBy === "amount") {
      return list.sort((a, b) => b.total - a.total);
    }
    if (sortBy === "count") {
      return list.sort((a, b) => {
        const countA = txByCategoryId.get(a.id)?.length ?? 0;
        const countB = txByCategoryId.get(b.id)?.length ?? 0;
        return countB - countA;
      });
    }
    if (sortBy === "name") {
      return list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [expenseByCategory, sortBy, txByCategoryId]);

  // Number of days in month & daily stats for Trend chart
  const daysInMonth = new Date(
    selectedDate.getFullYear(),
    selectedDate.getMonth() + 1,
    0,
  ).getDate();

  const daysConsidered = isCurrentMonth
    ? Math.max(1, now.getDate())
    : daysInMonth;

  const dailyAvg = totalExpense > 0 ? totalExpense / daysConsidered : 0;

  // Daily spending aggregation for Trend Line Chart
  const { lineData, lineMaxValue, peakDay, peakAmount } = useMemo(() => {
    const dailySums: number[] = new Array(daysInMonth).fill(0);
    for (const t of expenseTransactions) {
      const d = new Date(t.date);
      const day = d.getDate();
      if (day >= 1 && day <= daysInMonth) {
        dailySums[day - 1] += toNumber(t.amount);
      }
    }

    let pDay = 1;
    let pAmount = 0;
    dailySums.forEach((val, idx) => {
      if (val > pAmount) {
        pAmount = val;
        pDay = idx + 1;
      }
    });

    // Provide headroom for line chart peak
    const lineMax = Math.max(pAmount, 10);
    const lineTarget = lineMax * 1.35;
    const linePower = Math.pow(10, Math.floor(Math.log10(lineTarget)));
    const calculatedLineMax = Math.ceil(lineTarget / linePower) * linePower;

    const data = dailySums.map((val, idx) => {
      const dayNum = idx + 1;
      const isKeyDay =
        dayNum === 1 ||
        dayNum === 7 ||
        dayNum === 14 ||
        dayNum === 21 ||
        dayNum === 28 ||
        dayNum === daysInMonth;
      return {
        value: Math.round(val),
        label: isKeyDay ? String(dayNum) : "",
        hideDataPoint: val === 0,
        dataPointColor: colors.accent,
        dataPointRadius: val > 0 ? 3.5 : 0,
      };
    });

    return {
      lineData: data,
      lineMaxValue: calculatedLineMax,
      peakDay: pDay,
      peakAmount: pAmount,
    };
  }, [daysInMonth, expenseTransactions, colors.accent]);

  // Top categories for Bar Chart with headroom to prevent overflow
  const { barData, barMaxValue } = useMemo(() => {
    const top = expenseByCategory.slice(0, 5);
    const rawMax = Math.max(...top.map((c) => c.total), 10);
    // Provide ~35% headroom above highest bar so top labels don't get clipped
    const target = rawMax * 1.35;
    const power = Math.pow(10, Math.floor(Math.log10(target)));
    const calculatedMax = Math.ceil(target / power) * power;

    const data = top.map((cat, i) => {
      const label = cat.name.length > 7 ? `${cat.name.slice(0, 6)}…` : cat.name;
      return {
        value: Math.round(cat.total),
        label,
        frontColor: palette[i % palette.length],
        topLabelComponent: () => (
          <Text
            style={{
              color: colors.textMuted,
              fontSize: 9,
              fontWeight: "600",
              marginBottom: 4,
            }}
          >
            {amount(cat.total, { compact: true })}
          </Text>
        ),
      };
    });

    return {
      barData: data,
      barMaxValue: calculatedMax,
    };
  }, [expenseByCategory, palette, colors.textMuted]);

  const barYAxisLabelTexts = useMemo(() => {
    const step = barMaxValue / 3;
    return [
      amount(0, { compact: true }),
      amount(step, { compact: true }),
      amount(step * 2, { compact: true }),
      amount(barMaxValue, { compact: true }),
    ];
  }, [barMaxValue]);

  const lineYAxisLabelTexts = useMemo(() => {
    const step = lineMaxValue / 3;
    return [
      amount(0, { compact: true }),
      amount(step, { compact: true }),
      amount(step * 2, { compact: true }),
      amount(lineMaxValue, { compact: true }),
    ];
  }, [lineMaxValue]);

  // Donut chart data
  const donutData: PieChartData[] = useMemo(() => {
    const top = expenseByCategory.slice(0, 4);
    const others = expenseByCategory
      .slice(4)
      .reduce((sum, c) => sum + c.total, 0);

    return [
      ...top.map((c) => ({ label: c.name, value: c.total })),
      ...(others > 0 ? [{ label: "Others", value: others }] : []),
    ].map((item, i) => ({
      ...item,
      color: palette[i % palette.length],
    }));
  }, [expenseByCategory, palette]);

  // Top category KPI calculation
  const topCategory = expenseByCategory[0];
  const topCategoryPctStr = topCategory
    ? formatContributionPct(topCategory.total, totalExpense)
    : "0%";

  const monthTitle = selectedDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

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
      {/* ── Top Header Bar ── */}
      <View style={styles.headerBar}>
        <BackButton onPress={() => router.navigate("/(pages)/(reports)/Reports")} />
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Category Analytics
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* ── Period Selector (Month Switcher) ── */}
      <View
        style={[
          styles.monthSelector,
          { backgroundColor: colors.surface, borderColor: colors.surface2 },
        ]}
      >
        <TouchableOpacity
          onPress={handlePrevMonth}
          hitSlop={8}
          style={styles.monthArrow}
          accessibilityLabel="Previous month"
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>

        <View style={styles.monthLabelContainer}>
          <MaterialCommunityIcons
            name="calendar-month-outline"
            size={16}
            color={colors.primary}
          />
          <Text style={[styles.monthLabel, { color: colors.text }]}>
            {monthTitle}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleNextMonth}
          disabled={isCurrentMonth || isFutureMonth}
          hitSlop={8}
          style={[
            styles.monthArrow,
            (isCurrentMonth || isFutureMonth) && { opacity: 0.3 },
          ]}
          accessibilityLabel="Next month"
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
      </View>

      {transactionsQuery.isError && (
        <ErrorBanner
          message={
            transactions.length > 0
              ? staleDataMessage(transactionsQuery.error)
              : errorMessage(
                  transactionsQuery.error,
                  "Couldn't load category data.",
                )
          }
          onRetry={onRefresh}
          retrying={refreshing}
        />
      )}

      {/* ── Hero Analytics Card ── */}
      <View style={[styles.heroCard, { backgroundColor: colors.surface }]} onLayout={onHeroLayout}>
        <View style={styles.heroHeader}>
          <View>
            <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>
              SPENDING BREAKDOWN
            </Text>
            <Text style={[styles.heroTotal, { color: colors.text }]}>
              {amount(totalExpense)}
            </Text>
          </View>

          {/* Segmented Chart Type Toggle */}
          <View
            style={[
              styles.chartToggleContainer,
              { backgroundColor: colors.background, borderColor: colors.surface2 },
            ]}
          >
            <TouchableOpacity
              onPress={() => setChartType("donut")}
              style={[
                styles.chartToggleBtn,
                chartType === "donut" && {
                  backgroundColor: colors.accent,
                },
              ]}
              accessibilityLabel="Donut chart view"
            >
              <MaterialCommunityIcons
                name="chart-donut"
                size={18}
                color={chartType === "donut" ? colors.onAccent : colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setChartType("bar")}
              style={[
                styles.chartToggleBtn,
                chartType === "bar" && {
                  backgroundColor: colors.accent,
                },
              ]}
              accessibilityLabel="Bar chart view"
            >
              <MaterialCommunityIcons
                name="chart-bar"
                size={18}
                color={chartType === "bar" ? colors.onAccent : colors.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setChartType("trend")}
              style={[
                styles.chartToggleBtn,
                chartType === "trend" && {
                  backgroundColor: colors.accent,
                },
              ]}
              accessibilityLabel="Timeline trend view"
            >
              <MaterialCommunityIcons
                name="chart-timeline-variant"
                size={18}
                color={chartType === "trend" ? colors.onAccent : colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Chart Viewport */}
        {totalExpense <= 0 ? (
          <View style={styles.chartEmpty}>
            <MaterialCommunityIcons
              name="cash-remove"
              size={36}
              color={colors.textMuted}
            />
            <Text style={[styles.chartEmptyText, { color: colors.textMuted }]}>
              No expenses recorded for {monthTitle}
            </Text>
          </View>
        ) : (
          <View style={styles.chartBody}>
            {/* 1. DONUT VIEW */}
            {chartType === "donut" && (
              <View style={styles.donutContainer}>
                <PieChartComponent
                  data={donutData}
                  total={totalExpense}
                  centerTitle="EXPENSE"
                  centerValue={amount(totalExpense, { compact: true })}
                  radius={68}
                  thickness={12}
                />
                <View style={styles.donutLegend}>
                  {donutData.map((item) => {
                    const pctStr = formatContributionPct(
                      item.value,
                      totalExpense,
                    );
                    return (
                      <View key={item.label} style={styles.donutLegendItem}>
                        <View
                          style={[
                            styles.legendBullet,
                            { backgroundColor: item.color },
                          ]}
                        />
                        <Text
                          style={[
                            styles.donutLegendLabel,
                            { color: colors.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                        <Text
                          style={[styles.donutLegendVal, { color: colors.text }]}
                        >
                          {pctStr}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* 2. BAR VIEW */}
            {chartType === "bar" && (
              <View style={styles.barContainer}>
                <BarChart
                  data={barData}
                  barWidth={24}
                  spacing={18}
                  roundedTop
                  hideRules={false}
                  rulesColor={colors.surface2}
                  rulesType="solid"
                  rulesLength={rulesLength}
                  xAxisColor="transparent"
                  yAxisColor="transparent"
                  yAxisTextStyle={{ color: colors.textMuted, fontSize: 10 }}
                  yAxisLabelWidth={yAxisLabelWidth}
                  yAxisLabelTexts={barYAxisLabelTexts}
                  yAxisLabelPrefix=""
                  yAxisLabelSuffix=""
                  xAxisLabelTextStyle={{
                    color: colors.textMuted,
                    fontSize: 10,
                  }}
                  formatYLabel={(val) => amount(Number(val), { compact: true })}
                  noOfSections={3}
                  maxValue={barMaxValue}
                  overflowTop={30}
                  minHeight={6}
                  height={150}
                  isAnimated
                />
              </View>
            )}

            {/* 3. TREND / TIMELINE VIEW */}
            {chartType === "trend" && (
              <View style={styles.trendContainer}>
                <View style={styles.trendMetricsRow}>
                  <View style={styles.trendMetricPill}>
                    <Text
                      style={[styles.trendMetricLabel, { color: colors.textMuted }]}
                    >
                      Peak:
                    </Text>
                    <Text
                      style={[styles.trendMetricVal, { color: colors.expense }]}
                    >
                      Day {peakDay} ({amount(peakAmount, { compact: true })})
                    </Text>
                  </View>
                  <View style={styles.trendMetricPill}>
                    <Text
                      style={[styles.trendMetricLabel, { color: colors.textMuted }]}
                    >
                      Daily Avg:
                    </Text>
                    <Text
                      style={[styles.trendMetricVal, { color: colors.primary }]}
                    >
                      {amount(dailyAvg, { compact: true })}
                    </Text>
                  </View>
                </View>

                <LineChart
                  data={lineData}
                  areaChart
                  curved={false}
                  color={colors.accent}
                  thickness={2.5}
                  startFillColor={colors.accent}
                  endFillColor={colors.accent}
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
                  yAxisLabelTexts={lineYAxisLabelTexts}
                  yAxisLabelPrefix=""
                  yAxisLabelSuffix=""
                  xAxisLabelTextStyle={{
                    color: colors.textMuted,
                    fontSize: 9,
                  }}
                  xAxisTextNumberOfLines={1}
                  xAxisLabelsHeight={24}
                  labelsExtraHeight={20}
                  formatYLabel={(val) => amount(Number(val), { compact: true })}
                  noOfSections={3}
                  maxValue={lineMaxValue}
                  overflowTop={20}
                  height={135}
                  adjustToWidth
                  width={trendPlotWidth}
                  parentWidth={heroAvailableWidth}
                  initialSpacing={8}
                />
              </View>
            )}
          </View>
        )}
      </View>

      {/* ── KPI Summary Chips Grid (3 Balanced Chips) ── */}
      <View style={styles.kpiGrid}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
            Total Spent
          </Text>
          <Text style={[styles.kpiValue, { color: colors.expense }]}>
            {amount(totalExpense, { compact: true })}
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
            Top Category
          </Text>
          <Text
            style={[styles.kpiValue, { color: colors.primary }]}
            numberOfLines={1}
          >
            {topCategory ? topCategory.name : "—"}
          </Text>
          {topCategory && (
            <Text style={[styles.kpiSubValue, { color: colors.textMuted }]}>
              {topCategoryPctStr}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
            Daily Average
          </Text>
          <Text style={[styles.kpiValue, { color: colors.text }]}>
            {amount(dailyAvg, { compact: true })}
          </Text>
        </View>
      </View>

      {/* ── Smart Insight Callout ── */}
      {insight.insightText && (
        <View
          style={[
            styles.insightBanner,
            { backgroundColor: colors.surface, borderColor: colors.surface2 },
          ]}
        >
          <MaterialCommunityIcons
            name="lightbulb-on-outline"
            size={18}
            color={colors.primary}
          />
          <Text style={[styles.insightText, { color: colors.text }]}>
            {insight.insightText}
          </Text>
        </View>
      )}

      {/* ── Breakdown List Header & Sort Controls ── */}
      <View style={styles.breakdownHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            All Categories
          </Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
            Tap a category to inspect transactions
          </Text>
        </View>

        {/* Sort Pills */}
        <View style={styles.sortRow}>
          <TouchableOpacity
            onPress={() => setSortBy("amount")}
            style={[
              styles.sortPill,
              sortBy === "amount"
                ? { backgroundColor: colors.accentSoft, borderColor: colors.accent }
                : { backgroundColor: colors.surface, borderColor: colors.surface2 },
            ]}
          >
            <Text
              style={[
                styles.sortPillText,
                {
                  color:
                    sortBy === "amount" ? colors.accentText : colors.textMuted,
                },
              ]}
            >
              Amount ↓
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSortBy("count")}
            style={[
              styles.sortPill,
              sortBy === "count"
                ? { backgroundColor: colors.accentSoft, borderColor: colors.accent }
                : { backgroundColor: colors.surface, borderColor: colors.surface2 },
            ]}
          >
            <Text
              style={[
                styles.sortPillText,
                {
                  color:
                    sortBy === "count" ? colors.accentText : colors.textMuted,
                },
              ]}
            >
              Count ↓
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Expandable Category Breakdown Cards ── */}
      {sortedCategories.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.emptyCardText, { color: colors.textMuted }]}>
            No category transactions recorded for this period.
          </Text>
        </View>
      ) : (
        <View style={styles.categoryList}>
          {sortedCategories.map((cat, index) => {
            const isExpanded = expandedCategoryId === cat.id;
            const catTransactions = txByCategoryId.get(cat.id) ?? [];
            const catColor = palette[index % palette.length];
            const rawPct =
              totalExpense > 0
                ? (cat.total / totalExpense) * 100
                : 0;
            const pctStr = formatContributionPct(cat.total, totalExpense);

            const iconName: IconName = isIconName(cat.icon)
              ? cat.icon
              : "shape-outline";

            // Metrics for the expanded category
            const count = catTransactions.length;
            const avgTx = count > 0 ? cat.total / count : 0;
            const maxTx =
              catTransactions.reduce(
                (max, t) => Math.max(max, toNumber(t.amount)),
                0,
              );

            return (
              <View
                key={cat.id}
                style={[
                  styles.categoryCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isExpanded ? colors.accent : colors.surface2,
                  },
                ]}
              >
                {/* ── Main Category Row (Pressable) ── */}
                <Pressable
                  onPress={() => toggleCategoryExpand(cat.id)}
                  style={styles.categoryRow}
                  accessibilityRole="button"
                  accessibilityLabel={`${cat.name}, total ${amount(cat.total)}, ${count} transactions`}
                >
                  <View
                    style={[
                      styles.categoryIconTile,
                      { backgroundColor: colors.background },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={iconName}
                      size={20}
                      color={catColor}
                    />
                  </View>

                  <View style={styles.categoryInfo}>
                    <View style={styles.categoryTitleRow}>
                      <Text
                        style={[styles.categoryName, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {cat.name}
                      </Text>
                      <View style={styles.amountBadgeRow}>
                        <Text
                          style={[
                            styles.categoryAmount,
                            { color: colors.expense },
                          ]}
                        >
                          {amount(cat.total)}
                        </Text>
                        <Text
                          style={[
                            styles.categoryPct,
                            { color: colors.textMuted },
                          ]}
                        >
                          ({pctStr})
                        </Text>
                      </View>
                    </View>

                    <View style={styles.categorySubRow}>
                      <Text
                        style={[
                          styles.categoryTxCount,
                          { color: colors.textMuted },
                        ]}
                      >
                        {count} {count === 1 ? "transaction" : "transactions"}
                      </Text>
                      <MaterialCommunityIcons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={isExpanded ? colors.accent : colors.textMuted}
                      />
                    </View>

                    {/* Proportional Progress Bar */}
                    <ProgressBar
                      size={1}
                      height={4}
                      width={"100%"}
                      progress={rawPct > 0 && rawPct < 1 ? 1 : Math.round(rawPct)}
                      trackColor={colors.background}
                      fillColor={catColor}
                    />
                  </View>
                </Pressable>

                {/* ── Inline Expanded Transaction List ── */}
                {isExpanded && (
                  <View
                    style={[
                      styles.expandedContainer,
                      {
                        backgroundColor: colors.background,
                        borderTopColor: colors.surface2,
                      },
                    ]}
                  >
                    {/* Category Quick Stats Row */}
                    <View style={styles.expandedStatsRow}>
                      <View style={styles.miniStatBox}>
                        <Text
                          style={[
                            styles.miniStatLabel,
                            { color: colors.textMuted },
                          ]}
                        >
                          Count
                        </Text>
                        <Text
                          style={[styles.miniStatVal, { color: colors.text }]}
                        >
                          {count}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.miniStatDivider,
                          { backgroundColor: colors.surface2 },
                        ]}
                      />
                      <View style={styles.miniStatBox}>
                        <Text
                          style={[
                            styles.miniStatLabel,
                            { color: colors.textMuted },
                          ]}
                        >
                          Avg / tx
                        </Text>
                        <Text
                          style={[styles.miniStatVal, { color: colors.text }]}
                        >
                          {amount(avgTx, { compact: true })}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.miniStatDivider,
                          { backgroundColor: colors.surface2 },
                        ]}
                      />
                      <View style={styles.miniStatBox}>
                        <Text
                          style={[
                            styles.miniStatLabel,
                            { color: colors.textMuted },
                          ]}
                        >
                          Largest
                        </Text>
                        <Text
                          style={[
                            styles.miniStatVal,
                            { color: colors.expense },
                          ]}
                        >
                          {amount(maxTx, { compact: true })}
                        </Text>
                      </View>
                    </View>

                    {/* Individual Transactions List */}
                    <View style={styles.txListContainer}>
                      {catTransactions.length === 0 ? (
                        <Text
                          style={[
                            styles.noTxText,
                            { color: colors.textMuted },
                          ]}
                        >
                          No transactions found.
                        </Text>
                      ) : (
                        catTransactions.map((tx) => (
                          <View
                            key={tx.id}
                            style={[
                              styles.txItemRow,
                              { borderBottomColor: colors.surface2 },
                            ]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[styles.txDesc, { color: colors.text }]}
                                numberOfLines={1}
                              >
                                {tx.description || cat.name}
                              </Text>
                              <View style={styles.txMetaRow}>
                                <Text
                                  style={[
                                    styles.txDate,
                                    { color: colors.textMuted },
                                  ]}
                                >
                                  {formatShortDate(new Date(tx.date))}
                                </Text>
                                {tx.paymentMethod ? (
                                  <View
                                    style={[
                                      styles.txMethodBadge,
                                      { backgroundColor: colors.surface },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.txMethodText,
                                        { color: colors.textMuted },
                                      ]}
                                    >
                                      {tx.paymentMethod}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>

                            <Text
                              style={[
                                styles.txAmount,
                                { color: colors.expense },
                              ]}
                            >
                              {"\u2212"}
                              {amount(toNumber(tx.amount))}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingBottom: 40,
    gap: 16,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  monthSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  monthArrow: {
    padding: 4,
  },
  monthLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  heroCard: {
    padding: 18,
    borderRadius: 20,
    gap: 16,
    overflow: "hidden",
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroSubtitle: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  heroTotal: {
    fontSize: 22,
    fontWeight: "800",
    marginTop: 2,
  },
  chartToggleContainer: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  chartToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  chartEmpty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    gap: 8,
  },
  chartEmptyText: {
    fontSize: 13,
  },
  chartBody: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    width: "100%",
  },
  donutContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
    paddingVertical: 6,
  },
  donutLegend: {
    gap: 8,
    flex: 1,
    paddingLeft: 16,
  },
  donutLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  donutLegendLabel: {
    fontSize: 12,
    flex: 1,
  },
  donutLegendVal: {
    fontSize: 12,
    fontWeight: "700",
  },
  barContainer: {
    width: "100%",
    alignItems: "center",
    paddingTop: 8,
  },
  trendContainer: {
    width: "100%",
    gap: 10,
    overflow: "hidden",
  },
  trendMetricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  trendMetricPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trendMetricLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
  trendMetricVal: {
    fontSize: 12,
    fontWeight: "700",
  },
  kpiGrid: {
    flexDirection: "row",
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    gap: 4,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: "500",
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  kpiSubValue: {
    fontSize: 10,
    fontWeight: "600",
  },
  insightBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  insightText: {
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  breakdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  sortRow: {
    flexDirection: "row",
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  emptyCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
  },
  emptyCardText: {
    fontSize: 13,
  },
  categoryList: {
    gap: 10,
  },
  categoryCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  categoryIconTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryInfo: {
    flex: 1,
    gap: 6,
  },
  categoryTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  amountBadgeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: "700",
  },
  categoryPct: {
    fontSize: 11,
    fontWeight: "500",
  },
  categorySubRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryTxCount: {
    fontSize: 12,
  },
  expandedContainer: {
    borderTopWidth: 1,
    padding: 12,
    gap: 12,
  },
  expandedStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: 6,
  },
  miniStatBox: {
    alignItems: "center",
    gap: 2,
  },
  miniStatLabel: {
    fontSize: 10,
    fontWeight: "500",
  },
  miniStatVal: {
    fontSize: 12,
    fontWeight: "700",
  },
  miniStatDivider: {
    width: 1,
    height: 20,
  },
  txListContainer: {
    gap: 8,
  },
  noTxText: {
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 8,
  },
  txItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: "500",
  },
  txMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  txDate: {
    fontSize: 11,
  },
  txMethodBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  txMethodText: {
    fontSize: 10,
    fontWeight: "500",
  },
  txAmount: {
    fontSize: 13,
    fontWeight: "700",
  },
});

export default CategoryAnalytics;
