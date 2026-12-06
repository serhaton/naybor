/**
 * Google Play Games kimlikleri (yalnızca Android).
 *
 * Game Center'da başarım ve tablo kimliklerini biz seçeriz (`nb_ach_…`,
 * `nb_lb_…`); Play Games ise her birine kendi kimliğini verir (`CgkI…` ile
 * başlar). Bu tablo ikisini eşler.
 *
 * scripts/play/play_games_config.py yazar (kayıtları oluşturur, kimlikleri
 * buraya, proje kimliğini app.json → plugins → withPlayGames → projectId
 * alanına yazar). Boş bırakılan kimlik Play Games'e bildirilmez; oyun içindeki
 * başarım bundan etkilenmez.
 */
export const playGamesIds: Readonly<Record<string, string>> = {
  // Liderlik tabloları
  nb_lb_total_score: 'CgkItfHi56cNEAIQIQ',
  nb_lb_total_stars: 'CgkItfHi56cNEAIQIg',
  nb_lb_daily_streak: 'CgkItfHi56cNEAIQIw',
  nb_lb_daily_time_easy: 'CgkItfHi56cNEAIQJA',
  nb_lb_daily_time_normal: 'CgkItfHi56cNEAIQJQ',
  nb_lb_daily_time_master: 'CgkItfHi56cNEAIQJg',

  // Başarımlar
  nb_ach_first_neighbor: 'CgkItfHi56cNEAIQAA',
  nb_ach_local: 'CgkItfHi56cNEAIQAQ',
  nb_ach_world_1: 'CgkItfHi56cNEAIQAg',
  nb_ach_world_2: 'CgkItfHi56cNEAIQAw',
  nb_ach_world_3: 'CgkItfHi56cNEAIQBA',
  nb_ach_world_4: 'CgkItfHi56cNEAIQBQ',
  nb_ach_world_5: 'CgkItfHi56cNEAIQBg',
  nb_ach_world_6: 'CgkItfHi56cNEAIQBw',
  nb_ach_world_7: 'CgkItfHi56cNEAIQCA',
  nb_ach_world_8: 'CgkItfHi56cNEAIQCQ',
  nb_ach_world_9: 'CgkItfHi56cNEAIQCg',
  nb_ach_master: 'CgkItfHi56cNEAIQCw',
  nb_ach_spotless: 'CgkItfHi56cNEAIQDA',
  nb_ach_sparkling: 'CgkItfHi56cNEAIQDQ',
  nb_ach_combo_master: 'CgkItfHi56cNEAIQDg',
  nb_ach_quick_hands: 'CgkItfHi56cNEAIQDw',
  nb_ach_stubborn: 'CgkItfHi56cNEAIQEA',
  nb_ach_curious: 'CgkItfHi56cNEAIQEQ',
  nb_ach_hard_first: 'CgkItfHi56cNEAIQEg',
  nb_ach_hard_25: 'CgkItfHi56cNEAIQEw',
  nb_ach_hard_100: 'CgkItfHi56cNEAIQFA',
  nb_ach_hard_flawless: 'CgkItfHi56cNEAIQFQ',
  nb_ach_meet_kiki: 'CgkItfHi56cNEAIQFg',
  nb_ach_meet_durbi: 'CgkItfHi56cNEAIQFw',
  nb_ach_meet_pofu: 'CgkItfHi56cNEAIQGA',
  nb_ach_meet_puf: 'CgkItfHi56cNEAIQGQ',
  nb_ach_meet_zipzip: 'CgkItfHi56cNEAIQGg',
  nb_ach_daily_7: 'CgkItfHi56cNEAIQGw',
  nb_ach_daily_30: 'CgkItfHi56cNEAIQHA',
  nb_ach_daily_100: 'CgkItfHi56cNEAIQHQ',
  nb_ach_home_100: 'CgkItfHi56cNEAIQHg',
  nb_ach_home_500: 'CgkItfHi56cNEAIQHw',
  nb_ach_home_2000: 'CgkItfHi56cNEAIQIA',
};
