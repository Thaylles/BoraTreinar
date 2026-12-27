import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays,
  ChartLine,
  ClipboardList,
  Download,
  Droplets,
  Dumbbell,
  Lock,
  Mail,
  MapPin,
  Plus,
  ArrowRight,
  Smartphone,
  Timer,
  Trophy,
  UserSearch,
  Wallet,
  Watch,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { DemoVideos } from "@/components/demo-videos";
import { HeroMockup } from "@/components/landing/hero-mockup";
import { OpenDetailsOnHash } from "@/components/landing/open-details-on-hash";
import { PathButtons } from "@/components/landing/path-buttons";

export const metadata: Metadata = {
  title: { absolute: "BoraTreinar: app de treino para Personal e Aluno" },
  description:
    "Ficha no celular e no relógio, descanso cronometrado e evolução. O Personal cuida de agenda e cobranças. Grátis para o aluno.",
  openGraph: {
    title: "BoraTreinar: o Personal monta, o aluno treina",
    description:
      "Grátis para o aluno. Ficha no celular e no relógio, recordes e evolução. Para o Personal: agenda, fichas e cobrança com Pix.",
    locale: "pt_BR",
    type: "website",
  },
};

type Item = { icon: LucideIcon; title: string; text: string };

const PERSONAL: Item[] = [
  { icon: ClipboardList, title: "Fichas em minutos", text: "Monte Treino A, B e C, salve como modelo e aplique em vários alunos de uma vez." },
  { icon: CalendarDays, title: "Agenda das aulas", text: "Aulas semanais se repetem sozinhas. O aluno pede troca de horário pelo app." },
  { icon: Wallet, title: "Financeiro sem planilha", text: "Pacotes, quem pagou e o faturamento do mês. Cobrança com Pix e lembrete de vencimento para o aluno." },
  { icon: Mail, title: "Relatório de domingo", text: "Todo domingo às 22h, o resumo da semana dos seus alunos no e-mail e no app." },
  { icon: ChartLine, title: "Evolução de cada aluno", text: "Cargas, recordes, histórico e conquistas de cada um, num lugar só." },
  { icon: MapPin, title: "Alunos da sua cidade", text: "Ative seu perfil na vitrine e apareça para quem procura Personal perto de você." },
];

const ALUNO: Item[] = [
  { icon: Dumbbell, title: "Ficha no bolso", text: "Abra o treino do dia e marque série por série. A carga da última vez já vem preenchida." },
  { icon: Timer, title: "Descanso no automático", text: "Marcou a série, o cronômetro começa. Com som e vibração." },
  { icon: Trophy, title: "Recorde comemorado", text: "Bateu sua maior carga? O app avisa na hora. Tá pago ✅" },
  { icon: ChartLine, title: "Evolução à vista", text: "Gráfico de carga por exercício e resumo da semana e do mês." },
  { icon: Droplets, title: "Água e cardio", text: "Registre a água com um toque e acompanhe sua meta de cardio da semana." },
  { icon: UserSearch, title: "Ainda sem Personal?", text: "Comece com um treino pronto do seu nível e procure um Personal na sua cidade." },
];

const ANDROID = [
  "Treina sem internet: o treino fica salvo e sobe quando a conexão voltar.",
  "Avisa quando sai versão nova. É só instalar por cima, sem desinstalar.",
  "Conversa com o Health Connect: corridas e caminhadas do Samsung Health, Google Fit ou Fitbit contam na sua meta de cardio. E seus treinos vão para outros apps, como o GymRats.",
  "Lembrete de treino e de pagamento no celular.",
];

const RELOGIO = [
  "Para Galaxy Watch 4 ou mais novo e outros relógios com Wear OS 3+.",
  "Ficha do dia no pulso, série por série, com a carga da última vez.",
  "Gire a coroa para ajustar a carga. O descanso termina com vibração.",
  "Sem internet? O treino fica no relógio e sobe depois.",
];

