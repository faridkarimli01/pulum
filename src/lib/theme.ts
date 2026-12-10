/**
 * Token Tycoon — "arkada iclas otağı".
 * Loqodakı bənövşəyi və qızılı token rəngləri; düymələr fiziki oyun plitələri kimi (alt kənarı tünd).
 */
export const colors = {
  ground: '#241860', // fon — gecə ofisi
  surface: '#30227A', // panellər
  tile: '#3D2D94', // basıla bilən plitə
  tileEdge: '#170E45', // plitənin alt kənarı
  line: '#4A3AA6',
  paper: '#FBF7FF', // əsas mətn
  lilac: '#B9ADEF', // ikinci dərəcəli mətn
  dim: '#7D6FC2', // kilidli
  gold: '#FFC23D', // pul, əsas düymə
  goldEdge: '#B8790A',
  goldInk: '#3A2300', // qızılın üstündə mətn
  mint: '#5BE3B3', // artım
  coral: '#FF7A6B', // itki, təhlükə
};

export const radius = { tile: 14, panel: 22, pill: 999 };

/** Bricolage Grotesque — bir ailə, üç çəki. Şrift yüklənməyibsə sistem şrifti istifadə olunur. */
export const font = {
  regular: 'BricolageGrotesque_400Regular',
  semibold: 'BricolageGrotesque_600SemiBold',
  heavy: 'BricolageGrotesque_800ExtraBold',
};

/** Tip şkalası (~1.25 nisbəti). */
export const type = { xs: 12, sm: 14, md: 16, lg: 20, xl: 25, xxl: 32, hero: 48 };
