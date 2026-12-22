/**
 * Oyun ekranı: kampanya seviyeleri, Günün Bulmacası ve Sonsuz mod aynı ekranı
 * kullanır. Tahta + üst bilgi + alt düğmeler; tanışma kartı, çıkmaz, ipucu,
 * duraklatma ve seviye sonu pencereleri burada yönetilir.
 *
 * Reklam kuralları: "Baştan" her zaman anında ve reklamsızdır. Ödüllü reklamlar
 * yalnızca oyuncu isterse açılır. Geçiş reklamı yalnızca başarıyla biten bir
 * seviyeden "Sonraki"ye geçerken, kural tutuyorsa gösterilir (services/ads.ts).
 */
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Share, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, Keyframe, ZoomIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Board } from '@/components/board/Board';
import { AdBanner } from '@/components/game/AdBanner';
import { Confetti } from '@/components/game/Confetti';
import { ControlButton } from '@/components/game/ControlButton';
import { HowToSheet } from '@/components/game/HowToSheet';
import { MeetCard } from '@/components/game/MeetCard';
import { ReminderOffer } from '@/components/game/ReminderOffer';
import { TipBubble } from '@/components/game/TipBubble';
import { AppText, BigButton, Icon, IconButton, Screen, Sheet, Stars } from '@/components/ui';
import { DEV_TOOLS, SCREENSHOT_MODE, SITE_URL } from '@/config';
import { isBigLevel } from '@/data/levels';
import { HELP, LEVEL_COUNT, TUTORIAL_LEVELS, compile, countOf, createSolver, finalScore, readyMask, worldOf, type EndlessDifficulty, type Kind, type Level, type Tile } from '@/engine';
import { dailyStreak, shareText } from '@/game/daily';
import { dailyStartedAt, endDailyRun, loadDailyTime, recordDailyTime } from '@/game/dailyLocal';
import { freePerDay, helpLeft } from '@/game/helpRights';
import { applyHint, canUndo, remaining, rescue, startSession, starsOf, tapBit, undo, type Session } from '@/game/session';
import { HOLD_LEVEL, POINTER_LEVELS, nearCharacterIntro, tipFor, unmetKinds } from '@/game/tips';
import { useTranslation, type TranslationKey } from '@/i18n';
import { hasNoAds } from '@/data/products';
import { ads } from '@/services/ads';
import { track, type PlayMode } from '@/services/analytics';
import { audio } from '@/services/audio';
import { todayKey } from '@/services/clock';
import { syncDailyRank, useDailyRank } from '@/services/dailyRank';
import { useStore } from '@/services/store';
import { devDriver, useDevDriver } from '@/services/devDriver';
import { haptics } from '@/services/haptics';
import { music } from '@/services/music';
import { review } from '@/services/review';
import { progress } from '@/store/progress';
import { LATE_WARNING_MOVES, useSettings, warningMode } from '@/store/settings';
import { radius, s, shadow, spacing, useTheme, worldTints } from '@/theme';

export interface GameDemo {
  /** Bilinen çözümden bu kadar hamle oynanmış halde açılır. */
  moves?: number;
  /** Bu karakter incelenir halde durur (tiles dizini). */
  inspect?: number;
  /** Seviye sonu kartı açık gelir. */
  complete?: boolean;
  /** Bu türün tanışma kartı açık gelir. */
  meet?: Kind;
}

export interface GameScreenProps {
  mode: 'campaign' | 'daily' | 'endless';
  level: Level;
  /** Kampanya: seviye numarası. */
  levelId?: number;
  /** Günün Bulmacası: tarih. */
  dateKey?: string;
  /** Günün Bulmacası çözüldükten sonra yeniden bakma: sonuç kaydedilmez. */
  practice?: boolean;
  difficulty?: EndlessDifficulty;
  /** Sonsuz mod: "Bir tane daha". */
  onAnother?: () => void;
  /** Günün Bulmacası bittikten sonra "Tekrar oyna": sonucu sayılmayan yeni bir tur açar. */
  onPractice?: () => void;
  demo?: GameDemo;
}

type SheetName = 'none' | 'meet' | 'pause' | 'howto' | 'hint' | 'undo' | 'stuck' | 'complete';

interface Outcome {
  stars: 1 | 2 | 3;
  score: number;
  best: boolean;
  doubled: boolean;
  streak: number;
  /** Günün Bulmacası: ilk açılıştan bitişe süre (ms); yoksa 0. */
  timeMs: number;
}

/** Şimdiki zaman (ms). */
const clock = (): number => Date.now();

const MESSAGE_MS = 3600;
const SOLVER_BUDGET = 200_000;

function demoSession(session: Session, level: Level, c: ReturnType<typeof compile>, moves: number): Session {
  let current = session;
  let now = 1000;
  for (const tileIndex of level.solution.slice(0, moves)) {
    current = tapBit(current, c, c.bitOf[tileIndex] as number, now).session;
    now += 900;
  }
  return current;
}

