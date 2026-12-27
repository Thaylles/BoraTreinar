/**
 * Retrospectiva do ano em stories (site e app). Funções puras: recebem os números do ano
 * (`year_review` no banco) e devolvem os stories, com os textos engraçados já prontos.
 */

import { roundKcal } from "./calories.ts";

export type RetroStudentRaw = {
  sessions: number;
  minutes: number;
  dates: string[];
  months: number[];
  weekdays: number[]; // segunda..domingo
  hours: { early: number; morning: number; afternoon: number; night: number; late: number };
  sets: number;
  reps: number;
  volume: number;
  prs: number;
  bestPr: { name: string | null; load: number } | null;
  topExercises: { name: string; sets: number }[];
  topGroup: string | null;
  cardio: { minutes: number; km: number } | null;
  achievements: number;
  coach: string | null;
  coachPlans: number;
  /** Aparelho com a maior carga do ano. */
  heaviest?: { name: string; load: number } | null;
  /** Aparelho onde passou mais tempo (estimado, em minutos). */
  mostTime?: { name: string; minutes: number } | null;
  /** Aparelho de cardio mais usado. */
  cardioTop?: string | null;
  /** Aparelho que mais evoluiu desde o primeiro uso no BoraTreinar. */
  evolution?: { name: string; first: number; best: number; since: string } | null;
  /** Conquistas do ano (as mais recentes, até 9). */
  achievementsList?: { emoji: string; title: string }[];
  /** Treinou mais que X% dos alunos (null com poucos alunos na conta). */
  percentile?: number | null;
  /** Séries por grupo muscular. */
  groups?: Record<string, number>;
  longest?: { minutes: number; date: string } | null;
  earliest?: { time: string; date: string } | null;
  latest?: { time: string; date: string } | null;
  first?: { date: string; plan: string | null } | null;
  last?: { date: string; plan: string | null } | null;
  /** Aulas marcadas com o Personal no ano. */
  classes?: number;
  /** Calorias ativas estimadas no ano e em quantos treinos (só os que têm pesagem recente). */
  kcal?: { total: number; sessions: number } | null;
};

export type RetroPersonalRaw = {
  students: number;
  newStudents: number;
  activeStudents: number;
  plans: number;
  templates: number;
  sessions: number;
  volume: number;
  prs: number;
  topStudentSessions: number;
  months: number[];
  /** Treinos dos alunos por hora do dia (0 a 23). */
  hours?: number[];
  /** Maior recorde da turma (sem o nome do aluno). */
  topPr?: { name: string; load: number } | null;
  /** Aulas dadas no ano. */
  classes?: number;
};

export type RetroRaw = {
  year: number;
  name: string | null;
  role: "aluno" | "personal" | "admin" | null;
  student: RetroStudentRaw | null;
  personal: RetroPersonalRaw | null;
};

export type RetroTheme = "verde" | "amarelo" | "anil" | "noite" | "festa";

/** Cores de cada story (site, app e imagem compartilhada). `soft` = texto secundário. */
export const RETRO_THEMES: Record<RetroTheme, { from: string; to: string; text: string; soft: string; accent: string; blob: string }> = {
  verde: { from: "#e6f6ec", to: "#a8e0bd", text: "#003d18", soft: "#1d5c34", accent: "#009c3b", blob: "#ffc72c" },
  amarelo: { from: "#ffd45c", to: "#ffb000", text: "#001647", soft: "#1a2f66", accent: "#1a3f99", blob: "#ffffff" },
  anil: { from: "#1a3f99", to: "#001647", text: "#ffffff", soft: "#c9d6ff", accent: "#ffc72c", blob: "#009c3b" },
  noite: { from: "#141a2e", to: "#05070d", text: "#ffffff", soft: "#b8c0d9", accent: "#3ddc84", blob: "#1a3f99" },
  festa: { from: "#00b347", to: "#004d1e", text: "#ffffff", soft: "#d7f5e2", accent: "#ffc72c", blob: "#1a3f99" },
};

/** Formata o número grande do story (inteiro com milhar; decimal com uma casa). */
export const retroNumber = (n: number) =>
  Number.isInteger(n) ? Math.round(n).toLocaleString("pt-BR") : (Math.round(n * 10) / 10).toLocaleString("pt-BR");

export type RetroVisual =
  | { kind: "stack"; emoji: string; count: number }
  | { kind: "bars"; values: number[]; labels: string[]; highlight: number }
  | { kind: "list"; items: { label: string; value: string }[] }
  | { kind: "emoji"; emoji: string }
  | { kind: "summary"; items: { label: string; value: string }[] }
  /** "🏋️ = 🎹🎹": o peso comparado com coisas do dia a dia. */
  | { kind: "equals"; left: string; right: string; count: number; caption: string }
  /** Carga do primeiro treino até a melhor, com o ganho em %. */
  | { kind: "evolution"; from: number; to: number; fromLabel: string; toLabel: string }
  /** Bonequinho correndo numa pista até a marca. */
  | { kind: "track"; emoji: string; label: string }
  /** Medalhas aparecendo uma a uma. */
  | { kind: "badges"; items: { emoji: string; title: string }[] }
  /** Barra que enche até `value` % ("você passou X% da galera"). */
  | { kind: "meter"; value: number; label: string }
  /** Dois cartões lado a lado (primeiro × último, mais cedo × mais tarde). */
  | { kind: "versus"; left: RetroCard; right: RetroCard }
  /** Três chutes; a resposta certa acende depois de uns segundos. */
  | { kind: "quiz"; options: string[]; answer: number };

export type RetroCard = { emoji: string; label: string; value: string };

export type RetroSlide = {
  id: string;
  theme: RetroTheme;
  /** Frase antes do número ("Em 2026 você foi treinar"). */
  lead: string;
  /** Número grande que conta do zero até ele. */
  value?: number;
  /** Unidade depois do número ("vezes", "kg"). */
  unit?: string;
  /** Título grande quando não há número (nome do exercício, perfil). */
  title?: string;
  /** A piada. */
  quip: string;
  /** Faixa que corre no fundo do story ("PESADO • PESADO •"). */
  ribbon?: string;
  visual?: RetroVisual;
  /** Texto que acompanha a imagem ao compartilhar. */
  share: string;
};

