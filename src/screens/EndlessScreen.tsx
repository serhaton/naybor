/** Sonsuz mod: tanışılan türlerle, seçilen zorlukta cihazda üretilen tahtalar. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Header, Screen } from '@/components/ui';
import { CHARACTER_KINDS, ENDLESS_DIFFICULTIES, endlessPuzzle, seedFromString, type EndlessDifficulty, type Level } from '@/engine';
import { useTranslation, type TranslationKey } from '@/i18n';
import { GameScreen } from '@/screens/GameScreen';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { s, spacing, useTheme } from '@/theme';

export function EndlessScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const wins = useProgress((state) => state.save.counters.endlessWins);
  return (
    <Screen narrow>
      <Header title={t('endless.title')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={{ alignItems: 'center' }}>
          <Naybor kind="zipzip" size={s(120)} bare />
        </View>
        <AppText variant="body" color={colors.muted} center>
          {t('endless.subtitle')}
        </AppText>
        {ENDLESS_DIFFICULTIES.map((difficulty, index) => (
          <BigButton key={difficulty} label={t(`endless.${difficulty}` as TranslationKey)} tone={index === 0 ? 'primary' : 'secondary'} onPress={() => router.push(`/endless/play?d=${difficulty}`)} testID={`endless-${difficulty}`} />
        ))}
        <AppText variant="caption" color={colors.muted} center>
          {t('endless.wins', { n: wins })}
        </AppText>
      </ScrollView>
    </Screen>
  );
}

export function EndlessPlayScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ d?: string }>();
  const difficulty: EndlessDifficulty = (ENDLESS_DIFFICULTIES as readonly string[]).includes(params.d ?? '') ? (params.d as EndlessDifficulty) : 'easy';
  const [round, setRound] = useState(() => useSettings.getState().endlessPlayed);
  const [loaded, setLoaded] = useState<{ round: number; level: Level | null } | null>(null);
  // undefined = hazırlanıyor, null = üretilemedi.
  const level: Level | null | undefined = loaded?.round === round ? loaded.level : undefined;

  useEffect(() => {
    const timer = setTimeout(() => {
      const met = useProgress.getState().save.met;
      const known = CHARACTER_KINDS.filter((kind) => met.includes(kind));
      // Üretici bu tohumda aralığa giremezse sıradaki tohumlar denenir.
      for (let extra = 0; extra < 4; extra++) {
        const puzzle = endlessPuzzle(difficulty, known, met.includes('kaya'), seedFromString(`naybor-endless-${difficulty}-${round}-${extra}`));
        if (puzzle) {
          setLoaded({ round, level: puzzle.level });
          return;
        }
      }
      setLoaded({ round, level: null });
    }, 40);
    return () => clearTimeout(timer);
  }, [difficulty, round]);

  if (!level) {
    return (
      <Screen>
        <Header title={t('endless.title')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <Naybor kind="zipzip" size={s(110)} bare />
          <AppText variant="body" color={level === null ? colors.accent : colors.muted} center>
            {level === null ? t('daily.failed') : t('common.loading')}
          </AppText>
          {level === null ? <BigButton label={t('common.error.retry')} icon="restart" onPress={() => setRound((value) => value + 1)} /> : null}
        </View>
      </Screen>
    );
  }
  return (
    <GameScreen
      key={round}
      mode="endless"
      level={level}
      difficulty={difficulty}
      onAnother={() => {
        useSettings.getState().bumpEndless();
        setRound((value) => value + 1);
      }}
    />
  );
}
