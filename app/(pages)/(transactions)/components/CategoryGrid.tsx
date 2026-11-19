import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from "react-native";
import SelectableCard, { CARD_WIDTH } from "@/components/SelectableCard";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import { errorMessage, useCategories, type Category } from "@/services/queries";
import NewCategorySheet from "./NewCategorySheet";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

// Fall back to shape-outline if the category icon isn't in glyphMap
const toIcon = (name: string): IconName =>
  name in MaterialCommunityIcons.glyphMap
    ? (name as IconName)
    : "shape-outline";

interface CategoryGridProps {
  transactionType: "Expense" | "Income";
  selectedCategoryId: string | null;
  onSelectCategory: (id: string) => void;
}

const MAX_COLLAPSED_ROWS = 3;
const COLS_PER_ROW = 3;
const MAX_COLLAPSED_ITEMS = MAX_COLLAPSED_ROWS * COLS_PER_ROW; // 9 items

const CategoryGrid: React.FC<CategoryGridProps> = ({
  transactionType,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const { colors } = useTheme();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Cached categories for the selected type
  const {
    data: activeCategories,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
  } = useCategories(transactionType);

  const categories = activeCategories ?? [];
  const totalItems = categories.length + 1; // All categories + "+ New" tile
  const needsToggle = totalItems > MAX_COLLAPSED_ITEMS;

  // Compute which categories to display
  let displayedCategories: Category[] = categories;

  if (needsToggle && !isExpanded) {
    // In collapsed mode: 8 categories + 1 "+ New" tile = 9 items (3 rows max)
    const selectedIdx = selectedCategoryId
      ? categories.findIndex((c) => c.id === selectedCategoryId)
      : -1;

    if (selectedIdx >= MAX_COLLAPSED_ITEMS - 1) {
      // If the selected category is beyond the first 8, ensure it is visible
      displayedCategories = [
        ...categories.slice(0, MAX_COLLAPSED_ITEMS - 2),
        categories[selectedIdx],
      ];
    } else {
      displayedCategories = categories.slice(0, MAX_COLLAPSED_ITEMS - 1);
    }
  }

  const renderNewTile = () => (
    <Pressable
      key="new-category-tile"
      onPress={() => setIsSheetOpen(true)}
      accessibilityRole="button"
      accessibilityLabel="Create new category"
      style={({ pressed }) => [
        styles.newCard,
        {
          width: CARD_WIDTH,
          height: 86,
          borderColor: colors.textMuted,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons
        name="plus"
        size={26}
        color={colors.textMuted}
      />
      <Text
        style={[styles.newCardLabel, { color: colors.textMuted }]}
        numberOfLines={1}
      >
        New
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
        CATEGORY
      </Text>

      {categories.length > 0 ? (
        <View>
          <View style={styles.grid}>
            {displayedCategories.map((category) => (
              <SelectableCard
                key={category.id}
                label={category.name}
                icon={toIcon(category.icon)}
                isActive={selectedCategoryId === category.id}
                onPress={() => onSelectCategory(category.id)}
              />
            ))}
            {/* "+ New" tile: appears at end, or in the 9th slot when collapsed */}
            {renderNewTile()}
          </View>

          {/* Show all / Show less toggle */}
          {needsToggle && (
            <Pressable
              style={styles.expandButton}
              onPress={() => setIsExpanded((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={
                isExpanded ? "Show fewer categories" : "Show all categories"
              }
            >
              <Text style={[styles.expandText, { color: colors.primary }]}>
                {isExpanded ? "Show less" : `Show all (${categories.length})`}
              </Text>
              <MaterialCommunityIcons
                name={isExpanded ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.primary}
              />
            </Pressable>
          )}
        </View>
      ) : isPending ? (
        // First launch only: nothing cached yet
        <View style={styles.status}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError ? (
        <View>
          <Pressable
            style={styles.status}
            onPress={() => refetch()}
            disabled={isRefetching}
          >
            {isRefetching ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={{ color: colors.textMuted, textAlign: "center" }}>
                {errorMessage(error, "Couldn't load categories.")} Tap to retry.
              </Text>
            )}
          </Pressable>
          <View style={styles.grid}>{renderNewTile()}</View>
        </View>
      ) : (
        // Empty categories state: "+ New" tile must appear
        <View style={styles.grid}>{renderNewTile()}</View>
      )}

      {/* New Category Bottom Sheet */}
      <NewCategorySheet
        visible={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        initialType={transactionType}
        onCreated={(categoryId) => {
          onSelectCategory(categoryId);
          setIsSheetOpen(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 16,
    marginLeft: 4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  newCard: {
    borderRadius: 16,
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
    borderStyle: "dashed",
    borderWidth: 1.5,
    backgroundColor: "transparent",
  },
  newCardLabel: {
    fontWeight: "600",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
  },
  expandButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    marginTop: 8,
  },
  expandText: {
    fontSize: 13,
    fontWeight: "600",
  },
  status: {
    height: 86,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default CategoryGrid;