const FAQ: { id?: string; q: string; a: string }[] = [
  { q: "Preciso pagar para usar?", a: "Não. O BoraTreinar é de graça para o aluno e para o Personal. Se você tem um Personal, o valor das aulas é combinado e pago direto a ele." },
  { q: "Preciso ter um Personal para usar?", a: "Não. Crie sua conta, escolha um treino pronto do seu nível ou monte um treino livre. Quando quiser, procure um Personal na sua cidade." },
  { q: "Como o Personal recebe dos alunos?", a: "O Personal cadastra a chave Pix dele. O aluno vê a cobrança com QR Code e Pix copia e cola, paga e toca em \u201cJá paguei\u201d. O dinheiro vai direto para o Personal." },
  { q: "Como instalo o app Android?", a: "Toque em \u201cBaixar app Android\u201d, abra o arquivo e permita a instalação. Quando sair versão nova, o app avisa: é só instalar por cima." },
  { id: "relogio", q: "Funciona no meu relógio?", a: "Funciona em Galaxy Watch 4 ou mais novo e em outros relógios com Wear OS 3+. A instalação no relógio ainda é manual, pelo modo de desenvolvedor. O passo a passo está no app, em Perfil → Relógio. Depois, é só digitar o código de 6 números que aparece no relógio." },
  { q: "Tem para iPhone?", a: "Ainda não tem app na loja. No iPhone, abra o site no navegador e toque em \u201cAdicionar à Tela de Início\u201d." },
  { q: "Quem vê os meus dados?", a: "Só você e os Personais ligados a você. O peso só aparece para o Personal se você deixar. Você pode baixar ou excluir seus dados quando quiser. Não vendemos seus dados." },
];

const MEDALS = [
  { label: "Bronze", ring: "#b8733a", fill: "#e3a36b" },
  { label: "Prata", ring: "#8d97a6", fill: "#d5dbe3" },
  { label: "Ouro", ring: "#e6a800", fill: "#ffc72c" },
  { label: "Platina", ring: "#6fb7c9", fill: "#d9f1f6" },
];

const footerLink =
  "inline-flex min-h-11 items-center rounded-md px-2 font-medium transition-colors duration-200 hover:text-anil-700 hover:underline dark:hover:text-ipe-500";

const enter = "motion-safe:animate-[retro-up_0.7s_cubic-bezier(0.2,0.8,0.2,1)_both]";

