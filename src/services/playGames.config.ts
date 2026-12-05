/**
 * Google Play Games kimlikleri (yalnızca Android).
 *
 * Game Center'da başarım ve tablo kimliklerini biz seçeriz (`nb_ach_…`,
 * `nb_lb_…`); Play Games ise her birine kendi kimliğini verir (`CgkI…` ile
 * başlar). Bu tablo ikisini eşler.
 *
 * YER TUTUCU: Play Console → Play Games Services kurulunca doldurulur
 * ("Kaynakları al" bağlantısı hepsini tek listede verir). Boş bırakılan kimlik
 * Play Games'e bildirilmez; oyun içindeki başarım bundan etkilenmez. Proje
 * kimliği app.json → plugins → withPlayGames → projectId alanına yazılır.
 */
export const playGamesIds: Readonly<Record<string, string>> = {
  // Liderlik tabloları
  nb_lb_total_score: '',
  nb_lb_total_stars: '',
  nb_lb_daily_streak: '',
  nb_lb_daily_time_easy: '',
  nb_lb_daily_time_normal: '',
  nb_lb_daily_time_master: '',

  // Başarımlar
  nb_ach_first_neighbor: '',
  nb_ach_local: '',
  nb_ach_world_1: '',
  nb_ach_world_2: '',
  nb_ach_world_3: '',
  nb_ach_world_4: '',
  nb_ach_world_5: '',
  nb_ach_world_6: '',
  nb_ach_world_7: '',
  nb_ach_world_8: '',
  nb_ach_world_9: '',
  nb_ach_master: '',
  nb_ach_spotless: '',
  nb_ach_sparkling: '',
  nb_ach_combo_master: '',
  nb_ach_quick_hands: '',
  nb_ach_stubborn: '',
  nb_ach_curious: '',
  nb_ach_hard_first: '',
  nb_ach_hard_25: '',
  nb_ach_hard_100: '',
  nb_ach_hard_flawless: '',
  nb_ach_meet_kiki: '',
  nb_ach_meet_durbi: '',
  nb_ach_meet_pofu: '',
  nb_ach_meet_puf: '',
  nb_ach_meet_zipzip: '',
  nb_ach_daily_7: '',
  nb_ach_daily_30: '',
  nb_ach_daily_100: '',
  nb_ach_home_100: '',
  nb_ach_home_500: '',
  nb_ach_home_2000: '',
};
