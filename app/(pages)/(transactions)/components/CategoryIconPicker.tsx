import React, { useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
} from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import useTheme from "@/hooks/useTheme";
import {
  ICON_GROUPS,
  searchIcons,
  type IconName,
} from "@/components/categoryIcons";

interface CategoryIconPickerProps {
  selectedIcon: IconName | null;
  onSelectIcon: (icon: IconName) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const IconTile: React.FC<{
  icon: IconName;
  isSelected: boolean;
  onPress: () => void;
}> = React.memo(({ icon, isSelected, onPress }) => {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={icon}
      style={[
        styles.iconTile,
        {
          backgroundColor: isSelected ? colors.accentSoft : colors.surface2,
          borderColor: isSelected ? colors.accent : "transparent",
          borderWidth: 1.5,
        },
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={24}
        color={isSelected ? colors.accentText : colors.text}
      />
    </Pressable>
  );
});
IconTile.displayName = "IconTile";

const CategoryIconPicker: React.FC<CategoryIconPickerProps> = ({
  selectedIcon,
  onSelectIcon,
  searchQuery,
  onSearchChange,
}) => {
  const { colors } = useTheme();
  const isSearching = searchQuery.trim().length > 0;
  const searchResults = useMemo(
    () => searchIcons(searchQuery),
    [searchQuery],
  );

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View
        style={[
          styles.searchRow,
          {
            backgroundColor: colors.surface2,
            borderColor: colors.surface2,
          },
        ]}
      >
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={colors.textMuted}
        />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search all icons..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={onSearchChange}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <Pressable
            onPress={() => onSearchChange("")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear icon search"
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>

      {/* Search Results or Curated Groups */}
      {isSearching ? (
        searchResults.length > 0 ? (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              SEARCH RESULTS ({searchResults.length})
            </Text>
            <View style={styles.iconGrid}>
              {searchResults.map((icon) => (
                <IconTile
                  key={icon}
                  icon={icon}
                  isSelected={selectedIcon === icon}
                  onPress={() => onSelectIcon(icon)}
                />
              ))}
            </View>
          </View>
        ) : (
          <Text style={[styles.emptySearch, { color: colors.textMuted }]}>
            {`No icons match "${searchQuery}"`}
          </Text>
        )
      ) : (
        ICON_GROUPS.map((group) => (
          <View key={group.label} style={styles.groupContainer}>
            <Text style={[styles.groupLabel, { color: colors.textMuted }]}>
              {group.label}
            </Text>
            <View style={styles.iconGrid}>
              {group.icons.map((icon) => (
                <IconTile
                  key={icon}
                  icon={icon}
                  isSelected={selectedIcon === icon}
                  onPress={() => onSelectIcon(icon)}
                />
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: "100%",
    padding: 0,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 2,
  },
  groupContainer: {
    marginBottom: 12,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginLeft: 2,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  emptySearch: {
    textAlign: "center",
    marginTop: 20,
    marginBottom: 12,
    fontSize: 13,
  },
});

export default CategoryIconPicker;