function EntrarLink({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm text-muted ${className}`}>
      Já tenho conta ·{" "}
      <Link
        href="/entrar"
        className="inline-flex min-h-11 items-center rounded-md px-1 font-semibold text-anil-700 underline decoration-2 underline-offset-4 transition-colors duration-200 hover:decoration-ipe-500 dark:text-ipe-500"
      >
        Entrar
      </Link>
    </p>
  );
}

const panelCtaPersonal =
  "bg-white text-bandeira-700 hover:bg-ipe-100 focus-visible:outline-ipe-400";
const panelCtaAluno = "bg-anil-900 text-ipe-500 hover:bg-anil-700 focus-visible:outline-anil-900";

/** Botão de cadastro repetido no fim de cada bloco de benefícios. */
function PanelCta({ href, label, className }: { href: string; label: string; className: string }) {
  return (
    <Link
      href={href}
      className={`min-h-12 cursor-pointer items-center gap-2 rounded-full px-6 font-display text-lg font-bold transition duration-200 motion-safe:hover:-translate-y-0.5 ${className}`}
    >
      {label}
      <ArrowRight className="size-5" aria-hidden />
    </Link>
  );
}

function FeatureList({ items, iconClass, textClass, lineClass }: {
  items: Item[];
  iconClass: string;
  textClass: string;
  lineClass: string;
}) {
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2">
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className={`flex gap-4 border-t py-5 ${lineClass}`}>
          <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}>
            <Icon className="size-6" aria-hidden />
          </span>
          <div>
            <h3 className="font-display text-xl font-bold leading-tight">{title}</h3>
            <p className={`mt-1 text-[0.95rem] leading-relaxed ${textClass}`}>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const deleted = (await searchParams).conta === "excluida";
  return (
    <main className="min-h-dvh overflow-x-clip">
      <OpenDetailsOnHash />
      {deleted && (
        <p role="status" className="bg-anil-700 px-4 py-3 text-center text-sm font-semibold text-white">
          Sua conta e seus dados foram excluídos. Valeu por treinar com a gente! 💚💛
        </p>
      )}

      {/* ── Topo ─────────────────────────────────────────────── */}
      <div className="bg-calcadao">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo size={36} />
          <Link
            href="/entrar"
            className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-anil-700 transition-colors duration-200 hover:bg-ipe-100 dark:text-ipe-500 dark:hover:bg-surface"
          >
            Entrar
          </Link>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:pt-12 lg:pb-20">
          <div>
            <p className={`inline-block rounded-full bg-anil-700 px-3.5 py-1.5 text-xs font-bold tracking-wide text-white uppercase dark:bg-ipe-500 dark:text-anil-900 ${enter}`}>
              Grátis para o aluno 💚💛
            </p>
            <h1
              className={`mt-4 font-display text-[clamp(2.2rem,10.5vw,2.6rem)] leading-[1.02] font-extrabold tracking-tight text-anil-700 sm:text-6xl lg:text-[3.6rem] xl:text-[4.25rem] dark:text-foreground ${enter} [animation-delay:80ms]`}
            >
              <span className="block">
                O <span className="text-bandeira-700 dark:text-bandeira-100">Personal</span> monta.
              </span>
              <span className="block">
                O{" "}
                <span className="bg-[linear-gradient(transparent_52%,var(--color-ipe-500)_52%,var(--color-ipe-500)_84%,transparent_84%)] px-1 dark:bg-none dark:text-ipe-500">
                  aluno
                </span>{" "}
                treina.
              </span>
              <span className="block">Tá pago ✅</span>
            </h1>
            <p className={`mt-5 max-w-xl text-lg leading-relaxed text-muted ${enter} [animation-delay:160ms]`}>
              O Personal monta as fichas, organiza a agenda e cobra pelo Pix. O aluno treina com a ficha no
              celular ou no relógio, e não paga nada.
            </p>

            <PathButtons className={`mt-8 max-w-xl ${enter} [animation-delay:240ms]`} />

            <div className={`mt-3 max-w-xl ${enter} [animation-delay:320ms]`}>
              <EntrarLink />
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Recebeu o link do seu Personal? É só abrir: sua conta já nasce ligada a ele.
              </p>
            </div>
          </div>

          <HeroMockup />
        </section>
      </div>

      {/* ── Faixa ────────────────────────────────────────────── */}
      <div className="bg-anil-700 px-4 py-5 text-center text-white dark:bg-anil-900">
        <p className="font-display text-xl leading-snug font-bold text-balance sm:text-2xl">
          O BoraTreinar é <span className="text-ipe-500">de graça</span> para o aluno e para o Personal.
        </p>
      </div>

      {/* ── Para o Personal ──────────────────────────────────── */}
      <section aria-labelledby="para-personal" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:pt-24">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-bandeira-700 px-5 py-10 text-white sm:px-10 lg:grid lg:grid-cols-[0.8fr_1.4fr] lg:gap-12 lg:px-12 lg:py-14">
          {/* losango do logo, recortado no canto */}
          <span aria-hidden className="absolute -bottom-24 -left-24 -z-10 hidden size-72 rotate-45 rounded-[3rem] bg-bandeira-600 lg:block" />
          <span aria-hidden className="absolute -bottom-10 left-28 -z-10 hidden size-20 rounded-full bg-ipe-500/90 lg:block" />
          <div className="lg:pt-5">
            <h2 id="para-personal" className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">
              <span className="block text-lg font-bold text-ipe-400 sm:text-xl">Para o Personal:</span>
              menos planilha, mais aluno treinando
            </h2>
            <PanelCta href="/cadastro" label="Sou Personal" className={`${panelCtaPersonal} hidden lg:inline-flex`} />
          </div>
          <div className="mt-6 lg:mt-0">
            <FeatureList
              items={PERSONAL}
              iconClass="bg-white/10 text-ipe-400"
              textClass="text-white/85"
              lineClass="border-white/15"
            />
            <PanelCta href="/cadastro" label="Sou Personal" className={`${panelCtaPersonal} mt-4 inline-flex lg:hidden`} />
          </div>
        </div>
      </section>

      {/* ── Para o Aluno ─────────────────────────────────────── */}
      <section aria-labelledby="para-aluno" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-ipe-500 px-5 py-10 text-anil-900 sm:px-10 lg:grid lg:grid-cols-[1.4fr_0.8fr] lg:gap-12 lg:px-12 lg:py-14">
          <span aria-hidden className="absolute -top-24 -right-24 -z-10 size-72 rotate-45 rounded-[3rem] bg-ipe-400" />
          <span aria-hidden className="absolute -right-6 bottom-10 -z-10 hidden size-16 rounded-full bg-bandeira-600 lg:block" />
          <div className="lg:order-2 lg:pt-5">
            <p className="font-display text-lg font-bold text-anil-700 sm:text-xl">Para o Aluno</p>
            <h2 id="para-aluno" className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">
              Seu treino no bolso. De graça.
            </h2>
            <PanelCta href="/cadastro?tipo=aluno" label="Sou Aluno" className={`${panelCtaAluno} hidden lg:inline-flex`} />
          </div>
          <div className="mt-6 lg:order-1 lg:mt-0">
            <FeatureList
              items={ALUNO}
              iconClass="bg-anil-900 text-ipe-500"
              textClass="text-anil-900/80"
              lineClass="border-anil-900/15"
            />
            <PanelCta href="/cadastro?tipo=aluno" label="Sou Aluno" className={`${panelCtaAluno} mt-4 inline-flex lg:hidden`} />
          </div>
        </div>
      </section>

      {/* ── Veja como funciona ───────────────────────────────── */}
      <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="mx-auto max-w-3xl px-4 pt-20 sm:px-6 lg:pt-28">
        <h2 id="como-funciona-titulo" className="text-center font-display text-3xl font-extrabold text-anil-700 sm:text-4xl dark:text-foreground">
          Veja como funciona
        </h2>
        <p className="mx-auto mt-2 mb-10 max-w-md text-center text-muted">
          Dois vídeos curtos e narrados: um para o aluno, outro para o Personal. Ative o som 🔊
        </p>
        <DemoVideos />
      </section>

      {/* ── Celular e relógio ────────────────────────────────── */}
      <section aria-labelledby="celular-relogio" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-28">
        <div className="max-w-2xl">
          <h2 id="celular-relogio" className="font-display text-3xl leading-tight font-extrabold text-anil-700 sm:text-4xl dark:text-foreground">
            Treine pelo celular. Ou pelo pulso.
          </h2>
          <p className="mt-2 text-lg text-muted">
            O mesmo treino no site, no app Android e no relógio. Treinou em um, aparece nos outros.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col rounded-[1.75rem] border border-border bg-surface p-6 sm:p-8">
            <h3 className="flex items-center gap-3 font-display text-2xl font-bold">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-bandeira-50 text-bandeira-700 dark:bg-bandeira-700/30 dark:text-bandeira-100">
                <Smartphone className="size-6" aria-hidden />
              </span>
              App Android
            </h3>
            <ul className="mt-5 flex-1 space-y-3">
              {ANDROID.map((t) => (
                <li key={t} className="flex gap-3 leading-relaxed text-muted">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-bandeira-500" />
                  {t}
                </li>
              ))}
            </ul>
            <a
              href="/api/app/baixar"
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-2xl bg-bandeira-600 px-6 font-display text-lg font-bold text-white shadow-md transition duration-200 hover:bg-bandeira-700"
            >
              <Download className="size-5" aria-hidden />
              Baixar app Android
            </a>
          </article>

          <article className="flex flex-col rounded-[1.75rem] border border-border bg-surface p-6 sm:p-8">
            <h3 className="flex items-center gap-3 font-display text-2xl font-bold">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-anil-700 text-ipe-500 dark:bg-anil-500/40">
                <Watch className="size-6" aria-hidden />
              </span>
              Relógio
            </h3>
            <ul className="mt-5 flex-1 space-y-3">
              {RELOGIO.map((t) => (
                <li key={t} className="flex gap-3 leading-relaxed text-muted">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ipe-600" />
                  {t}
                </li>
              ))}
            </ul>
            <a
              href="#relogio"
              className="mt-7 inline-flex min-h-12 items-center justify-center self-start rounded-2xl border-2 border-anil-700 px-6 font-display text-lg font-bold text-anil-700 transition duration-200 hover:bg-anil-700 hover:text-white dark:border-ipe-500 dark:text-ipe-500 dark:hover:bg-ipe-500 dark:hover:text-anil-900"
            >
              Como conectar o relógio
            </a>
          </article>
        </div>
        <p className="mt-5 text-sm text-muted">
          Tem iPhone? Use pelo navegador e toque em &ldquo;Adicionar à Tela de Início&rdquo;.
        </p>
      </section>

      {/* ── Conquistas e retrospectiva ───────────────────────── */}
      <section aria-labelledby="conquistas" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-28">
        <div className="relative overflow-hidden rounded-[2rem] bg-anil-900 px-5 py-10 text-white sm:px-10 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:px-12 lg:py-14">
          <div>
            <h2 id="conquistas" className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">
              Treino bom merece troféu 🏆
            </h2>
            <p className="mt-3 max-w-lg text-lg leading-relaxed text-white/85">
              Libere conquistas de bronze a platina (algumas são secretas 🤫). E no fim do ano, sua retrospectiva
              chega em stories, pronta para postar.
            </p>
            <p className="mt-6 inline-block rounded-2xl bg-ipe-500 px-4 py-2.5 text-sm leading-snug font-semibold text-anil-900">
              Sua retrospectiva de 2026 abre dia 28 de dezembro. Bora fechar o ano com tudo?
            </p>
          </div>

          <ul aria-hidden className="mt-10 grid grid-cols-5 gap-2 sm:gap-4 lg:mt-0">
            {MEDALS.map((m, i) => (
              <li key={m.label} className={`flex flex-col items-center gap-2 ${i % 2 ? "translate-y-4" : ""}`}>
                <span
                  className="flex aspect-square w-full max-w-20 items-center justify-center rounded-full border-4 shadow-lg"
                  style={{ borderColor: m.ring, background: m.fill }}
                >
                  <Trophy className="size-1/2 text-anil-900/80" />
                </span>
                <span className="text-xs font-semibold text-white/80">{m.label}</span>
              </li>
            ))}
            <li className="flex flex-col items-center gap-2">
              <span className="flex aspect-square w-full max-w-20 items-center justify-center rounded-full border-4 border-dashed border-white/35 bg-white/5">
                <Lock className="size-2/5 text-white/70" />
              </span>
              <span className="text-xs font-semibold text-white/80">???</span>
            </li>
          </ul>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section aria-labelledby="faq" className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:grid lg:grid-cols-[0.8fr_1.4fr] lg:gap-12 lg:pt-28">
        <h2 id="faq" className="font-display text-3xl leading-tight font-extrabold text-anil-700 sm:text-4xl lg:sticky lg:top-8 lg:self-start dark:text-foreground">
          Perguntas frequentes
        </h2>
        <div className="mt-6 divide-y divide-border border-y border-border lg:mt-0">
          {FAQ.map((f) => (
            <details key={f.q} id={f.id} className="group scroll-mt-6">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-display text-lg leading-snug font-bold transition-colors duration-200 hover:text-bandeira-700 dark:hover:text-ipe-400 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span
                  aria-hidden
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-ipe-100 text-anil-700 transition duration-200 group-open:rotate-45 group-open:bg-ipe-500 dark:bg-surface dark:text-ipe-500 dark:group-open:text-anil-900"
                >
                  <Plus className="size-5" />
                </span>
              </summary>
              <p className="max-w-2xl pr-12 pb-5 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Chamada final ────────────────────────────────────── */}
      <section aria-labelledby="final" className="bg-calcadao mt-20 border-t border-border lg:mt-28">
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:py-20">
          <h2 id="final" className="font-display text-4xl font-extrabold text-anil-700 sm:text-5xl dark:text-foreground">
            Bora <span className="text-bandeira-700 dark:text-bandeira-100">treinar</span>?
          </h2>
          <p className="mt-2 text-lg text-muted">Escolha seu caminho e comece hoje.</p>
          <PathButtons className="mt-8" />
          <EntrarLink className="mt-3" />
        </div>
      </section>

      {/* ── Rodapé ───────────────────────────────────────────── */}
      <footer className="border-t border-border px-4 py-8 text-center text-sm text-muted">
        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            {[
              { href: "/como-usar", label: "Como usar" },
              { href: "/termos", label: "Termos de uso e privacidade" },
              { href: "/api/app/baixar", label: "Baixar app Android" },
              { href: "/entrar", label: "Entrar" },
            ].map((l) => (
              <li key={l.href}>
                {l.href.startsWith("/api/") ? (
                  <a href={l.href} className={footerLink}>
                    {l.label}
                  </a>
                ) : (
                  <Link href={l.href} className={footerLink}>
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-3 text-xs">BoraTreinar · feito com 💚💛 no Brasil</p>
      </footer>
    </main>
  );
}
