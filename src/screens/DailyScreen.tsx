/** Günün Bulmacası: herkese aynı tahta, günde bir. Seri, paylaşım; bildirim yok. */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Share, View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { ReminderOffer } from '@/components/game/ReminderOffer';
import { AppText, BigButton, Header, Icon, PressableScale, Screen, Stars } from '@/components/ui';
import { SITE_URL } from '@/config';
import { KINDS, type Kind, type Level } from '@/engine';
import { dailyTimeBoards } from '@/game/achievements';
import { dailyNumber, dailyStreak, shareText } from '@/game/daily';
import { loadDailyLevel, loadDailyTime } from '@/game/dailyLocal';
import { useTranslation } from '@/i18n';
import { track } from '@/services/analytics';
import { dailyKey, untilNextDaily } from '@/services/clock';
import { syncDailyRank, useDailyRank } from '@/services/dailyRank';
import { gameCenter } from '@/services/gameCenter';
import { GameScreen, formatDuration } from '@/screens/GameScreen';
import { useProgress } from '@/store/progress';
import { radius, s, shadow, spacing, useTheme } from '@/theme';

function countdown(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function DailyScreen({ demoLevel }: { demoLevel?: Level }) {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const save = useProgress((state) => state.save);
  const [today, setToday] = useState(dailyKey());
  const [left, setLeft] = useState(untilNextDaily());
  const [loaded, setLoaded] = useState<{ dateKey: string; level: Level | null } | null>(null);
  // undefined = hazırlanıyor, null = üretilemedi.
  const level: Level | null | undefined = demoLevel ?? (loaded?.dateKey === today ? loaded.level : undefined);

  // Gün döndüyse (gece yarısı ya da uygulama arkadan dönünce) ekran yenilenir.
  useFocusEffect(
    useCallback(() => {
      const tick = () => {
        setToday(dailyKey());
        setLeft(untilNextDaily());
      };
      tick();
      // Günün sırası başkaları oynadıkça değişir: ekrana her dönüşte tazelenir.
      void syncDailyRank();
      const timer = setInterval(tick, 20_000);
      return () => clearInterval(timer);
    }, []),
  );

  // Tahta cihazda üretilir (tarih tohumlu). Ekran çizildikten sonra hesaplanır.
  useEffect(() => {
    if (demoLevel) return;
    const timer = setTimeout(() => setLoaded({ dateKey: today, level: loadDailyLevel(today) }), 60);
    return () => clearTimeout(timer);
  }, [today, demoLevel]);

  const result = save.daily[today];
  const streak = dailyStreak(save.daily, today);
  const cast: Kind[] = level ? KINDS.filter((kind) => level.tiles.some((tile) => tile.kind === kind)) : [];

  // Süre cihazda saklanır; sıra oyun servisinden gelir (giriş yoksa görünmez).
  const time = result ? loadDailyTime(today) : null;
  const rank = useDailyRank();
  const todayRank = result && rank.dateKey === today ? rank.rank : null;

  const onShare = () => {
    if (!result) return;
    track('share', { content_type: 'daily_result' });
    Share.share({ message: shareText({ title: t('daily.share.title'), dateKey: today, result, timeMs: time?.ms, rank: todayRank, labels: { points: t('daily.share.points'), minutes: t('daily.share.min'), seconds: t('daily.share.sec') }, streak, streakLabel: t('daily.days'), url: `${SITE_URL}/get/?l=${language}` }) }).catch(() => {});
  };

  return (
    <Screen narrow>
      <Header title={t('daily.title')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', gap: spacing.sm }, shadow.card]}>
          <AppText variant="label" color={colors.muted}>
            {t('daily.number', { n: dailyNumber(today) })}
          </AppText>
          <AppText variant="body" color={colors.muted} center>
            {t('daily.subtitle')}
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm, minHeight: s(60), alignItems: 'center' }} accessible accessibilityLabel={t('daily.cast')}>
            {level === undefined ? (
              <AppText variant="caption" color={colors.muted}>
                {t('common.loading')}
              </AppText>
            ) : (
              cast.map((kind) => <Naybor key={kind} kind={kind} size={s(cast.length > 5 ? 44 : 54)} bare />)
            )}
          </View>
          {result ? (
            <>
              <Stars count={result.stars} size={34} gap={6} />
              <AppText variant="heading" color={colors.good} center>
                {t('daily.done')}
              </AppText>
              <AppText variant="display">{result.score}</AppText>
              {time ? (
                <AppText variant="label" color={colors.muted}>
                  {t('complete.time', { time: formatDuration(time.ms) })}
                </AppText>
              ) : null}
              {todayRank ? (
                // Dokununca oyuncunun zorluk kademesindeki günlük süre tablosu bugünün sıralamasıyla açılır.
                <PressableScale
                  accessibilityLabel={t('home.dailyRank', { n: todayRank })}
                  accessibilityHint={t('daily.rankOpen')}
                  onPress={() => {
                    if (rank.assist) void gameCenter.showLeaderboard(dailyTimeBoards[rank.assist], true);
                  }}
                  testID="daily-rank"
                  style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: s(6) }}
                >
                  {/* PressableScale içeriği kendi kutusuna sarar: satır düzeni içeride kurulur. */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(6) }}>
                    <Icon name="trophy" color={colors.primary} size={20} />
                    <AppText variant="label" numberOfLines={1}>
                      {t('home.dailyRank', { n: todayRank })}
                    </AppText>
                    <Icon name="chevron" color={colors.muted} size={16} />
                  </View>
                </PressableScale>
              ) : null}
            </>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          {[
            { label: t('daily.streak'), value: streak },
            { label: t('daily.best'), value: Math.max(save.bestStreak, streak) },
          ].map((item) => (
            <View key={item.label} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' }} accessible accessibilityLabel={`${item.label}: ${item.value} ${t('daily.days')}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(4) }}>
                <Icon name="flame" color={colors.primary} filled size={22} />
                <AppText variant="title">{item.value}</AppText>
              </View>
              <AppText variant="caption" color={colors.muted} center>
                {item.label}
              </AppText>
            </View>
          ))}
        </View>

        {level === null ? (
          <>
            <AppText variant="body" color={colors.accent} center>
              {t('daily.failed')}
            </AppText>
            <BigButton label={t('common.error.retry')} icon="restart" onPress={() => setLoaded({ dateKey: today, level: loadDailyLevel(today) })} />
          </>
        ) : result ? (
          <>
            <BigButton label={t('complete.share')} icon="share" onPress={onShare} testID="daily-share" />
            <ReminderOffer />
            <BigButton label={t('daily.again')} icon="restart" tone="secondary" compact disabled={!level} onPress={() => router.push('/daily/play')} />
            <AppText variant="caption" color={colors.muted} center>
              {t('daily.againHint')}
            </AppText>
            <AppText variant="label" color={colors.muted} center>
              {t('daily.next', { time: countdown(left) })}
            </AppText>
          </>
        ) : (
          <BigButton label={t('daily.play')} icon="play" disabled={!level} busy={level === undefined} onPress={() => router.push('/daily/play')} testID="daily-play" />
        )}
      </ScrollView>
    </Screen>
  );
}

/** Bulmacanın oynandığı ekran. İlk çözüm geçerlidir; sonraki turlar sayılmayan alıştırmadır (süre tutulmaz). */
export function DailyPlayScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [today] = useState(dailyKey());
  const [solved] = useState(() => !!useProgress.getState().save.daily[dailyKey()]);
  // Bitince "Tekrar oyna": ekran alıştırma turu olarak yeniden kurulur.
  const [round, setRound] = useState(0);
  const [level, setLevel] = useState<Level | null | undefined>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => setLevel(loadDailyLevel(today)), 30);
    return () => clearTimeout(timer);
  }, [today]);

  if (!level) {
    return (
      <Screen>
        <Header title={t('daily.title')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <Naybor kind="bobo" size={s(110)} bare />
          <AppText variant="body" color={level === null ? colors.accent : colors.muted} center>
            {level === null ? t('daily.failed') : t('common.loading')}
          </AppText>
        </View>
      </Screen>
    );
  }
  return <GameScreen key={round} mode="daily" level={level} dateKey={today} practice={solved || round > 0} onPractice={() => setRound((value) => value + 1)} />;
}
