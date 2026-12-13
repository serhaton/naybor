/** Ayarlar: ses, oyun tercihleri, dil, skor servisleri, satın alma, gizlilik, sıfırlama. Reklam yok. */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, ScrollView, Switch, View } from 'react-native';

import { AppText, Header, Icon, PressableScale, Screen, Segmented, type IconName } from '@/components/ui';
import { APP_NAME } from '@/config';
import { hasNoAds } from '@/data/products';
import { useTranslation, type TranslationKey } from '@/i18n';
import type { LanguagePreference } from '@/i18n/locale';
import { showAdPrivacyOptions, useAdPrivacyOptions } from '@/services/ads';
import { appVersion } from '@/services/appVersion';
import { audio } from '@/services/audio';
import { gameCenter, useGameCenter } from '@/services/gameCenter';
import { links, openLink } from '@/services/links';
import { review } from '@/services/review';
import { reminders } from '@/services/reminders';
import { restore, useStore } from '@/services/store';
import { progress } from '@/store/progress';
import { useSettings, type Assist, type EarlyWarning } from '@/store/settings';
import { HIT, radius, s, spacing, useTheme } from '@/theme';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" color={colors.muted} accessibilityRole="header" style={{ marginLeft: spacing.sm, marginTop: spacing.sm }}>
        {title}
      </AppText>
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function Row({ icon, label, hint, right, onPress, danger, testID }: { icon: IconName; label: string; hint?: string; right?: ReactNode; onPress?: () => void; danger?: boolean; testID?: string }) {
  const { colors } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: HIT + s(8), paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.surfaceAlt }}>
      <Icon name={icon} color={danger ? colors.accent : colors.primary} size={22} />
      <View style={{ flex: 1 }}>
        <AppText variant="body" color={danger ? colors.accent : colors.ink}>
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" color={colors.muted}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" color={colors.muted} size={18} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} accessibilityLabel={hint ? `${label}. ${hint}` : label} testID={testID}>
      {body}
    </PressableScale>
  );
}

function Toggle({ icon, label, hint, value, onChange }: { icon: IconName; label: string; hint?: string; value: boolean; onChange: () => void }) {
  const { colors } = useTheme();
  return (
    <Row
      icon={icon}
      label={label}
      hint={hint}
      right={<Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.line }} thumbColor="#FFFFFF" ios_backgroundColor={colors.line} accessibilityLabel={label} accessibilityHint={hint} />}
    />
  );
}

