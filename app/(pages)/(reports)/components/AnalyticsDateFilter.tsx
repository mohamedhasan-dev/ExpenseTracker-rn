import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Platform,
} from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import useTheme from "@/hooks/useTheme";
import {
  AnalyticsPeriodPreset,
} from "../services/analytics";
import { formatShortDate } from "@/services/date";

interface AnalyticsDateFilterProps {
  preset: AnalyticsPeriodPreset;
  onSelectPreset: (preset: AnalyticsPeriodPreset) => void;
  customFrom: Date;
  customTo: Date;
  onChangeCustomDates: (from: Date, to: Date) => void;
  activeRangeDisplay: string;
}

const PRESET_OPTIONS: { id: AnalyticsPeriodPreset; label: string }[] = [
  { id: "this_week", label: "This week" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "last_3_months", label: "Last 3 months" },
  { id: "last_6_months", label: "Last 6 months" },
  { id: "this_year", label: "This year" },
  { id: "custom", label: "Custom" },
];

export const AnalyticsDateFilter: React.FC<AnalyticsDateFilterProps> = ({
  preset,
  onSelectPreset,
  customFrom,
  customTo,
  onChangeCustomDates,
  activeRangeDisplay,
}) => {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [tempFrom, setTempFrom] = useState(customFrom);
  const [tempTo, setTempTo] = useState(customTo);
  const [activePicker, setActivePicker] = useState<"from" | "to" | null>(null);

  const handleOpenCustom = () => {
    setTempFrom(customFrom);
    setTempTo(customTo);
    setModalVisible(true);
  };

  const handleApplyCustom = () => {
    const validFrom = tempFrom <= tempTo ? tempFrom : tempTo;
    const validTo = tempTo >= tempFrom ? tempTo : tempFrom;
    onChangeCustomDates(validFrom, validTo);
    onSelectPreset("custom");
    setModalVisible(false);
  };

  const onDatePicked = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      const field = activePicker;
      setActivePicker(null);
      if (event.type === "set" && selectedDate) {
        if (field === "from") setTempFrom(selectedDate);
        if (field === "to") setTempTo(selectedDate);
      }
    } else if (selectedDate) {
      if (activePicker === "from") setTempFrom(selectedDate);
      if (activePicker === "to") setTempTo(selectedDate);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {PRESET_OPTIONS.map((item) => {
          const isSelected = preset === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                if (item.id === "custom") {
                  handleOpenCustom();
                } else {
                  onSelectPreset(item.id);
                }
              }}
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: isSelected
                    ? colors.accentSoft
                    : colors.surface,
                  borderColor: isSelected ? colors.accent : colors.surface2,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: isSelected ? colors.accentText : colors.textMuted,
                    fontWeight: isSelected ? "700" : "500",
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Range summary subtitle badge */}
      <View style={styles.rangeBadgeRow}>
        <MaterialCommunityIcons
          name="calendar-clock-outline"
          size={14}
          color={colors.primary}
        />
        <Text style={[styles.rangeBadgeText, { color: colors.textMuted }]}>
          {activeRangeDisplay}
        </Text>
      </View>

      {/* Custom Date Range Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <Pressable
            style={[styles.modalCard, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select Custom Range
              </Text>
              <Pressable
                onPress={() => setModalVisible(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <MaterialCommunityIcons
                  name="close"
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <View style={styles.dateRowsContainer}>
              {/* From Row */}
              <Pressable
                style={[
                  styles.dateSelectBox,
                  {
                    backgroundColor: colors.background,
                    borderColor:
                      activePicker === "from"
                        ? colors.primary
                        : colors.surface2,
                  },
                ]}
                onPress={() => setActivePicker("from")}
              >
                <Text style={[styles.dateBoxLabel, { color: colors.textMuted }]}>
                  From Date
                </Text>
                <Text style={[styles.dateBoxValue, { color: colors.text }]}>
                  {formatShortDate(tempFrom)} {tempFrom.getFullYear()}
                </Text>
              </Pressable>

              {/* To Row */}
              <Pressable
                style={[
                  styles.dateSelectBox,
                  {
                    backgroundColor: colors.background,
                    borderColor:
                      activePicker === "to"
                        ? colors.primary
                        : colors.surface2,
                  },
                ]}
                onPress={() => setActivePicker("to")}
              >
                <Text style={[styles.dateBoxLabel, { color: colors.textMuted }]}>
                  To Date
                </Text>
                <Text style={[styles.dateBoxValue, { color: colors.text }]}>
                  {formatShortDate(tempTo)} {tempTo.getFullYear()}
                </Text>
              </Pressable>
            </View>

            {/* DateTimePicker rendering */}
            {activePicker !== null && (
              <DateTimePicker
                value={activePicker === "from" ? tempFrom : tempTo}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                maximumDate={new Date()}
                onChange={onDatePicked}
              />
            )}

            <View style={styles.modalButtonsRow}>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={[
                  styles.modalCancelBtn,
                  { backgroundColor: colors.surface2 },
                ]}
              >
                <Text style={{ color: colors.textMuted, fontWeight: "600" }}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleApplyCustom}
                style={[
                  styles.modalApplyBtn,
                  { backgroundColor: colors.accent },
                ]}
              >
                <Text style={{ color: colors.onAccent, fontWeight: "700" }}>
                  Apply Range
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  scrollList: {
    paddingVertical: 4,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: {
    fontSize: 13,
  },
  rangeBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  rangeBadgeText: {
    fontSize: 12,
    fontWeight: "500",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  dateRowsContainer: {
    gap: 12,
  },
  dateSelectBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  dateBoxLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
  dateBoxValue: {
    fontSize: 15,
    fontWeight: "600",
  },
  modalButtonsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalApplyBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
});
