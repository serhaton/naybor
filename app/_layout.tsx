/**
 * Kök yerleşim: bütün ekranları saran yığın gezgini ve ekranlardan bağımsız
 * servisler (kayıt eşitleme, mağaza, başarımlar, müzik).
 *
 * Açılışta yükleme beklemesi yok: yazı tipleri derlemeye gömülü, ayarlar ve
 * ilerleme MMKV'den senkron okunuyor. Reklam SDK'sı ve izin soruları burada
 * BAŞLAMAZ: izinleri intro bitince ana ekran sorar, SDK öğreticiden sonra başlar.
 */
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { LogBox, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReduceMotion, ReducedMotionConfig } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Naybor } from '@/components/character/Naybor';
import { AchievementToast } from '@/components/game/AchievementToast';
import { AppText, BigButton } from '@/components/ui';
import { SCREENSHOT_MODE } from '@/config';
import { useTranslation } from '@/i18n';
import { startAchievements } from '@/services/achievementSync';
import { trackScreen } from '@/services/analytics';
import { startAnalytics } from '@/services/analytics.firebase';
import { startDailyRank } from '@/services/dailyRank';
import { audio } from '@/services/audio';
import { startDevRemote } from '@/services/devRemote';
import { gameCenter } from '@/services/gameCenter';
import { music } from '@/services/music';
import { startReminders } from '@/services/reminders';
import { startStore } from '@/services/store';
import { startProgressSync } from '@/store/progress';
import { motion, s, spacing, useTheme } from '@/theme';

// Ekran görüntüsü kipinde geliştirici uyarı kutuları çekimlere girmesin.
if (SCREENSHOT_MODE) LogBox.ignoreAllLogs();

export default function RootLayout() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    audio.preload();
    music.start();
    // Yalnızca geliştirme: ekran görüntüsü ve akış sınaması için uzaktan kumanda.
    startDevRemote();
    if (SCREENSHOT_MODE) return;
    // Ölçüm: adsız oyun olayları Firebase Analytics'e gider (geliştirmede kapalı; iOS'ta izleme sorusu yanıtlanınca başlar).
    startAnalytics();
    // İlerleme: buluttaki yedekle birleştirilir.
    startProgressSync();
    // Mağaza: yarım kalan satın alımlar teslim edilir, sahiplik yenilenir.
    void startStore();
    // Oyun servisi: sessiz giriş; başarısız olursa oyun aynen çalışır.
    void gameCenter.signIn();
    startAchievements();
    startDailyRank();
    // Günün Bulmacası hatırlatmaları: plan tazelenir, bildirime dokununca bulmaca açılır.
    startReminders();
  }, []);

  // Ekran görüntülemeleri: seviye numarası ekran adına girmez.
  const pathname = usePathname();
  useEffect(() => {
    const parts = pathname.split('/').filter(Boolean);
    trackScreen(parts[0] === 'level' ? 'level' : parts.join('_') || 'home');
  }, [pathname]);

  // Ekran geçişlerinde arkadan beyaz zemin görünmesin.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [colors.bg]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      {/*
        Oyunun animasyonları sistemin "hareketi azalt" ayarından bağımsız oynar:
        o ayar açıkken Reanimated giriş animasyonlarını atlayıp görünümü opaklık
        0'da bırakabiliyor (pencereler açılıp görünmüyordu). İlk sırada durmalı.
      */}
      <ReducedMotionConfig mode={ReduceMotion.Never} />
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: motion.base, contentStyle: { backgroundColor: colors.bg } }} />
        <AchievementToast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Beklenmeyen bir hata: uygulama çökmez, oyuncuya tekrar deneme sunulur. İlerleme diskte durur. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md }}>
      <Naybor kind="bobo" size={s(120)} want={1} count={0} mood="locked" bare alive={false} />
      <AppText variant="title" center>
        {t('common.error.title')}
      </AppText>
      <AppText variant="body" color={colors.muted} center>
        {t('common.error.body')}
      </AppText>
      <BigButton label={t('common.error.retry')} icon="restart" onPress={() => void retry()} />
    </View>
  );
}
