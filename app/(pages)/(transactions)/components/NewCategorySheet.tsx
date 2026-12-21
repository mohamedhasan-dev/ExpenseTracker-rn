import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Keyboard,
  Dimensions,
} from "react-native";
import useTheme from "@/hooks/useTheme";
import BottomSheet from "./BottomSheet";
import SelectableCard from "@/components/SelectableCard";
import ErrorBanner from "@/components/ErrorBanner";
import CategoryIconPicker from "./CategoryIconPicker";
import {
  type TransactionType,
  errorMessage,
  useCategories,
  useCreateCategory,
} from "@/services/queries";
import {
  suggestIcon,
  type IconName,
} from "@/components/categoryIcons";

interface NewCategorySheetProps {
  visible: boolean;
  onClose: () => void;
  /** Pre-set from the Add Transaction toggle */
  initialType: TransactionType;
  /** Called with the new category's id after creation */
  onCreated: (categoryId: string) => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const NewCategorySheet: React.FC<NewCategorySheetProps> = ({
  visible,
  onClose,
  initialType,
  onCreated,
}) => {
  const { colors } = useTheme();
  const createCategory = useCreateCategory();
  const nameInputRef = useRef<TextInput>(null);

  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>(initialType);
  const [selectedIcon, setSelectedIcon] = useState<IconName | null>(null);
  const [userHasOverriddenIcon, setUserHasOverriddenIcon] = useState(false);
  const [iconSearch, setIconSearch] = useState("");

  // Reset form when the sheet opens
  useEffect(() => {
    if (visible) {
      setName("");
      setType(initialType);
      setSelectedIcon(null);
      setUserHasOverriddenIcon(false);
      setIconSearch("");
      createCategory.reset();

      // Focus input reliably on Android & iOS after modal mounts
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialType]);

  // Handle name input with capitalization & automatic icon suggestions
  const handleNameChange = (text: string) => {
    // Capitalize first letter: "coffee" -> "Coffee"
    const capitalized =
      text.length > 0 ? text.charAt(0).toUpperCase() + text.slice(1) : "";
    setName(capitalized);

    // Auto-suggest icon only if user hasn't manually picked an icon
    if (!userHasOverriddenIcon) {
      const suggestion = suggestIcon(capitalized);
      if (suggestion) {
        setSelectedIcon(suggestion);
      } else if (text.trim().length === 0) {
        setSelectedIcon(null);
      }
    }
  };

  // Handle manual icon pick from the picker
  const handleSelectIcon = (icon: IconName) => {
    setSelectedIcon(icon);
    setUserHasOverriddenIcon(true); // User explicitly selected an icon; prevent name typing from overriding it
  };

  // Client-side duplicate check against cached categories of current type
  const { data: cachedCategories } = useCategories(type);
  const trimmedName = name.trim();
  const isDuplicate = useMemo(() => {
    if (!trimmedName || !cachedCategories) return false;
    const lower = trimmedName.toLowerCase();
    return cachedCategories.some((c) => c.name.toLowerCase() === lower);
  }, [trimmedName, cachedCategories]);

  const canCreate =
    trimmedName.length > 0 &&
    trimmedName.length <= 50 &&
    selectedIcon !== null &&
    !isDuplicate &&
    !createCategory.isPending;

  const handleCreate = useCallback(() => {
    if (!canCreate || !selectedIcon) return;
    Keyboard.dismiss();

    const formattedName =
      trimmedName.charAt(0).toUpperCase() + trimmedName.slice(1);

    createCategory.mutate(
      { name: formattedName, icon: selectedIcon, type },
      {
        onSuccess: (created) => {
          onCreated(created.id);
          onClose();
        },
      },
    );
  }, [canCreate, selectedIcon, trimmedName, type, createCategory, onCreated, onClose]);

  const previewName = trimmedName || "Category Name";
  const previewIcon = selectedIcon ?? "shape-outline";

  const footer = (
    <View style={styles.footer}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Cancel category creation"
        style={[styles.footerBtn, { backgroundColor: colors.surface2 }]}
      >
        <Text style={[styles.footerBtnText, { color: colors.text }]}>
          Cancel
        </Text>
      </Pressable>
      <Pressable
        onPress={handleCreate}
        disabled={!canCreate}
        accessibilityRole="button"
        accessibilityLabel="Create category"
        style={[
          styles.footerBtn,
          {
            backgroundColor: canCreate ? colors.accent : colors.surface2,
            opacity: canCreate ? 1 : 0.5,
          },
        ]}
      >
        {createCategory.isPending ? (
          <ActivityIndicator size="small" color={colors.onAccent} />
        ) : (
          <Text
            style={[
              styles.footerBtnText,
              { color: canCreate ? colors.onAccent : colors.textMuted },
            ]}
          >
            Create
          </Text>
        )}
      </Pressable>
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      title="New category"
      onClose={onClose}
      footer={footer}
    >
      <ScrollView
        style={[styles.scroll, { maxHeight: Math.min(SCREEN_HEIGHT * 0.58, 480) }]}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Name field ── */}
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
          NAME
        </Text>
        <TextInput
          ref={nameInputRef}
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surface2,
              borderColor: isDuplicate ? colors.warning : "transparent",
              borderWidth: 1.5,
            },
          ]}
          placeholder="e.g. Coffee, Rent, Fuel"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={handleNameChange}
          maxLength={50}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus={true}
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
        {isDuplicate && (
          <Text style={[styles.validationError, { color: colors.warning }]}>
            {`A ${type.toLowerCase()} category named "${trimmedName}" already exists.`}
          </Text>
        )}

        {/* ── Type toggle ── */}
        <Text
          style={[styles.fieldLabel, { color: colors.textMuted, marginTop: 16 }]}
        >
          TYPE
        </Text>
        <View style={styles.typeRow}>
          {(["Expense", "Income"] as const).map((t) => {
            const active = type === t;
            return (
              <Pressable
                key={t}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setType(t);
                  createCategory.reset();
                }}
                style={[
                  styles.typeChip,
                  {
                    backgroundColor: active ? colors.accentSoft : colors.surface2,
                    borderColor: active ? colors.accent : "transparent",
                    borderWidth: 1.5,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    { color: active ? colors.accentText : colors.text },
                  ]}
                >
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* ── Live preview ── */}
        <Text
          style={[styles.fieldLabel, { color: colors.textMuted, marginTop: 16 }]}
        >
          PREVIEW
        </Text>
        <View style={styles.previewContainer}>
          <SelectableCard
            label={previewName}
            icon={previewIcon}
            isActive={true}
            onPress={() => {}}
          />
        </View>

        {/* ── Icon picker ── */}
        <Text
          style={[styles.fieldLabel, { color: colors.textMuted, marginTop: 16 }]}
        >
          ICON
        </Text>
        <CategoryIconPicker
          selectedIcon={selectedIcon}
          onSelectIcon={handleSelectIcon}
          searchQuery={iconSearch}
          onSearchChange={setIconSearch}
        />

        {/* ── Error from server/network ── */}
        {createCategory.isError && (
          <View style={styles.errorContainer}>
            <ErrorBanner
              message={errorMessage(
                createCategory.error,
                "Couldn't create category. Please check your connection and try again.",
              )}
              onRetry={handleCreate}
              retrying={createCategory.isPending}
            />
          </View>
        )}
      </ScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  validationError: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
    fontWeight: "500",
  },
  typeRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeChip: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  typeChipText: {
    fontSize: 14,
    fontWeight: "600",
  },
  previewContainer: {
    flexDirection: "row",
  },
  errorContainer: {
    marginTop: 16,
  },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 12,
  },
  footerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  footerBtnText: {
    fontSize: 15,
    fontWeight: "600",
  },
});

export default NewCategorySheet;
