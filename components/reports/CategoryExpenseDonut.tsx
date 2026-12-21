import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import PieChartComponent, { PieChartData } from "@/components/PieChart";
import amount from "@/app/(pages)/services/amount";
import type { CategoryBreakdownItem } from "@/services/analytics";

interface CategoryExpenseDonutProps {
  categories: CategoryBreakdownItem[];
  totalExpense: number;
  onExploreMore?: () => void;
  onSelectCategory?: (category: CategoryBreakdownItem) => void;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const isIconName = (name: string | undefined): name is IconName =>
  !!name && name in MaterialCommunityIcons.glyphMap;

export const CategoryExpenseDonut: React.FC<CategoryExpenseDonutProps> = ({
  categories,
  totalExpense,
  onExploreMore,
  onSelectCategory,
}) => {
  const { colors } = useTheme();

  const palette = [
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

  const topSlices = categories.slice(0, 4);
  const othersTotal = categories
    .slice(4)
    .reduce((sum, c) => sum + c.total, 0);

  const pieData: PieChartData[] = [
    ...topSlices.map((c) => ({ label: c.name, value: c.total })),
    ...(othersTotal > 0 ? [{ label: "Others", value: othersTotal }] : []),
  ].map((item, i) => ({
    ...item,
    color: palette[i % palette.length],
  }));

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.surface2 },
      ]}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            Expense Breakdown
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {categories.length}{" "}
            {categories.length === 1 ? "category" : "categories"} with expenses
          </Text>
        </View>

        {onExploreMore ? (
          <Pressable
            onPress={onExploreMore}
            hitSlop={8}
            style={styles.exploreLink}
            accessibilityRole="button"
            accessibilityLabel="Explore full category breakdown"
          >
            <Text style={[styles.exploreText, { color: colors.primary }]}>
              Explore
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={16}
              color={colors.primary}
            />
          </Pressable>
        ) : null}
      </View>

      {totalExpense <= 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No expenses recorded in this period.
          </Text>
        </View>
      ) : (
        <View style={styles.chartAndLegendContainer}>
          <View style={styles.donutWrapper}>
            <PieChartComponent
              data={pieData}
              total={totalExpense}
              centerTitle="SPENT"
              centerValue={amount(totalExpense, { compact: true })}
              radius={64}
              thickness={12}
            />
          </View>

          {/* Slices list */}
          <View style={styles.slicesList}>
            {categories.slice(0, 5).map((cat, i) => {
              const catColor = palette[i % palette.length];
              const icon: IconName = isIconName(cat.icon)
                ? cat.icon
                : "shape-outline";

              return (
                <Pressable
                  key={cat.id}
                  onPress={() => onSelectCategory?.(cat)}
                  style={styles.categoryItemRow}
                >
                  <View style={styles.catLeft}>
                    <View
                      style={[
                        styles.catIconBox,
                        { backgroundColor: colors.background },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={icon}
                        size={14}
                        color={catColor}
                      />
                    </View>
                    <Text
                      style={[styles.catName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                  </View>

                  <View style={styles.catRight}>
                    <Text
                      style={[styles.catAmount, { color: colors.text }]}
                    >
                      {amount(cat.total, { compact: true })}
                    </Text>
                    <Text
                      style={[styles.catPct, { color: colors.textMuted }]}
                    >
                      ({cat.percentageStr})
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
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
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  exploreLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  exploreText: {
    fontSize: 12,
    fontWeight: "600",
  },
  chartAndLegendContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  donutWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  slicesList: {
    flex: 1,
    gap: 8,
  },
  categoryItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  catIconBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  catName: {
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },
  catRight: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  catAmount: {
    fontSize: 12,
    fontWeight: "700",
  },
  catPct: {
    fontSize: 10,
    fontWeight: "500",
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 12,
  },
});