export type Retro = { year: number; firstName: string; slides: RetroSlide[] };

/** A retrospectiva abre no dia 28/12 (horário de São Paulo). */
export const RETRO_OPENS = "12-28";

/** Ano da retrospectiva disponível em `today` (AAAA-MM-DD), ou null antes da primeira (2026). */
export function retroYear(today: string): number | null {
  const y = Number(today.slice(0, 4));
  const year = today.slice(5) >= RETRO_OPENS ? y : y - 1;
  return year >= 2026 ? year : null;
}

/** Aviso "sua retrospectiva chegou" na tela de início: de 28/12 até o fim de janeiro. */
export function retroBannerYear(today: string): number | null {
  const md = today.slice(5);
  if (md >= RETRO_OPENS) return retroYear(today);
  if (md < "02-01") return retroYear(today);
  return null;
}

const nf = (n: number) => Math.round(n).toLocaleString("pt-BR");
const nf1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString("pt-BR");
const plural = (n: number, one: string, many: string) => (Math.round(n) === 1 ? one : many);

export const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS_LONG = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const WEEKDAYS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
const WEEKDAYS_SHORT = ["S", "T", "Q", "Q", "S", "S", "D"];

const GROUPS: Record<string, { label: string; quip: string }> = {
  peito: { label: "Peito", quip: "Dia de peito é todo dia, né? A gente entende." },
  costas: { label: "Costas", quip: "Costas largas, coração maior ainda." },
  ombros: { label: "Ombros", quip: "Ombro de respeito: cabe toda a responsabilidade do ano." },
  biceps: { label: "Bíceps", quip: "Esse bíceps já pode tirar CPF próprio." },
  triceps: { label: "Tríceps", quip: "Tríceps é 2/3 do braço, e você sabe disso." },
  antebraco: { label: "Antebraço", quip: "Pegada de quem abre pote de pepino com uma mão." },
  abdomen: { label: "Abdômen", quip: "O tanquinho tá a caminho. Paciência e feijão." },
  quadriceps: { label: "Quadríceps", quip: "Não pulou o dia de perna. O Brasil agradece." },
  posterior: { label: "Posterior", quip: "Posterior forte: a perna inteira agradece." },
  gluteos: { label: "Glúteos", quip: "Glúteo em dia, calça jeans em pânico." },
  adutores: { label: "Adutores", quip: "Adutor treinado: equilíbrio de cima a baixo." },
  panturrilha: { label: "Panturrilha", quip: "Treinou panturrilha. Raridade nível figurinha dourada." },
  corpo_inteiro: { label: "Corpo inteiro", quip: "Treino completo: do pescoço ao dedão." },
};

const DAY_QUIPS = [
  "Você é a pessoa que dá sentido à segunda-feira.",
  "Terça-feira, o dia mais subestimado. Menos pra você.",
  "Quarta é o meio da semana e o auge do seu treino.",
  "Quinta-feira: quase sexta, mas antes, treino.",
  "Sextou… na academia. Respeito.",
  "Sábado na academia enquanto a galera dorme. Lenda.",
  "Treinar no domingo? Você não descansa nem no dia do descanso.",
];

/** Peso levantado em coisas do dia a dia, na escala que der um número divertido. */
export function weightCompare(kg: number): { emoji: string; count: number; text: string } {
  const opts = [
    { kg: 6000, emoji: "🐘", one: "elefante", many: "elefantes" },
    { kg: 800, emoji: "🚙", one: "Fusca", many: "Fuscas" },
    { kg: 50, emoji: "🧱", one: "saco de cimento", many: "sacos de cimento" },
  ];
  const pick = opts.find((o) => kg / o.kg >= 3) ?? opts[opts.length - 1];
  const count = Math.max(1, Math.round(kg / pick.kg));
  return { emoji: pick.emoji, count, text: `${nf(count)} ${plural(count, pick.one, pick.many)}` };
}

/** Uma carga comparada com uma coisa do dia a dia ("o peso de 2 motos"). */
export function loadCompare(kg: number): { emoji: string; count: number; text: string } {
  const opts = [
    { kg: 500, emoji: "🐄", one: "uma vaca", many: "vacas" },
    { kg: 250, emoji: "🎹", one: "um piano", many: "pianos" },
    { kg: 150, emoji: "🏍️", one: "uma moto", many: "motos" },
    { kg: 100, emoji: "🐼", one: "um panda", many: "pandas" },
    { kg: 70, emoji: "🐕", one: "um São Bernardo", many: "São Bernardos" },
    { kg: 20, emoji: "💧", one: "um galão de água", many: "galões de água" },
    { kg: 8, emoji: "🍉", one: "uma melancia", many: "melancias" },
  ];
  const pick = opts.find((o) => kg >= o.kg) ?? opts[opts.length - 1];
  const count = Math.max(1, Math.floor(kg / pick.kg));
  return { emoji: pick.emoji, count, text: count === 1 ? pick.one : `${nf(count)} ${pick.many}` };
}

/** Uma carga completa de celular (bateria de 5.000 mAh a 3,85 V ≈ 19 Wh) em kcal. */
const KCAL_PHONE_CHARGE = 17;
/** Calorias comparadas com cargas de celular (nada de comida: treino não é castigo por comer). */
export const phoneCharges = (kcal: number) => Math.round(kcal / KCAL_PHONE_CHARGE);

