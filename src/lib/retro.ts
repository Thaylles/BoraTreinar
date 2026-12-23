/**
 * Retrospectiva do ano em stories (site e app). Funções puras: recebem os números do ano
 * (`year_review` no banco) e devolvem os stories, com os textos engraçados já prontos.
 */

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
  | { kind: "track"; emoji: string; label: string };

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

const MONTHS_OF = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "agosto de 2026" a partir de AAAA-MM-DD. */
const monthYear = (d: string) => `${MONTHS_OF[Number(d.slice(5, 7)) - 1]} de ${d.slice(0, 4)}`;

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
    },
  };
}
