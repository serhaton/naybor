/**
 * Dünya haritası: 9 dünya × 40 seviye. Her dünya kendi tonunda bir kart; bulunulan
 * dünya açık gelir, diğerleri dokununca açılır. Büyük seviyeler (her 10.) özel
 * çerçevelidir. Altta banner (öğretici bittiyse ve reklamlar kaldırılmadıysa).
 */
import { router } from 'expo-router';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { AdBanner } from '@/components/game/AdBanner';
import { AppText, Header, Icon, PressableScale, Screen, Stars } from '@/components/ui';
import { isBigLevel } from '@/data/levels';
import { LEVELS_PER_WORLD, WORLDS, WORLD_COUNT, firstLevelOfWorld, worldOf, type Kind } from '@/engine';
import { highestUnlocked, worldCompleted, worldStars } from '@/game/save';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useProgress } from '@/store/progress';
import { fonts, isTablet, radius, s, shadow, spacing, useTheme, worldTints } from '@/theme';

const COLUMNS = isTablet ? 8 : 5;
const WORLD_FACES: Kind[] = ['bobo', 'kiki', 'durbi', 'kaya', 'pofu', 'puf', 'zipzip', 'pofu', 'durbi'];

const LevelNode = memo(function LevelNode({ id, stars, state, accent, onPress, onLocked }: { id: number; stars: number; state: 'done' | 'current' | 'locked'; accent: string; onPress: (id: number) => void; onLocked: (id: number) => void }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const big = isBigLevel(id);
  const locked = state === 'locked';
  return (
    <View style={{ width: `${100 / COLUMNS}%`, alignItems: 'center', paddingVertical: s(5) }}>
      <PressableScale
        onPress={() => (locked ? onLocked(id) : onPress(id))}
        feedback={!locked}
        accessibilityLabel={`${t('common.level', { n: id })}${big ? `, ${t('world.big')}` : ''}${locked ? `, ${t('map.lockedLevel', { n: id - 1 })}` : `, ${stars}/3 ★`}`}
        testID={`level-${id}`}
      >
        <View
          style={{
            width: s(52),
            height: s(52),
            borderRadius: big ? s(16) : s(26),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: locked ? colors.surfaceAlt : state === 'current' ? accent : colors.surface,
            borderWidth: s(big ? 4 : state === 'current' ? 3 : 2),
            borderColor: locked ? colors.line : big ? colors.star : state === 'current' ? colors.ink : accent,
            transform: big ? [{ rotate: '45deg' }] : undefined,
          }}
        >
          <View style={{ transform: big ? [{ rotate: '-45deg' }] : undefined }}>
            {locked ? <Icon name="lock" size={18} color={colors.muted} /> : <AppText style={{ fontFamily: fonts.display, fontSize: s(20), lineHeight: s(26), color: state === 'current' ? '#14263A' : colors.ink }}>{id}</AppText>}
          </View>
        </View>
      </PressableScale>
      <View style={{ height: s(14), justifyContent: 'center' }}>{state === 'done' ? <Stars count={stars} size={11} gap={1} /> : null}</View>
    </View>
  );
});

