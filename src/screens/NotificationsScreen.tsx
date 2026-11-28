import React from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { AppNotification } from '../types/clinical';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const ICON_MAP: Record<AppNotification['type'], keyof typeof Ionicons.glyphMap> = {
  allocation: 'person-add-outline',
  plan_review: 'document-text-outline',
  milestone_10: 'ribbon-outline',
  feedback: 'chatbubbles-outline',
  evaluation: 'star-outline',
};

export const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const {
    notifications,
    markNotificationRead,
    notificationPermission,
    requestNotifications,
    simulateIncomingSupervisorAlert,
    cases,
  } = useClinical();

  const handleOpenNotification = (item: AppNotification) => {
    markNotificationRead(item.id);
    navigation.navigate(item.targetScreen, { caseId: item.caseId });
  };

  const renderItem = ({ item }: { item: AppNotification }) => (
    <Pressable
      onPress={() => handleOpenNotification(item)}
      style={({ pressed }) => [
        styles.notifCard,
        !item.read && styles.notifUnread,
        pressed && { opacity: 0.85 },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: item.read ? COLORS.surfaceMuted : COLORS.primaryLight },
        ]}
      >
        <Ionicons
          name={ICON_MAP[item.type]}
          size={20}
          color={item.read ? COLORS.textSecondary : COLORS.primary}
        />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.titleRow}>
          <Text style={styles.notifTitle}>{item.title}</Text>
          {!item.read ? <View style={styles.unreadDot} /> : null}
        </View>
        <Text style={styles.notifBody}>{item.body}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaTime}>
            {new Date(item.timestamp).toLocaleString()}
          </Text>
          <Text style={styles.deepLinkTag}>Opens {item.targetScreen} →</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Clinical Alerts</Text>
          <Text style={styles.subtitle}>
            Tap any alert to deep-link directly to the case screen
          </Text>
        </View>
      </View>

      <View style={styles.controlsWrap}>
        <Card style={styles.controlCard}>
          <View style={styles.permRow}>
            <Text style={styles.permLabel}>
              OS Notifications: {notificationPermission.toUpperCase()}
            </Text>
            {notificationPermission !== 'granted' ? (
              <Pressable onPress={requestNotifications} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>Request Permission</Text>
              </Pressable>
            ) : null}
          </View>
          {cases[0] ? (
            <Pressable
              onPress={() => simulateIncomingSupervisorAlert(cases[0].id)}
              style={styles.simBtn}
            >
              <Ionicons
                name="notifications-circle-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.simBtnText}>
                Trigger Test Local Notification ({cases[0].patientName})
              </Text>
            </Pressable>
          ) : null}
        </Card>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: SPACING.lg, gap: 10 }}
        ListEmptyComponent={
          <Text style={styles.empty}>No clinical notifications yet.</Text>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  controlsWrap: { paddingHorizontal: SPACING.lg, marginTop: SPACING.xs },
  controlCard: { padding: SPACING.md, gap: 10 },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  permLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  smallBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  smallBtnText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  simBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  notifUnread: {
    borderColor: COLORS.primary,
    backgroundColor: '#F7FCFD',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  notifBody: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  metaTime: { fontSize: 10, color: COLORS.textMuted },
  deepLinkTag: { fontSize: 11, fontWeight: '700', color: COLORS.secondary },
  empty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 40,
    fontSize: 14,
  },
});
