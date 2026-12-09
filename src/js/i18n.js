// Persian (RTL) + English strings and commentary lines.
let L = 'fa';
export const lang = () => L;
export function setLang(l) { L = l === 'en' ? 'en' : 'fa'; }

const fa = {
  app_name: 'ایران بسکتبال پرو', by: 'ساخته‌شده توسط', home: 'میزبان', away: 'مهمان', back: 'بازگشت', close: 'بستن', yes: 'بله', cancel: 'انصراف', continue: 'ادامه', start: 'شروع', coins: 'سکه', min: 'دقیقه', teams: 'تیم', on: 'روشن', off: 'خاموش', low: 'کم', normal: 'عادی', high: 'زیاد', small: 'کوچک', large: 'بزرگ',
  m_quick: 'بازی سریع', m_quick_s: 'دو تیم را انتخاب کن و همین حالا بازی کن',
  m_league: 'لیگ برتر', m_league_s: 'یک فصل کامل با پلی‌آف و فینال', m_continue_league: 'ادامهٔ لیگ',
  m_career: 'بازیکن شو', m_career_s: 'بازیکن خودت را بساز و رشد بده', m_continue_career: 'ادامهٔ کریر بازیکن',
  m_manager: 'مدیر باشگاه', m_manager_s: 'ترکیب، تاکتیک، قرارداد و امکانات', m_continue_manager: 'ادامهٔ مدیریت',
  m_cup: 'جام حذفی', m_cup_s: 'مسابقات حذفی ۴ یا ۸ تیمی', m_continue_cup: 'ادامهٔ جام',
  m_training: 'تمرین', m_training_s: 'پنج تمرین تعاملی', m_shop: 'فروشگاه', m_shop_s: 'کفش، لوازم و کف سالن', m_settings: 'تنظیمات', m_settings_s: 'زبان، گرافیک، کنترل', m_about: 'دربارهٔ بازی', m_about_s: 'سازندگان و اطلاعات',
  pick_team: 'انتخاب تیم', rating: 'امتیاز', arena: 'سالن', arena_home: 'سالن میزبان', arena_away: 'سالن مهمان', arena_neutral: 'سالن بی‌طرف', arena_floor: 'کف سالن', quarter_len: 'مدت هر کوارتر', difficulty: 'سطح سختی',
  diff_1: 'مبتدی', diff_2: 'آسان', diff_3: 'متوسط', diff_4: 'سخت', diff_5: 'حرفه‌ای', same_team: 'دو تیم باید متفاوت باشند',
  start_season: 'شروع فصل', start_cup: 'شروع جام', start_career: 'شروع حرفه', manager_desc: 'در این حالت بازی‌ها را شبیه‌سازی می‌کنی و فقط باشگاه را مدیریت می‌کنی.',
  fictional_note: 'باشگاه‌ها و بازیکنان این بازی کاملاً خیالی و تولیدشده‌اند؛ هیچ‌کدام رسمی نیستند و ارتباطی با باشگاه یا بازیکن واقعی ندارند.',
  season: 'فصل', round: 'هفته', season_done: 'پایان فصل', champion: 'قهرمان فصل: {n}', next_season: 'فصل بعد', contract_hint: 'پیش از فصل بعد، تب «بازیکن» را برای پیشنهاد قرارداد ببین.',
  po_out: 'تیم تو در پلی‌آف نیست یا حذف شده است.', sim_playoffs: 'شبیه‌سازی ادامهٔ پلی‌آف', po_line: 'هشت تیم اول به پلی‌آف می‌روند.', po_none: 'پلی‌آف هنوز شروع نشده است.',
  play_match: 'بازی کن', sim_match: 'شبیه‌سازی', sim_to_po: 'شبیه‌سازی تا پلی‌آف', sim_done: 'فصل منظم شبیه‌سازی شد', sim_rest: 'شبیه‌سازی بقیه',
  injured: 'مصدوم', career_hint: 'در این حالت فقط بازیکن خودت را کنترل می‌کنی؛ برای گرفتن پاس دکمهٔ «بخواه» را بزن.',
  tab_next: 'بازی بعد', tab_table: 'جدول', tab_sched: 'برنامه', tab_roster: 'ترکیب', tab_tac: 'تاکتیک', tab_club: 'باشگاه', tab_stats: 'آمار', tab_po: 'پلی‌آف', tab_me: 'بازیکن',
  team: 'تیم', player: 'بازیکن', pos: 'پست', age: 'سن', ovr: 'کلی', ppg: 'امتیاز', rpg: 'ریباند', apg: 'پاس‌گل', auto_lineup: 'ترکیب خودکار', roster_hint: 'برای جابه‌جایی ترکیب، دو بازیکن را پشت‌سرهم لمس کن (پنج بازیکن اول ستاره‌دار شروع می‌کنند).',
  offense: 'حمله', defense: 'دفاع', tac_balanced: 'متعادل', tac_fast: 'ضدحمله', tac_inside: 'نزدیک حلقه', tac_three: 'سه‌امتیازی', tac_man: 'نفر به نفر', tac_zone: 'منطقه‌ای ۲-۳',
  tacd_balanced: 'ترکیبی از همهٔ شوت‌ها', tacd_fast: 'سریع‌تر شوت می‌زنند', tacd_inside: 'نفوذ و بازی زیر حلقه', tacd_three: 'شوت‌های سه‌امتیازی بیشتر', tacd_man: 'هر بازیکن مراقب یک حریف', tacd_zone: 'محافظت از ناحیهٔ زیر حلقه',
  budget: 'بودجه', payroll: 'حقوق ماهانه', facility: 'امکانات تمرین', upgrade_fac: 'ارتقای امکانات', upgraded: 'امکانات ارتقا یافت', no_money: 'بودجه کافی نیست', facility_hint: 'امکانات بهتر رشد بازیکنان را در پایان فصل بیشتر می‌کند.',
  free_agents: 'بازیکنان آزاد', salary: 'حقوق', sign: 'جذب', signed: 'بازیکن جذب شد', roster_full: 'ترکیب پر است', release: 'فسخ قرارداد', released: 'قرارداد فسخ شد', roster_min: 'حداقل ۹ بازیکن لازم است', cannot_release: 'این بازیکن قابل فسخ نیست',
  contract: 'قرارداد', season_avg: 'میانگین فصل', no_stats: 'هنوز آماری ثبت نشده است.',
  st_QF: 'یک‌چهارم نهایی', st_SF: 'نیمه‌نهایی', st_F: 'فینال', st_R16: 'یک‌هشتم نهایی',
  a_spd: 'سرعت', a_acc: 'شتاب', a_str: 'قدرت', a_jmp: 'پرش', a_sta: 'استقامت', a_hnd: 'دریبل', a_pas: 'پاس', a_mid: 'میان‌برد', a_thr: 'سه‌امتیازی', a_ft: 'پرتاب آزاد', a_lay: 'لی‌آپ', a_dnk: 'اسلم‌دانک', a_reb: 'ریباند', a_blk: 'بلاک', a_stl: 'توپ‌دزدی', a_daw: 'آگاهی دفاعی', a_oaw: 'آگاهی حمله',
  xp: 'تجربه', points_left: 'امتیاز باقی‌مانده', training_session: 'جلسهٔ تمرین (هر هفته یک بار)', trained_done: 'این هفته تمرین کرده‌ای.', trained: 'پیشرفت: {a}', trained_none: 'این بار پیشرفتی نبود', tr_shoot: 'شوتزنی', tr_hand: 'دریبل و پاس', tr_def: 'دفاع', tr_ath: 'آمادگی بدنی', tr_inside: 'بازی زیر حلقه',
  achievements: 'دستاوردها', ach_unlocked: 'دستاورد جدید', ach_pts20: '۲۰ امتیاز در یک بازی', ach_dd: 'دبل‌دبل', ach_ast8: '۸ پاس‌گل', ach_three3: '۳ سه‌امتیازی', ach_def4: '۴ توپ‌دزدی یا بلاک', ach_champ: 'قهرمانی لیگ',
  contract_offers: 'پیشنهاد قرارداد', stay: 'ماندن در تیم', contract_ext: 'قرارداد تمدید شد', moved: 'به {n} پیوستی', point_gained: '+{n} امتیاز ارتقا',
  hub_menu: 'منوی ذخیره', save_exit: 'ذخیره و خروج', delete_slot: 'حذف این ذخیره', result: 'نتیجه',
  cup_size: 'تعداد تیم‌ها', cup_champ: 'قهرمان جام: {n}', cup_out: 'تیم تو حذف شد.', finish_cup: 'پایان جام',
  p_name: 'نام بازیکن', p_name_ph: 'نام خودت را بنویس', p_name_def: 'بازیکن من', p_pos: 'پست', p_height: 'قد', p_weight: 'وزن', p_number: 'شمارهٔ پیراهن', p_nation: 'ملیت', p_skin: 'رنگ پوست', p_hair: 'مدل مو', p_shoes: 'کفش', p_acc: 'لوازم', p_team: 'باشگاه شروع', need_name: 'یک نام وارد کن', beard: 'ریش',
  hair_0: 'کوتاه', hair_1: 'معمولی', hair_2: 'فر', hair_3: 'کچل', hair_4: 'بلند', acc_none: 'هیچ', acc_headband: 'هدبند', acc_sleeve: 'آستین', acc_both: 'هر دو',
  training_note: 'هر تمرین سکه می‌دهد و بهترین امتیازت ذخیره می‌شود. بازیکن کریر خودت در تمرین‌ها به کار می‌رود.', best: 'بهترین',
  drill_ft: 'پرتاب آزاد', drill_mid: 'شوت میان‌برد', drill_three: 'سه‌امتیازی', drill_layup: 'لی‌آپ', drill_slalom: 'دریبل اسلالوم',
  drilld_ft: '۱۰ پرتاب از خط پرتاب آزاد. دکمهٔ شوت را نگه دار و در اوج پرش رها کن.', drilld_mid: '۱۰ شوت از نقطه‌های میان‌برد دور حلقه.', drilld_three: '۱۰ شوت سه‌امتیازی از پنج نقطه.', drilld_layup: '۸ حرکت: با توپ به حلقه نفوذ کن و لی‌آپ یا اسلم بزن.', drilld_slalom: 'با دریبل از میان هشت دایره بگذر؛ هرچه سریع‌تر، امتیاز بیشتر.',
  new_best: 'رکورد جدید!', again: 'دوباره', restart: 'شروع مجدد', quit_drill: 'خروج از تمرین',
  shoe_white: 'سفید', shoe_orange: 'نارنجی', shoe_cyan: 'فیروزه‌ای', shoe_gold: 'طلایی', shoe_black: 'مشکی', floor_classic: 'کلاسیک', floor_night: 'شب‌تاب', floor_marble: 'سنگ‌مرمر',
  shop_note: 'همهٔ آیتم‌ها فقط با سکه‌ای که با بازی کردن به دست می‌آوری خریداری می‌شوند. هیچ خرید واقعی وجود ندارد.', buy: 'خرید', equip: 'استفاده', equipped: 'انتخاب‌شده', no_coins: 'سکهٔ کافی نداری',
  language: 'زبان', graphics: 'کیفیت گرافیک', q_low: 'پایین', q_medium: 'متوسط', q_high: 'بالا', q_ultra: 'اولترا', fps: 'نرخ فریم', camera: 'دوربین', cam_broadcast: 'پخش تلویزیونی', cam_sideline: 'کنار زمین', cam_follow: 'دنبال بازیکن', cam_dynamic: 'پویا',
  sensitivity: 'حساسیت جویستیک', layout: 'چیدمان دکمه‌ها', lay_right: 'راست‌دست', lay_left: 'چپ‌دست', btn_size: 'اندازهٔ دکمه‌ها', haptics: 'لرزش', sound: 'صدا', commentary: 'گزارش متنی', replays: 'تکرار صحنه', auto_subs: 'تعویض خودکار', data: 'داده‌ها', reset_save: 'پاک‌کردن همهٔ ذخیره‌ها', reset_confirm: 'همهٔ پیشرفت، سکه‌ها و ذخیره‌ها پاک می‌شود. مطمئنی؟',
  about_1: 'ایران بسکتبال پرو یک بازی بسکتبال ۵ در ۵ برای اندروید است: لیگ، جام، کریر بازیکن، مدیریت باشگاه و تمرین؛ همه آفلاین و بدون تبلیغ.', about_2: 'نمایش بازی ۲٫۵بعدی و شبه‌سه‌بعدی است (بوم HTML5 داخل اپ اندروید).', about_lic: 'فونت وزیرمتن با مجوز SIL OFL 1.1 استفاده شده است. همهٔ صداها در خود بازی تولید می‌شوند.',
  paused: 'توقف', resume: 'ادامه', subs: 'تعویض', timeout: 'تایم‌اوت', timeout_no: 'الان نمی‌شود تایم‌اوت گرفت', tactics: 'تاکتیک', boxscore: 'آمار بازی', quit_match: 'خروج از بازی', sub_pick_out: 'بازیکن داخل زمین را انتخاب کن', sub_pick_in: 'حالا بازیکن نیمکت را انتخاب کن', sub_queued: 'تعویض در توقف بعدی انجام می‌شود', sub_pending: '{n} تعویض در صف', on_court: 'داخل زمین', bench: 'نیمکت',
  tut_title: 'راهنمای کنترل', tut_1: 'چپ: جویستیک حرکت. هر جای نیمهٔ چپ صفحه را لمس کن.', tut_2: 'شوت: دکمهٔ بزرگ را نگه دار و هنگام اوج پرش (نوار سبز) رها کن.', tut_3: 'پاس: دکمهٔ پاس را بزن؛ جهت جویستیک گیرنده را تعیین می‌کند.', tut_4: 'در دفاع: توپ‌دزدی، بلاک و تعویض بازیکن. دکمهٔ حرکت دریبل سریع می‌دهد.', got_it: 'متوجه شدم',
  starting5: 'ترکیب اصلی', tipoff: 'شروع بازی', halftime: 'پایان نیمه اول', q_end: 'پایان کوارتر {q}', final: 'پایان بازی', mvp: 'بهترین بازیکن', s_min: 'دق', s_pts: 'امتیاز', s_reb: 'ریباند', s_ast: 'پاس‌گل', s_stl: 'توپ‌دزدی', s_blk: 'بلاک', s_tov: 'از‌دست‌دادن', s_pf: 'خطا', s_eff: 'بازدهی', s_fg: 'درصد پرتاب', s_3p: 'درصد سه‌امتیازی', s_ft: 'درصد پرتاب آزاد',
  b_shoot: 'شوت', b_pass: 'پاس', b_sprint: 'دویدن', b_move: 'حرکت', b_block: 'بلاک', b_steal: 'توپ‌دزدی', b_switch: 'تعویض', b_jump: 'پرش', b_call: 'بخواه',
  m_perfect: 'عالی!', m_good: 'خوب', m_early: 'زود', m_late: 'دیر',
  c_blk: 'بلاک!', c_stl: 'توپ‌دزدی!', c_juke: 'فریب!', c_oreb: 'ریباند حمله', c_made: 'گل', c_miss: 'خطا', c_shotclock: 'تخطی ساعت ۲۴ ثانیه', c_out: 'توپ بیرون رفت', c_timeout: 'تایم‌اوت', c_sub: '{a} جای {o} آمد', c_foulout: '{n} با پنج خطا از بازی خارج شد', c_qstart: 'شروع کوارتر {q}', c_start: 'بازی شروع شد!',
  cam_note: '',
};
const en = {
  app_name: 'Iran Basketball Pro', by: 'Made by', home: 'Home', away: 'Away', back: 'Back', close: 'Close', yes: 'Yes', cancel: 'Cancel', continue: 'Continue', start: 'Start', coins: 'coins', min: 'min', teams: 'teams', on: 'On', off: 'Off', low: 'Low', normal: 'Normal', high: 'High', small: 'Small', large: 'Large',
  m_quick: 'Quick Match', m_quick_s: 'Pick two teams and play now',
  m_league: 'Premier League', m_league_s: 'A full season with playoffs and finals', m_continue_league: 'Continue League',
  m_career: 'Player Career', m_career_s: 'Create your player and grow', m_continue_career: 'Continue Career',
  m_manager: 'Club Manager', m_manager_s: 'Roster, tactics, contracts, facilities', m_continue_manager: 'Continue Manager',
  m_cup: 'Cup', m_cup_s: 'Knockout with 4 or 8 teams', m_continue_cup: 'Continue Cup',
  m_training: 'Training', m_training_s: 'Five interactive drills', m_shop: 'Store', m_shop_s: 'Shoes, accessories, floors', m_settings: 'Settings', m_settings_s: 'Language, graphics, controls', m_about: 'About', m_about_s: 'Credits and info',
  pick_team: 'Pick a team', rating: 'Rating', arena: 'Arena', arena_home: 'Home arena', arena_away: 'Away arena', arena_neutral: 'Neutral hall', arena_floor: 'Arena floors', quarter_len: 'Quarter length', difficulty: 'Difficulty',
  diff_1: 'Rookie', diff_2: 'Easy', diff_3: 'Medium', diff_4: 'Hard', diff_5: 'Pro', same_team: 'Teams must be different',
  start_season: 'Start season', start_cup: 'Start cup', start_career: 'Start career', manager_desc: 'In this mode you simulate every game and only manage the club.',
  fictional_note: 'All clubs and players in this game are fictional and generated. None are official and none are related to real clubs or athletes.',
  season: 'Season', round: 'Round', season_done: 'Season over', champion: 'Season champion: {n}', next_season: 'Next season', contract_hint: 'Before the next season, open the Player tab for contract offers.',
  po_out: 'Your team is not in the playoffs or has been eliminated.', sim_playoffs: 'Simulate rest of playoffs', po_line: 'The top eight teams reach the playoffs.', po_none: 'The playoffs have not started yet.',
  play_match: 'Play match', sim_match: 'Simulate', sim_to_po: 'Simulate to playoffs', sim_done: 'Regular season simulated', sim_rest: 'Simulate the rest',
  injured: 'Injured', career_hint: 'In this mode you control only your player; press "Call" to ask for the ball.',
  tab_next: 'Next game', tab_table: 'Standings', tab_sched: 'Schedule', tab_roster: 'Roster', tab_tac: 'Tactics', tab_club: 'Club', tab_stats: 'Stats', tab_po: 'Playoffs', tab_me: 'Player',
  team: 'Team', player: 'Player', pos: 'Pos', age: 'Age', ovr: 'OVR', ppg: 'PPG', rpg: 'RPG', apg: 'APG', auto_lineup: 'Auto lineup', roster_hint: 'To change the lineup, tap two players in a row (the first five with a star start).',
  offense: 'Offense', defense: 'Defense', tac_balanced: 'Balanced', tac_fast: 'Fast break', tac_inside: 'Inside', tac_three: 'Three-point', tac_man: 'Man-to-man', tac_zone: '2-3 zone',
  tacd_balanced: 'A mix of every shot', tacd_fast: 'Shoot earlier, push the pace', tacd_inside: 'Drive and play near the rim', tacd_three: 'More three-point attempts', tacd_man: 'Every player guards one opponent', tacd_zone: 'Protect the paint area',
  budget: 'Budget', payroll: 'Payroll', facility: 'Training facility', upgrade_fac: 'Upgrade facility', upgraded: 'Facility upgraded', no_money: 'Not enough budget', facility_hint: 'A better facility boosts player growth at the end of the season.',
  free_agents: 'Free agents', salary: 'Salary', sign: 'Sign', signed: 'Player signed', roster_full: 'Roster is full', release: 'Release', released: 'Player released', roster_min: 'At least 9 players are required', cannot_release: 'This player cannot be released',
  contract: 'Contract', season_avg: 'Season average', no_stats: 'No stats recorded yet.',
  st_QF: 'Quarter-finals', st_SF: 'Semi-finals', st_F: 'Finals', st_R16: 'Round of 16',
  a_spd: 'Speed', a_acc: 'Acceleration', a_str: 'Strength', a_jmp: 'Vertical', a_sta: 'Stamina', a_hnd: 'Ball handling', a_pas: 'Passing', a_mid: 'Mid-range', a_thr: 'Three-point', a_ft: 'Free throw', a_lay: 'Layup', a_dnk: 'Dunk', a_reb: 'Rebounding', a_blk: 'Blocking', a_stl: 'Stealing', a_daw: 'Defensive IQ', a_oaw: 'Offensive IQ',
  xp: 'XP', points_left: 'Points left', training_session: 'Training session (once per round)', trained_done: 'You have trained this round.', trained: 'Improved: {a}', trained_none: 'No improvement this time', tr_shoot: 'Shooting', tr_hand: 'Handling & passing', tr_def: 'Defense', tr_ath: 'Athleticism', tr_inside: 'Inside game',
  achievements: 'Achievements', ach_unlocked: 'Achievement unlocked', ach_pts20: '20 points in a game', ach_dd: 'Double-double', ach_ast8: '8 assists', ach_three3: '3 three-pointers', ach_def4: '4 steals or blocks', ach_champ: 'League champion',
  contract_offers: 'Contract offers', stay: 'Stay with team', contract_ext: 'Contract extended', moved: 'You joined {n}', point_gained: '+{n} upgrade point',
  hub_menu: 'Save menu', save_exit: 'Save & exit', delete_slot: 'Delete this save', result: 'Result',
  cup_size: 'Number of teams', cup_champ: 'Cup champion: {n}', cup_out: 'Your team is out.', finish_cup: 'Finish cup',
  p_name: 'Player name', p_name_ph: 'Type your name', p_name_def: 'My Player', p_pos: 'Position', p_height: 'Height', p_weight: 'Weight', p_number: 'Jersey number', p_nation: 'Nationality', p_skin: 'Skin tone', p_hair: 'Hair', p_shoes: 'Shoes', p_acc: 'Accessories', p_team: 'Starting club', need_name: 'Enter a name', beard: 'Beard',
  hair_0: 'Buzz', hair_1: 'Short', hair_2: 'Curly', hair_3: 'Bald', hair_4: 'Long', acc_none: 'None', acc_headband: 'Headband', acc_sleeve: 'Arm sleeve', acc_both: 'Both',
  training_note: 'Every drill pays coins and saves your best score. Your career player is used in drills.', best: 'Best',
  drill_ft: 'Free throws', drill_mid: 'Mid-range', drill_three: 'Three-pointers', drill_layup: 'Layups', drill_slalom: 'Dribble slalom',
  drilld_ft: '10 shots from the line. Hold the shoot button and release at the top of the jump.', drilld_mid: '10 shots from mid-range spots around the key.', drilld_three: '10 three-pointers from five spots.', drilld_layup: '8 runs: attack the rim with the ball and finish with a layup or dunk.', drilld_slalom: 'Dribble through eight rings. The faster you are, the more you score.',
  new_best: 'New personal best!', again: 'Again', restart: 'Restart', quit_drill: 'Leave drill',
  shoe_white: 'White', shoe_orange: 'Orange', shoe_cyan: 'Turquoise', shoe_gold: 'Gold', shoe_black: 'Black', floor_classic: 'Classic', floor_night: 'Night glow', floor_marble: 'Marble tint',
  shop_note: 'Every item is bought only with coins you earn by playing. There are no real-money purchases.', buy: 'Buy', equip: 'Equip', equipped: 'Equipped', no_coins: 'Not enough coins',
  language: 'Language', graphics: 'Graphics quality', q_low: 'Low', q_medium: 'Medium', q_high: 'High', q_ultra: 'Ultra', fps: 'Frame rate', camera: 'Camera', cam_broadcast: 'Broadcast', cam_sideline: 'Sideline', cam_follow: 'Player follow', cam_dynamic: 'Dynamic',
  sensitivity: 'Joystick sensitivity', layout: 'Button layout', lay_right: 'Right-handed', lay_left: 'Left-handed', btn_size: 'Button size', haptics: 'Haptics', sound: 'Sound', commentary: 'Text commentary', replays: 'Instant replays', auto_subs: 'Auto substitutions', data: 'Data', reset_save: 'Erase all saves', reset_confirm: 'All progress, coins and saves will be erased. Are you sure?',
  about_1: 'Iran Basketball Pro is a 5-on-5 basketball game for Android: league, cup, player career, club management and training, all offline and ad-free.', about_2: 'The presentation is 2.5D pseudo-3D (HTML5 canvas inside an Android app).', about_lic: 'Vazirmatn font under the SIL OFL 1.1 licence. All audio is synthesised inside the game.',
  paused: 'Paused', resume: 'Resume', subs: 'Substitutions', timeout: 'Timeout', timeout_no: 'You cannot call a timeout right now', tactics: 'Tactics', boxscore: 'Box score', quit_match: 'Leave match', sub_pick_out: 'Pick a player on court', sub_pick_in: 'Now pick a bench player', sub_queued: 'Substitution happens at the next stoppage', sub_pending: '{n} queued', on_court: 'On court', bench: 'Bench',
  tut_title: 'Controls', tut_1: 'Left: movement joystick. Touch anywhere on the left half of the screen.', tut_2: 'Shoot: hold the big button and release at the top of the jump (green bar).', tut_3: 'Pass: tap Pass; the joystick direction picks the receiver.', tut_4: 'On defense: steal, block and switch player. The Move button gives a quick dribble burst.', got_it: 'Got it',
  starting5: 'Starting five', tipoff: 'Tip off', halftime: 'Halftime', q_end: 'End of quarter {q}', final: 'Final', mvp: 'Player of the game', s_min: 'MIN', s_pts: 'PTS', s_reb: 'REB', s_ast: 'AST', s_stl: 'STL', s_blk: 'BLK', s_tov: 'TO', s_pf: 'Fouls', s_eff: 'EFF', s_fg: 'FG%', s_3p: '3P%', s_ft: 'FT%',
  b_shoot: 'SHOOT', b_pass: 'PASS', b_sprint: 'SPRINT', b_move: 'MOVE', b_block: 'BLOCK', b_steal: 'STEAL', b_switch: 'SWITCH', b_jump: 'JUMP', b_call: 'CALL',
  m_perfect: 'Perfect!', m_good: 'Good', m_early: 'Early', m_late: 'Late',
  c_blk: 'BLOCK!', c_stl: 'STEAL!', c_juke: 'Juked!', c_oreb: 'Off. rebound', c_made: 'Good', c_miss: 'Miss', c_shotclock: 'Shot clock violation', c_out: 'Out of bounds', c_timeout: 'Timeout', c_sub: '{a} replaces {o}', c_foulout: '{n} fouled out', c_qstart: 'Quarter {q} begins', c_start: 'Tip-off!',
  cam_note: '',
};
const D = { fa, en };
export function t(k, v) {
  let s = D[L][k]; if (s == null) s = en[k]; if (s == null) return k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
}
export const dictKeys = () => ({ fa: Object.keys(fa), en: Object.keys(en) });
export const pname = (p, l) => (p.name[l || L] || p.name.en);
export const tname = (tm) => tm[L];
export const aname = (tm) => tm.arena[L];