export function SettingsScreen() {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const settings = useSettings();
  const center = useGameCenter();
  const entitlements = useStore((state) => state.entitlements);
  const privacyOptions = useAdPrivacyOptions();
  const [note, setNote] = useState<string | null>(null);
  const owned = hasNoAds(entitlements);

  const show = async (kind: 'leaderboards' | 'achievements') => {
    setNote(null);
    if (!(await gameCenter.show(kind))) setNote(center.available ? t('settings.services.failed') : t('settings.services.unavailable'));
  };

  const onRestore = async () => {
    setNote(null);
    const result = await restore();
    setNote(result === 'restored' ? t('shop.restored') : result === 'nothing' ? t('shop.nothing') : t('shop.restoreFailed'));
  };

  const onReset = () => {
    Alert.alert(t('settings.reset.title'), t('settings.reset.body'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.reset.confirm'),
        style: 'destructive',
        onPress: () => {
          progress.reset();
          settings.resetTutorials();
          setNote(t('settings.reset.done'));
        },
      },
    ]);
  };

  return (
    <Screen narrow>
      <Header title={t('settings.title')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.lg, gap: spacing.sm }}>
        {note ? (
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: s(2), borderColor: colors.primary }}>
            <AppText variant="label" center accessibilityLiveRegion="polite">
              {note}
            </AppText>
          </View>
        ) : null}

        <Section title={t('settings.section.sound')}>
          <Toggle
            icon="play"
            label={t('settings.sound')}
            value={settings.sfx}
            onChange={() => {
              settings.toggle('sfx');
              if (!settings.sfx) setTimeout(() => audio.play('pop1'), 30);
            }}
          />
          <Toggle icon="heart" label={t('settings.music')} value={settings.music} onChange={() => settings.toggle('music')} />
          <Toggle icon="bolt" label={t('settings.haptics')} value={settings.haptics} onChange={() => settings.toggle('haptics')} />
          <Toggle
            icon="bell"
            label={t('settings.reminders')}
            hint={t('settings.remindersHint')}
            value={settings.reminders}
            // Açarken sistem izni sorulur; verilmezse anahtar kapalı kalır.
            onChange={() => (settings.reminders ? reminders.disable() : void reminders.enable('settings'))}
          />
        </Section>

        <Section title={t('settings.section.game')}>
          <Row icon="check" label={t('settings.assist')} hint={t(`settings.assist.${settings.assist}.hint` as TranslationKey)} />
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md }}>
            <Segmented<Assist>
              value={settings.assist}
              onChange={settings.setAssist}
              options={[
                { value: 'easy', label: t('settings.assist.easy') },
                { value: 'normal', label: t('settings.assist.normal') },
                { value: 'master', label: t('settings.assist.master') },
              ]}
            />
          </View>
          <Toggle icon="eye" label={t('settings.colorBlind')} hint={t('settings.colorBlind.hint')} value={settings.colorBlind} onChange={() => settings.toggle('colorBlind')} />
          <Row icon="info" label={t('settings.earlyWarning')} hint={t('settings.earlyWarning.hint')} />
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md }}>
            <Segmented<EarlyWarning>
              value={settings.earlyWarning}
              onChange={settings.setEarlyWarning}
              options={[
                { value: 'auto', label: t('common.auto') },
                { value: 'on', label: t('common.on') },
                { value: 'off', label: t('common.off') },
              ]}
            />
          </View>
          <Row icon="doc" label={t('settings.language')} />
          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md }}>
            <Segmented<LanguagePreference>
              value={settings.language}
              onChange={settings.setLanguage}
              options={[
                { value: 'system', label: t('settings.language.system') },
                { value: 'tr', label: 'Türkçe' },
                { value: 'en', label: 'English' },
              ]}
            />
          </View>
          <Row
            icon="film"
            label={t('settings.intro')}
            onPress={() => router.push('/intro')}
            testID="settings-intro"
          />
        </Section>

        <Section title={t('settings.section.services')}>
          <Row icon="trophy" label={t('settings.leaderboards')} onPress={() => void show('leaderboards')} />
          <Row icon="medal" label={t('settings.achievements')} onPress={() => void show('achievements')} />
          <Row
            icon="shield"
            label={center.signedIn ? t('settings.signedInAs', { name: center.alias ?? 'Game Center' }) : t('settings.notSignedIn')}
            hint={Platform.OS === 'ios' ? t('settings.cloud.ios') : t('settings.cloud.android')}
          />
        </Section>

        <Section title={t('settings.section.purchases')}>
          {owned ? <Row icon="check" label={t('settings.removeAds.owned')} /> : <Row icon="cart" label={t('settings.removeAds')} onPress={() => router.push('/shop')} testID="settings-shop" />}
          <Row icon="restart" label={t('settings.restore')} onPress={() => void onRestore()} />
        </Section>

        <Section title={t('settings.section.about')}>
          <Row icon="star" label={t('settings.rate')} onPress={() => void review.openStorePage()} />
          {privacyOptions ? <Row icon="shield" label={t('settings.privacyOptions')} onPress={() => void showAdPrivacyOptions()} /> : null}
          <Row icon="doc" label={t('settings.privacy')} onPress={() => openLink(links.privacy(language))} />
          <Row icon="doc" label={t('settings.terms')} onPress={() => openLink(links.terms(language))} />
          <Row icon="mail" label={t('settings.support')} onPress={() => openLink(links.support(language))} />
          <Row icon="trash" label={t('settings.reset')} danger onPress={onReset} testID="settings-reset" />
        </Section>

        <AppText variant="caption" color={colors.muted} center style={{ marginTop: spacing.sm }}>
          {`${APP_NAME} · ${t('settings.version', { v: appVersion })}`}
        </AppText>
      </ScrollView>
    </Screen>
  );
}