export function GameScreen({ mode, level, levelId = 0, dateKey = '', practice = false, difficulty, onAnother, onPractice, demo }: GameScreenProps) {
  const { t, language } = useTranslation();
  const { colors, isDark } = useTheme();
  const settings = useSettings();
  const noAds = hasNoAds(useStore((state) => state.entitlements));

  const compiled = useMemo(() => compile(level), [level]);
  const solver = useMemo(() => createSolver(compiled, SOLVER_BUDGET), [compiled]);
  const tutorial = mode === 'campaign' && levelId <= TUTORIAL_LEVELS;
  const world = mode === 'campaign' ? worldOf(levelId) : 0;
  // Geri alma oturumda sınırsızdır; günlük hak havuzunu bu ekran denetler (game/helpRights.ts).
  const rules = useMemo(() => ({ unlimitedUndo: true, freeUndos: 0 }), []);

  const [session, setSession] = useState<Session>(() => {
    const fresh = startSession(compiled, rules);
    return demo?.moves ? demoSession(fresh, level, compiled, demo.moves) : fresh;
  });
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState<SheetName>(demo?.complete ? 'complete' : 'none');
  const [meetQueue, setMeetQueue] = useState<Kind[]>(() => {
    if (demo?.meet) return [demo.meet];
    if (demo) return [];
    const unmet = unmetKinds(level, progress.get().met);
    // Bobo introda tanıtıldı: kartsız albüme girer.
    return unmet.filter((kind) => kind !== 'bobo');
  });
  const [inspected, setInspected] = useState<number | null>(demo?.inspect ?? null);
  const [message, setMessage] = useState<{
    text: string;
    tone: 'info' | 'warn';
  } | null>(null);
  const [shake, setShake] = useState<{ tile: number; serial: number } | null>(null);
  const [warn, setWarn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(
    demo?.complete
      ? {
          stars: 3,
          score: finalScore(session.points, 3, false),
          best: false,
          doubled: false,
          streak: 0,
          timeMs: 0,
        }
      : null,
  );
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [inspectedOnce, setInspectedOnce] = useState(false);

  const startedAt = useRef(0);
  const finished = useRef(false);
  const rewardedShown = useRef(false);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaving = useRef(false);

  // Bobo albüme sessizce girer; reklamlar öğretici bittikten sonra, tanışma seviyelerinin dışında başlar.
  useEffect(() => {
    if (demo) return;
    if (level.tiles.some((tile) => tile.kind === 'bobo')) progress.meet('bobo');
    if (mode !== 'campaign' || (levelId >= 10 && !nearCharacterIntro(levelId))) ads.maybeStart(Object.keys(progress.get().stars).length);
  }, [demo, level, levelId, mode]);

  useEffect(() => music.play(mode === 'daily' ? 'daily' : 'play'), [mode]);
  useEffect(() => {
    startedAt.current = clock();
  }, []);
  // Günün Bulmacası'nın saati tur açılınca başlar ve cihazda saklanır (çıkıp girmek sıfırlamaz).
  const timed = mode === 'daily' && !practice && !demo;
  // Alıştırma turunda sayaç işlemez: yerinde ilk çözümün (geçerli olan) süresi durur.
  const [firstTime] = useState(() => (mode === 'daily' && practice && !demo ? (loadDailyTime(dateKey)?.ms ?? 0) : 0));
  // Saat, tanışma kartlarının (eğitim pencereleri) sonuncusu kapanınca başlar; o zamana dek 0 (başlamadı).
  const [dailyStart, setDailyStart] = useState(() => (timed && meetQueue.length === 0 ? dailyStartedAt(dateKey, clock()) : 0));

  const say = (text: string, tone: 'info' | 'warn' = 'info') => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ text, tone });
    messageTimer.current = setTimeout(() => setMessage(null), MESSAGE_MS);
  };
  useEffect(
    () => () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
      // Ekrandan çıkıldıysa bekleyen reklam başka bir ekranın üstüne açılmasın.
      ads.cancelRewarded();
    },
    [],
  );

  // Çıkmaz penceresi yalnızca durum gerçekten çıkmazken görünür (geri alınca kendiliğinden kapanır).
  const activeSheet: SheetName = meetQueue.length > 0 ? 'meet' : sheet === 'stuck' && session.status !== 'stuck' ? 'none' : sheet;
  const playing = session.status === 'playing' && activeSheet === 'none';
  // Öğretici seviyeler nokta ve gülümsemeyle öğretir: Usta kipi orada Normal gibi davranır.
  const assist = tutorial && settings.assist === 'master' ? 'normal' : settings.assist;
  const warning = tutorial ? 'never' : warningMode(settings.earlyWarning, mode === 'campaign' ? world : 9);
  const dayKey = todayKey();
  // Öğretici seviyelerde ve sayılmayan alıştırma turunda haklar sınırsızdır.
  const unlimitedHelp = tutorial || practice;
  const hintsLeft = unlimitedHelp ? Infinity : helpLeft(settings.help, 'hint', dayKey, freePerDay('hint', noAds));
  // "Reklamları kaldır" sahiplerinde geri alma sınırsızdır; ipucu kuralı değişmez.
  const unlimitedUndo = unlimitedHelp || noAds;
  const undosLeft = unlimitedUndo ? Infinity : helpLeft(settings.help, 'undo', dayKey, freePerDay('undo', noAds));
  const tiles = level.tiles;
  const nameOf = (kind: Kind) => t(`kind.${kind}` as TranslationKey);

  // --- Ölçüm: tahtayı tanımlayan ortak alanlar ---
  const board = {
    mode: mode as PlayMode,
    level: mode === 'campaign' ? levelId : 0,
    world,
    difficulty: difficulty ?? '',
    assist,
  };
  const seconds = () => Math.round((clock() - startedAt.current) / 1000);
  // Çıkışta (bileşen kapanırken) son durum okunur.
  const live = useRef({ session, attempt, board });
  useEffect(() => {
    live.current = { session, attempt, board };
  });
  useEffect(() => {
    if (demo) return;
    track('level_start', { ...live.current.board, attempt: 0, practice });
    return () => {
      if (finished.current) return;
      const { session: last, attempt: tries, board: info } = live.current;
      track('level_quit', { ...info, remaining: remaining(last), moves: last.moves, attempt: tries, seconds: seconds(), practice });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Hamle sonrası: kazanma, çıkmaz, erken uyarı ---
  useEffect(() => {
    if (demo) return;
    if (session.status === 'won') {
      if (finished.current) return;
      finished.current = true;
      ads.cancelRewarded();
      const stars = starsOf(session, compiled);
      const score = finalScore(session.points, stars, false);
      let best = false;
      let streak = 0;
      let timeMs = 0;
      if (!practice) {
        progress.addHome(tiles.filter((tile) => tile.kind !== 'kaya').map((tile) => tile.kind));
        progress.noteCombo(session.maxCombo);
      }
      if (mode === 'campaign') {
        const result = progress.completeLevel({
          levelId,
          stars,
          score,
          noUndo: session.undosUsed === 0,
          durationMs: clock() - startedAt.current,
          restarts: attempt,
          hard: assist === 'master',
          flawless: session.moves === compiled.n && session.hintsUsed === 0 && session.rescues === 0,
        });
        best = result.improved && !result.firstTime;
      } else if (mode === 'daily' && !practice) {
        progress.completeDaily(dateKey, {
          stars,
          score,
          trail: session.trail,
          tries: 1,
        });
        streak = dailyStreak(progress.get().daily, dateKey);
        // İlk çözümün süresi oyuncunun zorluk kademesindeki günlük tabloya girer.
        timeMs = Math.max(1000, clock() - dailyStart);
        recordDailyTime(dateKey, settings.assist, timeMs);
        endDailyRun();
        void syncDailyRank();
      } else if (mode === 'endless') {
        progress.completeEndless();
      }
      setOutcome({ stars, score, best, doubled: false, streak, timeMs });
      track('level_complete', {
        ...board,
        stars,
        score,
        moves: session.moves,
        par: compiled.n,
        hints: session.hintsUsed,
        undos: session.undosUsed,
        rescues: session.rescues,
        attempt,
        seconds: seconds(),
        max_combo: session.maxCombo,
        practice,
        streak,
      });
      const timer = setTimeout(() => {
        audio.play(mode === 'campaign' && isBigLevel(levelId) ? 'bigwin' : 'win');
        haptics.success();
        setSheet('complete');
      }, 620);
      return () => clearTimeout(timer);
    }
    if (session.status === 'stuck') {
      track('level_stuck', { ...board, reason: session.stuckReason ?? '', remaining: remaining(session), moves: session.moves });
      audio.play('sulk');
      haptics.nope();
      const timer = setTimeout(() => {
        audio.play('stuck');
        setSheet('stuck');
      }, 760);
      return () => clearTimeout(timer);
    }
    setWarn(false);
    if (warning === 'never' || session.history.length === 0) return;
    // Gecikmeli kipte: çözümsüz hale geldikten sonra birkaç hamle daha yapılmış olmalı.
    const before = warning === 'late' ? session.history[session.history.length - LATE_WARNING_MOVES] : undefined;
    if (warning === 'late' && !before) return;
    // Çözücü ağır olabilir: çıkış animasyonu başladıktan sonra sorulur.
    const timer = setTimeout(() => {
      if (solver.solvable(session.present) === false && (!before || solver.solvable(before.present) === false)) {
        setWarn(true);
        haptics.bump();
        say(t('game.warning'), 'warn');
      }
    }, 90);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.present, session.status]);

  // --- Dokunma ve inceleme ---
  const onTap = (tileIndex: number) => {
    if (session.status !== 'playing') return;
    const tile = tiles[tileIndex] as Tile;
    const bit = compiled.bitOf[tileIndex] as number;
    if (bit < 0) {
      setShake((previous) => ({
        tile: tileIndex,
        serial: (previous?.serial ?? 0) + 1,
      }));
      say(t('game.inspect.rock'));
      return;
    }
    const { session: next, result } = tapBit(session, compiled, bit, clock());
    if (result === 'removed') {
      audio.pop(next.combo);
      haptics.tap();
      setSession(next);
      setMessage(null);
      return;
    }
    if (result === 'crowded') {
      const count = countOf(compiled, bit, session.present);
      audio.play('nope');
      haptics.nope();
      setShake((previous) => ({
        tile: tileIndex,
        serial: (previous?.serial ?? 0) + 1,
      }));
      say(
        assist === 'master'
          ? t('game.notReady.plain', { name: nameOf(tile.kind) })
          : t('game.notReady.crowded', {
              name: nameOf(tile.kind),
              want: tile.want,
              count,
              extra: count - tile.want,
            }),
      );
    }
  };

  const onInspect = (tileIndex: number | null) => {
    if (demo?.inspect !== undefined) return;
    setInspected(tileIndex);
    if (tileIndex === null) return;
    audio.play('inspect');
    haptics.select();
    setInspectedOnce(true);
    progress.noteInspect();
  };

  const inspectText = (() => {
    if (inspected === null) return null;
    const tile = tiles[inspected] as Tile;
    const bit = compiled.bitOf[inspected] as number;
    if (bit < 0) return t('game.inspect.rock');
    const count = countOf(compiled, bit, session.present);
    const params = {
      name: nameOf(tile.kind),
      want: tile.want,
      count,
      extra: count - tile.want,
    };
    if (assist === 'master' && count >= tile.want) return t('game.inspect.plain', params);
    if (count === tile.want) return t('game.inspect.ready', params);
    return count > tile.want ? t('game.inspect.crowded', params) : t('game.inspect.locked', params);
  })();

  // --- Ödüllü reklam (yalnızca oyuncu isterse) ---
  const watch = async (placement: 'hint' | 'undo' | 'rescue' | 'double', onEarned: () => void) => {
    if (busy) return;
    setBusy(true);
    if (!ads.canShowNow()) {
      // Yüklenene kadar durur; sonuç gelince kalkar.
      if (messageTimer.current) clearTimeout(messageTimer.current);
      setMessage({ text: t('game.ad.loading'), tone: 'info' });
    }
    const result = await ads.showRewarded();
    setBusy(false);
    setMessage(null);
    track('ad_rewarded', { placement, result });
    if (result === 'earned' || result === 'closed') rewardedShown.current = true;
    // Ödül yalnızca reklam sonuna kadar izlenince verilir: internet ya da reklam yoksa hiçbir şey verilmez.
    if (result === 'earned') onEarned();
    else if (result === 'offline') say(t('game.ad.offline'), 'warn');
    else if (result === 'unavailable') say(t('game.ad.unavailable'));
    else if (result === 'closed') say(t('game.ad.closed'));
  };

  // --- Geri al / ipucu / baştan / kurtar ---
  const doUndo = () => {
    if (!unlimitedUndo) settings.spendHelp('undo', dayKey);
    setSession((current) => undo(current, compiled));
    audio.play('undo');
    haptics.select();
    setSheet('none');
    setMessage(null);
  };

  const onUndo = () => {
    if (!canUndo(session)) return;
    if (undosLeft <= 0) {
      track('help_offer', { kind: 'undo', mode, level: board.level });
      setSheet('undo');
      return;
    }
    doUndo();
  };

  // Geri alma penceresi reklam yüklenirken kapatılırsa oyuncu vazgeçmiştir.
  useEffect(() => {
    if (sheet !== 'undo') return;
    return () => ads.cancelRewarded();
  }, [sheet]);

  const moreUndos = () => {
    void watch('undo', () => {
      // Söz verilen hakların hepsi oyuncuya kalır; geri almayı kendisi yapar.
      settings.grantHelp('undo', dayKey);
      track('help_used', { kind: 'undo_refill', method: 'video', mode, level: board.level });
      audio.play('coin');
      say(t('game.undo.added', { n: HELP.perAd }));
      setSheet((current) => (current === 'undo' ? 'none' : current));
    }).then(() => setSheet((current) => (current === 'undo' ? 'none' : current)));
  };

  const onHint = () => {
    if (session.status !== 'playing') return;
    if (solver.hint(session.present) < 0) {
      say(t('game.hintUnsolvable'), 'warn');
      setWarn(true);
      return;
    }
    // Hakkı varsa sormadan verir; yalnızca ücretsiz hak bittiyse reklam için sorar.
    if (unlimitedHelp) {
      giveHint(tutorial ? 'tutorial' : 'free');
    } else if (hintsLeft > 0) {
      settings.spendHelp('hint', dayKey);
      giveHint('free');
    } else {
      track('help_offer', { kind: 'hint', mode, level: board.level });
      setSheet('hint');
    }
  };

  const giveHint = (method: 'tutorial' | 'free') => {
    track('help_used', { kind: 'hint', method, mode, level: board.level });
    setSession((current) => applyHint(current, solver));
    audio.play('hint');
    haptics.select();
    say(t('game.hintShown'));
  };

  const confirmHint = () => {
    setSheet('none');
    void watch('hint', () => {
      // Söz verilen hakların hepsi oyuncuya kalır; ipucunu kendisi ister.
      settings.grantHelp('hint', dayKey);
      track('help_used', { kind: 'hint_refill', method: 'video', mode, level: board.level });
      audio.play('coin');
      say(t('game.hint.added', { n: HELP.perAd }));
    });
  };

  const restart = () => {
    ads.cancelRewarded();
    finished.current = false;
    startedAt.current = clock();
    // Baştan başlamak saati sıfırlamaz: süre ilk açılıştan ölçülür.
    if (timed) setDailyStart(dailyStartedAt(dateKey, clock()));
    setSession((current) => startSession(compiled, rules, current.moves));
    setAttempt((value) => value + 1);
    track('level_start', { ...board, attempt: attempt + 1, practice });
    setOutcome(null);
    setWarn(false);
    setMessage(null);
    setSheet('none');
    audio.play('undo');
  };

  const onRestart = restart;

  const onRescue = () => {
    void watch('rescue', () => {
      track('help_used', { kind: 'rescue', method: 'video', mode, level: board.level });
      setSession((current) => rescue(current, compiled, solver));
      audio.play('rescue');
      haptics.success();
      setSheet('none');
    });
  };

  // --- Çıkış ve sonraki ---
  const leave = (to: 'home' | 'map' | 'daily' | 'endless') => {
    if (leaving.current) return;
    leaving.current = true;
    // Günün Bulmacası'nda seri büyüdüyse (kural tutuyorsa) puanlama penceresi istenir.
    if (mode === 'daily' && !practice && outcome && outcome.streak > 0) void review.maybeAsk({ type: 'streak', days: outcome.streak });
    router.dismissTo(to === 'home' ? '/' : to === 'map' ? '/map' : to === 'daily' ? '/daily' : '/endless');
  };

  const onNext = async () => {
    if (leaving.current || !outcome) return;
    leaving.current = true;
    setBusy(true);
    // Önce (kural tutuyorsa) puanlama penceresi; istendiyse araya reklam girmez.
    const asked = await review.maybeAsk({
      type: 'level',
      levelNumber: levelId,
      stars: outcome.stars,
    });
    await ads.afterLevel({
      levelNumber: levelId,
      rewardedJustShown: rewardedShown.current,
      nearCharacterIntro: nearCharacterIntro(levelId),
      reviewAsked: asked,
    });
    if (levelId >= LEVEL_COUNT) router.dismissTo('/');
    else router.replace(`/level/${levelId + 1}`);
  };

  const onDouble = () => {
    if (!outcome || outcome.doubled) return;
    void watch('double', () => {
      const score = outcome.score * 2;
      if (mode === 'campaign')
        progress.completeLevel({
          levelId,
          stars: outcome.stars,
          score,
          noUndo: false,
          durationMs: Number.MAX_SAFE_INTEGER,
          restarts: 0,
        });
      else if (mode === 'daily' && !practice)
        progress.completeDaily(dateKey, {
          stars: outcome.stars,
          score,
          trail: session.trail,
          tries: 1,
        });
      audio.play('coin');
      haptics.success();
      setOutcome({ ...outcome, score, doubled: true });
    });
  };

  const onShare = () => {
    if (!outcome) return;
    const dailyRank = useDailyRank.getState();
    const message = shareText({
      title: t('daily.share.title'),
      dateKey,
      result: {
        stars: outcome.stars,
        score: outcome.score,
        trail: session.trail,
        tries: 1,
      },
      timeMs: outcome.timeMs > 0 ? outcome.timeMs : null,
      rank: dailyRank.dateKey === dateKey ? dailyRank.rank : null,
      labels: { points: t('daily.share.points'), minutes: t('daily.share.min'), seconds: t('daily.share.sec') },
      streak: outcome.streak,
      streakLabel: t('daily.days'),
      url: `${SITE_URL}/get/?l=${language}`,
    });
    track('share', { content_type: 'daily_result' });
    Share.share({ message }).catch(() => {});
  };

  // Geliştirici sürücüsü (yalnızca geliştirme): seviyeyi kendi kendine oynar ve sonrakine geçer.
  const autoplay = useDevDriver((state) => state.autoplay);
  useEffect(() => {
    if (!DEV_TOOLS || !autoplay || demo || mode !== 'campaign') return;
    const timer = setTimeout(
      () => {
        if (activeSheet === 'meet') {
          progress.meet(meetQueue[0] as Kind);
          setMeetQueue((queue) => queue.slice(1));
        } else if (activeSheet === 'complete') {
          devDriver.noteFinished(levelId);
          if (levelId < autoplay.to && levelId < LEVEL_COUNT) router.replace(`/level/${levelId + 1}`);
          else devDriver.stop();
        } else if (session.status === 'playing' && activeSheet === 'none') {
          const bit = solver.hint(session.present);
          if (bit >= 0) onTap(compiled.tileOf[bit] as number);
        }
      },
      activeSheet === 'none' ? autoplay.stepMs : 500,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, activeSheet, session.present, session.status, meetQueue.length]);

  // Android geri tuşu: önce açık pencereyi kapatır, yoksa duraklatır.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeSheet === 'pause' || activeSheet === 'howto' || activeSheet === 'hint' || activeSheet === 'undo') {
        setSheet('none');
        return true;
      }
      if (activeSheet === 'none') {
        setSheet('pause');
        return true;
      }
      return activeSheet === 'meet';
    });
    return () => subscription.remove();
  }, [activeSheet]);

  // --- Görünüm ---
  const tint = mode === 'campaign' ? (isDark ? worldTints[world - 1]?.dark : worldTints[world - 1]?.light) : undefined;
  const title = mode === 'campaign' ? t('common.level', { n: levelId }) : mode === 'daily' ? t('game.daily') : t('game.endless');
  const subtitle = mode === 'campaign' ? t(`world.${world}` as TranslationKey) : mode === 'endless' && difficulty ? t(`endless.${difficulty}` as TranslationKey) : mode === 'daily' && practice ? t('game.dailyPractice') : '';
  const practiceNote = mode === 'daily' && practice;
  const tipKey = mode === 'campaign' ? tipFor(levelId) : null;
  const left = remaining(session);
  // İsabet: gereken hamle / (gereken + boşa giden). Yıldızların neden düştüğünü gösterir.
  const accuracy = Math.floor((compiled.n / Math.max(1, compiled.n + session.moves - (compiled.n - left))) * 100);

  const pointer = (() => {
    if (mode !== 'campaign' || !playing || demo || inspected !== null) return null;
    if (levelId <= POINTER_LEVELS) {
      const bit = solver.hint(session.present);
      return bit >= 0 ? { tile: compiled.tileOf[bit] as number } : null;
    }
    if (levelId === HOLD_LEVEL && !inspectedOnce) {
      const ready = readyMask(compiled, session.present);
      for (let bit = 0; bit < compiled.n; bit++) {
        if (session.present & (1 << bit) && !(ready & (1 << bit))) return { tile: compiled.tileOf[bit] as number, hold: true };
      }
    }
    return null;
  })();

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setArea((current) => (Math.abs(current.width - width) < 1 && Math.abs(current.height - height) < 1 ? current : { width, height }));
  };

  const line = inspectText ?? message?.text ?? (warn ? t('game.warning') : null);
  const lineTone = inspectText ? 'info' : message ? message.tone : 'warn';
  const undoBadge = undosLeft === Infinity ? '∞' : String(undosLeft);
  const outOfUndos = undosLeft <= 0;

  const overlay = (
    <>
      {activeSheet === 'meet' ? (
        <MeetCard
          key={meetQueue[0]}
          kind={meetQueue[0] as Kind}
          onDone={() => {
            if (!demo) {
              progress.meet(meetQueue[0] as Kind);
              // Son tanışma kartı kapandı: Günün Bulmacası'nın saati şimdi başlar.
              if (timed && meetQueue.length === 1 && dailyStart === 0) setDailyStart(dailyStartedAt(dateKey, clock()));
              track('character_meet', { character: meetQueue[0] as Kind, level: board.level });
            }
            setMeetQueue((queue) => queue.slice(1));
          }}
        />
      ) : null}

      {activeSheet === 'pause' ? (
        <Sheet onDismiss={() => setSheet('none')}>
          <AppText variant="title" center accessibilityRole="header">
            {t('pause.title')}
          </AppText>
          <BigButton label={t('pause.resume')} icon="play" onPress={() => setSheet('none')} />
          <BigButton label={t('pause.restart')} icon="restart" tone="secondary" onPress={onRestart} />
          <BigButton label={t('pause.howTo')} icon="info" tone="secondary" onPress={() => setSheet('howto')} />
          {mode === 'campaign' ? <BigButton label={t('pause.map')} icon="map" tone="secondary" onPress={() => leave('map')} /> : null}
          <BigButton label={t('pause.home')} icon="home" tone="ghost" compact onPress={() => leave('home')} />
        </Sheet>
      ) : null}

      {activeSheet === 'howto' ? <HowToSheet onClose={() => setSheet('none')} /> : null}

      {activeSheet === 'hint' ? (
        <Sheet onDismiss={() => setSheet('none')}>
          <View style={{ alignItems: 'center' }}>
            <Icon name="hint" size={44} color={colors.star} />
          </View>
          <AppText variant="title" center accessibilityRole="header">
            {t('game.hint.title')}
          </AppText>
          <AppText variant="body" color={colors.muted} center>
            {t('game.hint.body')}
          </AppText>
          <BigButton label={t('game.hint.watch')} icon="film" busy={busy} onPress={confirmHint} testID="hint-watch" />
          <BigButton label={t('common.cancel')} tone="ghost" compact onPress={() => setSheet('none')} />
        </Sheet>
      ) : null}

      {activeSheet === 'undo' ? (
        <Sheet onDismiss={() => setSheet('none')}>
          <AppText variant="title" center accessibilityRole="header">
            {t('game.undo.title')}
          </AppText>
          <AppText variant="body" color={colors.muted} center>
            {t('game.undo.body')}
          </AppText>
          <BigButton label={t('game.undo.more')} sublabel={t('game.undo.watch')} icon="film" busy={busy} onPress={moreUndos} />
          <BigButton label={t('game.restart')} icon="restart" tone="secondary" onPress={onRestart} />
          <BigButton label={t('common.cancel')} tone="ghost" compact onPress={() => setSheet('none')} />
        </Sheet>
      ) : null}

      {activeSheet === 'stuck' ? (
        <Sheet position="bottom" dim={false} testID="stuck-sheet">
          <AppText variant="heading" center accessibilityRole="header">
            {t(session.stuckReason === 'blocked' ? 'stuck.title.blocked' : 'stuck.title.locked')}
          </AppText>
          {left <= Math.max(3, Math.floor(compiled.n / 4)) ? (
            <AppText variant="label" color={colors.accent} center>
              {left === 1 ? t('stuck.one') : t('stuck.almost', { n: left })}
            </AppText>
          ) : null}
          <AppText variant="caption" color={colors.muted} center>
            {t(session.stuckReason === 'blocked' ? 'stuck.body.blocked' : 'stuck.body.locked')}
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <ControlButton
              icon="undo"
              label={outOfUndos ? t('game.undo.more') : t('stuck.undo')}
              badge={outOfUndos ? undefined : undoBadge}
              badgeIcon={outOfUndos ? 'film' : undefined}
              pulse
              onPress={outOfUndos ? moreUndos : doUndo}
              disabled={busy}
              testID="stuck-undo"
            />
            <ControlButton icon="rescue" label={t('stuck.rescue')} badgeIcon="film" hint={t('stuck.rescueHint')} onPress={onRescue} disabled={busy} />
            <ControlButton icon="restart" label={t('stuck.restart')} onPress={onRestart} disabled={busy} testID="stuck-restart" />
          </View>
          <AppText variant="caption" color={colors.muted} center>
            {t('stuck.rescueHint')}
          </AppText>
          {message ? (
            <AppText variant="caption" color={colors.accent} center accessibilityLiveRegion="polite">
              {message.text}
            </AppText>
          ) : null}
        </Sheet>
      ) : null}

      {activeSheet === 'complete' && outcome ? (
        <>
          {SCREENSHOT_MODE && !demo ? null : <Confetti seed={levelId + attempt + 1} />}
          <CompleteSheet
            mode={mode}
            levelId={levelId}
            outcome={outcome}
            busy={busy}
            practice={practice}
            canDouble={!tutorial && !practice && mode !== 'endless' && !demo}
            message={message?.text ?? null}
            onDouble={onDouble}
            onNext={() => void onNext()}
            onReplay={mode === 'daily' && !practice && onPractice ? onPractice : restart}
            onShare={onShare}
            onAnother={onAnother}
            onLeave={leave}
          />
        </>
      ) : null}
    </>
  );

  return (
    <Screen
      tint={tint}
      overlay={overlay}
      footer={mode === 'campaign' || mode === 'endless' || mode === 'daily' ? <AdBanner place="game" levelNumber={mode === 'campaign' ? levelId : undefined} /> : null}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <IconButton icon="pause" label={t('game.pause')} onPress={() => setSheet('pause')} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading" numberOfLines={1} accessibilityRole="header">
            {title}
          </AppText>
          {/* Alıştırma notu uzundur: kendi satırında durur, yıldızlar ve süre altına iner. */}
          {subtitle && practiceNote ? (
            <AppText variant="caption" color={colors.muted}>
              {subtitle}
            </AppText>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            {subtitle && !practiceNote ? (
              <AppText variant="caption" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
                {subtitle}
              </AppText>
            ) : null}
            <Stars count={starsOf(session, compiled)} size={14} />
            {timed ? <DailyTimer startedAt={dailyStart} finalMs={outcome ? outcome.timeMs : null} label={t('game.timer')} /> : null}
            {firstTime ? <DailyTimer startedAt={0} finalMs={firstTime} label={t('game.timer')} /> : null}
            {accuracy < 100 ? (
              <AppText variant="caption" color={colors.muted} accessibilityLabel={t('game.accuracy', { n: accuracy })}>
                {language === 'tr' ? `%${accuracy}` : `${accuracy}%`}
              </AppText>
            ) : null}
          </View>
        </View>
        <ScorePill
          points={session.points}
          combo={session.combo}
          serial={session.lastGain?.serial ?? 0}
          label={t('game.score')}
          comboLabel={session.combo >= 2 ? t('game.combo', { n: session.combo }) : null}
        />
      </View>

      <View
        style={{
          minHeight: s(tipKey ? 76 : 8),
          justifyContent: 'center',
          marginTop: spacing.sm,
        }}
      >
        {tipKey ? <TipBubble text={t(tipKey)} kind={tiles.find((tile) => tile.kind !== 'bobo' && tile.kind !== 'kaya')?.kind ?? 'bobo'} /> : null}
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={onLayout}>
        {area.width > 0 ? (
          <Board
            compiled={compiled}
            present={session.present}
            width={area.width}
            height={area.height}
            assist={assist}
            hintBit={session.hintBit}
            inspected={inspected}
            onTap={onTap}
            onInspect={onInspect}
            shake={shake}
            pointer={pointer}
            disabled={activeSheet !== 'none' && activeSheet !== 'stuck'}
            appearKey={attempt}
          />
        ) : null}
      </View>

      <View
        style={{
          minHeight: s(58),
          justifyContent: 'center',
          paddingVertical: spacing.xs,
        }}
      >
        {line ? (
          <Animated.View
            key={line}
            entering={FadeIn.duration(140)}
            exiting={FadeOut.duration(100)}
            style={[
              {
                backgroundColor: lineTone === 'warn' ? `${colors.accent}22` : colors.surface,
                borderRadius: radius.md,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.md,
              },
              lineTone === 'warn' ? { borderWidth: s(2), borderColor: colors.accent } : shadow.card,
            ]}
          >
            <AppText variant="label" center accessibilityLiveRegion="polite" color={colors.ink}>
              {line}
            </AppText>
          </Animated.View>
        ) : (
          <AppText variant="caption" color={colors.muted} center>
            {t('game.left', { n: left })}
          </AppText>
        )}
      </View>

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          paddingTop: spacing.sm,
        }}
      >
        <ControlButton
          icon="undo"
          label={t('game.undo')}
          badge={outOfUndos ? undefined : undoBadge}
          badgeIcon={outOfUndos ? 'film' : undefined}
          onPress={onUndo}
          disabled={!canUndo(session)}
          pulse={warn && canUndo(session)}
          testID="undo"
        />
        <ControlButton
          icon="hint"
          label={t('game.hint')}
          badge={hintsLeft === Infinity ? '∞' : hintsLeft > 0 ? String(hintsLeft) : undefined}
          badgeIcon={hintsLeft === 0 ? 'film' : undefined}
          onPress={onHint}
          disabled={session.status !== 'playing'}
          testID="hint"
        />
        <ControlButton icon="restart" label={t('game.restart')} onPress={onRestart} disabled={session.history.length === 0 && attempt === 0 && session.status === 'playing'} testID="restart" />
      </View>
    </Screen>
  );
}