const MONTHS_OF = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "agosto de 2026" a partir de AAAA-MM-DD. */
const monthYear = (d: string) => `${MONTHS_OF[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;

/** "23 de dezembro" a partir de AAAA-MM-DD. */
const dayMonth = (d: string) => `${Number(d.slice(8, 10))} de ${MONTHS_OF[Number(d.slice(5, 7)) - 1]}`;
/** "23/12" a partir de AAAA-MM-DD. */
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** Três chutes para o quiz, em ordem crescente; a posição da resposta muda com o número. */
export function quizOptions(n: number): { options: string[]; answer: number } {
  const answer = n % 3;
  const mult = [[1, 1.3, 1.7], [0.65, 1, 1.4], [0.5, 0.75, 1]][answer];
  const vals = mult.map((m) => Math.max(1, Math.round(n * m)));
  for (let k = 1; k < 3; k++) if (vals[k] <= vals[k - 1]) vals[k] = vals[k - 1] + 1;
  return { options: vals.map(nf), answer: vals.indexOf(n) };
}

/** Grupos que todo mundo deveria treinar (para achar o esquecido). */
const MAIN_GROUPS = ["peito", "costas", "ombros", "biceps", "triceps", "quadriceps", "posterior", "gluteos", "panturrilha"];

/** Grupo muscular menos treinado do ano, se o aluno treinou o bastante para a piada fazer sentido. */
export function forgottenGroup(groups: Record<string, number> | undefined): { key: string; sets: number } | null {
  if (!groups) return null;
  const total = Object.values(groups).reduce((a, b) => a + b, 0);
  if (total < 60) return null;
  const top = Math.max(...Object.values(groups));
  const [key, sets] = MAIN_GROUPS.map((g) => [g, groups[g] ?? 0] as const).sort((a, b) => a[1] - b[1])[0];
  return sets * 3 <= top ? { key, sets } : null;
}

/** Maior sequência de dias seguidos e de semanas seguidas (segunda a domingo) com treino. */
export function streaks(dates: string[]): { days: number; weeks: number } {
  const ds = [...new Set(dates)].sort();
  let days = 0;
  let run = 0;
  let prev = 0;
  for (const d of ds) {
    const t = Date.parse(`${d}T12:00:00Z`) / 86_400_000;
    run = prev && Math.round(t - prev) === 1 ? run + 1 : 1;
    days = Math.max(days, run);
    prev = t;
  }
  const weekIdx = (d: string) => {
    const t = Math.floor(Date.parse(`${d}T12:00:00Z`) / 86_400_000);
    return Math.floor((t + 3) / 7); // 01/01/1970 foi quinta: +3 alinha na segunda
  };
  const ws = [...new Set(ds.map(weekIdx))].sort((a, b) => a - b);
  let weeks = 0;
  run = 0;
  for (let i = 0; i < ws.length; i++) {
    run = i && ws[i] - ws[i - 1] === 1 ? run + 1 : 1;
    weeks = Math.max(weeks, run);
  }
  return { days, weeks };
}

function sessionsQuip(n: number): string {
  if (n >= 150) return "A academia já pensa em te cobrar aluguel.";
  if (n >= 100) return "Mais fiel que cliente de padaria às 7 da manhã.";
  if (n >= 50) return "Constância que dá orgulho. O espelho que o diga.";
  if (n >= 20) return "Todo começo é assim. 2027 que se prepare.";
  return "A gente sentiu sua falta, mas cada treino contou!";
}

function timePersona(h: RetroStudentRaw["hours"], total: number) {
  if (!total) return null;
  if (h.early / total >= 0.3)
    return { emoji: "🌅", title: "Clube do Madrugar", quip: `${nf(h.early)} treinos antes das 7h. O galo é que acorda com você.` };
  if (h.late / total >= 0.3)
    return { emoji: "🦉", title: "Coruja de Ferro", quip: `${nf(h.late)} treinos depois das 21h. A academia apaga a luz e você ainda tá lá.` };
  const best = [
    { n: h.morning, emoji: "☀️", title: "Turma da Manhã", quip: "Treino feito antes do café esfriar." },
    { n: h.afternoon, emoji: "🌤️", title: "Turma da Tarde", quip: "O almoço mal desceu e você já tava no supino." },
    { n: h.night, emoji: "🌙", title: "Turma da Noite", quip: "Expediente acabou, expediente de ferro começou." },
  ].sort((a, b) => b.n - a.n)[0];
  return best;
}

function studentPersona(s: RetroStudentRaw, weeks: number) {
  if (s.sessions >= 150) return { emoji: "🏆", title: "Lenda da Academia" };
  if (weeks >= 12) return { emoji: "⚙️", title: "Máquina de Constância" };
  if (s.prs >= 30) return { emoji: "💥", title: "Quebra-Recordes" };
  if (s.volume >= 100_000) return { emoji: "🏗️", title: "Guindaste Humano" };
  if (s.sessions && s.hours.early / s.sessions >= 0.3) return { emoji: "🌅", title: "Clube do Madrugar" };
  if (s.sessions && s.hours.late / s.sessions >= 0.3) return { emoji: "🦉", title: "Coruja de Ferro" };
  if (s.sessions < 20) return { emoji: "🚧", title: "Em Construção" };
  return { emoji: "💪", title: "Bora de Verdade" };
}

const hoursText = (min: number) => (min >= 120 ? `${nf(min / 60)} horas` : `${nf(min)} minutos`);

function studentSlides(year: number, s: RetroStudentRaw, own: boolean): RetroSlide[] {
  const out: RetroSlide[] = [];
  const tag = `#RetrospectivaBoraTreinar ${year}`;
  const { days, weeks } = streaks(s.dates);

  if (!own && s.sessions >= 5) {
    const q = quizOptions(s.sessions);
    out.push({
      id: "quiz",
      theme: "amarelo",
      ribbon: "QUIZ",
      lead: `Valendo! Quantas vezes você treinou em ${year}?`,
      title: "Chuta aí 🤔",
      quip: "A resposta aparece em 3, 2, 1…",
      visual: { kind: "quiz", ...q },
      share: `Quantas vezes você acha que eu treinei em ${year}? ${q.options.join(", ")}… Resposta: ${nf(s.sessions)}! ${tag}`,
    });
  }

  out.push({
    id: "treinos",
    theme: "verde",
    ribbon: "BORA TREINAR",
    lead: own ? `Em ${year} você também foi treinar` : `Em ${year} você apareceu na academia`,
    value: s.sessions,
    unit: plural(s.sessions, "vez", "vezes"),
    quip: sessionsQuip(s.sessions),
    visual: { kind: "emoji", emoji: s.sessions >= 100 ? "🔥" : s.sessions >= 50 ? "💪" : "🌱" },
    share: `Em ${year} eu treinei ${nf(s.sessions)} ${plural(s.sessions, "vez", "vezes")} com o BoraTreinar! ${tag}`,
  });
  if (own) return out;

  if (s.percentile != null && s.percentile >= 25) {
    const pct = s.percentile;
    out.push({
      id: "ranking",
      theme: "noite",
      ribbon: "RANKING",
      lead: "Você treinou mais que",
      value: pct,
      unit: "% da galera do BoraTreinar",
      quip:
        pct >= 90
          ? "Top 10%. Pode colocar no currículo. 😎"
          : pct >= 50
            ? "Mais da metade da galera comendo poeira. 💨"
            : "E todo mundo que ficou pra trás tá se perguntando como. 💪",
      visual: { kind: "meter", value: pct, label: pct >= 90 ? "TOP 10%" : `TOP ${100 - pct}%` },
      share: `Treinei mais que ${pct}% da galera do BoraTreinar em ${year}! ${tag}`,
    });
  }

  if (s.minutes >= 60) {
    const games = Math.floor(s.minutes / 90);
    out.push({
      id: "tempo",
      theme: "anil",
      lead: "Foram",
      value: s.minutes >= 120 ? Math.round(s.minutes / 60) : s.minutes,
      unit: s.minutes >= 120 ? "horas treinando" : "minutos treinando",
      quip: games >= 2 ? `Dava pra ver ${nf(games)} jogos da Seleção. Você preferiu suar a camisa. ⚽` : "Cada minuto conta, e você contou vários.",
      visual: games >= 2 ? { kind: "stack", emoji: "⚽", count: games } : { kind: "emoji", emoji: "⏱️" },
      share: `${hoursText(s.minutes)} treinando em ${year}. ${tag}`,
    });
  }

  if (s.volume > 0) {
    const cmp = weightCompare(s.volume);
    out.push({
      id: "peso",
      theme: "amarelo",
      ribbon: "MUITO PESO",
      lead: "No ano, você levantou",
      value: s.volume,
      unit: "kg",
      quip: `É o peso de ${cmp.text}. Pode se gabar. ${cmp.emoji}`,
      visual: { kind: "stack", emoji: cmp.emoji, count: cmp.count },
      share: `Levantei ${nf(s.volume)} kg em ${year}: ${cmp.text}! ${tag}`,
    });
  }

  const top = s.topExercises[0];
  if (top) {
    const g = s.topGroup ? GROUPS[s.topGroup] : null;
    out.push({
      id: "xodo",
      theme: "noite",
      ribbon: "XODÓ",
      lead: "Seu xodó do ano",
      title: top.name,
      quip: `${nf(top.sets)} séries juntos. Vocês praticamente namoram. 💘${g ? ` ${g.quip}` : ""}`,
      visual: {
        kind: "list",
        items: s.topExercises.map((e, i) => ({ label: `${i + 1}. ${e.name}`, value: `${nf(e.sets)} séries` })),
      },
      share: `Meu exercício favorito de ${year}: ${top.name} (${nf(top.sets)} séries). ${tag}`,
    });
  }

  const heavy = s.heaviest ?? (s.bestPr?.name ? { name: s.bestPr.name, load: s.bestPr.load } : null);
  if (heavy && heavy.load > 0) {
    const cmp = loadCompare(heavy.load);
    out.push({
      id: "pesado",
      theme: "festa",
      lead: `Seu peso mais pesado foi no ${heavy.name}`,
      value: heavy.load,
      unit: "kg de uma vez",
      quip: `É tipo levantar ${cmp.text}. ${cmp.emoji} E sem ninguém pedir ajuda!`,
      ribbon: "PESADO",
      visual: { kind: "equals", left: "🏋️", right: cmp.emoji, count: Math.min(cmp.count, 6), caption: cmp.text },
      share: `${nf1(heavy.load)} kg no ${heavy.name}: o peso de ${cmp.text}! ${cmp.emoji} ${tag}`,
    });
  }

  if (s.mostTime && s.mostTime.minutes >= 30) {
    const h = s.mostTime.minutes / 60;
    const useH = s.mostTime.minutes >= 120;
    const films = Math.floor(s.mostTime.minutes / 120);
    out.push({
      id: "tempo-aparelho",
      theme: "amarelo",
      lead: `Onde você mais bateu ponto: ${s.mostTime.name}`,
      value: useH ? Math.round(h) : s.mostTime.minutes,
      unit: useH ? "horas juntos, mais ou menos" : "minutos juntos, mais ou menos",
      quip: `Já dá pra pedir usucapião. 🏠${films >= 2 ? ` Era tempo de ver ${nf(films)} filmes, e você lá, firme.` : ""}`,
      ribbon: "BATENDO PONTO",
      visual: { kind: "emoji", emoji: "⏰" },
      share: `Passei umas ${useH ? `${nf(h)} horas` : `${nf(s.mostTime.minutes)} minutos`} no ${s.mostTime.name} em ${year}. Usucapião já! 🏠 ${tag}`,
    });
  }

  const ev = s.evolution;
  if (ev && ev.best > ev.first && ev.first > 0) {
    const pct = Math.round(((ev.best - ev.first) / ev.first) * 100);
    out.push({
      id: "evolucao",
      theme: "anil",
      lead: `Quem mais evoluiu com você: ${ev.name}`,
      value: pct,
      unit: "% mais carga",
      quip: `Chegou com ${nf1(ev.first)} kg em ${monthYear(ev.since)}. Agora: ${nf1(ev.best)} kg. Quem te viu, quem te vê! 🦋`,
      ribbon: "EVOLUÇÃO",
      visual: { kind: "evolution", from: ev.first, to: ev.best, fromLabel: MONTHS_SHORT[Number(ev.since.slice(5, 7)) - 1], toLabel: "hoje" },
      share: `${ev.name}: de ${nf1(ev.first)} kg pra ${nf1(ev.best)} kg (+${pct}%) desde que comecei no BoraTreinar! ${tag}`,
    });
  }

  if (s.prs > 0) {
    out.push({
      id: "recorde",
      theme: "noite",
      lead: "Recordes pessoais batidos no ano",
      value: s.prs,
      unit: plural(s.prs, "recorde", "recordes"),
      quip: s.prs >= 20 ? "A barra pediu arrego e a anilha pediu férias. 🏆" : "Cada um deles valeu o grito no fim da série. 🏆",
      ribbon: "RECORDE",
      visual: { kind: "emoji", emoji: "🏆" },
      share: `Bati ${nf(s.prs)} ${plural(s.prs, "recorde", "recordes")} em ${year}! 🏆 ${tag}`,
    });
  }

  const badges = s.achievementsList ?? [];
  if (s.achievements > 0 && badges.length) {
    out.push({
      id: "conquistas",
      theme: "verde",
      ribbon: "CONQUISTAS",
      lead: "Na sua estante de troféus",
      value: s.achievements,
      unit: plural(s.achievements, "conquista nova", "conquistas novas"),
      quip: s.achievements >= 10 ? "Medalha não paga boleto, mas enfeita o perfil. 🏅" : "Cada uma suada, nenhuma comprada. 🏅",
      visual: { kind: "badges", items: badges.slice(0, 9) },
      share: `Desbloqueei ${nf(s.achievements)} ${plural(s.achievements, "conquista", "conquistas")} no BoraTreinar em ${year}! 🏅 ${tag}`,
    });
  }

  if (s.longest && s.longest.minutes >= 30) {
    const L = s.longest;
    const early = s.earliest && Number(s.earliest.time.slice(0, 2)) < 6 ? ` E às ${s.earliest.time} da manhã? Quem é você? 👀` : "";
    const late = !early && s.latest && Number(s.latest.time.slice(0, 2)) >= 22 ? ` E às ${s.latest.time}? A academia já tava apagando a luz. 🦉` : "";
    out.push({
      id: "longo",
      theme: "noite",
      ribbon: "MARATONA",
      lead: `Seu treino mais longo foi em ${dayMonth(L.date)}`,
      value: L.minutes,
      unit: "minutos sem parar",
      quip: `${L.minutes >= 120 ? "Isso não é treino, é expediente com hora extra. 😅" : "Foco total, celular no bolso (ou quase)."}${early || late}`,
      visual:
        s.earliest && s.latest && s.earliest.time !== s.latest.time
          ? {
              kind: "versus",
              left: { emoji: "🌅", label: "mais cedo", value: s.earliest.time },
              right: { emoji: "🌙", label: "mais tarde", value: s.latest.time },
            }
          : { kind: "emoji", emoji: "⏳" },
      share: `Meu treino mais longo de ${year}: ${nf(L.minutes)} minutos! ${tag}`,
    });
  }

  const dayIdx = s.weekdays.indexOf(Math.max(...s.weekdays));
  const persona = timePersona(s.hours, s.sessions);
  if (s.sessions >= 3 && dayIdx >= 0) {
    out.push({
      id: "dia",
      theme: "verde",
      ribbon: "DIA DE TREINO",
      lead: "Seu dia favorito pra treinar",
      title: WEEKDAYS[dayIdx][0].toUpperCase() + WEEKDAYS[dayIdx].slice(1),
      quip: `${DAY_QUIPS[dayIdx]}${persona ? ` ${persona.emoji} ${persona.title}: ${persona.quip}` : ""}`,
      visual: { kind: "bars", values: s.weekdays, labels: WEEKDAYS_SHORT, highlight: dayIdx },
      share: `Meu dia de treino favorito em ${year}: ${WEEKDAYS[dayIdx]}. ${tag}`,
    });
  }

  if (weeks >= 2 || days >= 3) {
    const useWeeks = days < 4;
    const n = useWeeks ? weeks : days;
    out.push({
      id: "sequencia",
      theme: "anil",
      ribbon: "SEM PARAR",
      lead: "Sua maior sequência",
      value: n,
      unit: useWeeks ? "semanas seguidas" : "dias seguidos",
      quip: useWeeks
        ? weeks >= 12
          ? "Constância nível boleto: todo mês, sem atrasar."
          : "Semana após semana, sem desculpa. Gostamos de ver."
        : days >= 7
          ? "Uma semana inteira sem folga? Seu descanso pediu férias."
          : "Pegou embalo e não largou mais.",
      visual: { kind: "stack", emoji: "🔥", count: n },
      share: `Minha maior sequência em ${year}: ${n} ${useWeeks ? "semanas seguidas" : "dias seguidos"} treinando! ${tag}`,
    });
  }

  const best = s.months.indexOf(Math.max(...s.months));
  if (s.sessions >= 4 && best >= 0) {
    out.push({
      id: "mes",
      theme: "amarelo",
      ribbon: "MÊS DE OURO",
      lead: `${MONTHS_LONG[best]} foi o seu mês`,
      value: s.months[best],
      unit: plural(s.months[best], "treino", "treinos"),
      quip: "Pode emoldurar esse mês e pendurar na parede.",
      visual: { kind: "bars", values: s.months, labels: MONTHS_SHORT.map((m) => m[0].toUpperCase()), highlight: best },
      share: `${MONTHS_LONG[best]} foi meu mês em ${year}: ${s.months[best]} treinos. ${tag}`,
    });
  }

  const lazy = forgottenGroup(s.groups);
  if (lazy) {
    const label = GROUPS[lazy.key]?.label ?? lazy.key;
    out.push({
      id: "esquecido",
      theme: "verde",
      ribbon: "CADÊ VOCÊ?",
      lead: "O grupo muscular mais esquecido do ano",
      title: label,
      quip: `${label}, a gente precisa conversar. 😅 ${lazy.sets ? `Só ${nf(lazy.sets)} ${plural(lazy.sets, "série", "séries")} no ano inteiro.` : "Nenhuma série no ano inteiro."} Em ${year + 1} ela volta!`,
      visual: { kind: "emoji", emoji: "🕸️" },
      share: `Meu grupo muscular esquecido de ${year}: ${label}. Em ${year + 1} eu prometo! 🕸️ ${tag}`,
    });
  }

  if (s.cardio && s.cardio.minutes >= 10) {
    const { km, minutes } = s.cardio;
    const useH = minutes >= 120;
    const episodes = Math.floor(minutes / 45);
    const marathons = Math.floor(km / 42.195);
    const bridges = Math.floor(km / 13);
    const distance =
      marathons >= 1
        ? `${nf1(km)} km: ${nf(marathons)} ${plural(marathons, "maratona", "maratonas")} 🏅`
        : bridges >= 1
          ? `${nf1(km)} km: a ponte Rio–Niterói ${nf(bridges)} ${plural(bridges, "vez", "vezes")} 🌉`
          : km >= 1
            ? `${nf1(km)} km percorridos`
            : "";
    out.push({
      id: "cardio",
      theme: "noite",
      lead: `Seu tempo total de cardio${s.cardioTop ? ` (a ${s.cardioTop} que o diga)` : ""}`,
      value: useH ? Math.round((minutes / 60) * 10) / 10 : minutes,
      unit: useH ? "horas suando" : "minutos suando",
      quip: `${episodes >= 2 ? `Dava pra ver ${nf(episodes)} capítulos de novela. Você preferiu o drama da esteira. 📺` : "O coração agradece cada minuto. ❤️"}`,
      ribbon: "CARDIO",
      visual: { kind: "track", emoji: "🏃", label: distance || `${nf(minutes)} min` },
      share: `${useH ? `${nf1(minutes / 60)} horas` : `${nf(minutes)} minutos`} de cardio em ${year}${km >= 1 ? ` e ${nf1(km)} km` : ""}! 🏃 ${tag}`,
    });
  }

  // Com poucos treinos estimados o total enganaria ("você gastou 40 kcal no ano").
  if (s.kcal && s.kcal.sessions >= 5 && s.kcal.total > 0) {
    const kcal = roundKcal(s.kcal.total);
    const charges = phoneCharges(kcal);
    out.push({
      id: "calorias",
      theme: "amarelo",
      ribbon: "PURA ENERGIA",
      lead: "Treinando, você gastou mais ou menos",
      value: kcal,
      unit: "kcal (estimativa)",
      quip: `Dava pra carregar seu celular umas ${nf(charges)} vezes. 🔋`,
      visual: { kind: "stack", emoji: "🔋", count: charges },
      share: `Gastei umas ${nf(kcal)} kcal treinando em ${year}: dava pra carregar o celular ${nf(charges)} vezes! 🔋 ${tag}`,
    });
  }

  if (s.first && s.last && s.first.date !== s.last.date) {
    const d = daysBetween(s.first.date, s.last.date);
    out.push({
      id: "comeco",
      theme: "anil",
      ribbon: "ONDE TUDO COMEÇOU",
      lead: "Do primeiro ao último treino do ano",
      value: d,
      unit: plural(d, "dia de história", "dias de história"),
      quip: `Começou em ${dayMonth(s.first.date)}${s.first.plan ? ` com o ${s.first.plan}` : ""} e chegou até aqui. Que jornada! 🎬`,
      visual: {
        kind: "versus",
        left: { emoji: "🐣", label: "primeiro", value: ddmm(s.first.date) },
        right: { emoji: "🦁", label: "último", value: ddmm(s.last.date) },
      },
      share: `${nf(d)} dias entre meu primeiro e meu último treino de ${year}. Do 🐣 ao 🦁! ${tag}`,
    });
  }

  if (s.classes && s.classes > 0) {
    out.push({
      id: "aulas",
      theme: "amarelo",
      ribbon: "AULA MARCADA",
      lead: s.coach ? `Aulas com ${s.coach} no ano` : "Aulas com seu Personal no ano",
      value: s.classes,
      unit: plural(s.classes, "aula", "aulas"),
      quip: s.classes >= 20 ? "Pontualidade que até o Personal elogia. ⏰" : "Cada aula, um passo a mais. E um \"só mais uma série\". 😅",
      visual: { kind: "stack", emoji: "📅", count: s.classes },
      share: `${nf(s.classes)} ${plural(s.classes, "aula", "aulas")} com ${s.coach ?? "meu Personal"} em ${year}! ${tag}`,
    });
  }

  if (s.coach && s.coachPlans > 0) {
    out.push({
      id: "personal",
      theme: "verde",
      ribbon: "VALEU PERSONAL",
      lead: `${s.coach}, seu Personal, montou`,
      value: s.coachPlans,
      unit: plural(s.coachPlans, "ficha pra você", "fichas pra você"),
      quip: `Manda um salve: valeu, ${s.coach}! 🙌`,
      visual: { kind: "emoji", emoji: "📋" },
      share: `Valeu, ${s.coach}, pelas ${s.coachPlans} fichas de ${year}! ${tag}`,
    });
  }

  return out;
}

