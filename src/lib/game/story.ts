import type { ItemId, Scene } from './types';

export const ITEMS: Record<ItemId, { name: string; emoji: string; desc: string }> = {
  buta: { name: 'Buta naxışı', emoji: '🪷', desc: 'Əli dayının xalçasından cızılmış buta. Birinci açar işarəsi.' },
  ulduz: { name: 'Odlu ulduz', emoji: '✴️', desc: 'Əbədi odun yanında tapılan səkkizguşəli ulduz. İkinci işarə.' },
  dalga: { name: 'Xəzər dalğası', emoji: '🐚', desc: 'Üstündə dalğa həkk olunmuş balıqqulağı. Üçüncü işarə.' },
  xerite: { name: 'Köhnə xəritə', emoji: '🗺️', desc: 'Dağüstü parkdan görünən şəhərin cızma xəritəsi.' },
  cay: { name: 'Armudu stəkan', emoji: '🍵', desc: 'Çayxanadan hədiyyə. Kiməsə çay təklif etmək olar.' },
};

export const CLUES: ItemId[] = ['buta', 'ulduz', 'dalga'];

export const START_SCENE = 'start';

const S: Scene[] = [
  {
    id: 'start',
    place: 'Sumqayıt yolu',
    emoji: '✉️',
    title: 'Nənənin məktubu',
    text:
      'Səadət nənənin köhnə sandığında sarı bir zərf tapırsan. İçində qısa bir not var:\n\n' +
      '«Qız Qalasının gizli qapısı üç işarə ilə açılır: xalçanın butası, odun ulduzu, dənizin dalğası. ' +
      'Bunları gün batana qədər topla — orada səni bir əmanət gözləyir.»\n\n' +
      'Cibində 20 manat var. Bakı səni gözləyir.',
    choices: [
      { label: 'İçərişəhərə piyada get', to: 'gate', delta: { enerji: -1 } },
      { label: 'Metro ilə Sahilə çıx (1 ₼)', to: 'bulvar', delta: { pul: -1 }, requires: { minPul: 1 } },
    ],
  },
  {
    id: 'gate',
    place: 'İçərişəhər',
    emoji: '🏰',
    title: 'Qoşa Qala qapısı',
    text:
      'Daş divarlar arasında dar küçələr dolanır. Qapının yanında yaşlı xalçaçı Əli dayı ağır bir xalçanı ' +
      'dükanına çəkməyə çalışır. Uzaqda Şirvanşahlar sarayının günbəzləri görünür.',
    choices: [
      { label: 'Əli dayıya kömək et', to: 'carpet', delta: { enerji: -1, etibar: 1 }, setFlag: 'helped_ali', requires: { notFlag: 'helped_ali' }, hidden: true },
      { label: 'Əli dayının dükanına bax', to: 'carpet', requires: { notFlag: 'carpet_seen' }, hidden: true },
      { label: 'Şirvanşahlar sarayına get', to: 'palace' },
      { label: 'Qız Qalasına yaxınlaş', to: 'tower' },
      { label: 'Çayxanaya gir', to: 'chaykhana' },
      { label: 'Sahil bulvarına en', to: 'bulvar', delta: { enerji: -1 } },
    ],
  },
  {
    id: 'carpet',
    place: 'İçərişəhər',
    emoji: '🧶',
    title: 'Əli dayının dükanı',
    text:
      'Dükan Qarabağ, Quba, Şirvan xalçaları ilə doludur. Əli dayı zərfdəki xətti tanıyır:\n\n' +
      '«Səadət xanım! O, gənc vaxtı bu butanı mənə göstərmişdi. Buta — alovdur, həyatdır. ' +
      'İşarəni sənə verə bilərəm, amma hər şeyin bir qaydası var.»',
    choices: [
      { label: 'Butanı kağıza köçür (kömək etmisən — pulsuz)', to: 'gate', giveItems: ['buta'], setFlag: 'carpet_seen', requires: { notFlag: 'carpet_seen', minEtibar: 1 } },
      { label: 'Kiçik xalça parçası al (5 ₼)', to: 'gate', delta: { pul: -5 }, giveItems: ['buta'], setFlag: 'carpet_seen', requires: { notFlag: 'carpet_seen', minPul: 5 } },
      { label: 'Sağollaşıb çıx', to: 'gate' },
    ],
  },
  {
    id: 'palace',
    place: 'Şirvanşahlar sarayı',
    emoji: '🕌',
    title: 'Divanxananın tapmacası',
    text:
      'Həyətdə bələdçi qız turistlərə danışır. Sənin zərfini görüb gülümsəyir:\n\n' +
      '«Səadət nənənin nəvəsisən? O, burada hər kəsə bir tapmaca deyərdi: ' +
      '"Yerin altından gəlir, nə su, nə daş — od tutub şəhərə ad verib." Bu nədir?»',
    choices: [
      { label: '«Neft»', to: 'palace_right', setFlag: 'riddle', requires: { notFlag: 'riddle' }, hidden: true },
      { label: '«Qum»', to: 'palace_wrong', setFlag: 'riddle', requires: { notFlag: 'riddle' }, hidden: true },
      { label: '«Duz»', to: 'palace_wrong', setFlag: 'riddle', requires: { notFlag: 'riddle' }, hidden: true },
      { label: 'İçərişəhərə qayıt', to: 'gate' },
    ],
  },
  {
    id: 'palace_right',
    place: 'Şirvanşahlar sarayı',
    emoji: '🕌',
    title: '«Odlar yurdu»',
    text:
      '«Düzdür! Abşeronun neftini, Yanardağın odunu bilməyən Bakını bilməz.» ' +
      'Bələdçi qulağına pıçıldayır: «Ulduzu odun yanında axtar — Yanardağda, ya da Atəşgahda.»',
    choices: [{ label: 'Təşəkkür et və çıx', to: 'gate', delta: { etibar: 1 } }],
  },
  {
    id: 'palace_wrong',
    place: 'Şirvanşahlar sarayı',
    emoji: '🕌',
    title: 'Səhv cavab',
    text: 'Bələdçi başını bulayır: «Cavab neftdir, əzizim. Bakı onun üstündə böyüyüb.» Turistlər gülüşür, sən qızarırsan.',
    choices: [{ label: 'Çıx', to: 'gate' }],
  },
  {
    id: 'chaykhana',
    place: 'İçərişəhər',
    emoji: '🫖',
    title: 'Köhnə çayxana',
    text:
      'Armudu stəkanlar, mürəbbə, nərd taxtasının taqqıltısı. Künclükdə iki qoca nərd oynayır, ' +
      'biri səni oyuna çağırır.',
    choices: [
      { label: 'Çay iç, dincəl (2 ₼, +3 enerji)', to: 'chaykhana', delta: { pul: -2, enerji: 3 }, requires: { minPul: 2 } },
      { label: 'Nərd oyna (etibarın varsa udarsan)', to: (s) => (s.stats.etibar >= 2 ? 'nard_win' : 'nard_lose'), setFlag: 'nard', requires: { notFlag: 'nard' }, hidden: true },
      { label: 'Çıx', to: 'gate' },
    ],
  },
  {
    id: 'nard_win',
    place: 'İçərişəhər',
    emoji: '🎲',
    title: '«Şeşbeş!»',
    text: 'Qoca səni tanıyanlardan eşidib — sənə arxayın oynayır, sən də udursan. Uduşla yanaşı sənə bir armudu stəkan da bağışlayır.',
    choices: [{ label: 'Çayxanaya qayıt', to: 'chaykhana', delta: { pul: 6 }, giveItems: ['cay'] }],
  },
  {
    id: 'nard_lose',
    place: 'İçərişəhər',
    emoji: '🎲',
    title: '«Mars oldun»',
    text: 'Qoca usta çıxır. Bir partiya, iki partiya... Cibin yüngülləşir. «Şəhərdə tanınmamış adam nərddə udmaz», — deyə gülür.',
    choices: [{ label: 'Çayxanaya qayıt', to: 'chaykhana', delta: { pul: -3 } }],
  },
  {
    id: 'bulvar',
    place: 'Dənizkənarı Bulvar',
    emoji: '🌊',
    title: 'Xəzərin sahili',
    text:
      'Külək Xəzərdən duz qoxusu gətirir. Skamyada qoca balıqçı Rüstəm kişi kədərli oturub: ' +
      'pişiyi Mırmır qaçıb. Körpüdə qayıq gəzintisinə bilet satırlar.',
    choices: [
      { label: 'Rüstəm kişiyə pişiyi tapmağa kömək et', to: 'cat', delta: { enerji: -2 }, requires: { notFlag: 'cat' }, hidden: true },
      { label: 'Ona armudu stəkanda çay təklif et', to: 'fisher_tea', requires: { items: ['cay'], notFlag: 'fisher_tea' }, hidden: true },
      { label: 'Qayıq gəzintisi (4 ₼)', to: 'boat', delta: { pul: -4 }, requires: { minPul: 4, notFlag: 'boat' }, hidden: true },
      { label: 'Funikulyorla Dağüstü parka qalx (1 ₼)', to: 'park', delta: { pul: -1 }, requires: { minPul: 1 } },
      { label: 'İçərişəhərə qayıt', to: 'gate', delta: { enerji: -1 } },
      { label: 'Avtobusla Abşerona get (1 ₼)', to: 'absheron', delta: { pul: -1, enerji: -1 }, requires: { minPul: 1 } },
      { label: 'Taksi ilə Abşerona get (8 ₼)', to: 'absheron', delta: { pul: -8 }, requires: { minPul: 8 } },
    ],
  },
  {
    id: 'cat',
    place: 'Dənizkənarı Bulvar',
    emoji: '🐈',
    title: 'Mırmır harada?',
    text:
      'Fəvvarələrin arxasında, Kiçik Venesiyanın kanalları yanında Mırmırı tapırsan — balıqçılardan balıq qoparmağa çalışır. ' +
      'Rüstəm kişi sevincindən ağlayır və cibindən bir balıqqulağı çıxarır:\n\n«Bunu Səadət xanım illər əvvəl mənə əmanət vermişdi. İndi sənindir.»',
    choices: [{ label: 'Balıqqulağını götür', to: 'bulvar', giveItems: ['dalga'], delta: { etibar: 1 }, setFlag: 'cat' }],
  },
  {
    id: 'fisher_tea',
    place: 'Dənizkənarı Bulvar',
    emoji: '🍵',
    title: 'Bir stəkan çay',
    text: 'Rüstəm kişi çayı qurtum-qurtum içir, gözləri dolur: «Səadət də belə çay dəmləyərdi.» O, sənə köhnə əhvalatlar danışır, sən də dincəlirsən.',
    choices: [{ label: 'Sağ ol, əmi', to: 'bulvar', delta: { etibar: 1, enerji: 1 }, setFlag: 'fisher_tea' }],
  },
  {
    id: 'boat',
    place: 'Xəzər dənizi',
    emoji: '⛵',
    title: 'Dalğaların üstündə',
    text:
      'Qayıq açıq dənizə çıxır, şəhər — Alov Qüllələri, Dövlət Bayrağı meydanı — bir panorama kimi açılır. ' +
      'Qayıqçı sənə körpüdə tapdığı bir balıqqulağını göstərir: üstündə dalğa həkk olunub.',
    choices: [
      { label: 'Balıqqulağını istə', to: 'bulvar', giveItems: ['dalga'], setFlag: 'boat' },
      { label: 'Sadəcə mənzərədən zövq al', to: 'bulvar', delta: { enerji: 1 }, setFlag: 'boat' },
    ],
  },
  {
    id: 'park',
    place: 'Dağüstü park',
    emoji: '🔥',
    title: 'Alov Qüllələrinin kölgəsində',
    text:
      'Yuxarıdan bütün körfəz görünür. Qüllələrin ekranında alov dilləri oynayır. Bir rəssam şəhərin cızma xəritəsini çəkir — ' +
      'üstündə Yanardağ və Atəşgah işarələnib.',
    choices: [
      { label: 'Rəssamdan xəritəni al (3 ₼)', to: 'park', delta: { pul: -3 }, giveItems: ['xerite'], requires: { minPul: 3, notFlag: 'map' }, setFlag: 'map', hidden: true },
      { label: 'Skamyada dincəl', to: 'park', delta: { enerji: 1 }, requires: { notFlag: 'park_rest' }, setFlag: 'park_rest', hidden: true },
      { label: 'Bulvara en', to: 'bulvar' },
    ],
  },
  {
    id: 'absheron',
    place: 'Abşeron',
    emoji: '🚌',
    title: 'Yol ayrıcı',
    text: 'Şəhər arxada qalır, neft buruqları və qumlu düzənliklər başlayır. Yol ikiyə ayrılır.',
    choices: [
      { label: 'Yanardağa get', to: 'yanardag', delta: { enerji: -1 } },
      { label: 'Suraxanı Atəşgahına get', to: 'ateshgah', delta: { enerji: -1 } },
      { label: 'Xəritədəki qısa yolla Yanardağa get (yorulmadan)', to: 'yanardag', requires: { items: ['xerite'] }, hidden: true },
      { label: 'Şəhərə qayıt (1 ₼)', to: 'bulvar', delta: { pul: -1, enerji: -1 }, requires: { minPul: 1 } },
    ],
  },
  {
    id: 'yanardag',
    place: 'Yanardağ',
    emoji: '⛰️',
    title: 'Sönməyən təpə',
    text:
      'Təpənin ətəyində alov min ildir sönmür — nə yağış, nə qar onu söndürə bilir. ' +
      'Odun yanında oturan qoca gözətçi səni süzür: «Bu ulduzu yalnız şəhərin tanıdığı adama verirəm.»',
    choices: [
      { label: 'Ona İçərişəhərdəki dostlarından danış', to: 'star', requires: { minEtibar: 2, notFlag: 'fire_keeper' }, setFlag: 'fire_keeper' },
      { label: 'Ulduzu satın almağı təklif et (10 ₼)', to: 'star', delta: { pul: -10 }, requires: { minPul: 10, notFlag: 'fire_keeper' }, setFlag: 'fire_keeper' },
      { label: 'Atəşgaha get', to: 'ateshgah', delta: { enerji: -1 } },
      { label: 'Şəhərə qayıt (1 ₼)', to: 'bulvar', delta: { pul: -1, enerji: -1 }, requires: { minPul: 1 } },
    ],
  },
  {
    id: 'ateshgah',
    place: 'Atəşgah',
    emoji: '🛕',
    title: 'Odlar məbədi',
    text:
      'Beşbucaqlı həyətin ortasında qurbangahda od yanır. Hücrələrin birinin divarında sənin zərfindəki ' +
      'xəttə bənzər bir yazı var: «Ulduzu axtaran — Yanardağın gözətçisinə getsin.»',
    choices: [
      { label: 'Divardakı yazını diqqətlə öyrən', to: 'ateshgah', delta: { etibar: 1 }, requires: { notFlag: 'wall' }, setFlag: 'wall', hidden: true },
      { label: 'Yanardağa get', to: 'yanardag', delta: { enerji: -1 } },
      { label: 'Şəhərə qayıt (1 ₼)', to: 'bulvar', delta: { pul: -1, enerji: -1 }, requires: { minPul: 1 } },
    ],
  },
  {
    id: 'star',
    place: 'Yanardağ',
    emoji: '✴️',
    title: 'Odlu ulduz',
    text: 'Gözətçi odun közündən isti bir mis ulduz çıxarır. «Səadət bunu mənə saxlamağa vermişdi. Get, qız, gün batır.»',
    choices: [{ label: 'Ulduzu götür və şəhərə qayıt', to: 'bulvar', giveItems: ['ulduz'], delta: { enerji: -1 } }],
  },
  {
    id: 'tower',
    place: 'Qız Qalası',
    emoji: '🗼',
    title: 'Qız Qalasının ətəyi',
    text:
      'Qala sənin qarşında ucalır — əfsanələrlə dolu, sirli. Arxa divarda, gözdən uzaq bir yerdə üç oyuq var: ' +
      'bir buta, bir ulduz, bir dalğa formasında.',
    choices: [
      { label: 'Üç işarəni oyuqlara yerləşdir', to: 'chamber', requires: { items: ['buta', 'ulduz', 'dalga'] } },
      { label: 'İçərişəhərə qayıt', to: 'gate' },
      { label: 'Axtarışı burax, Fəvvarələr meydanına get', to: 'end_tourist' },
    ],
  },
  {
    id: 'chamber',
    place: 'Qız Qalası',
    emoji: '🗝️',
    title: 'Gizli otaq',
    text:
      'Daş yavaşca sürüşür. İçəridə tozlu bir sandıq və onun üstündə bir dəstə məktub var. ' +
      'Sandıqdan zəif bir musiqi səsi gəlir — muğam.',
    choices: [
      { label: 'Əvvəlcə məktubları oxu', to: (s) => (s.stats.etibar >= 3 ? 'end_true' : 'end_letters') },
      { label: 'Sandığı aç', to: 'end_chest' },
    ],
  },
  {
    id: 'end_true',
    place: 'Qız Qalası',
    emoji: '🎶',
    title: 'Xəzərin incisi',
    text:
      'Məktublar Əli dayıya, Rüstəm kişiyə, Yanardağın gözətçisinə — nənənin bütün dostlarına yazılıb. ' +
      'Sandıqdakı «xəzinə» isə köhnə bir musiqi qutusudur: içində nənənin səsi ilə yazılmış bir muğam.\n\n' +
      '«Əsl əmanət bu şəhərin insanlarıdır, — yazır nənə. — Onları tapdınsa, məni də tapdın.»\n\n' +
      'Axşam düşür, Alov Qüllələri yanır. Sən bu gün Bakını yenidən tanıdın.',
    ending: { title: 'Əsl son: Xəzərin incisi', kind: 'true' },
    choices: [],
  },
  {
    id: 'end_letters',
    place: 'Qız Qalası',
    emoji: '✉️',
    title: 'Tanış olmayan adlar',
    text:
      'Məktublarda adlar var — Əli, Rüstəm, gözətçi... Bəzilərini tanıyırsan, bəzilərini yox. ' +
      'Nənə yazır: «Əsl əmanət insanlardır.» Kaş bu gün yolda daha çox adama əl uzatsaydın.\n\n' +
      '(İpucu: şəhərdə daha çox etibar qazan — ən azı 3.)',
    ending: { title: 'Yarımçıq məktub', kind: 'good' },
    choices: [],
  },
  {
    id: 'end_chest',
    place: 'Qız Qalası',
    emoji: '📦',
    title: 'Musiqi qutusu',
    text:
      'Sandıqda qızıl yox, köhnə bir musiqi qutusu var. Muğam səsi daş otağı doldurur. ' +
      'Nə olduğunu tam anlamasan da, gözlərin dolur. Məktublar oxunmamış qalır.',
    ending: { title: 'Səssiz əmanət', kind: 'good' },
    choices: [],
  },
  {
    id: 'end_tourist',
    place: 'Fəvvarələr meydanı',
    emoji: '🍦',
    title: 'Sadəcə turist',
    text: 'Dondurma alıb fəvvarələrin yanında oturursan. Gözəl gündür... amma zərf cibində açılmamış sirr kimi qalır.',
    ending: { title: 'Bir gün turist kimi', kind: 'bad' },
    choices: [],
  },
  {
    id: 'end_tired',
    place: 'Bakı',
    emoji: '😴',
    title: 'Yorğunluq',
    text: 'Ayaqların səni daha aparmır. Bulvarda skamyada mürgüləyirsən, oyananda artıq gecədir və qala qapıları bağlıdır.\n\n(İpucu: çayxanada dincəlmək olar.)',
    ending: { title: 'Bulvarda yuxu', kind: 'bad' },
    choices: [],
  },
];

export const SCENES: Record<string, Scene> = Object.fromEntries(S.map((s) => [s.id, s]));

export const ENDING_IDS = S.filter((s) => s.ending).map((s) => s.id);