export function MapScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const save = useProgress((state) => state.save);
  const unlocked = highestUnlocked(save);
  const currentWorld = worldOf(unlocked);
  const [open, setOpen] = useState<number>(currentWorld);
  const [note, setNote] = useState<string | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const list = useRef<FlatList<number>>(null);

  const onPress = useCallback((id: number) => router.push(`/level/${id}`), []);
  const onLocked = useCallback(
    (id: number) => {
      if (noteTimer.current) clearTimeout(noteTimer.current);
      setNote(t('map.lockedLevel', { n: Math.min(id - 1, unlocked) }));
      noteTimer.current = setTimeout(() => setNote(null), 2200);
    },
    [t, unlocked],
  );

  const worlds = useMemo(() => Array.from({ length: WORLD_COUNT }, (_, index) => index + 1), []);

  const renderWorld = useCallback(
    ({ item: world }: { item: number }) => {
      const tint = worldTints[world - 1] as (typeof worldTints)[number];
      const first = firstLevelOfWorld(world);
      const worldOpen = unlocked >= first;
      const expanded = open === world && worldOpen;
      const completed = worldCompleted(save, world);
      const newKind = (WORLDS[world - 1] as (typeof WORLDS)[number]).newKind;
      return (
        <View style={[{ backgroundColor: isDark ? tint.dark : tint.light, borderRadius: radius.lg, marginBottom: spacing.md, overflow: 'hidden', borderWidth: s(2), borderColor: world === currentWorld ? tint.accent : 'transparent' }, shadow.card]}>
          <PressableScale
            onPress={() => {
              if (!worldOpen) {
                onLocked(first);
                return;
              }
              setOpen(expanded ? 0 : world);
            }}
            accessibilityLabel={`${t('world.label', { n: world })}, ${t(`world.${world}` as TranslationKey)}, ${worldOpen ? t('world.progress', { done: completed }) : t('world.locked', { n: LEVELS_PER_WORLD })}`}
            accessibilityState={{ selected: expanded }}
            testID={`world-${world}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, opacity: worldOpen ? 1 : 0.6 }}>
              <View style={{ width: s(56), height: s(56), borderRadius: s(28), backgroundColor: tint.accent, alignItems: 'center', justifyContent: 'center' }}>
                {worldOpen ? <Naybor kind={newKind ?? (WORLD_FACES[world - 1] as Kind)} size={s(46)} bare alive={false} /> : <Icon name="lock" color="#FFFFFF" />}
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={colors.muted}>
                  {t('world.label', { n: world })}
                </AppText>
                <AppText variant="heading" numberOfLines={1}>
                  {t(`world.${world}` as TranslationKey)}
                </AppText>
                <AppText variant="caption" color={colors.muted} numberOfLines={2}>
                  {worldOpen ? `${t('world.progress', { done: completed })} · ★ ${worldStars(save, world)}/120` : t('world.locked', { n: LEVELS_PER_WORLD })}
                </AppText>
              </View>
              {worldOpen ? (
                <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                  <Icon name="chevron" color={colors.muted} size={20} />
                </View>
              ) : null}
            </View>
          </PressableScale>
          {expanded ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.sm, paddingBottom: spacing.md }}>
              {Array.from({ length: LEVELS_PER_WORLD }, (_, index) => {
                const id = first + index;
                const stars = save.stars[String(id)] ?? 0;
                return <LevelNode key={id} id={id} stars={stars} state={id === unlocked && stars === 0 ? 'current' : id <= unlocked ? 'done' : 'locked'} accent={tint.accent} onPress={onPress} onLocked={onLocked} />;
              })}
            </View>
          ) : null}
        </View>
      );
    },
    [colors.muted, currentWorld, isDark, onLocked, onPress, open, save, t, unlocked],
  );

  return (
    <Screen footer={<AdBanner place="map" />}>
      <Header title={t('map.title')} />
      <FlatList
        ref={list}
        data={worlds}
        keyExtractor={(world) => String(world)}
        renderItem={renderWorld}
        extraData={open}
        showsVerticalScrollIndicator={false}
        initialNumToRender={WORLD_COUNT}
        onLayout={() => {
          if (currentWorld > 2) list.current?.scrollToIndex({ index: currentWorld - 1, animated: false, viewPosition: 0 });
        }}
        onScrollToIndexFailed={() => {}}
        contentContainerStyle={{ paddingBottom: spacing.md }}
      />
      {note ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.lg, alignItems: 'center' }}>
          <View style={[{ backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }, shadow.card]}>
            <AppText variant="label" color={colors.bg} accessibilityLiveRegion="polite">
              {note}
            </AppText>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