function personalSlides(year: number, p: RetroPersonalRaw): RetroSlide[] {
  const out: RetroSlide[] = [];
  const tag = `#RetrospectivaBoraTreinar ${year}`;
  if (p.students > 0)
    out.push({
      id: "alunos",
      theme: "verde",
      lead: `Em ${year}, treinaram com você`,
      value: p.students,
      unit: plural(p.students, "aluno", "alunos"),
      quip:
        p.newStudents > 0
          ? `${nf(p.newStudents)} ${plural(p.newStudents, "chegou", "chegaram")} este ano. A fama corre! 📣`
          : "Time fechado e fiel. Isso é confiança.",
      visual: { kind: "stack", emoji: "🙋", count: p.students },
      share: `${p.students} alunos treinaram comigo em ${year}! ${tag}`,
    });
  if (p.plans > 0)
    out.push({
      id: "fichas",
      theme: "amarelo",
      lead: "Você montou",
      value: p.plans,
      unit: plural(p.plans, "ficha", "fichas"),
      quip: `Muita planilha… e nenhuma no Excel. 📋${p.templates ? ` E ainda criou ${nf(p.templates)} ${plural(p.templates, "modelo", "modelos")}.` : ""}`,
      visual: { kind: "stack", emoji: "📋", count: p.plans },
      share: `Montei ${p.plans} fichas de treino em ${year}. ${tag}`,
    });
  if (p.sessions >= 5) {
    const q = quizOptions(p.sessions);
    out.push({
      id: "quiz",
      theme: "verde",
      ribbon: "QUIZ",
      lead: "Valendo! Quantas vezes seus alunos treinaram?",
      title: "Chuta aí 🤔",
      quip: "A resposta aparece em 3, 2, 1…",
      visual: { kind: "quiz", ...q },
      share: `Quantas vezes meus alunos treinaram em ${year}? ${q.options.join(", ")}… Resposta: ${nf(p.sessions)}! ${tag}`,
    });
  }
  if (p.sessions > 0) {
    const best = p.months.indexOf(Math.max(...p.months));
    out.push({
      id: "treinos-alunos",
      theme: "anil",
      lead: "Seus alunos treinaram",
      value: p.sessions,
      unit: plural(p.sessions, "vez", "vezes"),
      quip: `Cada treino, um "bora" seu ecoando na cabeça deles. ${MONTHS_LONG[best]} foi o mês mais animado.`,
      visual: { kind: "bars", values: p.months, labels: MONTHS_SHORT.map((m) => m[0].toUpperCase()), highlight: best },
      share: `Meus alunos treinaram ${p.sessions} vezes em ${year}! ${tag}`,
    });
  }
  const hrs = p.hours ?? [];
  if (hrs.reduce((a, b) => a + b, 0) >= 10) {
    const peak = hrs.indexOf(Math.max(...hrs));
    const range = Array.from({ length: 18 }, (_, k) => k + 5); // 5h às 22h
    const when = peak < 12 ? "da manhã" : peak < 18 ? "da tarde" : "da noite";
    out.push({
      id: "pico",
      theme: "amarelo",
      ribbon: "HORA DO RUSH",
      lead: "O horário de pico da sua turma",
      title: `${peak}h ${when}`,
      quip:
        peak < 8
          ? "Seus alunos treinam antes do sol. Isso é influência sua? ☀️"
          : peak >= 18
            ? "Depois do expediente, todo mundo lembra de você. 🌙"
            : "Nessa hora a academia vira sua sala de aula. 📣",
      visual: { kind: "bars", values: range.map((h) => hrs[h] ?? 0), labels: range.map((h) => (h % 3 === 0 ? `${h}h` : "")), highlight: range.indexOf(peak) },
      share: `O horário de pico dos meus alunos em ${year}: ${peak}h. ${tag}`,
    });
  }
  if (p.volume > 0) {
    const cmp = weightCompare(p.volume);
    out.push({
      id: "peso-alunos",
      theme: "festa",
      lead: "Juntos, seus alunos levantaram",
      value: p.volume,
      unit: "kg",
      quip: `O peso de ${cmp.text}. Você é praticamente um guindaste com CREF. ${cmp.emoji}`,
      visual: { kind: "stack", emoji: cmp.emoji, count: cmp.count },
      share: `Meus alunos levantaram ${nf(p.volume)} kg em ${year}: ${cmp.text}! ${tag}`,
    });
  }
  if (p.prs > 0)
    out.push({
      id: "recordes-alunos",
      theme: "noite",
      lead: "Recordes batidos pela sua turma",
      value: p.prs,
      unit: plural(p.prs, "recorde", "recordes"),
      quip:
        p.topStudentSessions >= 10
          ? `E o mais dedicado treinou ${nf(p.topStudentSessions)} vezes. Essa pessoa sabe quem é. 😏`
          : "Cada recorde tem um dedo seu. 🏆",
      visual: { kind: "emoji", emoji: "🏆" },
      share: `Minha turma bateu ${p.prs} recordes em ${year}! ${tag}`,
    });
  if (p.topPr && p.topPr.load > 0) {
    const cmp = loadCompare(p.topPr.load);
    out.push({
      id: "recorde-turma",
      theme: "festa",
      ribbon: "RECORDE DA TURMA",
      lead: `O maior recorde da sua turma, no ${p.topPr.name}`,
      value: p.topPr.load,
      unit: "kg de uma vez",
      quip: `O peso de ${cmp.text}. Quem foi? Fica entre você e essa pessoa. 🤫`,
      visual: { kind: "equals", left: "🏋️", right: cmp.emoji, count: Math.min(cmp.count, 6), caption: cmp.text },
      share: `Um aluno meu levantou ${nf1(p.topPr.load)} kg no ${p.topPr.name} em ${year}: ${cmp.text}! ${tag}`,
    });
  }
  if (p.classes && p.classes > 0)
    out.push({
      id: "aulas-dadas",
      theme: "anil",
      ribbon: "AULA DADA",
      lead: "Na agenda do ano",
      value: p.classes,
      unit: plural(p.classes, "aula dada", "aulas dadas"),
      quip: p.classes >= 100 ? "Sua voz contando \"mais 3!\" já virou trilha sonora. 🎶" : "Cada aula, um aluno mais forte. 💪",
      visual: { kind: "stack", emoji: "📅", count: p.classes },
      share: `Dei ${nf(p.classes)} aulas em ${year}! ${tag}`,
    });
  return out;
}