/** 83 000 ms → "1:23". */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Günün Bulmacası'nın saati: tur sürerken saniyede bir ilerler, bitince durur. */
function DailyTimer({ startedAt, finalMs, label }: { startedAt: number; finalMs: number | null; label: string }) {
  const { colors } = useTheme();
  const [now, setNow] = useState(clock);
  useEffect(() => {
    if (finalMs !== null || startedAt === 0) return;
    const timer = setInterval(() => setNow(clock()), 1000);
    return () => clearInterval(timer);
  }, [finalMs, startedAt]);
  // startedAt 0: saat henüz başlamadı (tanışma kartları açık).
  const time = formatDuration(finalMs ?? (startedAt === 0 ? 0 : Math.max(0, now - startedAt)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(4), backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: s(8), paddingVertical: s(2) }} accessible accessibilityLabel={`${label}: ${time}`}>
      <Icon name="clock" color={colors.primary} size={16} />
      <AppText variant="label" color={colors.ink} style={{ fontVariant: ['tabular-nums'] }}>
        {time}
      </AppText>
    </View>
  );
}

/** Puan ve seri çarpanı: hamle geldikçe hafifçe zıplar. */
function ScorePill({ points, combo, serial, label, comboLabel }: { points: number; combo: number; serial: number; label: string; comboLabel: string | null }) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (serial > 0) scale.set(withSequence(withTiming(1.16, { duration: 90 }), withSpring(1, { damping: 10, stiffness: 300 })));
  }, [serial, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View style={{ alignItems: 'flex-end', gap: s(2) }}>
      <Animated.View style={[{ backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: s(2), minWidth: s(74), alignItems: 'center' }, shadow.card, style]} accessible accessibilityLabel={`${label}: ${points}`}>
        <AppText variant="heading">{points}</AppText>
      </Animated.View>
      {/* Seri rozeti puanın altında durur; yokken de yer tutar ki üst satır oynamasın. */}
      <View style={{ height: s(20), justifyContent: 'center' }}>
        {comboLabel ? (
          <Animated.View key={combo} entering={ZoomIn.springify().damping(11)} style={{ backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: spacing.sm }}>
            <AppText variant="caption" color={colors.onPrimary} numberOfLines={1}>
              {comboLabel}
            </AppText>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

/** Yıldız sakin gelir: kısa bir büyüme ve belirme, zıplama yok. */
const StarIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.7 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(240);

/** Seviye sonu kartı: yıldızlar tek tek gelir, puan yazılır, sonraki adım seçilir. */
function CompleteSheet({
  mode,
  levelId,
  outcome,
  busy,
  practice,
  canDouble,
  message,
  onDouble,
  onNext,
  onReplay,
  onShare,
  onAnother,
  onLeave,
}: {
  mode: GameScreenProps['mode'];
  levelId: number;
  outcome: Outcome;
  busy: boolean;
  practice: boolean;
  canDouble: boolean;
  message: string | null;
  onDouble: () => void;
  onNext: () => void;
  onReplay: () => void;
  onShare: () => void;
  onAnother?: () => void;
  onLeave: (to: 'home' | 'map' | 'daily' | 'endless') => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [shown, setShown] = useState(SCREENSHOT_MODE ? outcome.stars : 0);

  useEffect(() => {
    if (shown >= outcome.stars) return;
    const timer = setTimeout(
      () => {
        audio.star(shown + 1);
        setShown(shown + 1);
      },
      shown === 0 ? 420 : 330,
    );
    return () => clearTimeout(timer);
  }, [shown, outcome.stars]);

  const worldDone = mode === 'campaign' && levelId % 40 === 0;
  const title =
    mode === 'campaign' && levelId >= LEVEL_COUNT
      ? t('complete.all')
      : worldDone
        ? t('complete.world', {
            world: t(`world.${worldOf(levelId)}` as TranslationKey),
          })
        : mode === 'campaign' && isBigLevel(levelId)
          ? t('complete.big')
          : mode === 'daily'
            ? t('daily.done')
            : t(`complete.title.${outcome.stars}` as TranslationKey);

  return (
    <Sheet testID="complete-sheet">
      <AppText variant="title" center accessibilityRole="header">
        {title}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          gap: spacing.sm,
          height: s(64),
          alignItems: 'center',
        }}
        accessible
        accessibilityLabel={`${outcome.stars}/3 ★`}
      >
        {[1, 2, 3].map((index) => (
          <View
            key={index}
            style={{
              width: s(index === 2 ? 64 : 52),
              alignItems: 'center',
              marginTop: index === 2 ? 0 : s(10),
            }}
          >
            {index <= shown ? (
              <Animated.View entering={StarIn}>
                <Icon name="star" size={index === 2 ? 60 : 48} color={colors.star} />
              </Animated.View>
            ) : (
              <Icon name="star" size={index === 2 ? 60 : 48} color={colors.starEmpty} />
            )}
          </View>
        ))}
      </View>
      <AppText variant="caption" color={colors.muted} center>
        {t(`complete.stars.${outcome.stars}` as TranslationKey)}
      </AppText>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.md,
          paddingVertical: spacing.sm,
        }}
      >
        <AppText variant="caption" color={colors.muted}>
          {outcome.doubled ? t('complete.doubled') : outcome.best ? t('complete.best') : t('complete.score')}
        </AppText>
        <AppText variant="display" color={outcome.doubled ? colors.good : colors.ink}>
          {outcome.score}
        </AppText>
        {mode === 'daily' && outcome.timeMs > 0 ? (
          <AppText variant="label" color={colors.muted}>
            {t('complete.time', { time: formatDuration(outcome.timeMs) })}
          </AppText>
        ) : null}
        {mode === 'daily' && outcome.streak > 0 ? (
          <AppText variant="label" color={colors.primary}>
            {t('complete.streak', { n: outcome.streak })}
          </AppText>
        ) : null}
      </View>
      {message ? (
        <AppText variant="caption" color={colors.accent} center accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}

      {mode === 'campaign' ? (
        <BigButton label={levelId >= LEVEL_COUNT ? t('complete.home') : t('complete.next')} icon={levelId >= LEVEL_COUNT ? 'home' : 'play'} busy={busy} onPress={onNext} testID="complete-next" />
      ) : null}
      {mode === 'endless' && onAnother ? <BigButton label={t('complete.another')} icon="play" onPress={onAnother} testID="complete-next" /> : null}
      {mode === 'daily' && !practice ? <BigButton label={t('complete.share')} icon="share" onPress={onShare} /> : null}
      {/* Günün Bulmacası çözülünce: hatırlatma kapalıysa sorulur (ilk çözümde ve sonrasında, açılana dek). */}
      {mode === 'daily' && !practice ? <ReminderOffer /> : null}
      {canDouble && !outcome.doubled ? <BigButton label={t('complete.double')} icon="film" tone="secondary" compact disabled={busy} onPress={onDouble} testID="complete-double" /> : null}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <BigButton label={t('complete.replay')} icon="restart" tone="secondary" compact style={{ flex: 1 }} onPress={onReplay} />
        <BigButton
          label={mode === 'campaign' ? t('home.map') : t('complete.home')}
          icon={mode === 'campaign' ? 'map' : 'home'}
          tone="secondary"
          compact
          style={{ flex: 1 }}
          onPress={() => onLeave(mode === 'campaign' ? 'map' : mode === 'daily' ? 'daily' : 'home')}
        />
      </View>
      {mode === 'daily' ? (
        <AppText variant="caption" color={colors.muted} center>
          {practice ? t('complete.practice') : t('complete.comeBack')}
        </AppText>
      ) : null}
    </Sheet>
  );
}
