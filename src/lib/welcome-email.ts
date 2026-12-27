/**
 * E-mails de boas-vindas (textos aprovados pelo dono do projeto): quem recebe o quê e o conteúdo.
 * Funções puras; o envio e o controle de "já mandei" ficam em welcome-server.ts.
 */

export type WelcomeKind = "personal_d0" | "personal_d2" | "aluno_d0";

/** Estreia: contas criadas antes disso não recebem "bem-vindo" atrasado. */
export const WELCOME_SINCE = Date.parse("2026-12-27T00:00:00-03:00");
const DAY = 86_400_000;

export type WelcomeAccount = {
  role: string;
  createdAt: string;
  /** E-mail confirmado (antes disso a conta ainda recebe o e-mail de confirmação). */
  confirmed: boolean;
  /** Personal com pelo menos um aluno ativo. */
  hasStudent: boolean;
  sent: WelcomeKind[];
};

/** O e-mail que a conta deve receber agora, ou null. No máximo um por vez. */
export function welcomeDue(a: WelcomeAccount, now: number): WelcomeKind | null {
  const created = Date.parse(a.createdAt);
  const age = now - created;
  if (!a.confirmed || !(created >= WELCOME_SINCE)) return null;
  const first: WelcomeKind | null = a.role === "personal" ? "personal_d0" : a.role === "aluno" ? "aluno_d0" : null;
  if (!first) return null;
  // Boas-vindas até 3 dias depois do cadastro: quem só redefine a senha meses depois não recebe.
  if (!a.sent.includes(first) && age <= 3 * DAY) return first;
  if (a.role === "personal" && !a.hasStudent && !a.sent.includes("personal_d2") && age >= 2 * DAY && age <= 7 * DAY) return "personal_d2";
  return null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const p = (html: string) => `<p style="margin:0 0 14px">${html}</p>`;

function layout(o: { preheader: string; title: string; body: string[]; button: { label: string; href: string }; footer: string }) {
  return `<div style="display:none;max-height:0;overflow:hidden">${o.preheader}</div>
<div style="font-family:Arial,sans-serif;color:#10213f;font-size:16px;line-height:1.5;max-width:560px">
<h2 style="color:#009C3B;margin:0 0 14px">${o.title}</h2>
${o.body.map(p).join("\n")}
<p style="margin:20px 0"><a href="${o.button.href}" style="display:inline-block;background:#009C3B;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:700">${o.button.label}</a></p>
${p("Bora!<br>Time BoraTreinar")}
<p style="color:#5b6478;font-size:13px;margin:0">${o.footer}</p>
</div>`;
}

/** Assunto e HTML do e-mail. `personalName` só no aluno que entrou por convite. */
export function welcomeEmail(kind: WelcomeKind, o: { fullName: string; appUrl: string; personalName?: string | null }): { subject: string; html: string } {
  const name = esc(o.fullName.trim().split(/\s+/)[0] ?? "");
  const link = (path: string, label: string) => `<a href="${o.appUrl}${path}" style="color:#009C3B;font-weight:700">${label}</a>`;

  if (kind === "personal_d0")
    return {
      subject: "Primeiro passo: convide um aluno — BoraTreinar",
      html: layout({
        preheader: "Monte um modelo, mande o convite pelo WhatsApp e acompanhe o treino do aluno.",
        title: `Fala, ${name}! 👋`,
        body: [
          "Sua conta no BoraTreinar está pronta. Faltam dois passos para o seu primeiro aluno treinar com você:",
          `<strong>1. Monte seu primeiro modelo.</strong> Crie do zero em ${link("/personal/modelos/novo", "Modelos")} ou copie um dos ${link("/personal/treinos-prontos", "Treinos prontos")} e ajuste do seu jeito. Você monta uma vez e aplica para vários alunos.`,
          "<strong>2. Convide seu primeiro aluno.</strong> Gere o link em Convites e mande pelo WhatsApp. Quando ele se cadastra, já fica vinculado a você.",
          "Depois é só aplicar o modelo na ficha dele. Você acompanha cada treino que ele registrar, e no domingo chega o relatório da semana no seu e-mail.",
        ],
        button: { label: "Convidar meu primeiro aluno", href: `${o.appUrl}/personal/convites` },
        footer: "Você recebeu este e-mail porque criou uma conta de Personal no BoraTreinar.",
      }),
    };

  if (kind === "personal_d2")
    return {
      subject: "Seu primeiro aluno tá a um link — BoraTreinar",
      html: layout({
        preheader: "Gere o link em Convites e cole na conversa do aluno no WhatsApp.",
        title: `Fala, ${name}!`,
        body: [
          "Sua conta está pronta, mas ainda não tem nenhum aluno nela. Resolve isso agora:",
          "Abra Convites, toque em <strong>Gerar link de convite</strong> e cole o link na conversa do aluno no WhatsApp. Ele cria a conta pelo link e já fica vinculado a você.",
          "<strong>Dica:</strong> preencha \"Para quem é?\" com o nome do aluno. Assim você vê na lista quem já entrou. O link vale 7 dias, e dá para escolher até 30.",
        ],
        button: { label: "Gerar link de convite", href: `${o.appUrl}/personal/convites` },
        footer: "Este é o único lembrete. Se você já convidou seu aluno por outro caminho, pode ignorar.",
      }),
    };

  const coach = o.personalName ? esc(o.personalName) : null;
  return {
    subject: "Bora pro primeiro treino! — BoraTreinar",
    html: layout({
      preheader: "Onde fica sua ficha, como registrar o treino e onde ver as calorias no fim.",
      title: `Fala, ${name}! Bem-vindo ao BoraTreinar. 🇧🇷`,
      body: [
        coach
          ? `Sua ficha fica na tela inicial, em <strong>Suas fichas</strong>. Quem monta e ajusta é o seu Personal, ${coach}. Toque em <strong>Treinar</strong>, marque cada série e, no fim: tá pago ✅. Se a ficha ainda não apareceu, seu Personal está montando. Enquanto isso, dá para usar o ${link("/aluno/livre", "treino livre")}.`
          : `Ainda sem ficha? Escolha um dos ${link("/aluno/treinos-prontos", "Treinos prontos")}, monte a sua em ${link("/aluno/fichas/nova", "Nova ficha")} ou ${link("/aluno/encontrar", "encontre um Personal")}. Depois, toque em <strong>Treinar</strong>, marque cada série e, no fim: tá pago ✅.`,
        `<strong>Registre seu peso</strong> em ${link("/aluno/peso", "Peso corporal")}. Com ele, o fim do treino mostra uma estimativa das calorias que você gastou. Você escolhe quem pode ver o seu peso.`,
        `<strong>Prefere o celular?</strong> ${link("/api/app/baixar", "Baixe o app Android")}. <strong>Tem relógio Wear OS?</strong> Conecte em ${link("/aluno/relogio", "Relógio")} e veja a ficha do dia, as séries e o descanso no pulso. Treinou em um, aparece nos outros.`,
      ],
      button: coach
        ? { label: "Ver minha ficha", href: `${o.appUrl}/aluno#fichas` }
        : { label: "Escolher um treino pronto", href: `${o.appUrl}/aluno/treinos-prontos` },
      footer: "Você recebeu este e-mail porque criou uma conta no BoraTreinar. Para o aluno, o BoraTreinar é de graça.",
    }),
  };
}