function personalPersona(p: RetroPersonalRaw) {
  if (p.students >= 30) return { emoji: "🏟️", title: "Lotou o Maracanã" };
  if (p.plans >= 50) return { emoji: "📋", title: "Fábrica de Fichas" };
  if (p.prs >= 100) return { emoji: "💥", title: "Treinador de Recordistas" };
  if (p.sessions >= 300) return { emoji: "🔥", title: "Motor da Galera" };
  return { emoji: "🧢", title: "Personal Raiz" };
}

/** Monta os stories do ano. */
export function buildRetro(raw: RetroRaw): Retro {
  const year = raw.year;
  const firstName = (raw.name ?? "").trim().split(/\s+/)[0] || "atleta";
  const tag = `#RetrospectivaBoraTreinar ${year}`;
  const isPersonal = raw.role === "personal" && raw.personal != null;
  const s = raw.student;
  const slides: RetroSlide[] = [];

  slides.push({
    id: "abertura",
    theme: "festa",
    ribbon: `RETROSPECTIVA ${year}`,
    lead: `${firstName}, sua retrospectiva chegou!`,
    title: String(year),
    quip: isPersonal ? "Bora relembrar o ano de quem fez a galera suar? 🇧🇷" : "Bora relembrar tudo o que você suou este ano? 🇧🇷",
    visual: { kind: "emoji", emoji: "🎉" },
    share: `Minha retrospectiva ${year} no BoraTreinar chegou! ${tag}`,
  });

  if (isPersonal) {
    const p = raw.personal!;
    const body = personalSlides(year, p);
    slides.push(...body);
    if (s && s.sessions >= 10) slides.push(...studentSlides(year, s, true));
    const persona = personalPersona(p);
    slides.push({
      id: "perfil",
      theme: "verde",
      ribbon: "TÍTULO DO ANO",
      lead: `Seu título de ${year}`,
      title: `${persona.title} ${persona.emoji}`,
      quip: "Obrigado por fazer o Brasil treinar com você.",
      visual: {
        kind: "summary",
        items: [
          { label: plural(p.students, "aluno", "alunos"), value: nf(p.students) },
          { label: plural(p.plans, "ficha", "fichas"), value: nf(p.plans) },
          { label: "treinos dos alunos", value: nf(p.sessions) },
          { label: plural(p.prs, "recorde", "recordes"), value: nf(p.prs) },
        ],
      },
      share: `Meu título de ${year} no BoraTreinar: ${persona.title} ${persona.emoji} ${tag}`,
    });
  } else if (s && s.sessions > 0) {
    slides.push(...studentSlides(year, s, false));
    const { weeks } = streaks(s.dates);
    const persona = studentPersona(s, weeks);
    slides.push({
      id: "perfil",
      theme: "anil",
      ribbon: "TÍTULO DO ANO",
      lead: `Seu título de ${year}`,
      title: `${persona.title} ${persona.emoji}`,
      quip: "Esse é o resumo de um ano bem suado.",
      visual: {
        kind: "summary",
        items: [
          { label: plural(s.sessions, "treino", "treinos"), value: nf(s.sessions) },
          { label: s.minutes >= 120 ? "horas" : "minutos", value: nf(s.minutes >= 120 ? s.minutes / 60 : s.minutes) },
          { label: "kg levantados", value: nf(s.volume) },
          { label: plural(s.prs, "recorde", "recordes"), value: nf(s.prs) },
        ],
      },
      share: `Meu título de ${year} no BoraTreinar: ${persona.title} ${persona.emoji} ${tag}`,
    });
  } else {
    slides.push({
      id: "aquecimento",
      theme: "amarelo",
      lead: `${year} foi o ano do`,
      title: "Aquecimento 😅",
      quip: "Nenhum treino registrado por aqui… ainda. Em 2027 a gente começa com tudo!",
      visual: { kind: "emoji", emoji: "🧘" },
      share: `${year} foi meu ano de aquecimento. ${year + 1}, me aguarde! ${tag}`,
    });
  }

  slides.push({
    id: "fim",
    theme: "festa",
    ribbon: `BORA ${year + 1}`,
    lead: `Valeu por treinar com a gente em ${year}!`,
    title: `Bora ${year + 1}?`,
    quip: "Compartilhe sua retrospectiva e marque quem treina com você. 🇧🇷",
    visual: { kind: "emoji", emoji: "🚀" },
    share: `Bora ${year + 1}? Minha retrospectiva no BoraTreinar. ${tag}`,
  });

  return { year, firstName, slides };
}

