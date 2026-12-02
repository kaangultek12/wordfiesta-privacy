import { useFocusEffect, useRouter } from 'expo-router';
import * as Lucide from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { maybeShowLevelOpenAd } from '@/ads/ads';
import { LEVELS, countLearnedInLevel, type Level } from '@/data/levels';
import { countStreak, countToday, loadProgress } from '@/data/progress';
import { dueIds, loadReview } from '@/data/review';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from '@/data/settings';
import { colors } from '@/theme/colors';
import { fonts } from '@/theme/fonts';

const Lock = (Lucide as unknown as Record<string, any>).Lock;

function LockedLevel({ title }: { title: string }) {
  return (
    <View style={styles.lockedCard}>
      <View style={styles.lockedText}>
        <Text style={styles.lockedTitle}>{title}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>YAKINDA</Text>
        </View>
      </View>
      {Lock ? (
        <Lock size={28} color={colors.sage} strokeWidth={1.5} />
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [learnedToday, setLearnedToday] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [dueCount, setDueCount] = useState(0);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useFocusEffect(
    useCallback(() => {
      loadSettings().then((s) => setSettings(s));
      loadProgress().then(async (p) => {
        setLearnedToday(countToday(p));
        setStreakDays(countStreak(p));
        const next: Record<string, number> = {};
        for (const level of LEVELS) {
          next[level.id] = countLearnedInLevel(level, p);
        }
        setCounts(next);
        const r = await loadReview();
        setDueCount(dueIds(p, r).length);
      });
    }, [])
  );

  const name = settings.name;
  const dailyGoal = settings.dailyGoal;
  const progress = Math.min(learnedToday / dailyGoal, 1);

  async function openLevel(level: Level) {
    await saveSettings({ ...settings, level: level.id });
    setSettings({ ...settings, level: level.id });
    // A2, B1 ve B2 ilk kez açılırken bir reklam gösterilir (A1'de gösterilmez).
    if (level.id !== 'a1') {
      await maybeShowLevelOpenAd(level.id);
    }
    if (level.id === 'b1') {
      Alert.alert('Tebrikler B1 Seviyesine Ulaştınız.', undefined, [
        { text: 'Başla', onPress: () => router.navigate('/learn') },
      ]);
      return;
    }
    router.navigate('/learn');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.logo}>wordfiesta.</Text>
      <Text style={styles.greeting}>
        {name ? `Merhaba, ${name}` : 'Merhaba'}
      </Text>
      <Text style={styles.subGreeting}>Bugün yeni kelimeler seni bekliyor.</Text>

      <View style={styles.goalCard}>
        <Text style={styles.cardLabel}>GÜNLÜK HEDEF</Text>
        <Text style={styles.goalNumber}>
          {learnedToday} / {dailyGoal} kelime
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.goalHint}>
          {learnedToday >= dailyGoal
            ? 'Günlük hedefi tamamladın!'
            : `Hedefe ${dailyGoal - learnedToday} kelime kaldı.`}
        </Text>
      </View>

      <View style={styles.streakCard}>
        <Text style={styles.streakNumber}>{streakDays}</Text>
        <View style={styles.streakTextBox}>
          <Text style={styles.streakTitle}>günlük seri</Text>
          <Text style={styles.streakHint}>
            {learnedToday > 0
              ? 'Bugünkü serin güvende.'
              : 'Bugün de çalışarak seriyi sürdür.'}
          </Text>
        </View>
      </View>

      <View style={styles.dueCard}>
        <Text style={styles.dueNumber}>{dueCount}</Text>
        <Text style={styles.dueText}>kelime tekrar bekliyor</Text>
      </View>

      {LEVELS.map((level) => {
        if (level.words.length === 0) {
          return <LockedLevel key={level.id} title={level.title} />;
        }

        const learned = counts[level.id] ?? 0;
        const active = settings.level === level.id;

        if (active) {
          return (
            <View key={level.id} style={styles.lessonCard}>
              <Text style={styles.lessonLabel}>DERSE DEVAM ET</Text>
              <Text style={styles.lessonTitle}>{level.title}</Text>
              <Text style={styles.lessonSub}>
                {level.sub} · {learned} / {level.words.length} kelime
              </Text>
              <Pressable
                style={styles.button}
                onPress={() => router.navigate('/learn')}
              >
                <Text style={styles.buttonText}>Devam et</Text>
              </Pressable>
            </View>
          );
        }

        return (
          <View key={level.id} style={styles.otherCard}>
            <Text style={styles.otherTitle}>{level.title}</Text>
            <Text style={styles.lessonSub}>
              {level.sub} · {learned} / {level.words.length} kelime
            </Text>
            <Pressable
              style={styles.otherButton}
              onPress={() => openLevel(level)}
            >
              <Text style={styles.otherButtonText}>
                {learned > 0 ? 'Bu seviyeye geç' : 'Başla'}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.forest },
  content: { padding: 24, paddingTop: 64, paddingBottom: 32 },
  logo: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.cream,
    marginBottom: 32,
  },
  greeting: { fontSize: 30, fontFamily: fonts.heading, color: colors.cream },
  subGreeting: {
    marginTop: 6,
    fontSize: 16,
    fontFamily: fonts.body,
    color: colors.sage,
  },
  goalCard: {
    marginTop: 32,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.cream,
  },
  cardLabel: {
    fontSize: 12,
    letterSpacing: 1.5,
    fontFamily: fonts.bodyBold,
    color: colors.forest,
    opacity: 0.6,
  },
  goalNumber: {
    marginTop: 8,
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.forest,
  },
  track: {
    marginTop: 16,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.sage,
    overflow: 'hidden',
  },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.forest },
  goalHint: {
    marginTop: 12,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.forest,
  },
  streakCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: colors.sage,
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 44,
    fontFamily: fonts.heading,
    color: colors.forest,
    marginRight: 16,
  },
  streakTextBox: { flex: 1 },
  streakTitle: {
    fontSize: 18,
    fontFamily: fonts.headingMedium,
    color: colors.forest,
  },
  streakHint: {
    marginTop: 2,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.forest,
  },
  dueCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.sage,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dueNumber: {
    fontSize: 36,
    fontFamily: fonts.heading,
    color: colors.cream,
    marginRight: 14,
  },
  dueText: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    color: colors.sage,
  },
  lessonCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  lessonLabel: {
    fontSize: 12,
    letterSpacing: 1.5,
    fontFamily: fonts.bodyBold,
    color: colors.gold,
  },
  lessonTitle: {
    marginTop: 8,
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.cream,
  },
  lessonSub: {
    marginTop: 4,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.sage,
  },
  button: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.gold,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontFamily: fonts.bodyBold, color: colors.forest },
  otherCard: {
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.sage,
  },
  otherTitle: {
    fontSize: 22,
    fontFamily: fonts.heading,
    color: colors.cream,
  },
  otherButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gold,
    alignItems: 'center',
  },
  otherButtonText: {
    fontSize: 15,
    fontFamily: fonts.bodyBold,
    color: colors.gold,
  },
  lockedCard: {
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.sage,
    flexDirection: 'row',
    alignItems: 'center',
    opacity: 0.55,
  },
  lockedText: { flex: 1 },
  lockedTitle: {
    fontSize: 22,
    fontFamily: fonts.heading,
    color: colors.cream,
  },
  badge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  badgeText: {
    fontSize: 11,
    letterSpacing: 1.5,
    fontFamily: fonts.bodyBold,
    color: colors.gold,
  },
});