// -------- commentary
const C = {
  fa: {
    dunk: ['{n} با اسلم‌دانک غول‌آسا حلقه را لرزاند!', 'دانک پرقدرت {n}!', '{n} بالای حلقه بازی را تمام کرد!'],
    three: ['{n} از پشت خط سه امتیازی، تمیز و بی‌نقص!', 'سه‌امتیازی {n}! تماشاگران ایستادند!', '{n} پشت خط شلیک کرد و حلقه را تکان داد!'],
    layup: ['لی‌آپ زیبای {n}', '{n} با نفوذ تا زیر حلقه امتیاز گرفت', 'امتیاز آسان {n} زیر حلقه'],
    two: ['{n} از میان‌برد درست پرتاب کرد', 'دو امتیاز مطمئن برای {n}', 'پرتاب دقیق {n}'],
    ft: ['{n} پرتاب آزاد را وارد کرد'],
    ast: ['{a} پاس‌گل را داد'],
    and1: ['{n} با خطا امتیاز را گرفت — یک پرتاب آزاد هم دارد!'],
    block: ['بلاک فوق‌العادهٔ {n}!', '{n} توپ {v} را از آسمان برگرداند!', 'ردکردن شوت توسط {n}!'],
    steal: ['{n} توپ را از {v} دزدید!', 'توپ‌دزدی {n} و حملهٔ سریع', '{v} توپ را از دست داد؛ {n} قاپید!'],
    foul: ['خطای {n} روی {v}', 'سوت داور: خطا از {n}'],
    shooting: ['خطا روی پرتاب {v}!'],
    reach: ['{n} برای توپ دست دراز کرد و خطا گرفت'],
  },
  en: {
    dunk: ['{n} throws it down with power!', 'Thunderous dunk by {n}!', '{n} finishes above the rim!'],
    three: ['{n} drains it from downtown!', 'Three-pointer by {n}! The crowd is on its feet!', '{n} fires from deep — nothing but net!'],
    layup: ['Beautiful layup by {n}', '{n} drives to the rim and scores', 'Easy two for {n} at the basket'],
    two: ['{n} hits from mid-range', 'Smooth jumper by {n}', 'Two more for {n}'],
    ft: ['{n} sinks the free throw'],
    ast: ['{a} with the assist'],
    and1: ['{n} scores and draws the foul — one more at the line!'],
    block: ['Huge block by {n}!', '{n} sends {v} shot away!', 'Rejected by {n}!'],
    steal: ['{n} takes it from {v}!', 'Steal by {n} and they are off!', '{v} loses it; {n} grabs it!'],
    foul: ['Foul on {n} against {v}', 'Whistle: foul by {n}'],
    shooting: ['Shooting foul on {v}!'],
    reach: ['{n} reaches in and gets whistled'],
  },
};
let ci = 0;
const pick = (arr) => arr[(ci++) % arr.length];
const fill = (s, m) => s.replace(/\{(\w)\}/g, (_, k) => m[k] || '');
export function commentary(e, l) {
  l = l || L; const T = C[l];
  const n = (a) => (a ? pname(a, l) : '');
  switch (e.t) {
    case 'score': {
      let s = pick(T[e.kind] || T.two);
      s = fill(s, { n: n(e.a) });
      if (e.assist && e.kind !== 'ft') s += ' — ' + fill(pick(T.ast), { a: n(e.assist) });
      if (e.and1) s = fill(pick(T.and1), { n: n(e.a) });
      return s;
    }
    case 'block': return fill(pick(T.block), { n: n(e.a), v: n(e.v) });
    case 'steal': return fill(pick(T.steal), { n: n(e.a), v: n(e.v) });
    case 'foul': return fill(pick(e.type === 'shooting' ? T.shooting : e.type === 'reach' ? T.reach : T.foul), { n: n(e.a), v: n(e.v) });
    default: return null;
  }
}
