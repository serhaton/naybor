/** Ana ekran: devam et, Günün Bulmacası, harita, albüm, ayarlar. Reklam yok. */
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Icon, IconButton, PressableScale, Screen, type IconName } from '@/components/ui';
import { APP_NAME, SCREENSHOT_MODE } from '@/config';
import { CHARACTER_KINDS, LEVEL_COUNT, type Kind } from '@/engine';
import { dailyStreak } from '@/game/daily';
import { completedCount, highestUnlocked, totalScore, totalStars } from '@/game/save';
import { DAILY_UNLOCK_LEVEL, ENDLESS_UNLOCK_LEVEL } from '@/game/unlocks';
import { useTranslation } from '@/i18n';
import { ads } from '@/services/ads';
import { dailyKey } from '@/services/clock';
import { syncDailyRank, useDailyRank } from '@/services/dailyRank';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { fonts, radius, s, shadow, spacing, useTheme } from '@/theme';

function Bobbing({ kind, index, size }: { kind: Kind; index: number; size: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(withDelay(index * 160, withRepeat(withSequence(withTiming(-s(7), { duration: 640 }), withTiming(0, { duration: 640 })), -1, true)));
  }, [index, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View style={style}>
      <Naybor kind={kind} size={size} bare />
    </Animated.View>
  );
}

function ModeCard({ icon, title, subtitle, locked, done, badge, badgeLabel, onPress, testID }: { icon: IconName; title: string; subtitle: string; locked?: boolean; done?: boolean; /** Sağdaki rozet (ör. günün sırası: "#12"). */ badge?: string; badgeLabel?: string; onPress: () => void; testID?: string }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} disabled={locked} accessibilityLabel={`${title}. ${subtitle}${badgeLabel ? `. ${badgeLabel}` : ''}`} testID={testID}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, opacity: locked ? 0.6 : 1 }, shadow.card]}>
        <View style={{ width: s(48), height: s(48), borderRadius: s(24), backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={locked ? 'lock' : done ? 'check' : icon} color={locked ? colors.muted : done ? colors.good : colors.primary} size={26} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="heading" numberOfLines={1}>
            {title}
          </AppText>
          <AppText variant="caption" color={colors.muted} numberOfLines={2}>
            {subtitle}
          </AppText>
        </View>
        {badge ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(4), backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: s(6) }} testID="home-daily-rank">
            <Icon name="trophy" color={colors.onPrimary} size={16} />
            <AppText variant="label" color={colors.onPrimary}>
              {badge}
            </AppText>
          </View>
        ) : null}
        {locked ? null : <Icon name="chevron" color={colors.muted} size={20} />}
      </View>
    </PressableScale>
  );
}

export function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const save = useProgress((state) => state.save);
  const introSeen = useSettings((state) => state.introSeen);

  const done = completedCount(save);
  const next = highestUnlocked(save);
  const allDone = done >= LEVEL_COUNT;
  const today = dailyKey();
  const streak = dailyStreak(save.daily, today);
  const dailyOpen = done >= DAILY_UNLOCK_LEVEL;
  const endlessOpen = done >= ENDLESS_UNLOCK_LEVEL;
  const dailyDone = !!save.daily[today];
  const rank = useDailyRank();
  const todayRank = dailyDone && rank.dateKey === today ? rank.rank : null;

  // iOS izin soruları intro biter bitmez burada sorulur; reklam SDK'sı öğretici bittiyse başlar.
  useFocusEffect(
    useCallback(() => {
      if (introSeen) ads.askPermissions();
      ads.maybeStart(done);
      // Günün sırası: başkaları da oynadıkça değişir, ana ekrana her dönüşte tazelenir.
      void syncDailyRank();
    }, [done, introSeen]),
  );

  if (!introSeen && !SCREENSHOT_MODE) return <Redirect href="/intro" />;

  const parade: Kind[] = save.met.filter((kind): kind is Kind => kind !== 'kaya').length >= 2 ? CHARACTER_KINDS.filter((kind) => save.met.includes(kind)) : ['bobo', 'kiki'];
  const size = Math.min(s(76), (s(340) - spacing.sm * (parade.length - 1)) / parade.length);

  return (
    <Screen narrow>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(4), backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: s(6) }} accessible accessibilityLabel={t('home.stars', { n: totalStars(save) })}>
          <Icon name="star" color={colors.star} size={18} />
          <AppText variant="label">{totalStars(save)}</AppText>
        </View>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: s(6) }} accessible accessibilityLabel={t('home.score', { n: totalScore(save) })}>
          <AppText variant="label">{totalScore(save)}</AppText>
        </View>
        <View style={{ flex: 1 }} />
        <IconButton icon="settings" label={t('home.settings')} onPress={() => router.push('/settings')} />
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md }} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, height: s(92) }}>
            {parade.map((kind, index) => (
              <Bobbing key={kind} kind={kind} index={index} size={size} />
            ))}
          </View>
          <AppText style={{ fontFamily: fonts.display, fontSize: s(64), lineHeight: s(74), color: colors.ink }} accessibilityRole="header">
            {APP_NAME}
          </AppText>
          <AppText variant="body" color={colors.muted}>
            {t('home.tagline')}
          </AppText>
        </View>

        {allDone ? (
          <>
            <AppText variant="body" center>
              {t('home.allDone')}
            </AppText>
            <BigButton label={t('home.map')} icon="map" onPress={() => router.push('/map')} testID="home-play" />
          </>
        ) : (
          <BigButton label={done === 0 ? t('home.start') : t('home.continue')} sublabel={t('common.level', { n: next })} icon="play" onPress={() => router.push(`/level/${next}`)} testID="home-play" />
        )}

        <ModeCard
          icon="calendar"
          title={t('home.daily')}
          subtitle={!dailyOpen ? t('home.dailyLocked', { n: DAILY_UNLOCK_LEVEL }) : dailyDone ? `${t('home.dailyDone')} · ${t('home.streak', { n: streak })}` : streak > 0 ? t('home.streak', { n: streak }) : t('daily.subtitle')}
          locked={!dailyOpen}
          done={dailyDone}
          badge={todayRank ? `#${todayRank}` : undefined}
          badgeLabel={todayRank ? t('home.dailyRank', { n: todayRank }) : undefined}
          onPress={() => router.push('/daily')}
          testID="home-daily"
        />
        {endlessOpen ? <ModeCard icon="infinity" title={t('home.endless')} subtitle={t('endless.subtitle')} onPress={() => router.push('/endless')} testID="home-endless" /> : null}

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <BigButton label={t('home.map')} icon="map" tone="secondary" compact style={{ flex: 1 }} onPress={() => router.push('/map')} testID="home-map" />
          <BigButton label={t('home.album')} icon="album" tone="secondary" compact style={{ flex: 1 }} onPress={() => router.push('/album')} testID="home-album" />
        </View>
        {!endlessOpen && done >= DAILY_UNLOCK_LEVEL ? (
          <AppText variant="caption" color={colors.muted} center>
            {`${t('home.endless')}: ${t('home.endlessLocked', { n: ENDLESS_UNLOCK_LEVEL })}`}
          </AppText>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
