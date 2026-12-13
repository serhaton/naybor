/**
 * Açılış introsu: altı kısa sahne, oyunun gerçek tahta bileşeniyle. Her an
 * atlanabilir; Ayarlar'dan yeniden izlenir. Reklam, izin sorusu ya da giriş yok.
 */
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Board } from '@/components/board/Board';
import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Screen } from '@/components/ui';
import { getLevel } from '@/data/levels';
import { compile, type Kind, type Level } from '@/engine';
import { useTranslation, type TranslationKey } from '@/i18n';
import { audio } from '@/services/audio';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { progress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { radius, s, shadow, spacing, useTheme } from '@/theme';

const bobo = (x: number, y: number, want: number) => ({ x, y, kind: 'bobo' as Kind, want });

/** Sahne tahtaları (yalnızca gösterim; kampanya seviyelerinden bağımsız). */
const ROW: Level = { w: 3, h: 1, tiles: [bobo(0, 0, 0), bobo(1, 0, 2), bobo(2, 0, 0)], solution: [1, 0, 2] };
const PAIR: Level = { w: 2, h: 1, tiles: [bobo(0, 0, 1), bobo(1, 0, 1)], solution: [] };
const PLUS: Level = { w: 3, h: 3, tiles: [bobo(1, 0, 1), bobo(0, 1, 1), bobo(1, 1, 1), bobo(2, 1, 1), bobo(1, 2, 1)], solution: [] };
const CROWD: Level = getLevel(8) ?? ROW;

const SCENES = 6;

function levelOf(step: number): Level {
  return step === 0 ? CROWD : step <= 2 ? ROW : step === 3 ? PAIR : PLUS;
}

export function IntroScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [present, setPresent] = useState(() => compile(CROWD).full);
  const [inspected, setInspected] = useState<number | null>(null);

  const level = levelOf(step);
  const compiled = useMemo(() => compile(level), [level]);

  /** Sahneye geçer: her sahne kendi başlangıç durumuyla açılır. */
  const goTo = (target: number) => {
    setStep(target);
    setInspected(null);
    setPresent(compile(levelOf(target)).full);
  };

  // 4. ve 5. sahne kendiliğinden oynar.
  useEffect(() => {
    if (step === 3) {
      const timer = setTimeout(() => {
        setPresent(0b10);
        audio.pop(1);
        setTimeout(() => {
          audio.play('sulk');
          haptics.nope();
        }, 260);
      }, 1500);
      return () => clearTimeout(timer);
    }
    if (step === 4) {
      const timer = setTimeout(() => {
        setInspected(2);
        audio.play('inspect');
      }, 1300);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const finish = (skipped: boolean) => {
    track('intro_end', { skipped, step });
    useSettings.getState().setIntroSeen(true);
    progress.meet('bobo');
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const takeMiddle = () => {
    setPresent(0b101);
    audio.pop(1);
    haptics.tap();
    setStep(2);
  };

  const onTap = (tileIndex: number) => {
    if (step === 1 && tileIndex === 1) takeMiddle();
    else if (step === 2) {
      const bit = compiled.bitOf[tileIndex] as number;
      if (present & (1 << bit)) {
        setPresent(present & ~(1 << bit));
        audio.pop(2);
        haptics.tap();
      }
    }
  };

  const next = () => {
    if (step === 1) takeMiddle();
    else if (step >= SCENES - 1) finish(false);
    else goTo(step + 1);
  };

  const boardWidth = Math.min(width - spacing.md * 2, s(380));
  const boardHeight = Math.min(height * 0.36, s(380));
  const last = step === SCENES - 1;

  return (
    <Screen narrow>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', minHeight: s(48) }}>{last ? null : <BigButton label={t('common.skip')} tone="ghost" compact onPress={() => finish(true)} testID="intro-skip" />}</View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg }}>
        {last ? (
          <Animated.View key="parade" entering={FadeIn.duration(300)} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
            <Naybor kind="kiki" size={s(84)} bare />
            <Naybor kind="bobo" size={s(120)} bare />
            <Naybor kind="pofu" size={s(84)} bare />
          </Animated.View>
        ) : (
          <Animated.View key={`board-${step === 2 ? 1 : step}`} entering={FadeIn.duration(220)} style={{ height: boardHeight, justifyContent: 'center' }}>
            <Board
              compiled={compiled}
              present={present}
              width={boardWidth}
              height={boardHeight}
              inspected={inspected}
              onTap={onTap}
              onInspect={step === 4 ? setInspected : undefined}
              pointer={step === 1 ? { tile: 1 } : step === 3 && present === compiled.full ? { tile: 0 } : step === 4 && inspected === null ? { tile: 2, hold: true } : null}
              appearKey={step === 2 ? 1 : step}
            />
          </Animated.View>
        )}

        <Animated.View key={`text-${step}`} entering={FadeInDown.duration(240)} style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, minHeight: s(96), justifyContent: 'center', alignSelf: 'stretch' }, shadow.card]}>
          <AppText variant={last ? 'title' : 'body'} center accessibilityLiveRegion="polite">
            {t(`intro.${step + 1}` as TranslationKey)}
          </AppText>
        </Animated.View>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: s(8), marginBottom: spacing.md }} accessible accessibilityLabel={`${step + 1} / ${SCENES}`}>
        {Array.from({ length: SCENES }, (_, index) => (
          <View key={index} style={{ width: s(index === step ? 22 : 8), height: s(8), borderRadius: s(4), backgroundColor: index === step ? colors.primary : colors.line }} />
        ))}
      </View>
      <BigButton label={last ? t('intro.start') : step === 1 ? t('intro.tapHere') : step === 4 && inspected === null ? t('intro.holdHere') : t('common.next')} icon={last ? 'play' : undefined} onPress={next} testID="intro-next" />
    </Screen>
  );
}
