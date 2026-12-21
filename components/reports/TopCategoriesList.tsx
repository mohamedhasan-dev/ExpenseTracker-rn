import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import ProgressBar from "@/components/ProgressBar";
import amount from "@/app/(pages)/services/amount";
import type { CategoryBreakdownItem } from "@/services/analytics";

interface TopCategoriesListProps {
  categories: CategoryBreakdownItem[];
  totalExpense: number;
  onSelectCategory: (category: CategoryBreakdownItem) => void;
  onViewAll?: () => void;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const isIconName = (name: string | undefined): name is IconName =>
  !!name && name in MaterialCommunityIcons.glyphMap;

export const TopCategoriesList: React.FC<TopCategoriesListProps> = ({
  categories,
  totalExpense,
  onSelectCategory,
  onViewAll,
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

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.surface2 },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>
            Top Spending Categories
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Ranked by total expense
          </Text>
        </View>

        {onViewAll && categories.length > 5 ? (
          <Pressable
            onPress={onViewAll}
            hitSlop={8}
            style={styles.viewAllBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.viewAllText, { color: colors.primary }]}>
              View All ({categories.length})
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={16}
              color={colors.primary}
            />
          </Pressable>
        ) : null}
      </View>

      {categories.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No category spending recorded.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {categories.slice(0, 5).map((cat, i) => {
            const catColor = palette[i % palette.length];
            const icon: IconName = isIconName(cat.icon)
              ? cat.icon
              : "shape-outline";

            const rawPct =
              totalExpense > 0 ? (cat.total / totalExpense) * 100 : 0;
            const progressVal =
              rawPct > 0 && rawPct < 1 ? 1 : Math.round(rawPct);

            return (
              <Pressable
                key={cat.id}
                onPress={() => onSelectCategory(cat)}
                style={styles.itemRow}
                accessibilityRole="button"
                accessibilityLabel={`${cat.name}, ${amount(cat.total)}, ${cat.percentageStr}`}
              >
                {/* Icon box */}
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={icon}
                    size={20}
                    color={catColor}
                  />
                </View>

                {/* Content body */}
                <View style={styles.body}>
                  <View style={styles.topRow}>
                    <Text
                      style={[styles.catName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                    <View style={styles.amountGroup}>
                      <Text
                        style={[styles.amountText, { color: colors.expense }]}
                      >
                        {amount(cat.total)}
                      </Text>
                      <Text
                        style={[styles.pctText, { color: colors.textMuted }]}
                      >
                        ({cat.percentageStr})
                      </Text>
                    </View>
                  </View>

                  <View style={styles.subRow}>
                    <Text
                      style={[styles.countText, { color: colors.textMuted }]}
                    >
                      {cat.count} {cat.count === 1 ? "tx" : "txs"}
                    </Text>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={14}
                      color={colors.textMuted}
                    />
                  </View>

                  {/* Progress Bar */}
                  <ProgressBar
                    size={1}
                    height={4}
                    width={"100%"}
                    progress={progressVal}
                    trackColor={colors.background}
                    fillColor={catColor}
                  />
                </View>
              </Pressable>
            );
          })}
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
  header: {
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
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: "600",
  },
  list: {
    gap: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catName: {
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  amountGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  amountText: {
    fontSize: 13,
    fontWeight: "700",
  },
  pctText: {
    fontSize: 11,
    fontWeight: "500",
  },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  countText: {
    fontSize: 11,
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 12,
  },
});