/** Prévia para o admin (antes do dia 28 ou para ver como fica), com números de exemplo. */
export function retroDemo(kind: "aluno" | "personal", year: number): RetroRaw {
  const dates: string[] = [];
  for (let i = 0; i < 365; i += i % 7 < 4 ? 2 : 3) {
    const d = new Date(Date.UTC(year, 0, 2 + i));
    if (d.getUTCFullYear() === year) dates.push(d.toISOString().slice(0, 10));
  }
  const student: RetroStudentRaw = {
    sessions: 142,
    minutes: 9480,
    dates,
    months: [9, 11, 13, 12, 10, 8, 12, 14, 13, 15, 14, 11],
    weekdays: [31, 27, 24, 22, 18, 14, 6],
    hours: { early: 12, morning: 41, afternoon: 23, night: 78, late: 9 },
    sets: 3120,
    reps: 31800,
    volume: 612_450,
    prs: 47,
    bestPr: { name: "Leg press 45°", load: 280 },
    topExercises: [
      { name: "Supino reto com barra", sets: 214 },
      { name: "Agachamento livre", sets: 188 },
      { name: "Puxada frontal", sets: 171 },
    ],
    topGroup: "peito",
    cardio: { minutes: 1260, km: 148.5 },
    achievements: 18,
    coach: "Nicolas",
    coachPlans: 6,
    heaviest: { name: "Leg press 45°", load: 280 },
    mostTime: { name: "Supino reto com barra", minutes: 1130 },
    cardioTop: "Esteira",
    evolution: { name: "Agachamento livre", first: 40, best: 92.5, since: `${year}-02-03` },
    achievementsList: [
      { emoji: "🔥", title: "Semana perfeita" },
      { emoji: "🏆", title: "Primeiro recorde" },
      { emoji: "💯", title: "100 treinos" },
      { emoji: "🌅", title: "Madrugador" },
      { emoji: "🦵", title: "Dia de perna" },
      { emoji: "🏃", title: "Maratonista" },
      { emoji: "💪", title: "Mil séries" },
      { emoji: "⚡", title: "Sequência de 10" },
      { emoji: "🎯", title: "Meta batida" },
    ],
    percentile: 87,
    groups: { peito: 640, costas: 590, ombros: 410, biceps: 380, triceps: 350, quadriceps: 420, posterior: 260, gluteos: 180, panturrilha: 38 },
    longest: { minutes: 142, date: `${year}-03-15` },
    earliest: { time: "05:12", date: `${year}-06-03` },
    latest: { time: "22:40", date: `${year}-09-19` },
    first: { date: `${year}-01-02`, plan: "Treino A" },
    last: { date: `${year}-12-22`, plan: "Treino C" },
    classes: 48,
    kcal: { total: 31_240, sessions: 138 },
  };
  if (kind === "aluno") return { year, name: "Ana Souza", role: "aluno", student, personal: null };
  return {
    year,
    name: "Nicolas Lima",
    role: "personal",
    student: { ...student, sessions: 4 },
    personal: {
      students: 23,
      newStudents: 9,
      activeStudents: 19,
      plans: 64,
      templates: 5,
      sessions: 1874,
      volume: 4_380_200,
      prs: 412,
      topStudentSessions: 168,
      months: [98, 120, 151, 160, 149, 140, 155, 171, 168, 180, 197, 185],
      hours: [0, 0, 0, 0, 0, 12, 88, 190, 240, 160, 70, 40, 22, 18, 25, 48, 90, 180, 230, 205, 120, 50, 16, 0],
      topPr: { name: "Leg press 45°", load: 320 },
      classes: 612,
    },
  };
}
