/** Albüm: tanışılan karakterler, kuralları ve küçük hikâyeleri; altında başarımlar. */
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { AchievementIcon, achievementDesc, achievementName } from '@/components/game/AchievementToast';
import { CountDiagram } from '@/components/game/CountDiagram';
import { AppText, BigButton, Header, Icon, PressableScale, Screen, Sheet } from '@/components/ui';
import { FIRST_LEVEL_OF, KINDS, type Kind } from '@/engine';
import { achievements } from '@/game/achievements';
import { totalHome } from '@/game/save';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useProgress } from '@/store/progress';
import { isTablet, kindColors, radius, s, shadow, spacing, useTheme } from '@/theme';

export function AlbumScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const save = useProgress((state) => state.save);
  const [detail, setDetail] = useState<Kind | null>(null);
  const columns = isTablet ? 4 : 2;
  const earned = achievements.filter((a) => save.achievements.includes(a.id)).length;

  return (
    <Screen
      overlay={
        detail ? (
          <Sheet onDismiss={() => setDetail(null)}>
            <View style={{ alignItems: 'center', backgroundColor: isDark ? colors.surfaceAlt : `${kindColors[detail].body}55`, borderRadius: radius.lg, paddingVertical: spacing.md }}>
              <Naybor kind={detail} size={s(140)} bare />
            </View>
            <AppText variant="title" center accessibilityRole="header">
              {t(`kind.${detail}` as TranslationKey)}
            </AppText>
            <AppText variant="label" color={colors.muted} center>
              {t('album.counts')}
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <CountDiagram kind={detail} size={s(96)} />
              <AppText variant="body" style={{ flex: 1 }}>
                {t(`kind.${detail}.rule` as TranslationKey)}
              </AppText>
            </View>
            <AppText variant="body" color={colors.muted} center>
              {t(`kind.${detail}.story` as TranslationKey)}
            </AppText>
            {detail !== 'kaya' ? (
              <AppText variant="label" color={colors.good} center>
                {t('kind.homeCount', { n: save.home[detail] ?? 0 })}
              </AppText>
            ) : null}
            <BigButton label={t('common.close')} tone="secondary" compact onPress={() => setDetail(null)} />
          </Sheet>
        ) : null
      }
    >
      <Header title={t('album.title')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.lg, gap: spacing.md }}>
        <AppText variant="body" color={colors.muted}>
          {`${t('album.subtitle')} · ${t('album.total', { n: totalHome(save) })}`}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs }}>
          {KINDS.map((kind) => {
            const known = save.met.includes(kind);
            return (
              <View key={kind} style={{ width: `${100 / columns}%`, padding: spacing.xs }}>
                <PressableScale onPress={() => setDetail(kind)} disabled={!known} accessibilityLabel={known ? `${t(`kind.${kind}` as TranslationKey)}. ${t(`kind.${kind}.rule` as TranslationKey)}` : `${t('kind.unknown')}. ${t('kind.unknownHint', { n: FIRST_LEVEL_OF[kind] })}`} testID={`album-${kind}`}>
                  <View style={[{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', gap: spacing.xs, minHeight: s(190) }, shadow.card]}>
                    {known ? (
                      <Naybor kind={kind} size={s(88)} bare />
                    ) : (
                      <View style={{ width: s(88), height: s(88), borderRadius: s(30), backgroundColor: colors.slot, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="lock" color={colors.muted} size={28} />
                      </View>
                    )}
                    <AppText variant="heading" numberOfLines={1}>
                      {known ? t(`kind.${kind}` as TranslationKey) : t('kind.unknown')}
                    </AppText>
                    <AppText variant="caption" color={colors.muted} center numberOfLines={5}>
                      {known ? (kind === 'kaya' ? t('kind.kaya.rule') : t('kind.homeCount', { n: save.home[kind] ?? 0 })) : t('kind.unknownHint', { n: FIRST_LEVEL_OF[kind] })}
                    </AppText>
                  </View>
                </PressableScale>
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.sm }}>
          <AppText variant="heading" accessibilityRole="header">
            {t('album.achievements')}
          </AppText>
          <AppText variant="label" color={colors.muted}>
            {t('album.achievementsCount', { done: earned, total: achievements.length })}
          </AppText>
        </View>
        {achievements.map((achievement) => {
          const has = save.achievements.includes(achievement.id);
          return (
            <View key={achievement.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm, paddingHorizontal: spacing.md, opacity: has ? 1 : 0.55 }} accessible accessibilityLabel={`${achievementName(achievement, t)}. ${achievementDesc(achievement, t)}${has ? '. ✓' : ''}`}>
              <View style={{ width: s(44), height: s(44), alignItems: 'center', justifyContent: 'center' }}>
                <AchievementIcon icon={achievement.icon} size={40} color={has ? colors.star : colors.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{achievementName(achievement, t)}</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {achievementDesc(achievement, t)}
                </AppText>
              </View>
              {has ? <Icon name="check" color={colors.good} size={22} /> : null}
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
