// helpers.ts — Modularizacao M1 (04/07).
// Funcoes PURAS extraidas do monolito index.ts, byte a byte (comportamento
// identico). Este modulo NAO tem @ts-nocheck: e' 100% checado pelo tsc no
// preflight (npm run check) e importavel diretamente pelos testes do vitest.
// Regra: nada aqui pode tocar Deno.env, Supabase, ou estado global — puras.

// PEDIDO DE ENCAIXE NÃO É EMERGÊNCIA (26/08).
// Este padrão fica DENTRO de URGENCY_PATTERNS de propósito — quem pede encaixe
// precisa de gente, porque a agenda online já não tem vaga. O que ele não pode
// é levar junto o texto do pronto-socorro. Em 26/08 as 3 únicas urgências do dia
// foram exatamente isto ("será que conseguiria um encaixe?", "prefiro encaixe
// com dr. Luiz Gustavo", "Encaixe"), e uma paciente teve que responder "não é
// urgente". Nome próprio em vez de índice: a lista cresce, e um `i === 8`
// quebraria em silêncio na próxima inserção.
// "hoje ainda" só é pedido de encaixe quando é PEDIDO ("dá para hoje ainda?"):
// "Hoje ainda é dia 21/09" e "hoje ainda não recebi" (21/09) casavam e viravam
// "Recebi seu pedido de encaixe!" — por isso a exceção depois do "ainda".
export const URGENCIA_AGENDA_RE = /\b(encaix(e|ar|amento)|hoje\s+ainda(?!\s+(?:[ée]|eh|est[áa]|era|foi|n[ãa]o|estou)(?![\p{L}]))|hoje\s+mesmo|agora\s+mesmo)\b/iu;

// verbo no passado + até 3 palavras + "no/ao/pelo PS" ("passei com ele no pronto socorro",
// "fui hoje ao PS"); "foi atropelado, estamos indo ao pronto socorro" NÃO casa (vírgula, e
// "indo" é agora). Também "o médico do pronto-socorro" e "encaminhado pelo PS".
const PS_NO_PASSADO_RE =
  /(?<![\p{L}])(?:passei|passou|passamos|fui|foi|fomos|estive|esteve|estivemos|vim|veio)\s+(?:[\p{L}\d]+\s+){0,3}?(?:n[oa]|ao|pelo|em\s+um|num)\s+(?:p\.?\s?s\.?|pronto[\s-]?socorro)(?![\p{L}])|(?<![\p{L}])encaminh\p{L}+\s+(?:pel[oa]|d[oe])\s+(?:p\.?\s?s\.?|pronto[\s-]?socorro)(?![\p{L}])|(?<![\p{L}])(?:m[eé]dic[oa]|ortopedista|doutora?|dra?\.?)\s+d[oe]\s+(?:p\.?\s?s\.?|pronto[\s-]?socorro)(?![\p{L}])/iu;
const ENCAIXE_RECUSADO_RE =
  /(?<![\p{L}])n[aã]o\s+(?:quero|queremos|preciso|precisa|precisamos|necessito|gostaria)\s+(?:mais\s+)?(?:de\s+|do\s+)?(?:um\s+|o\s+|nenhum\s+)?encaix(?:e|ar|amento)(?![\p{L}])/giu;

export const URGENCY_PATTERNS: RegExp[] = [
  /\b(emerg[eê]nc[íi]a|urg[eê]ncia|urgente)\b/i,
  /\b(p[\s.]*s[\s.]*|pronto[\s-]?socorro)\b/i,
  // FIX (pego pela suite de testes 04/07): o caso original do Fabiano era "crise
  // NA lombar" — a regex so aceitava "crise lombar"/"crise de lombar".
  /\b(crise|crises)\s+((de|na|no|em)\s+)?(lombar|coluna|ci[aá]tica|nervo|dor|enxaqueca|p[aâ]nico)/i,
  /\b(muita|forte|aguda|aguda?|insuport[aá]vel|terr[ií]vel|imensa)\s+dor\b/i,
  /\bdor\s+(muito\s+)?(forte|aguda?|insuport[aá]vel|terr[ií]vel|imensa)\b/i,
  /\bn[aã]o\s+(consigo|aguento|aguent[oa]|t[oô]\s+aguentando)\b/i,
  /\b(fratur(a|ei|ou)|quebr(ei|ou|ada?)|machuqu(ei|ou)|trinc(ou|ada?))\b/i,
  /\b(lux(ei|ou|ada?)|deslocou|tor(ci|ceu)|fissura(d[oa])?)\b/i,
  URGENCIA_AGENDA_RE,
  /\bn[aã]o\s+(consigo|posso)\s+(andar|caminhar|levantar|mexer|dobrar)\b/i,
  /\b(travou|travado|paralisad[oa])\b/i,
  // Tema 5 (Amostra 3 — alagamento): impossibilidade de deslocamento
  /\b(alagad[oa]|alagamento|enchente|inundad[oa]|enchent)\b/i,
  /\bn[aã]o\s+(consigo|posso|tem\s+como)\s+(chegar|ir|sair|me?\s+deslocar|locomover)\b/i,
  // Relatorio 08/07 (caso Zeila): intercorrencia clinica pos-operatoria ("picos
  // de febre", infeccao) foi IGNORADA — a conversa chegou a ser resetada. Regra
  // da clinica: febre/infeccao/secrecao/problema na cicatriz = prioridade maxima,
  // transferir para humano imediatamente. "pus" exige contexto (e' tambem verbo:
  // "pus gelo") — so' casa como secrecao.
  /\b(febre|febril)\b/i,
  /\b(infec[cç][aã]o|infeccionad[oa]|infecto|secre[cç][aã]o|supura\w*|inflamad[oa])\b/i,
  /\b(saindo|vazando|com|tem|t[aá])\s+pus\b/i,
  /\b(cicatriz|curativo|ponto[s]?)\b[\s\S]{0,30}\b(abriu|abriram|aberta|estourou|vermelh\w*|inchad[oa]|vazando|sangrando)\b/i,
];

export const TRANSIENT_API_MESSAGE =
  "Estou com uma instabilidade momentânea no sistema para consultar seus dados. 🙏 Pode tentar de novo em alguns instantes? Se persistir, já peço pra nossa equipe te ajudar.";

export const AMIGO_AUTH_MESSAGE =
  "Estou com uma dificuldade técnica para acessar o sistema agora. 🙏 Já avisei nossa equipe — se preferir, me diga o que precisa que eles te retornam em breve.";

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function stripAccents(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function getWeekday(isoDate: string): number {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getDay();
}

// CASO CAIO MUNIZ (11/08): a Julia ofereceu "22/08, que é um sábado" com horários.
// A clínica não abre sábado nem domingo — `validateBookingDate` recusa a marcação
// no fim do fluxo, então oferecer esse dia é sempre beco sem saída: o paciente
// escolhe um horário e leva um "não" na sequência. Data de fim de semana não é
// oferta, é armadilha.
export function isWeekendISO(isoDate: string): boolean {
  const wd = getWeekday(isoDate);
  return wd === 0 || wd === 6;
}

export function formatDateLabel(isoDate: string): string {
  const weekDays = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const p = String(isoDate).split("-");
  if (p.length < 3) return String(isoDate);
  return `${String(p[2]).padStart(2, "0")}/${String(p[1]).padStart(2, "0")} (${weekDays[getWeekday(isoDate)]})`;
}

// Saudacao de primeiro contato (avaliacao 06/07): quando o paciente abre a
// conversa ("bom dia, quero marcar com o Dr. X") e a resposta e' um template
// deterministico ("Horários disponíveis com..."), a Julia atropelava a saudacao
// e ia direto aos horarios. Esta funcao monta o PREFIXO de saudacao para
// conversas frias. Retorna null quando a resposta ja abre com saudacao propria
// (nao duplicar "Oi!"). A apresentacao ("Eu sou a Julia, assistente virtual da
// CBT Ortopedia") e' extraida do greeting_template oficial da clinica — segue o
// script configurado, sem hardcode de nome de clinica (multi-clinica).
export function buildColdOpenGreeting(
  hourSP: number,
  reply: string,
  greetingTemplate?: string | null,
): string | null {
  const text = String(reply || "").trim();
  if (!text) return null;
  // Ja abre com saudacao? (pula emoji/pontuacao/asteriscos iniciais). Lookahead
  // em vez de \b: o \b do JS e' ASCII-only e falharia apos "olá" (á nao e' word
  // char); e sem guarda nenhuma, "Oitava..." casaria como "oi".
  const stripped = text.replace(/^[^\p{L}\p{N}]+/u, "").toLowerCase();
  if (
    /^(oi+|ol[aá]|opa|tudo\s+bem|bom\s+dia|boa\s+tarde|boa\s+noite)(?![\p{L}\p{N}])/u.test(stripped) ||
    /^bem[\s-]?vind/u.test(stripped)
  ) {
    return null;
  }
  const saud =
    hourSP >= 5 && hourSP < 12 ? "Bom dia" : hourSP >= 12 && hourSP < 18 ? "Boa tarde" : "Boa noite";
  // "Eu sou a Julia, assistente virtual da CBT Ortopedia" (para no 1o ponto/!/?)
  const m = String(greetingTemplate || "").match(/[Ee]u sou [^.!?\n]{2,90}/);
  const intro = m ? ` ${m[0].trim().replace(/^eu /, "Eu ")}.` : "";
  return `${saud}! 👋${intro}\n\n`;
}

// ─── Lista de espera (06/07, v2: entrada exige consulta marcada) ────────────
// Convite anexado à CONFIRMAÇÃO do booking quando a consulta marcada ficou a
// 7+ dias. O paciente garante o horário distante E entra na fila; a vaga que
// abrir vira REAGENDAMENTO da consulta existente (nunca consulta duplicada).
// As regexes de keyword/aceite/recusa vivem aqui para serem testáveis.
export const WAITLIST_INVITE_THRESHOLD_DAYS = 7;

export function daysFromTodayISO(dateISO: string, todayISO: string): number {
  const [y1, m1, d1] = todayISO.split("-").map(Number);
  const [y2, m2, d2] = dateISO.split("-").map(Number);
  return Math.round((Date.UTC(y2, (m2 || 1) - 1, d2 || 1) - Date.UTC(y1, (m1 || 1) - 1, d1 || 1)) / 86400000);
}

export function buildWaitlistInvite(
  bookedISO: string,
  todayISO: string,
  doctorName: string,
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bookedISO) || !/^\d{4}-\d{2}-\d{2}$/.test(todayISO)) return null;
  const dias = daysFromTodayISO(bookedISO, todayISO);
  if (dias < WAITLIST_INVITE_THRESHOLD_DAYS) return null;
  return (
    `\n\n💡 Como sua consulta ficou para daqui a ${dias} dias, se quiser eu te coloco na ` +
    `*lista de espera* do(a) ${doctorName}: se abrir uma vaga antes, te aviso por aqui ` +
    `e a gente antecipa. É só responder *lista de espera*.`
  );
}

// Período preferido para antecipação (pedido 10/07): resposta à pergunta
// "qual período você prefere — manhã, tarde ou qualquer horário?".
// Retorna 'manha' | 'tarde' | 'qualquer' | null (não entendi).
export function parseWaitlistPeriod(text: string): "manha" | "tarde" | "qualquer" | null {
  const t = stripAccents(String(text || "").toLowerCase()).trim();
  if (!t || t.length > 80) return null;
  const manha = /\bmanha\b|\bcedo\b|\bmatutin/.test(t);
  const tarde = /\btarde\b|\bvespertin|\bdepois\s+do\s+almoco\b/.test(t);
  if (manha && tarde) return "qualquer";
  if (manha) return "manha";
  if (tarde) return "tarde";
  if (/\bqualquer\b|\btanto\s+faz\b|\bos\s+dois\b|\bambos\b|\bnao\s+tenho\s+preferencia\b|\bindiferente\b|\bqualquer\s+um\b/.test(t)) {
    return "qualquer";
  }
  return null;
}

// "FILA de espera" é a mesma lista (10/11, Maria Luisa 09/11: "poderia me colocar na fila
// de espera?" virou unknown, o modelo prometeu "vou te incluir" e ela não entrou). Em 90
// dias a expressão apareceu 3 vezes, as 3 falando da lista de espera.
export const WAITLIST_KEYWORD_RE = /\b(?:lista|fila)\s+d?e?\s*espera\b/i;
export const WAITLIST_LEAVE_RE =
  /\b(sair?|saia|remover?|retirar?|tirar?|cancelar?)\b[\s\S]{0,30}?\b(?:lista|fila)\s+d?e?\s*espera\b|\b(?:lista|fila)\s+d?e?\s*espera\b[\s\S]{0,20}?\b(sair|remover|cancelar|tirar)\b/i;
// SAIR DA LISTA, DITO EM RESPOSTA A UMA MENSAGEM DA LISTA (15/11/2026)
// Dani (11/11): depois de recusar uma vaga escreveu só "Sair" — a mensagem anterior dizia
// 'Para sair da lista, é só dizer "sair da lista de espera"'. Sem a palavra "lista" virou
// dúvida, o modelo respondeu "Removi você" e ela ficou na fila: mais quatro ofertas, e o
// "Nao posso Sair" do dia seguinte foi lido como urgência ("procure um pronto-socorro").
// Quando a última mensagem da clínica é da lista de espera, estas palavras curtas saem da
// lista. Em 05/10 (Milena) o mesmo pedido tinha sido tratado só para a frase com "lista".
export const INTENCOES_DA_LISTA_DE_ESPERA = [
  "waitlist_offer", "waitlist_nudge", "waitlist_expired", "recusar_vaga_espera", "entrar_lista_espera", "confirmar_periodo_espera",
] as const;
const _SAIR_NO_CONTEXTO_DA_LISTA_RE =
  /\b(sair|me tira|me tire|tira|tirar|remove|remover|retira|retirar|desisto|desistir|para(r)? de (me )?(mandar|enviar|avisar|chamar)|pare de (me )?(mandar|enviar|avisar)|nao (quero|preciso) mais|nao precisa mais|nao (me )?(mande|envie|avise|mandem|enviem|avisem) mais|cancela(r)? (a |essa |minha )?(lista|espera|fila))\b/;
// "JÁ FUI ATENDIDO" EM RESPOSTA A UMA MENSAGEM DA LISTA (24/11, Wendler 20/11): atendido em
// 18/11, respondeu isso a uma vaga e continuou na fila — mais duas vagas e um lembrete. Quem
// na mesma linha aceita a vaga ou fala de uma consulta de antes não está saindo.
const _JA_FOI_ATENDIDO_RE = /\b(ja fui atendid[oa]|ja passei (com|na|no|pelo|pela)|ja (me )?consultei|ja fiz (a |minha )?consulta|ja fui (na|a|em) consulta)\b/;
const _JA_FOI_MAS_QUER_RE = /\b(quero|aceito|sim|pode ser|antecipar|antes|outra|retorno|de novo|novamente|mas|porem|ainda|dor|dores|doendo|continua|preciso|gostaria|agendar|marcar|exame|resultado)\b/;

// Vale LINHA A LINHA (16/11): o lote junta as mensagens de uma rajada com quebra de linha.
// "MOÇA / cancela meu cadastro nesse telefone / Vocês não atendem o meu plano, para de me
// mandar mensagem" (Isabella, 12/11) passava dos 80 caracteres somados e virou "cancelar"
// com pedido de CPF; ela continuou na fila e recebeu outro aviso em 16/11.
export function pedeSairNoContextoDaLista(texto: unknown): boolean {
  return semMetadados(texto).split(/[\r\n]+/).some((linha) => {
    const t = stripAccents(linha.toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    return t.length > 0 && t.length <= 80 && (_SAIR_NO_CONTEXTO_DA_LISTA_RE.test(t) || (_JA_FOI_ATENDIDO_RE.test(t) && !_JA_FOI_MAS_QUER_RE.test(t)));
  });
}

// Aceite/recusa da OFERTA de vaga. Recusa testa PRIMEIRO ("não quero" contém
// "quero"). Aceite: curto e sem dígitos — "quero marcar com Dr. X às 15h" tem
// outra intenção e segue o fluxo normal de classificação.
export const WAITLIST_ACCEPT_RE =
  /^\s*[^\p{L}\p{N}]*\s*(sim+|quero+|aceito|pode\s+ser|confirmo|confirmar|fechado|fechou|bora|vamos|claro|com\s+certeza|perfeito|[óo]timo|top|s)(?![\p{L}\p{N}])/iu;
// Com cumprimento na frente (14/12, Joel 11/12: "Boa tarde !! Infelizmente não consigo ir tenho
// compromisso") só vale a recusa inteira — "Bom dia! Não recebi a confirmação" é outro assunto.
export const WAITLIST_DECLINE_RE =
  /^\s*[^\p{L}\p{N}]*\s*(n[aã]o+(\s+(posso|quero|consigo|d[aá]|vai\s+dar|rola))?|infelizmente|n)(?![\p{L}\p{N}])|^\s*(?:(?:oi+|ol[aá]|bom\s+dia|boa\s+tarde|boa\s+noite)[\s,.!]+)+(?:infelizmente(?!\p{L})|n[aã]o+\s+(?:posso|quero|consigo)(?!\p{L})|n[aã]o+\s*[.!]*\s*$)/iu;

// Fechamento de ticket pós-agradecimento (caso 06/07): paciente
// com booking/confirmação recente agradece e encerra — o ticket deve ser
// RESOLVIDO, não ficar pendente na fila das atendentes. Detecta agradecimento/
// despedida curto SEM pergunta nem nova demanda. "Não, obrigado" (recusa) e
// "obrigada, mas..." (continua) NÃO fecham.
const _DESPEDIDA_RE =
  /\b(bom descanso|otimo descanso|boa noite e bom descanso|ate (amanha|logo|mais|breve)|tchau|fi(ca|que|quem) com deus|deus (te |lhe |a |o |os |as )?abencoe|bom (fim de semana|fds|final de semana)|igualmente|(pra|para) (voce|vc|voces|vcs) tambem)\b/;
export function isClosingThanks(text: string): boolean {
  const t = String(text || "").trim();
  if (!t || t.length > 60 || t.includes("?")) return false;
  // Só emoji ("🙏", "👍👍", "🙏🏻❤️") é despedida (05/10, ruth: "🙏" virou "tive uma
  // dificuldade técnica, vou transferir você").
  if (/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u.test(t)) return true;
  const norm = stripAccents(t.toLowerCase());
  // DESPEDIDA SEM "OBRIGADA" (24/11, Laury 23/11: "Bom descanso / 🙏" foi ao modelo, que
  // respondeu só um emoji; a guarda de resposta curta mandou "tive uma dificuldade técnica" e
  // passou a ficha para a equipe às 22h). "Boa noite" e "bom dia" sozinhos NÃO entram: abrem
  // conversa tanto quanto fecham.
  if (!/\b(obrigad[oa]s?|brigad[ao]u?|valeu|agradec\w*|gratidao)\b/.test(norm) && !_DESPEDIDA_RE.test(norm)) return false;
  if (/\b(mas|porem|quando|onde|como|qual|quero|queria|preciso|pode|poderia|consigo|ainda|nao|cancelar|remarcar|mudar)\b/.test(norm)) return false;
  // PEDIDO JUNTO COM O OBRIGADA (27/09): em 60 dias a Regra 9 calou 5 pedidos —
  // o horário escolhido ("Gostaria do dia 30/09 - 11h00. Obrigada.", Kurwenlucia
  // 25/09), "Obrigada! / Lista de espera" (Fabiola 25/09), "Estou com dor na
  // cervical / Obrigado" e "consulta on line… / Obrigada". Número de data ou hora,
  // lista de espera, dor e palavra de agenda são pedido, não despedida. Dia da
  // semana abreviado ("até 6f", "até 2af") continua sendo despedida.
  const semDiaAbreviado = norm.replace(/\b\d\s*[aª]?\s*f(?:eira)?\b/g, " ");
  if (/\d/.test(semDiaAbreviado)) return false;
  if (/\b(?:lista|fila)\s+d?e?\s*espera\b/.test(norm)) return false;
  if (/\b(dor|dores|doendo|doi|doeu|inchad\w*|machuc\w*)\b/.test(norm)) return false;
  return !/\b(consulta|horario|agendar|agenda|marcar|desmarcar|encaixe|gostaria|online|on\s*line)\b/.test(norm);
}

// ─── "OK" / "OBRIGADO" DEPOIS DE UMA RESPOSTA SEM PERGUNTA (13/11) ─────────────
// Teste com 95 mensagens reais (Flash 3.7, Hydrogen 4 e Haiku 5.5 erram igual): "Ok"
// depois de "Fico no aguardo… me avise qual dos dois" virou agendar e a Julia repetiu
// a pergunta (Noemi 20/10); "Ok Combinado" depois de "sua consulta está marcada para
// amanhã" e "Obrigado" depois de "seu horário foi mantido" viraram confirmar e foram ao
// Amigo. Só reconhecimento, sem número nem pergunta, logo depois de uma fala que não
// pergunta nada, não é pedido — o modelo responde sem ação.
const _ACK_SO_RE =
  /^(?:ok+|okay|oks|blz|beleza|ta bom|ta bem|ta certo|ta otimo|combinado|certo|certinho|entendi|entendido|perfeito|otimo|show|aguardo|fico no aguardo|eu aguardo|tudo bem|tudo certo|maravilha|joia)(?: (?:ok+|combinado|obrigad[oa]s?|aguardo|eu aguardo|entao|valeu|grat[oa]|perfeito|certo|tudo bem|fico no aguardo))*$/;

/** A mensagem é só "ok", "combinado", "obrigada" e afins (sem número, sem pergunta)? */
export function soAckOuAgradecimento(texto: unknown): boolean {
  const bruto = semMetadados(texto).trim();
  if (!bruto || bruto.length > 60 || /[?\d]/.test(bruto)) return false;
  if (isClosingThanks(bruto)) return true;
  const t = stripAccents(bruto.toLowerCase())
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]/gu, " ")
    .replace(/[!.,;:]+/g, " ").replace(/\s+/g, " ").trim();
  return _ACK_SO_RE.test(t);
}

/**
 * A última fala da clínica espera resposta? Pergunta, lembrete de confirmação ("Responda
 * SIM"), oferta da lista de espera ("Me diga *quero*") e pedido de escolha esperam: ali o
 * "ok" pode ser resposta. Uma afirmação ("está marcada", "fico no aguardo") não espera.
 */
export function falaEsperaResposta(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  if (!t.trim()) return true;
  if (t.includes("?")) return true;
  // oferta sem "?" também espera ("Se quiser, posso te colocar na lista de espera")
  return /\b(responda|me diga|digite|escolha|confirme|me confirma|me responde|me envie|me mande|me passa|se quiser|se preferir|posso te|posso colocar|posso incluir|posso marcar|posso seguir)\b/.test(t);
}

/**
 * O "ok"/"obrigado" desta mensagem vem logo depois de uma fala da clínica que não pergunta
 * nada? `historico` é o histórico da conversa (role user/assistant), com ou sem a própria
 * mensagem no fim; o que veio depois da última fala da clínica tem de ser só reconhecimento
 * (rajada "Ok Combinado" / "Combinado"). Pergunta do paciente ainda sem resposta ("Tem algum
 * outro horário na quarta?" + "Obrigada") não entra: ali a conversa continua.
 */
export function ackDepoisDeAfirmacao(mensagem: unknown, historico: ReadonlyArray<{ role?: string; content?: unknown }>): boolean {
  if (!soAckOuAgradecimento(mensagem)) return false;
  const h = Array.isArray(historico) ? historico : [];
  let i = h.length - 1;
  while (i >= 0 && h[i]?.role !== "assistant") {
    if (h[i]?.role === "user" && !soAckOuAgradecimento(h[i]?.content)) return false;
    i--;
  }
  if (i < 0) return false;
  return !falaEsperaResposta(h[i]?.content);
}

// ─── ATESTADO E DECLARAÇÃO SÃO DA EQUIPE (13/11) ──────────────────────────────
// "O médico consegue me dar o atestado do dia?" virou agendar nos três modelos testados
// (Flash, Hydrogen e Haiku em 2 de 3). Quem emite é o médico e quem responde é a equipe.
export function pedidoDeAtestado(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  if (!t.trim() || t.length > 300) return false;
  if (!/\b(atestado|atestados|declaracao de (comparecimento|presenca|horas))\b/.test(t)) return false;
  // escolha de horário junto ("Pode ser terça feira às 14 então… ele dá atestado?") é agenda
  if (horaDoTexto(t) || /\b(segunda|terca|quarta|quinta|sexta)(-feira| feira)?\b/.test(t)) return false;
  return !/\b(marcar|agendar|remarcar|desmarcar|cancelar|horario|horarios|vaga|encaixe|disponivel|disponibilidade)\b/.test(t);
}

// ─── Feriados / dias fechados (10/07) ───────────────────────────────────────
// A clínica cadastra os dias fechados (feriado, emenda) no painel; a Julia avisa
// o fechamento com a data de reabertura. Reabertura = próximo dia que NÃO está
// na lista de fechados e NÃO é fim de semana (a clínica não abre sáb/dom).
export function addDaysToISO(iso: string, days: number): string {
  const [y, m, d] = String(iso).split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

// VIRADA DO ANO (01/12/2026; Christiane 10h58 e Janaina 16h15 de 30/11). O classificador põe o
// ano corrente em data dita sem ano: "13/01" escolhido em 30/11/2026 virou 2026-01-13, uma data
// de dez meses atrás. A Julia respondeu "em 13/01 (terça) não tem horário" logo depois de
// oferecer 13/01 (quarta), e o cadastro ia marcar no dia errado. Data do ano de hoje que, um ano
// à frente, cai em até 120 dias (o alcance da agenda) é do ano que vem. Devolve a data
// corrigida, ou null quando não há o que mexer. Em 60 dias: 8 mensagens, todas de 30/11.
const ALCANCE_DA_VIRADA_DO_ANO_DIAS = 120;
export function dataParaFrenteNaViradaDoAno(dataISO: unknown, hojeISO: string): string | null {
  const m = String(dataISO ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(String(hojeISO ?? ""))) return null;
  if (m[1] !== hojeISO.slice(0, 4)) return null;
  const candidata = `${Number(m[1]) + 1}-${m[2]}-${m[3]}`;
  // a data tem de existir (31/02, 29/02 fora de ano bissexto)
  if (addDaysToISO(candidata, 0) !== candidata) return null;
  if (candidata > addDaysToISO(hojeISO, ALCANCE_DA_VIRADA_DO_ANO_DIAS)) return null;
  return candidata;
}

export function nextOpenDayISO(todayISO: string, closedDates: string[]): string {
  const closed = new Set((closedDates || []).map((d) => String(d).slice(0, 10)));
  let candidate = todayISO;
  for (let i = 0; i < 30; i++) {
    candidate = addDaysToISO(candidate, 1);
    const wd = getWeekday(candidate);
    if (wd === 0 || wd === 6) continue; // fim de semana
    if (closed.has(candidate)) continue; // outro dia fechado (emenda)
    return candidate;
  }
  return candidate;
}

// Aviso prefixado à primeira resposta do dia quando a clínica está fechada.
export function buildClosedDayNotice(reason: string | null | undefined, reopenISO: string): string {
  const motivo = String(reason || "").trim();
  return (
    `⚠️ Hoje a nossa clínica está fechada${motivo ? ` (${motivo})` : ""}. ` +
    `Voltamos a funcionar em ${formatDateLabel(reopenISO)}. ` +
    `Mas eu posso te ajudar por aqui normalmente — agendar, remarcar ou tirar dúvidas! 😊\n\n`
  );
}

// Resposta quando o paciente pede ATENDENTE num dia fechado (1º aviso; se
// insistir, o fluxo transfere e o ticket fica na fila para o retorno).
export function buildClosedDayHandoffMessage(reason: string | null | undefined, reopenISO: string): string {
  const motivo = String(reason || "").trim();
  return (
    `Nossa clínica está fechada hoje${motivo ? ` (${motivo})` : ""} e a equipe volta em ` +
    `${formatDateLabel(reopenISO)}. 🙏\n\n` +
    `Você prefere que eu deixe sua solicitação registrada para uma atendente te retornar ` +
    `quando voltarmos, ou quer resolver comigo agora mesmo? Eu consigo *agendar, remarcar ou ` +
    `cancelar consultas* normalmente por aqui! É só me dizer. 😊`
  );
}

// Aceitação da oferta "deixar registrado / falar com atendente" (10/07, teste do
// usuário): a Julia oferecia registrar a solicitação (dia fechado / fim de dia),
// o paciente aceitava ("pode deixar registrado") e NADA acontecia — o classificador
// não devolvia falar_com_atendente. Regex determinística da aceitação; "continua
// você me ajudando" NÃO casa (segue o fluxo normal da IA).
export const HANDOFF_OFFER_ACCEPT_RE =
  /(deixa|deixe|pode\s+deixar|quero\s+deixar|prefiro\s+deixar)[\s\S]{0,24}(registrad|recado)|\bregistr(a|e|ar)\b|\bdeixa\s+(o\s+)?recado\b|\b(prefiro|quero)\b[\s\S]{0,16}\batendente\b|\batendente\s*(mesmo|,?\s*por\s+favor)?[\s!.]*$/i;

// Guarda de fim de dia para transferência a humano (07/07). Perto/depois do
// encerramento do atendimento humano (~18h), transferir para um balcão vazio deixa
// o paciente sem resposta. Retorna a mensagem que avisa + oferece a IA quando é
// tarde; null quando ainda dá tempo (segue transferência normal). Janela: dos 30min
// antes do fecho até a meia-noite (madrugada tem outro tratamento).
export function buildLateHandoffMessage(
  hourSP: number,
  minuteSP: number,
  closeHour: number = 18,
  weekdaySP?: number,
): string | null {
  const nowMin = hourSP * 60 + minuteSP;
  const warnFrom = closeHour * 60 - 30;
  if (nowMin < warnFrom) return null;
  // DEPOIS DO FECHAMENTO (15/09, pedido do dono): às 23h04 de 03/09 esta mensagem
  // dizia "pode ser que não consigam te responder ainda hoje" — à noite não há
  // "pode ser": a equipe responde amanhã de manhã, ou na segunda se for sexta à
  // noite ou fim de semana. 15 min de folga no fechamento, como no resto do
  // projeto (as meninas respondem até ~18h10). O marcador "encerra às" continua
  // no texto: é por ele que o fluxo sabe que o aviso já foi dado.
  const fechou = nowMin >= closeHour * 60 + 15;
  const fimDeSemana = weekdaySP === 0 || weekdaySP === 6 || (weekdaySP === 5 && fechou);
  if (fechou || fimDeSemana) {
    const quando = fimDeSemana ? "na segunda-feira de manhã" : "amanhã de manhã";
    return (
      `Nosso atendimento com atendente encerra às ${closeHour}h e já terminou por hoje — ` +
      `a equipe te responde ${quando}. 🙏\n\n` +
      `Você prefere que eu deixe sua solicitação registrada para uma atendente te retornar, ` +
      `ou quer que eu continue te ajudando por aqui agora mesmo? ` +
      `Eu consigo *agendar, remarcar ou cancelar consultas* normalmente! É só me dizer. 😊`
    );
  }
  return (
    `Já é fim do dia por aqui e nosso atendimento com atendente encerra às ${closeHour}h — ` +
    `pode ser que não consigam te responder ainda hoje. 🙏\n\n` +
    `Você prefere que eu deixe sua solicitação registrada para uma atendente te retornar ` +
    `(provavelmente amanhã), ou quer que eu continue te ajudando por aqui agora mesmo? ` +
    `Eu consigo *agendar, remarcar ou cancelar consultas* normalmente! É só me dizer. 😊`
  );
}

export function pickEventForBooking(
  events: Array<Record<string, unknown>>,
  opts?: { newPatient?: boolean },
): Record<string, unknown> {
  if (!Array.isArray(events) || events.length === 0) return events?.[0];
  const norm = (e: Record<string, unknown>) =>
    stripAccents(String((e as any).name || (e as any).nome || "").toLowerCase());
  // FIX (auditoria 04/07): os tipos reais da CBT sao "CONSULTA 1° VEZ" e
  // "CONSULTA" — o "1°" usa SIMBOLO DE GRAU (\u00B0), que o regex antigo
  // (primeir|1a|1ª) nao pegava, entao "1° VEZ" era tratado como consulta
  // normal. Cobre: primeira, 1a/1ª/1º/1° (ordinais e grau), e "1 vez"/"vez".
  const isPrimeira = (e: Record<string, unknown>) =>
    /primeir|1\s*[\u00AA\u00BA\u00B0ao]?\s*vez|1\s*[\u00AA\u00BA\u00B0]|\b1a\b/.test(norm(e));
  const isConsulta = (e: Record<string, unknown>) => /consulta/.test(norm(e));
  let chosen: Record<string, unknown> | undefined;
  if (opts?.newPatient) {
    chosen = events.find(isPrimeira) || events.find(isConsulta) || events[0];
  } else {
    chosen = events.find((e) => isConsulta(e) && !isPrimeira(e)) || events.find((e) => !isPrimeira(e)) || events[0];
  }
  console.log(
    `[pickEvent] newPatient=${!!opts?.newPatient} -> "${String((chosen as any)?.name || (chosen as any)?.nome || "?")}" (id=${(chosen as any)?.id}) de ${events.length} eventos`,
  );
  return chosen;
}

// Caso Renan (31/07): o paciente escreveu "Esse horário eu não consigo" e depois
// "Não é urgente não, só quero mudar o horário" — e as DUAS mensagens foram
// transferidas como URGÊNCIA (Regra 4). Ele estava só pedindo outro horário; a
// segunda mensagem NEGAVA a urgência de forma explícita e mesmo assim disparou,
// porque a palavra "urgente" estava lá.
//
// As duas exceções abaixo são cirúrgicas e SÓ neutralizam o padrão que gerou o
// falso positivo. Qualquer outro sinal (dor forte, febre, fratura, alagamento…)
// continua valendo — inclusive na mesma frase: "não é urgente mas estou com muita
// dor" segue sendo urgência, porque quem dispara ali é o padrão de dor.
const URGENCIA_NEGADA_RE =
  /\b(n[aã]o\s+(é|e|eh)?\s*(nada\s+|t[aã]o\s+)?(urgente|urg[eê]ncia|emerg[eê]ncia)|sem\s+(urg[eê]ncia|pressa)|nada\s+urgente)\b/i;
// "não consigo" SEM verbo clínico não é quadro clínico — é agenda, telefone,
// site, o que for ("Não consigo nem quarta nem quinta", 21/09, mandou a Maira
// procurar um pronto-socorro). Até 22/09 a exceção ainda exigia uma palavra de
// agenda na frase (horário, dia, semana...) — e "quarta"/"quinta" não estavam
// nela. Em 45 dias, o único disparo de "não consigo" solto foi esse; as formas
// clínicas ("não consigo andar/pisar/mexer/dormir/chegar") têm o verbo e seguem
// urgência, e "não aguento" é dor sempre.
const NAO_CONSIGO_DE_AGENDA_RE =
  /\bn[aã]o\s+consigo\b(?![\s\S]{0,24}\b(andar|caminhar|levantar|mexer|mover|dobrar|chegar|ir|sair|dormir|respirar|pisar|apoiar|sentar|deitar|esticar|firmar|ficar\s+em\s+p[ée]|colocar\s+o\s+p[ée])(?![\p{L}]))/iu;

// "urgência" de PAPEL não é urgência clínica (08/10, Celio: "Por favor você encaminha
// com urgência ao plano de saúde" — o laudo da ressonância — virou Regra 4 com
// "procure um pronto-socorro"). A palavra "urgente/urgência" junto de convênio,
// pedido, laudo, guia, autorização, documento… é pressa no envio. Só neutraliza o
// padrão da PALAVRA; dor, fratura, febre seguem disparando na mesma mensagem.
const URGENCIA_ADMINISTRATIVA_RE =
  /\b((ao|para\s+o|pro|pra\s+o)\s+(conv[eê]nio|plano)|pedido|laudo|guia|autoriza\p{L}*|documento|relat[oó]rio|nota\s+fiscal|receita|atestado|imagens?|reembolso)(?![\p{L}])/iu;

const URGENCIA_DE_RESPOSTA_RE =
  /\b(respond\p{L}*|retorn\p{L}*|resposta|contato|falar\s+comigo)\b[\s\S]{0,25}\burg(ente|[eê]ncia)\b|\burgente\b[\s\S]{0,15}\b(resposta|retorno)\b/iu;
const _DOR_NA_FRASE_RE = /(?<![\p{L}])(dor|dores|doendo|d[oó]i|machuc\p{L}*|inchad\p{L}*|inchou|febre|sangr\p{L}*)(?![\p{L}])/iu;
// antiga = com o tempo dito ("em 2024", "há 2 anos", "ano passado"); "tive uma fratura ontem" segue urgência
const _TEMPO_ANTIGO = String.raw`(em\s+(19|20)\d\d|h[aá]\s+\d+\s+(anos?|meses)|\d+\s+anos?\s+atr[aá]s|ano\s+passado)`;
const FRATURA_ANTIGA_RE = new RegExp(String.raw`\bfratur[\s\S]{0,80}\b${_TEMPO_ANTIGO}(?![\p{L}])|\b${_TEMPO_ANTIGO}[\s\S]{0,80}\bfratur`, "iu");

// Um único lugar decide se o padrão i realmente dispara — detectUrgency e
// classificarUrgencia PRECISAM concordar, senão a mensagem diria uma coisa e o
// roteamento faria outra.
// CANCELAR PORQUE MELHOROU NÃO É URGÊNCIA (21/11, Fernando 19/11: "Gostaria de cancelar a
// consulta… Acordei com muita dor hoje, mas de lá para cá melhorou" → "procure um pronto-socorro"
// duas vezes e a consulta das 15h ficou de pé). Exige o pedido de cancelar E a melhora; piora ou
// "não melhorou" na frase mantêm a urgência. Em 60 dias, 1 de 6 mensagens assim disparava.
const PEDE_CANCELAR_URG_RE = /(?<![\p{L}])(cancel\p{L}*|desmarc\p{L}*|desist\p{L}*)(?![\p{L}])/iu;
const PEDE_REMARCAR_URG_RE = /(?<![\p{L}])(remarc\p{L}*|reagend\p{L}*|desmarc\p{L}*|cancel\p{L}*)(?![\p{L}])/iu;
const MELHOROU_URG_RE = /(?<![\p{L}])(melhorou|melhorei|estou melhor|t[ôo] melhor|a dor passou|j[áa] passou)(?![\p{L}])/iu;
const PIOROU_URG_RE = /(?<![\p{L}])(pior|piorou|piorando|n[ãa]o melhorou|n[ãa]o passou)(?![\p{L}])/iu;
// EMERGÊNCIA DO TRABALHO NÃO É URGÊNCIA CLÍNICA (30/11, Mauro 27/11: "estou com uma emergência
// para atender às 11 h. Continua sem possibilidade para às 12 h?" ouviu "procure um
// pronto-socorro"). A emergência é de outro ("para atender", "no trabalho", "profissional"). Só a
// palavra; dor na frase e os outros padrões seguem disparando. Em 60 dias, 1 mensagem (a dele).
const EMERGENCIA_DO_TRABALHO_RE =
  /(?<![\p{L}])(?:emerg[eê]ncia|urg[eê]ncia)\s+(?:(?:para|pra)\s+atender|no\s+trabalho|profissional)(?![\p{L}])/iu;
// URGÊNCIA QUE JÁ FOI ATENDIDA (02/12, Ivone 01/12: "Vamos deixar pra janeiro?… precisei cuidar
// de um dente hj em urgência e vou ficar uns dias sem poder ir" ouviu "procure um pronto-socorro"
// e a consulta de amanhã ficou de pé). A urgência no passado ("precisei / tive que / fui atendida
// … em urgência") já foi resolvida, em geral em outra área; o pedido é de agenda. Só a palavra;
// dor na frase e os outros padrões seguem disparando.
const URGENCIA_JA_ATENDIDA_RE =
  /(?<![\p{L}])(?:precisei|precisou|tive\s+(?:que|de)|tivemos\s+que|fui\s+atendid\p{L}*)(?![\p{L}])[^.!?\n]{0,50}?(?<![\p{L}])(?:em|de|na)\s+(?:urg[eê]ncia|emerg[eê]ncia)(?![\p{L}])/iu;

// "NÃO CONSIGO IR, TENHO COMPROMISSO" É AGENDA (14/12, Joel 11/12: recusou assim a vaga da lista de
// espera e ouviu "procure um pronto-socorro"). Sai só esse trecho: com dor na frase, ou outro "não
// consigo" ("não consigo pisar"), segue urgência. Em 60 dias, 1 mensagem (a dele).
const NAO_VAI_POR_COMPROMISSO_RE =
  /\bn[aã]o\s+(?:consigo|posso)\s+ir\b[^.?!\n]{0,40}\bcompromisso\b/iu;

// "NÃO CONSIGO IR" SEM DOR É AGENDA (15/12, Letícia 14/12: respondeu ao lembrete "só conseguiria ir
// se fosse atendimento online… infelizmente não consigo ir" e ouviu "procure um pronto-socorro"; a
// consulta ficou de pé). Em 60 dias, 8 mensagens disparavam por "não consigo/posso ir": 7 de agenda
// ("na quarta não consigo ir", "moro no interior, não consigo ir para São Paulo") e 1 com "muita
// dor", que segue urgência. Sai só o trecho; dor na frase, "ir ao banheiro" e os outros padrões
// (travou, torci, alagado, outro "não consigo andar", "não aguento") seguem disparando.
const NAO_CONSIGO_IR_RE =
  /\bn[aã]o\s+(?:consigo|posso)\s+ir\b(?![\s,]+(?:a[os]?|no|na|pro|pra|para\s+o)\s+banheiro)/giu;
// o corpo dito sem palavra de dor ("estou travada", "caí", "de muleta") mantém a urgência
const CORPO_SEM_DOR_RE = /(?<![\p{L}])(travad\p{L}*|travaram|ca[ií]|queda|tombo|muletas?|mancando)(?![\p{L}])/iu;

function padraoDeUrgenciaDispara(p: RegExp, i: number, t: string): boolean {
  if (!p.test(t)) return false;
  if (PEDE_CANCELAR_URG_RE.test(t) && MELHOROU_URG_RE.test(t) && !PIOROU_URG_RE.test(t)) return false;
  // CANCELAR POR IMPOSSIBILIDADE DE DESLOCAMENTO (23/11, Santa 22/11: "Pode cancelar
  // mesmo pois aonde moro está alagado" virou urgência). Alagamento (i 11) e "não
  // consigo chegar" (i 12) com pedido de cancelar = logística, não emergência médica.
  // Em 60 dias, 2 mensagens com alagamento; 1 era este falso positivo.
  if ((i === 11 || i === 12) && PEDE_CANCELAR_URG_RE.test(t)) return false;
  // QUEM JÁ ESTÁ INDO AO PS E QUER REMARCAR (24/11, Fabio: "terei de levar agora minha filha
  // no PS, remarco mais tarde" → "procure um pronto-socorro"). O PS (i 1) com pedido de
  // remarcar/cancelar e sem dor na frase é agenda; dor, fratura, febre seguem disparando
  // nos outros padrões. Em 60 dias, 2 mensagens assim: esta, e uma com "muita dor" (fica).
  if (i === 1 && PEDE_REMARCAR_URG_RE.test(t) && !_DOR_NA_FRASE_RE.test(t)) return false;
  if (NAO_VAI_POR_COMPROMISSO_RE.test(t) && !_DOR_NA_FRASE_RE.test(t) && !p.test(t.replace(NAO_VAI_POR_COMPROMISSO_RE, " "))) return false;
  {
    const semIr = t.replace(NAO_CONSIGO_IR_RE, " ");
    if (semIr !== t && !_DOR_NA_FRASE_RE.test(t) && !CORPO_SEM_DOR_RE.test(t) && !p.test(semIr)) return false;
  }
  // i === 0 é o padrão da palavra "urgente/urgência/emergência"
  if (i === 0 && URGENCIA_NEGADA_RE.test(t)) return false;
  if (i === 0 && EMERGENCIA_DO_TRABALHO_RE.test(t) && !_DOR_NA_FRASE_RE.test(t)) return false;
  if (i === 0 && URGENCIA_JA_ATENDIDA_RE.test(t) && !_DOR_NA_FRASE_RE.test(t)) return false;
  // "consultando pra uma amiga que TEVE uma emergência" (13/10, Ellise): a emergência é
  // de outra pessoa / já passou — não é a pessoa da conversa em crise agora
  // "Tive uma CERTA emergência hj pela manha, precisamos reagendar" (24/11, Fabio) — o
  // adjetivo no meio escondia o passado
  // "acabei tendo uma urgência" (09/12, relatório de 08/12 item 4: Luiz O. 08/12 9h38 perdeu a
  // consulta on-line "Trabalho com material médico e acabei tendo uma urgência" e ouviu "procure um
  // pronto-socorro" duas vezes) — o mesmo passado, dito com "acabei/acabou tendo"
  if (i === 0 && /\b(teve|tive|tivemos|tiveram|houve|passou\s+por|acab(?:ei|ou|amos|aram)\s+tendo)\s+(uma\s+|um\s+)?((certa|pequena|leve|baita|grande|nova|outra)\s+)?(emerg[eê]ncia|urg[eê]ncia)/i.test(t)) return false;
  // ...a não ser que fale de dor: "bastante dor no pé… raio-X ainda hoje… um pouco de
  // urgência… precisa de pedido médico?" (06/10) continua indo para gente na hora
  if (i === 0 && URGENCIA_ADMINISTRATIVA_RE.test(t) && !/(?<![\p{L}])(dor|dores|doendo|d[oó]i|machuc\p{L}*|inchad\p{L}*|inchou)(?![\p{L}])/iu.test(t)) return false;
  // PRESSA NA RESPOSTA NÃO É URGÊNCIA CLÍNICA (27/10, MM: "Então pede pra me responder
  // urgente" virou Regra 4 com "procure um pronto-socorro"). Só a palavra; dor, febre,
  // fratura seguem disparando nos outros padrões.
  if (i === 0 && URGENCIA_DE_RESPOSTA_RE.test(t) && !_DOR_NA_FRASE_RE.test(t)) return false;
  // FRATURA ANTIGA NUM PEDIDO DE DOCUMENTO (27/10, Adriana: "tive fratura exposta da perna
  // em 2024… vou viajar NESTA QUINTA e preciso de uma receita em inglês dizendo que tenho
  // placas e pinos" recebeu "procure um pronto-socorro" duas vezes).
  if (p.source.includes("fratur") && FRATURA_ANTIGA_RE.test(t) && (URGENCIA_ADMINISTRATIVA_RE.test(t) || /declara\p{L}*/iu.test(t)) && !_DOR_NA_FRASE_RE.test(t)) return false;
  // PRONTO-SOCORRO NO PASSADO NÃO É URGÊNCIA AGORA (10/11, Rafael 03/11: "Tenho um
  // encaminhamento… Passei com ele no pronto socorro" virou Regra 4 com "procure um
  // pronto-socorro"; em 60 dias, 4 pedidos de consulta de quem JÁ tinha passado no PS).
  // Dor na frase e os outros padrões (fratura, "não consigo andar"…) continuam valendo.
  if (p.source.includes("pronto") && PS_NO_PASSADO_RE.test(t) && !_DOR_NA_FRASE_RE.test(t)) return false;
  // "NÃO QUERO ENCAIXE NÃO" É RECUSA (10/11, Dani 09/11: virou "Recebi seu pedido de
  // encaixe!" + fila). Só a afirmação ("não quero/não preciso de encaixe"); a pergunta
  // ("não teria um encaixe?", "não tem nenhum encaixe antes?") continua sendo pedido —
  // em 90 dias eram 19 pedidos assim e 1 recusa.
  if (p === URGENCIA_AGENDA_RE && !t.includes("?")) {
    const semRecusa = t.replace(ENCAIXE_RECUSADO_RE, " ");
    if (semRecusa !== t && !URGENCIA_AGENDA_RE.test(semRecusa)) return false;
  }
  // o padrão "não consigo/aguento" só vale com verbo clínico depois do "consigo"
  if (p.source.includes("consigo|aguento") && NAO_CONSIGO_DE_AGENDA_RE.test(t)) {
    // "não aguento" continua urgente mesmo falando de horário — é dor, não agenda
    if (!/\baguent/i.test(t)) return false;
  }
  return true;
}

// QUAL DADO O CADASTRO ESTA PEDINDO (26/08) ─────────────────────────────────
// Casa com as frases GERADAS PELO CODIGO em action_error — não com o texto que
// sai para o paciente. É essa a diferença que faz este contador funcionar onde o
// anti-duplicata falhou: em 26/08 a Julia pediu o mesmo nome 6 vezes, e as 6
// perguntas chegaram ao paciente reescritas pelo LLM ("me confirme mais uma
// vez", "poderia enviar novamente", "para eu conseguir validar")... o guard
// compara texto, o texto mudava, e o loop passou batido. action_error é fixo.
export function campoPedidoNoCadastro(texto: unknown): "nome" | "cpf" | "nascimento" | null {
  const t = String(texto ?? "").toLowerCase();
  if (!t) return null;
  if (/nome\s+completo/.test(t)) return "nome";
  if (/data\s+de\s+nascimento|nascimento/.test(t)) return "nascimento";
  // "Esse CPF está no cadastro de X. Posso confirmar…?" e "Não encontrei consulta futura
  // no seu CPF" não pedem o CPF — contavam como pedido e a Regra 8 disparou NA mensagem que
  // trazia o CPF (27/10, Mirella 22/10: lista de espera + reserva + confirmação de paciente).
  if (/\besse\s+cpf\s+est[áa]\s+no\s+cadastro\b|\bn[ãa]o\s+encontrei\s+consulta\s+futura\s+no\s+seu\s+cpf\b/.test(t)) return null;
  if (/\bcpf\b/.test(t)) return "cpf";
  return null;
}

// FISIOTERAPIA: AGENDAR SESSAO x PEDIDO MEDICO (26/08) ──────────────────────
// A palavra "fisio" forcava o script comercial (R$ 180 / R$ 1.500) — a INTENCAO
// nao era olhada. Em 26/08 os TRES disparos do dia estavam errados, e nenhum
// queria comprar fisioterapia:
//
//   "Poderia me passar o contato do Andrew? dúvida ... sobre os exercícios"
//   "a fisioterapeuta pediu para fazer mais sessoes mas precisaria o pedido medico"
//   "Poderiam pedir ao Dr. Luiz Gustavo mais 10 sessões de fisioterapia"
//
// Os dois ultimos queriam GUIA do ortopedista, para fazer fisio em outro lugar.
// Mandar tabela de preco para quem pede receita e' vender o que ninguem pediu.
export type IntencaoFisio = "agendar" | "pedido_medico" | "documento_medico" | "duvida_medica" | "falar_com_fisio" | "sessao_em_curso" | "nota_fiscal" | "trabalho" | "consulta_medica" | "convenio" | "pagamento" | "exame" | "outro";

// 19/10 (Antônio): "tem como passar as imagens do RX que realizei ontem? O
// fisioterapeuta pediu para ver" recebeu a tabela de preço. Imagem/resultado/laudo de
// exame feito é pedido de DOCUMENTO para a equipe enviar.
const FISIO_EXAME_RE =
  /\b(?:preciso|precisava|quero|queria|gostaria|pode\s+me\s+(?:passar|mandar|enviar)|tem\s+como\s+(?:passar|mandar|enviar))\s+(?:d[ao]s?\s+|a\s+|o\s+|as\s+|os\s+)?(?:radiografias?|rx|raio[\s-]*x)(?![\p{L}])|\b(imagens?|resultados?|laudos?|cd|filmes?|chapas?)\s+(d[oa]s?\s+|de\s+|da\s+minha\s+|do\s+meu\s+)?(rx|raio[\s-]*x|resson[âa]ncia|tomografia|ultrassom|ultrassonografia|exames?|densitometria|eletroneuromiografia)(?![\p{L}])|\b(rx|raio[\s-]*x|resson[âa]ncia|tomografia|ultrassom|exame)\b[\s\S]{0,40}\b(j[áa]\s+saiu|ficou\s+pronto|est[áa]\s+pronto)/iu;

export const TEXTO_FISIO_EXAME =
  "Vou passar para a nossa equipe te enviar as imagens/o resultado do exame por aqui. 🙏";

const FISIO_PEDIDO_MEDICO_RE =
  /\b(pedidos?\s+(m[ée]dic[oa]s?|do\s+m[ée]dico)|guia|solicita[çc][ãa]o\s+(m[ée]dica|do\s+m[ée]dico)|receita|encaminhamento|renova(r|[çc][ãa]o)|relat[óo]rio|laudo)\b/i;
// "mais 10 sessões", "mais sessoes" — quem ja faz fisio e precisa de mais sessoes
// esta pedindo autorizacao, nao comprando pacote.
const FISIO_MAIS_SESSOES_RE = /\bmais\s+(\d+\s+)?sess[õo]es?\b/i;
// "pedir ao Dr. X", "solicitar para o doutor"
const FISIO_PEDIR_AO_MEDICO_RE = /\b(pedir|solicitar|pede)\b[\s\S]{0,20}\b(ao|para\s+o|pro|com\s+o)\s+(dr\.?|doutor|m[ée]dic[oa])|\b(dr\.?a?|doutora?)\s+\p{L}+\s+(ficou\s+de|tinha\s+ficado\s+de|ia)\s+(me\s+)?(passar|mandar|enviar|indicar|receitar)|\bver\s+com\s+(ele|ela|o\s+dr|o\s+doutor)\b/iu;
// ↑ 06/10 (Cleidiane: "o Doutor Hugo ficou de me passar algo pra usar no tornozelo…
// Ver com ele e me fala") recebeu a tabela da fisio: é recado ao médico.
// duvida sobre exercicio, ou querer falar com a propria fisioterapeuta
const FISIO_FALAR_RE =
  /\bexerc[íi]cios?\b|\b(falar|conversar|d[úu]vida|contato)\b[\s\S]{0,45}\b(fisio\w*|fisioterapeut[ao])/i;

// QUARTA CATEGORIA (28/08): QUEM JA FAZ FISIO AQUI.
// "Posso ir a sessão as 9 de fisioterapia?" recebeu a tabela de preco. A paciente
// nao estava comprando nada — ela ja faz fisio na casa e perguntou da sessao DELA.
// O sinal e a referencia DEFINIDA a uma sessao que ja existe ("a sessao das 9",
// "minha sessao", "a sessao de hoje") junto de um verbo de comparecimento. Nao
// pode casar "quero marcar uma sessao", que e agendamento de verdade.
const FISIO_SESSAO_MINHA_RE =
  /\b(minha|meu)\s+(sess[ãa]o|hor[áa]rio|fisio)\b|\ba\s+sess[ãa]o\s+(d[aeo]s?\s+)?(hoje|amanh[ãa]|\d{1,2}\s*(h|:|hs)?\d{0,2})\b/i;
const FISIO_COMPARECIMENTO_RE =
  /\b(posso\s+ir|vou\s+(me\s+)?atrasar|vou\s+chegar|consigo\s+chegar|vou\s+faltar|n[ãa]o\s+vou\s+poder\s+ir|remarcar\s+(a|minha)\s+sess[ãa]o|cancelar\s+(a|minha)\s+sess[ãa]o|que\s+horas?\s+[ée]\s+(a\s+)?(minha|a)\s+sess[ãa]o)\b/i;

// A TABELA DE PREÇO SÓ PARA QUEM QUER COMEÇAR (22/09). Em 50 dias (72 mensagens
// de fisioterapia), 58 receberam a tabela e cerca de 30 não queriam comprar nada:
// a Fabi desmarcando a sessão dela ("Precisei desmarcar a sessão de fisioterapia
// de hoje às 12h"), o João Flávio pedindo ao médico um novo pedido de 10 sessões,
// "Pode confirmar os dias das seções", "Não estou achando o pedido das minhas
// fisioterapia", nota fiscal. Os padrões abaixo são as formas REAIS dessas
// mensagens; o padrão de quem quer começar continua sendo o padrão.
// 02/12 (Vanessa 01/12: "solicitei uma nota com as 4 fisioterapias… para solicitação de reembolso…
// A nota foi enviada?" recebeu a resposta do convênio): "nota" sozinha também é a nota fiscal.
const FISIO_NOTA_FISCAL_RE = /\b(nota\s+fiscal|notas?|nfs?-?e?|recibo)\b/i;
// "pedido de dez sessões", "pedido para fisioterapia", "o pedido das minhas fisio",
// "novo pedido", "pedido atualizado", "me envie um pedido", "fazer essa solicitação"
const FISIO_SESSAO_NOME = "(?:sess(?:[ãa]o|[õo]es)|se[çc](?:[ãa]o|[õo]es)|secao|secoes|fisio\\w*)";
const FISIO_PEDIDO_AMPLO_RE = new RegExp(
  "\\b(?:pedido\\s+(?:de|para|pra|das?|dos?)\\s+(?:\\d+\\s+|dez\\s+|vinte\\s+|mais\\s+|as?\\s+|os?\\s+|minhas?\\s+|meus?\\s+|novas?\\s+)?" + FISIO_SESSAO_NOME +
    "|pedido\\s+(?:atualizado|novo)|nov[oa]\\s+pedido" +
    "|(?:fazer|fizesse|fa[çc]a|emitir|pedir|solicitar|enviar|envie|mandar|mande|trocar|renovar)[,\\s]+(?:um\\s+|o\\s+|a\\s+|ess[ea]\\s+|uma\\s+|nov[oa]\\s+)?(?:solicita[çc][ãa]o|pedido))(?![\\p{L}])",
  "iu",
);
// quem JÁ faz fisio aqui: desmarcar/remarcar/alterar a sessão, confirmar os dias,
// "agendei uma sessão", "meus horários", "terminei as sessões", "já fiz"
const FISIO_SESSAO_EM_CURSO_RE = new RegExp(
  "\\b(?:(?:desmarc|remarc|cancel|alter|mud|troc)\\w*\\s+(?:a|as|o|os|minha|minhas|essa|essas|uma)?\\s*(?:(?:duas|dois|tr[eê]s|quatro|\\d{1,2})\\s+)?" + FISIO_SESSAO_NOME +
    "|confirm\\w*(?!\\s+se\\b)[\\s\\S]{0,60}\\b" + FISIO_SESSAO_NOME +
    "|" + FISIO_SESSAO_NOME + "[\\s\\S]{0,60}\\bconfirmad\\w*" +
    "|(?:marquei|agendei|tenho|fiz)\\s+(?:a\\s+|uma\\s+|as\\s+|minha\\s+|minhas\\s+|\\d+\\s+)?" + FISIO_SESSAO_NOME +
    "|meus\\s+hor[áa]rios|minhas\\s+sess[õo]es" +
    "|(?:terminei|encerr\\w+|conclu[ií]\\w*|acabei|finaliz\\w+|j[áa]\\s+fiz)\\b[\\s\\S]{0,30}\\b(?:" + FISIO_SESSAO_NOME + "|ciclo))(?![\\p{L}])",
  "iu",
);

// 29/09: "Podemos agendar a SEGUNDA sessão de fisioterapia ainda hoje?" (Wilson) e
// "Esse é os horários da fisioterapia certo?" (Alyne, sessões da Beatriz já
// marcadas) receberam a tabela de preço. Sessão com ordinal e "horários da fisio"
// são de quem já faz. "Contratam fisio?" (GM5) é emprego, não paciente.
const FISIO_SESSAO_ORDINAL_RE = new RegExp(
  "\\b(?:segunda|terceira|quarta|quinta|sexta|s[ée]tima|oitava|nona|d[ée]cima|pr[óo]xima|outra|\\d{1,2}\\s*[ªºao])\\s+" + FISIO_SESSAO_NOME +
    "|\\bhor[áa]rios?\\s+(?:da|das|de|do)\\s+(?:minha\\s+|sua\\s+)?" + FISIO_SESSAO_NOME + "(?![\\p{L}])",
  "iu",
);
const FISIO_TRABALHO_RE =
  /\b(contrat(am|a|ando|ar|em)|curr[íi]culo|vagas?\s+(de\s+)?(emprego|trabalho|est[áa]gio)|trabalhar\s+(com\s+voc[êe]s|a[íi]|na\s+cl[íi]nica)|sou\s+fisioterapeuta|est[áa]gi(o|os|ar|ária|ário|árias|ários)|parceir[ao]s?|parceria)\b/iu;
// 13/10: convênio na fisioterapia ("vocês aceitam Unimed?", "Atende fisioterapia por
// convênio?", "Porto Seguro P470Q?") recebia a tabela sem a resposta. A fisio daqui é
// terceirizada e não atende convênio — só reembolso (resposta da equipe, 21/09–14/10).
const FISIO_CONVENIO_RE =
  /\b(conv[eê]nio|pelo\s+(meu\s+)?plano|plano\s+de\s+sa[uú]de|aceit\p{L}*|atende[mr]?\s+(o\s+|a\s+)?(plano|conv|unimed|amil|bradesco|sul\s*am|porto|notre|hapvida)|unimed|amil|bradesco|sul\s*am[eé]rica|porto\s+seguro|notre\s*dame|hapvida|reembolso)/iu;

// 01 e 02/10: quem quer CONSULTA com o médico recebia a tabela (ou "quem emite é o
// médico") só porque a frase tinha "fisio": "Preciso retornar no dr Guilherme para
// avaliar a necessidade de continuar a fisioterapia" (Heloisa), "marcar consulta
// com o Dr. Luiz para pegar novo pedido de fisio" (Débora), "Pra semana que vem não
// tem um encaixe? Ela precisa de pedido pra fazer fisioterapia" (Flávia). E o recado
// do fisioterapeuta ao médico (José Eduardo: "o fisioterapeuta Andrew se comprometeu
// a perguntar para o Dr. Luiz…") é conversa com a fisio, não venda.
// 07/10 (Renilson: "É um retorno depois das sessões de fisioterapia para ombro que ele
// pediu" recebeu a tabela): "um/o/meu retorno", "retorno com o dr" também são consulta.
const FISIO_CONSULTA_MEDICA_RE =
  /\b(marcar|agendar|remarcar)\s+(uma\s+|um\s+|a\s+|o\s+)?(consulta|retorno)\b(?!\s+com\s+(o|a)\s+fisio)|\b(um|o|meu|de|para|pra|pro)\s+retorno\b(?!\s+(d[ao]s?\s+)?(sess|fisio))|\bretorno\s+(com|no|na|ao)\s+(o\s+|a\s+)?(dr\.?a?|doutora?|m[ée]dic[oa])\b|\b(retornar|voltar|passar)\s+(n[oa]|com\s+[oa])\s+(dr\.?a?|doutora?|m[ée]dic[oa])\b|\bencaixe\b|\bpassar\s+(por|em|numa|na)\s+(uma\s+)?consulta\b|\balgum\s+m[ée]dico\s+dispon[ií]vel\b/iu;
// 26/11 (Ivana 25/11: "ele me falou que sairia dia 18 e preciso retomar / após minhas sessões
// de fisio" recebeu a tabela e foi para a fisioterapia; queria o retorno com o Dr. Arnaldo).
// Retomar, retornar ou voltar DEPOIS das sessões é a consulta com o médico. 60 dias: 2
// mensagens, as 2 de retorno ao médico.
const FISIO_RETORNO_DEPOIS_DAS_SESSOES_RE =
  /\b(retomar|retornar|voltar)\b[^.!?]{0,20}?\b(apos|após)\b[^.!?]{0,30}?\b(sess|fisio)/iu;
// 07/12 (Carlos Augusto 05/12: "estou em tratamento fisioterapia… precisava de uma avaliação
// com especialista pé/tornozelo… Meu convênio é Med Sênior, vcs atendem?" recebeu 2 vezes a
// resposta do convênio da fisio). Avaliação com especialista, ortopedista ou o Dr. é consulta.
const FISIO_AVALIACAO_COM_MEDICO_RE =
  /\bavalia[çc][ãa]o\s+(com|de)\s+(o\s+)?(especialista|ortopedista|dr)(?![\p{L}])/iu;
// 08/10 (Omar: "Passei agora pouco com o Dr Felipe e acho que esqueceu de imprimir a
// fisioterapia do COTOVELO DIREITO!" recebeu a tabela de preço): o médico esqueceu
// o PEDIDO. "esqueceu/faltou/não me deu/imprimir … fisio" e "pedido para o cotovelo"
// são pedido ao médico.
const FISIO_PEDIDO_ESQUECIDO_RE =
  /\b(esquec\p{L}*|imprimi\p{L}*|faltou|n[ãa]o\s+(me\s+)?(deu|entregou|passou|mandou|enviou|imprimiu|veio))(?![\p{L}])[\s\S]{0,40}\bfisio|\bpedido\s+(para|pra|pro|do|da|de)\s+(o\s+|a\s+|meu\s+|minha\s+)?(cotovelo|joelho|ombro|punho|m[ãa]o|quadril|coluna|lombar|cervical|tornozelo|p[ée]|perna|bra[çc]o|dedo)(?![\p{L}])/iu;
const FISIO_RECADO_RE =
  /\bfisioterapeuta\s+\p{L}+[\s\S]{0,80}\b(perguntar|comprometeu|ficou\s+de|orientou|repass\w+|retorno)\b/iu;

const FISIO_DOCUMENTO_RE =
  /\b(relat[óo]rios?|laudos?|atestados?|declara[çc][ãa]o|declara[çc][õo]es)\s+m[ée]dic[oa]s?\b|\b(relat[óo]rio|laudo|atestado|declara[çc][ãa]o)\b[^.!?\n]{0,80}\b(empresa|rh|trabalho|per[íi]cia|inss|seguradora|escola|faculdade)\b/i;
const FISIO_DOCUMENTO_DE_SESSOES_RE =
  /\b(guias?|renova\p{L}*|autoriza\p{L}*|libera\p{L}*|mais\s+(\d+\s+)?sess[õo]es|pedidos?\s+(de|da|para|pra|pro)\s+(a\s+|as\s+)?(fisio|sess))/iu;
const FISIO_DUVIDA_PARA_O_MEDICO_RE =
  /\b(verificar|perguntar|consultar|checar|confirmar|ver)\s+(isso\s+)?(com\s+[oa]|ao|a|pro|pra|para\s+[oa])\s+(dr|dra|doutor|doutora|medico|medica)\b/;
const FISIO_DUVIDA_NAO_E_PEDIDO_RE = /\b(pedidos?|guias?|renova\p{L}*|relat[óo]rios?|laudos?|atestados?|receitas?)\b/iu;
export const TEXTO_FISIO_DUVIDA_MEDICA =
  "Essa dúvida é para o médico. 🙏 Vou passar para a nossa equipe verificar com o doutor e te responder por aqui.";
export const TEXTO_FISIO_DOCUMENTO_MEDICO =
  "Relatório, laudo ou atestado quem emite é o médico. 🙏 Vou passar para a nossa equipe ver isso com o doutor e te responder por aqui.";

export function classificarPedidoDeFisioterapia(texto: unknown): IntencaoFisio {
  const t = String(texto ?? "");
  if (!t) return "agendar";
  // 20/10 (Fernanda Chamie): "conseguiu o pedido medido para Fisio?" — erro de digitação
  if (/\bpedidos?\s+medidos?\b|\bconseguiu\s+(o\s+|meu\s+)?pedido\b/i.test(t) && !FISIO_TRABALHO_RE.test(t)) return "pedido_medico";
  if (FISIO_TRABALHO_RE.test(t)) return "trabalho";
  if (FISIO_NOTA_FISCAL_RE.test(t)) return "nota_fiscal";
  // 15/10 (Suely): pix/pagamento de sessão é cobrança, não venda de pacote
  if (/\b(pix|chave\s+pix|boleto|comprovante|pagar\s+a\s+sess|pagamento\s+d[ao]s?\s+sess)/i.test(t)) return "pagamento";
  if (FISIO_EXAME_RE.test(t)) return "exame";
  // o recado do fisioterapeuta ao médico vem antes do resto: é conversa com a fisio
  if (FISIO_RECADO_RE.test(t)) return "falar_com_fisio";
  if (FISIO_CONSULTA_MEDICA_RE.test(t) || FISIO_RETORNO_DEPOIS_DAS_SESSOES_RE.test(t) || FISIO_AVALIACAO_COM_MEDICO_RE.test(t)) return "consulta_medica";
  // RELATÓRIO, LAUDO OU ATESTADO DO MÉDICO (24/11, Ricardo Junior 23/11): pediu "um relatório
  // médico atualizado… para apresentar à empresa" numa mensagem que citava a fisioterapia que
  // faz em outra clínica e ouviu "pedido, guia ou renovação de sessões quem emite é o médico".
  // Documento do médico tem texto próprio; quando o relatório é para liberar sessões (guia,
  // renovação, autorização), continua sendo o pedido da fisioterapia.
  if (FISIO_DOCUMENTO_RE.test(t) && !FISIO_DOCUMENTO_DE_SESSOES_RE.test(t)) return "documento_medico";
  // DÚVIDA PARA O MÉDICO (27/11, Laura 26/11 13h44: "estou fazendo fisioterapia… surgiu uma nova
  // questão e gostaria de verificar com o dr" sobre uma dor lombar nova ouviu "Sobre a
  // fisioterapia, vou passar para a equipe"; em 11/11, "verificar com o dr Cristian se é
  // adequado eu tomar algum medicamento" ouviu "pedido, guia ou renovação de sessões quem emite
  // é o médico"). Pedido, guia, relatório e receita continuam com o texto deles. 60 dias: 2
  // mensagens, as 2 da Laura.
  if (FISIO_DUVIDA_PARA_O_MEDICO_RE.test(stripAccents(t.toLowerCase())) && !FISIO_DUVIDA_NAO_E_PEDIDO_RE.test(t)) return "duvida_medica";
  // O pedido vem antes da sessão em curso: "já concluí as 10 sessões, me envie um
  // novo pedido" é pedido. "remarcar minha sessão" não casa nenhum padrão de pedido.
  if (FISIO_PEDIDO_MEDICO_RE.test(t) || FISIO_MAIS_SESSOES_RE.test(t) || FISIO_PEDIR_AO_MEDICO_RE.test(t) || FISIO_PEDIDO_AMPLO_RE.test(t) || FISIO_PEDIDO_ESQUECIDO_RE.test(t)) {
    return "pedido_medico";
  }
  if (FISIO_COMPARECIMENTO_RE.test(t) || FISIO_SESSAO_MINHA_RE.test(t) || FISIO_SESSAO_EM_CURSO_RE.test(t) || FISIO_SESSAO_ORDINAL_RE.test(t)) return "sessao_em_curso";
  if (FISIO_CONVENIO_RE.test(t) || /\batende[mr]?\s+(?:o\s+|a\s+)?(?:meu|minha|esse|este|nosso)\s+(?:plano|conv)/i.test(t)) return "convenio";
  if (FISIO_FALAR_RE.test(t)) return "falar_com_fisio";
  // PADRÃO SEGURO (16/11): a tabela de preço só para quem dá sinal de querer COMEÇAR.
  return querComecarFisioterapia(t) ? "agendar" : "outro";
}

/**
 * FISIOTERAPIA COM PADRÃO SEGURO (16/11/2026, etapa 5 do plano de 15/11).
 *
 * O classificador acima é uma lista de frases, e o que não casava nenhuma caía na TABELA DE
 * PREÇO. Em 90 dias, 77 das 220 mensagens de fisioterapia caíram no padrão, e cerca de 35
 * não eram de quem quer começar: "Amanhã não vou conseguir ir na Fisio", "Para cancelar minha
 * consulta com fisioterapia…", "repor esta fisioterapia na terça", "preciso de um atestado…
 * já realizou todas as sessões", "Hoje eu comecei a fisioterapia e estou com bastante dor…
 * volto a tomar o Lisador?", "Essa cobrança é da fisio?". Cada caso novo virava mais uma
 * frase na lista.
 *
 * Agora o padrão é o contrário: a tabela exige sinal de quem quer começar (pergunta do
 * serviço ou do preço, pedido de marcar, encaminhamento do médico, ou a palavra sozinha).
 * O que não tem sinal vai para a equipe, sem tabela (categoria "outro").
 */
export function querComecarFisioterapia(texto: unknown): boolean {
  const n = stripAccents(String(texto ?? "").toLowerCase()).replace(/\s+/g, " ").trim();
  if (!n) return false;
  // pergunta do preço: a tabela é a resposta, mesmo de quem já é paciente
  if (/\b(?:valor(?:es)?|preco|quanto\s+(?:custa|fica|e|sai|ficaria)|orcamento|como\s+funciona)\b/.test(n)) return true;
  if (/\b(?:passar|mandar|enviar|dar|ter|obter|saber|quero|queria|gostaria\s+de|preciso\s+de|mais)\s+(?:mais\s+|as\s+|algumas\s+)?informac/.test(n)) return true;
  // MENSAGEM PARA A ATENDENTE OU PARA O FISIOTERAPEUTA (27/11, Mauro 26/11 13h32: "Glaucia, boa
  // tarde Podemos marcar um horario para fisio amanhã às 12 h" recebeu a tabela e "avaliação
  // gratuita"; já faz fisio). Quem chama alguém da equipe pelo nome já está em contato. 60 dias: 2
  // mensagens saem da tabela, as 2 de quem já faz fisio (Mauro e Laura, 18/11).
  if (/(?<![a-z])(vania|lidiane|glaucia|laiz|lais|mardila|mardilla|andrew)(?![a-z])/.test(n)) return false;
  // quem já faz, fala de sessão marcada, de atestado ou de cobrança, ou só avisa, não está começando
  if (/\b(?:minhas?|meus?|nossas?|del[ea])\s+(?:consulta\s+(?:com|de)\s+)?(?:fisio|sess)|\b(?:repor|reposicao|trocar|troca|alterar|mudar|cancelar|desmarcar|remarcar|faltar|faltei|adiar)\b|\bestou\s+(?:agendad|fazendo|marcad)|\b(?:comecei|iniciei|terminei|ja\s+faco|ja\s+fiz|ja\s+realizou|ja\s+realizei)\b|\batestado\b|\bcobranca\b|\bnao\s+vou\s+(?:conseguir|poder)\s+ir\b|\bestou\s+ai\b|\bsou\s+paciente\b|\bpara\s+avisar\b|\bantes\s+de\s+(?:iniciar|comecar)\b/.test(n)) {
    return false;
  }
  const temFisio = /fisio|\bsess(?:ao|oes)\b|\bavaliacao\b/.test(n);
  // pergunta do serviço ("vocês têm fisioterapia?", "tem tratamento para o pulso?")
  if (temFisio && /\b(?:voces|vcs|vc|voce|ai|clinica)\b[^.?!]{0,30}\b(?:tem|oferece[m]?|faz|fazem|trabalha[m]?\s+com|possui|possuem|atende[m]?\s+com)\b|\btem\s+(?:tratamento|atendimento)\b|\b(?:tem|oferecem|fazem)\s+(?:esse|este)\s+servico\b|\b(?:tem|oferecem|fazem)\s+fisio/.test(n)) return true;
  // a palavra sozinha ("Fisioterapia", "Fisioterapia pélvica", "É de fisioterapia")
  if (temFisio && n.length <= 45) return true;
  // encaminhamento novo do médico ("o ortopedista solicitou fisioterapia", "foi encaminhada")
  if (temFisio && n.length <= 220 && /\b(?:encaminhad[oa]|prescreveu|solicitou|recomendou|indicou|indicacao)\b[^.?!]{0,60}fisio/.test(n)) return true;
  // pedido de marcar ("fazer" só com preciso/quero/gostaria: "pode fazer fisio amanhã?" é de quem já faz)
  if (temFisio && /\b(?:agendar|agendamento|marcar|comecar|iniciar|procuro|preciso(?:\s+de|\s+fazer|\s+agendar|\s+marcar)?|gostaria\s+de|quero|queria|consigo\s+(?:agendar|marcar))\b[^.?!]{0,60}(?:fisio|\bsess(?:ao|oes)\b|\bavaliacao\b)/.test(n)) return true;
  // sem a palavra: é continuação da conversa de fisioterapia ("quero agendar", "sim")
  if (!temFisio && n.length <= 60 && /\b(?:agendar|marcar|quero|queria|gostaria|sim|pode\s+ser)\b/.test(n)) return true;
  return false;
}

export const TEXTO_FISIO_COM_A_EQUIPE =
  "Sobre a fisioterapia, vou passar para a nossa equipe, que cuida disso e te responde por aqui. 🙏";

/**
 * SESSÃO DE FISIOTERAPIA NÃO É CONSULTA (10/11). "Preciso remarcar a sessão de hoje"
 * (Priscila 04 e 09/11), "preciso cancelar minha sessão", "nota fiscal das minhas
 * sessões" eram classificados como remarcar/cancelar/consultar: a Julia pedia CPF e
 * respondia "Não encontrei consultas futuras" — as sessões não ficam na agenda que ela
 * enxerga. Em 90 dias foram 7 mensagens assim, nenhuma resolvida. Com "sessão" no texto
 * e pedido de sessão em curso, nota fiscal ou pagamento, o caso é da equipe da fisio.
 */
export function pedidoSobreSessaoDeFisio(texto: unknown): boolean {
  const t = String(texto ?? "");
  if (!/(?<![\p{L}])sess(?:[aã]o|[oõ]es)(?![\p{L}])/iu.test(t)) return false;
  const categoria = classificarPedidoDeFisioterapia(t);
  return categoria === "sessao_em_curso" || categoria === "nota_fiscal" || categoria === "pagamento";
}

// SINAL DE FRUSTRAÇÃO — SEM CAIXA ALTA E SEM "!!" (caso Cristiano, 14/09) ─────
// O detector transferia na hora qualquer mensagem com duas palavras em CAIXA ALTA
// ou com "!!". Às 22h24 de 14/09 o Cristiano respondeu o nome do médico como está
// no sistema — "LUCAS MIOTTO JOSE" — e virou "paciente frustrado", passado para
// uma equipe que tinha ido embora. Às 22h42 o aviso de fila; ele desistiu.
//
// Medido em 45 dias (6.959 mensagens de paciente): 154 disparavam SÓ por caixa
// alta ou "!!", e das 32 transferências por frustração quase todas eram isso —
// "Obrigada!!", "Bom dia !!", "OURO 2 EMPRESARIAL", nome em maiúsculas, link de
// exame da Dasa, confirmação automática do Amigo ("Olá, EDUARDO..."). Frustração
// de verdade tem PALAVRA: "Que confusão!", "Estou perguntando isso há 5 msg já",
// "Que absurdo isso". Com as palavras e sem os dois padrões de pontuação, os
// mesmos 45 dias dão 9 disparos — e os 9 são pedido de gente ou queixa real.
//
// A queixa só vale em mensagem curta (até 280 caracteres): texto longo colado
// (relatório, e-mail encaminhado) fala de problema de outros, não do paciente.
const FRUSTRACAO_PADROES: RegExp[] = [
  /\beu\s+n[aã]o\s+estou\b/i,
  /\bvoc[eê]s?\s+est[aã]o\s+(me\s+)?(enrolando|brincando|errando)/i,
  /\bqual\s+(seu|teu)\s+nome\b/i,
  // `(?![\p{L}])` e não `\b`: "robô" termina em letra acentuada, e o `\b` do JS
  // é ASCII — "você é um robô?" nunca casou, nem no detector antigo.
  /\bvoc[eê]\s+[eé]\s+(um\s+)?(rob[oô]|bot|m[aá]quina|ia)(?![\p{L}])/iu,
  /\b(atendente|humano|pessoa)\s+(humano|de\s+verdade|agora|j[aá])\b/i,
  /\bquero\s+falar\s+com\s+(algu[eé]m|atendente|humano|pessoa)\b/i,
  /\bn[aã]o\s+(est[aá]\s+)?funcionando\b/i,
];
const QUEIXA_RE =
  /(que\s+confus[aã]o|absurd|rid[ií]cul|p[ée]ssim|desrespeit|palha[çc]ada|falta\s+de\s+respeito|ningu[eé]m\s+(me\s+)?respond|n[aã]o\s+(me\s+)?respondem|j[aá]\s+(falei|disse|perguntei|expliquei)(?![\p{L}])|perguntando\s+(isso\s+)?h[aá]|h[aá]\s+\d+\s+(msg|mensagens|vezes)|cansad[oa]\s+de|vou\s+desistir|desisto)/iu;

export function sinalDeFrustracao(texto: unknown): boolean {
  const t = typeof texto === "string" ? texto : "";
  if (!t.trim()) return false;
  if (FRUSTRACAO_PADROES.some((p) => p.test(t))) return true;
  return t.length <= 280 && QUEIXA_RE.test(t);
}

// "ATENDENTE", SOZINHO, E UM PEDIDO (26/08) ──────────────────────────────────
// A saudacao da Julia termina com "se preferir falar com um atendente, e so me
// pedir a qualquer momento". Em 26/08 um paciente escreveu exatamente
// "Atendente" e a mensagem caiu em unknown_intent: os padroes de frustracao
// exigem uma segunda palavra ("atendente humano", "atendente agora") e o LLM
// tambem nao pegou.
//
// Deliberadamente ESTREITO. "a atendente me disse", "falei com a atendente
// ontem" NAO podem virar transferencia — por isso a forma curta exige que a
// mensagem seja praticamente so' a palavra. Texto ja vem sem acento (stripAccents).
export const PEDIDO_DE_ATENDENTE_RE =
  /^\s*(atendente|atendimento humano|humano|pessoa de verdade)[\s!.?]*$/i;

// NEGATIVA DE HORARIO — A REGRA 7 PROCURAVA UMA FRASE QUE NAO EXISTE (28/08) ──
// A Regra 7 nasceu para o caso do paciente que tentou 6 datas, ouviu 6 negativas
// e nunca foi transferido. Ela conta `action_error` procurando "nao tem/encontrei
// horarios disponiveis" — mas o codigo escreve "Sem horarios com X em DD/MM".
// As duas nunca casaram, entao a Regra 7 estava MORTA.
//
// Caso 28/08 15:48-15:51: paciente nova, cadastrada, pediu "4a feira da semana
// que vem" -> sem horarios; "ok, veja as datas disponiveis" -> a MESMA data de
// novo; "tanto faz o dia, preferencia apos as 11" -> a mesma data outra vez. O
// contador devia ter escalado na segunda. Quem salvou foi a Mardila, na mao, com
// um horario que existia (09/09 11h20).
//
// Casar por frase e fragil — foi o que quebrou. Estas tres formas sao as que o
// executeAction realmente produz, e a suite compara com o fonte para nao
// deixar a lista envelhecer de novo.
export function ehNegativaDeHorario(texto: unknown): boolean {
  const t = String(texto ?? "");
  if (!t) return false;
  return (
    /\bsem\s+hor[aá]rios?\b/i.test(t) ||
    /n[aã]o\s+(tem|h[aá]|encontrei|foram\s+encontrados)\s+hor[aá]rios/i.test(t)
  );
}

// "TANTO FAZ O DIA" APAGA A DATA (28/08) ────────────────────────────────────
// No mesmo caso: a paciente disse "veja as datas disponiveis" e depois "tanto
// faz o dia", e a Julia continuou procurando em 02/09 — a data que ela mesma
// tinha extraido duas mensagens antes. Data grudada vira negativa repetida numa
// agenda que TEM vaga.
// PERGUNTA SOBRE OS DIAS DO MÉDICO (17/11, Gerson). "Segunda às 14" (para o Dr. Hugo) deixou
// a segunda-feira grudada; para o Dr. Lucas ele perguntou "Quais dias ele tem?" e recebeu só
// as segundas; "Ele só atende de segunda?" devolveu a mesma lista e caiu em "não estou
// conseguindo te ajudar". Igual em 25/09 ("Ele só atende as segundas?", laço), 22/10 ("O Dr só
// atende às segundas?" → pediu o CPF) e 09/11 ("Só tem quarta?" → a mesma lista). Quem
// pergunta os dias quer ver a agenda sem o filtro do dia: a lista dos próximos horários
// responde. Com outro dia ou data na mesma mensagem ("só tem de quarta? haveria na próxima
// segunda?") é pedido, não pergunta — segue o leitor da janela.
const _QUEM_ATENDE = "(?:ele|ela|o dr|a dra|dr|dra|o doutor|a doutora|o medico|a medica)";
const _DIA_DA_SEMANA = "(?:segundas?|tercas?|quartas?|quintas?|sextas?|sabados?|domingos?)";
const _QUAIS_DIAS_RE = new RegExp(
  `\\b(?:quais|que)(?: sao)?(?: os)? dias\\b(?: da semana)?(?: que)? ${_QUEM_ATENDE}\\b.{0,25}\\b(?:tem|atende|trabalha)\\b` +
  `|\\b${_QUEM_ATENDE}\\b.{0,25}\\b(?:tem|atende|trabalha) (?:em )?(?:quais|que) dias\\b`,
);
const _SO_ATENDE_NO_DIA_RE = new RegExp(`\\bso (?:atende|tem|trabalha)(?: horarios?)?(?: disponiveis?)?(?: de| as| nas?| a)? ${_DIA_DA_SEMANA}\\b`);
export function perguntaDiasDoMedico(texto: unknown): boolean {
  const bruto = semMetadados(texto).trim();
  if (!bruto || bruto.length > 120) return false;
  const t = stripAccents(bruto.toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (_QUAIS_DIAS_RE.test(t)) return true;
  if (!_SO_ATENDE_NO_DIA_RE.test(t)) return false;
  return (t.match(new RegExp(`\\b${_DIA_DA_SEMANA}\\b`, "g")) || []).length === 1;
}

export function pedeQualquerData(texto: unknown): boolean {
  const t = String(texto ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (!t) return false;
  return (
    /\btanto\s+faz\b/.test(t) ||
    /\bqualquer\s+(dia|data|hor[a]?rio)\b/.test(t) ||
    /\b(ve|veja|vejo|mostra|me\s+passa|quais|que)\b[\s\S]{0,25}\b(datas?|dias?|hor[a]?rios?)\s+(disponive|livre|que\s+tem|dispon)/.test(t) ||
    /\bo\s+(mais\s+)?(rapido|proximo|cedo)\b/.test(t) ||
    /\bprimeira\s+(data|vaga)\b/.test(t) ||
    // 01/09: as frases reais que a Regra 7 estava punindo. O paciente pedindo
    // MAIS datas é o contrário de paciente desistindo — era ele que levava
    // "vou te passar pra uma colega" na cara.
    //   30/08 09:55  "Me fala as datas disponíveis para o Lucas"
    //   31/08 07:43  "Sim, qual a proxima data q ele tem horario?"
    //   01/09 09:07  "Pra frente"
    /\b(me\s+)?fal[ae]\b[\s\S]{0,20}\b(datas?|dias?|hor[a]?rios?)\b/.test(t) ||
    /\bqual\s+(e\s+)?(a\s+)?proxima\s+(data|vaga|hor[a]?rio)\b/.test(t) ||
    /\bquando\s+(ele|ela|o\s+dr|a\s+dra)\b[\s\S]{0,20}\btem\b/.test(t) ||
    /\bpra\s+frente\b/.test(t) ||
    /\bmais\s+(datas?|dias?|opcoes|horarios?)\b/.test(t) ||
    // 22/09 (caso Clarisse): "No dia que ele atender Tanto faz", "pode ser para
    // quando tiver", "O horário que ela tiver", "o que tiver"
    /\b(dia|data|horario)\s+que\s+(ele|ela|o\s+dr|a\s+dra|o\s+medico|a\s+medica|voces?|tiver)\b[\s\S]{0,12}\b(atender|atende|tiver|puder|estiver|der)\b/.test(t) ||
    /\b(o\s+)?(dia|data|horario)\s+que\s+(ele|ela)\s+tiver\b/.test(t) ||
    /\b(para|pra)\s+quando\s+(tiver|der|puder)\b/.test(t) ||
    /\bo\s+que\s+tiver\b/.test(t)
  );
}

export function detectUrgency(text: string): boolean {
  const t = text || "";
  return URGENCY_PATTERNS.some((p, i) => padraoDeUrgenciaDispara(p, i, t));
}

// "clinica" | "agenda" | null — o ROTEAMENTO é o mesmo para os dois primeiros
// (vai para humano na hora); o que muda é o texto que o paciente recebe.
// Qualquer sinal clínico vence a agenda na mesma frase: "preciso de um encaixe,
// estou com muita dor" é clínico.
export function classificarUrgencia(text: string): "clinica" | "agenda" | null {
  const t = text || "";
  let agenda = false;
  for (let i = 0; i < URGENCY_PATTERNS.length; i++) {
    const p = URGENCY_PATTERNS[i];
    if (!padraoDeUrgenciaDispara(p, i, t)) continue;
    if (p === URGENCIA_AGENDA_RE) { agenda = true; continue; }
    return "clinica";
  }
  // "o Dr. pediu para me atenderem hoje" é encaixe (17/11, Ricardo) — ver medicoPediuEncaixe
  if (!agenda && medicoPediuEncaixe(t)) agenda = true;
  return agenda ? "agenda" : null;
}

// O MÉDICO PEDIU PARA ATENDER HOJE (17/11, Ricardo 16/11: "ontem falei com o Dr Luiz para ver se
// conseguia um atendimento hoje… e pediu para falar com vcs" → a lista do Dr. Luiz a partir de
// 30/11, e ele desistiu). Quem diz que o próprio médico pediu o atendimento de hoje precisa de
// encaixe — a agenda online nunca tem. Exige o médico ("Dr", "doutor"), um verbo de pedido e
// "hoje" na mesma mensagem; pedido sem "hoje" ("pediu para retornar em 10 dias") fica de fora.
export function medicoPediuEncaixe(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase()).replace(/\s+/g, " ");
  if (!t || t.length > 400) return false;
  if (!/\b(dr|dra|doutor|doutora)\b/.test(t) || !/\bhoje\b/.test(t)) return false;
  return /\b(pediu|mandou|falou|disse|orientou|autorizou)\b[^.!?]{0,40}\b(atend\w*|encaix\w*|passar|vir|falar com (voces|vcs|a equipe|a clinica))\b/.test(t) ||
    /\b(falei|conversei)\b[^.!?]{0,30}\b(dr|dra|doutor|doutora)\b[^.!?]{0,60}\b(atendimento|atender|encaix\w*)\b[^.!?]{0,15}\bhoje\b/.test(t);
}

// Validação real de CPF (dígitos verificadores mod-11). É o que distingue um CPF
// de um telefone celular BR — que também tem 11 dígitos e passaria num teste de
// "só comprimento". OBRIGATÓRIO antes de tratar qualquer número de 11 dígitos
// como CPF (bug Juarez 07/07).
export function isValidCpf(raw: string): boolean {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number): number => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += parseInt(d[i], 10) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === parseInt(d[9], 10) && calc(10) === parseInt(d[10], 10);
}

// Extrai UM CPF válido do texto: aceita formatado (123.456.789-09) ou 11 dígitos
// isolados (fronteiras \D impedem casar 11 dígitos no meio de um telefone de
// 12/13). Retorna null se houver zero ou MAIS DE UM CPF distinto (ambiguidade
// "meu CPF é X e o dela é Y" → deixa o fluxo pedir). opts.excludeDigits ignora
// um número específico (ex.: o próprio telefone do remetente).
export function extractCpfFromText(
  text: string,
  opts?: { excludeDigits?: string },
): string | null {
  if (!text) return null;
  const exclude = String(opts?.excludeDigits || "").replace(/\D/g, "");
  const re = /(?<!\d)(\d{3}\.?\d{3}\.?\d{3}-?\d{2})(?!\d)/g;
  const found = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const digits = m[1].replace(/\D/g, "");
    if (digits.length !== 11 || !isValidCpf(digits)) continue;
    if (exclude && (digits === exclude || exclude.endsWith(digits))) continue;
    found.add(digits);
  }
  return found.size === 1 ? [...found][0] : null;
}

export function isTransientApiFailure(status: number): boolean {
  return status === 502 || status === 503 || status === 504 || status === 0 || status >= 500;
}

// "502" do Amigo quase nunca é um 502 DE VERDADE: quando todas as URLs falham, o
// tryFetch (amigoApi.ts) SINTETIZA `status: 502` e guarda a causa real dentro de
// `data.error` — "TIMEOUT: ...", "NETWORK: ..." ou um 5xx autêntico. Como só o 502
// ia para o action_error, era impossível saber, olhando o banco, se o Amigo caiu
// ou se fomos nós que desistimos no timeout (auditoria 27/07: 6 incidentes, todos
// com ~55s de duração — assinatura do nosso ladder de retry, não de erro do Amigo).
// Esta função extrai a causa para o log ficar auto-explicativo.
export function amigoFailReason(data: unknown): string {
  const raw = (data as { error?: unknown } | null)?.error;
  if (typeof raw !== "string" || !raw) return "sem detalhe";
  // formato: "Todas as URLs da API falharam após N tentativas: <causa>"
  const m = raw.match(/tentativas:\s*([\s\S]+)$/);
  return (m ? m[1] : raw).trim().slice(0, 90);
}

export function isAuthApiFailure(status: number): boolean {
  return status === 401 || status === 403;
}

export function amigoAuthAlert(status: number, where: string): string {
  const alertMsg = `🚨 TOKEN AMIGO REJEITADO (${status}) em ${where} — renovar token de integração em clinic_tokens!`;
  console.error(`[AmigoAuth] ${alertMsg}`);
  return alertMsg;
}

export function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Token JWT inválido");
  let base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  return JSON.parse(atob(base64));
}

export function getPhoneVariants(p: string | null | undefined): string[] {
  const clean = String(p || "").replace(/\D/g, "");
  if (!clean) return [];
  const set = new Set<string>();
  set.add(clean);
  // toggle 55 prefix
  if (clean.startsWith("55")) set.add(clean.slice(2));
  else set.add(`55${clean}`);
  // toggle Brazilian 9th digit on mobile: DDD + 9 + 8 digits vs DDD + 8 digits
  // Only attempt if length matches a mobile pattern.
  const tryToggle9 = (digits: string) => {
    // 13 chars: 55 DD 9 XXXXXXXX  →  55 DD XXXXXXXX (12 chars)
    if (digits.length === 13 && digits[4] === "9") set.add(digits.slice(0, 4) + digits.slice(5));
    // 12 chars: 55 DD XXXXXXXX  →  55 DD 9 XXXXXXXX (13 chars)
    if (digits.length === 12) set.add(digits.slice(0, 4) + "9" + digits.slice(4));
    // 11 chars: DD 9 XXXXXXXX  →  DD XXXXXXXX
    if (digits.length === 11 && digits[2] === "9") set.add(digits.slice(0, 2) + digits.slice(3));
    // 10 chars: DD XXXXXXXX  →  DD 9 XXXXXXXX
    if (digits.length === 10) set.add(digits.slice(0, 2) + "9" + digits.slice(2));
  };
  tryToggle9(clean);
  if (clean.startsWith("55")) tryToggle9(clean.slice(2));
  else tryToggle9(`55${clean}`);
  return Array.from(set);
}

// NÚMEROS SEM JULIA (27/09, pedido do dono): o celular do dono escreve no
// WhatsApp da clínica para a EQUIPE ler e responder (encaminha contatos, recados).
// A Julia não responde nada que venha destes números — nem resposta, nem
// transferência, nem resgate. A mensagem continua gravada e aparece no Z-PRO.
// 15/10: + o celular do Dr. Hugo Bitencourt Fabri — ele manda recados de paciente
// ("Encaminha para o Wilson Piques") e a Julia respondia "não localizei atendente
// Wilson" duas vezes; o recado se perdeu. A equipe o chama de "Dr." nesse número.
// 17/11/2026: o celular do Dr. Guilherme (11 98184-2686) — ele escreve para a equipe e a Julia
// respondia com o texto truncado ("asmAn moment"). O dono confirmou.
export const TELEFONES_SEM_JULIA: readonly string[] = ["11983354622", "11981812223", "11981842686"];

export function telefoneSemJulia(
  telefone: string | null | undefined,
  lista: readonly string[] = TELEFONES_SEM_JULIA,
): boolean {
  const variantes = new Set(getPhoneVariants(telefone));
  if (variantes.size === 0) return false;
  return lista.some((t) => getPhoneVariants(t).some((v) => variantes.has(v)));
}

export function normalizeApiResponse(result: { data: unknown; status: number }): unknown {
  let responseData = result.data;
  if (result.status >= 200 && result.status < 300) {
    if (responseData && typeof responseData === "object" && !Array.isArray(responseData)) {
      const obj = responseData as Record<string, unknown>;
      if ("data" in obj) {
        responseData = obj.data;
      }
    }
  }
  return responseData;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

// A resposta PROMETE que uma pessoa vai atender? (rede TransferPromiseGuard, 11/08)
//
// Exige ação em PRIMEIRA PESSOA já tomada ou iminente ("vou te transferir",
// "já avisei a equipe", "uma colega vai continuar com você"). O que NÃO pode
// casar é o OFERECIMENTO — "se preferir falar com um atendente, é só me pedir"
// aparece no rodapé de quase toda saudação, e tratar isso como promessa faria
// a rede disparar em conversa normal.
//
// `(?![\p{L}])` no lugar de `\b`: "você" e "atendê-la" terminam em letra
// acentuada e o `\b` do JS usa alfabeto ASCII — armadilha que já mordeu este
// projeto três vezes.
//
// PROMESSA DE VOLTAR (27/09): "vou finalizar … e já te retorno" (Thaís 24/09),
// "vou confirmar com nossa equipe … e já te retorno" (Caio 25/09), "nossa equipe
// já está verificando" (04h26 de 26/09), "vou verificar … e já te informo"
// (Adriana 23/09). A Julia responde na hora e nunca "volta": quem volta é gente.
// Casando aqui, a rede transfere de verdade (ou troca por texto honesto). Em 30
// dias de respostas (3.757), só estas 6 passavam a casar — as 6 promessas vazias.
// "Vou finalizar seu agendamento … para 07/10, às 10:20" (Alessandra Moreno, 28/09)
// saiu sem nenhuma marcação: 1 vez em 3.933 respostas de 30 dias, esta.
// "vou verificar os próximos horários… e já te apresento as opções" (Gabriel Longo, 27/10)
// e nada veio: 1 vez em 4.351 respostas de 30 dias, esta — a rede transfere.
export const PROMESSA_DE_HUMANO_RE =
  /(vou|estou|irei|já\s+(vou|estou))\s+(te\s+)?(transferir|transferindo|passar|passando|encaminhar|encaminhando|chamar|chamando|acionar|acionando|avisar|avisando|pedir)(?![\p{L}])|j[áa]\s+(te\s+)?(avisei|acionei|pedi|passei|chamei|transferi|notifiquei|encaminhei)(?![\p{L}])|(foi|foram)\s+(acionad|notificad|avisad)[oa]s?(?![\p{L}])|(uma\s+)?(atendente|colega|pessoa\s+da\s+equipe)\s+(vai|ir[áa])\s+(te\s+)?(atender|responder|continuar|ajudar|falar)(?![\p{L}])|nossa\s+equipe\s+(vai|ir[áa])\s+(te\s+)?(atender|responder|entrar\s+em\s+contato|continuar)(?![\p{L}])|vou\s+(verificar|confirmar|checar|conferir|ver)\s+(isso\s+)?com\s+(a\s+)?(nossa\s+)?(equipe|atendente|recep[çc][ãa]o|colega)(?![\p{L}])|(nossa\s+)?equipe\s+j[áa]\s+est[áa]\s+(verificando|vendo|analisando|conferindo)(?![\p{L}])|j[áa]\s+te\s+(retorno|informo|respondo|confirmo|aviso|falo|digo)(?![\p{L}])|te\s+retorno\s+(em\s+(breve|seguida|instantes)|assim\s+que|com\s+a\s+confirma)|vou\s+(finalizar|concluir|fechar|efetuar)\s+(o\s+|a\s+)?(seu\s+|sua\s+)?(agendamento|consulta|marca[çc][ãa]o|reserva)(?![\p{L}])|vou\s+(verificar|checar|consultar|buscar|procurar|olhar|conferir)\s[^.!?\n]{0,80}\b(e\s+)?(j[áa]\s+te\s+(apresento|passo|envio|mando|mostro)|(te\s+)?confirmo\s+por\s+aqui)(?![\p{L}])/iu;

// ─── CONVÊNIO NO TEXTO (17/08) ──────────────────────────────────────────────
// Pedido do dono: "você continua marcando as consultas como particular. As
// meninas não sabem checar a questão do convênio. Se a pessoa fala o convênio,
// você marca de acordo com ele."
//
// Por que estava marcando particular: o convênio dependia de o classificador
// preencher `insurance_choice`, um campo OPCIONAL do schema (required é só
// intent e confidence). Medido em 10 dias: 1 de 74 mensagens de cadastro tiveram
// o campo preenchido. No caso Gabriela (17/08) a paciente escreveu literalmente
// "SulAmérica, Especial 100" e o classificador devolveu o objeto SEM a chave.
// E o cache não salva: só 61 das 1.430 linhas de local_patients (4,3%) têm
// insurance_id. Sem nenhuma das fontes, o pedido ia sem convênio — e o Amigo
// grava como particular.
//
// Esta função não depende do modelo: compara o texto do paciente com a lista
// REAL de convênios da clínica. Determinística, testável, e funciona mesmo
// quando o classificador devolve o objeto vazio.
export function normalizarParaConvenio(s: string): string {
  return stripAccents(String(s || "").toLowerCase()).replace(/[^a-z0-9]/g, "");
}

export function casarConvenioNoTexto(
  texto: string,
  grupos: Array<{ id: unknown; name: unknown }>,
): { id: string; name: string } | null {
  const alvo = normalizarParaConvenio(texto);
  if (!alvo) return null;
  // "particular"/"reembolso" NÃO é convênio — vira id inválido e o paciente ouve
  // que o convênio "particular" não está na lista. Já aconteceu em produção.
  if (/\b(particular|reembolso|nao tenho convenio|sem convenio)\b/.test(
    stripAccents(String(texto || "").toLowerCase()),
  )) {
    return null;
  }
  // do nome mais longo para o mais curto: "SUL AMERICA" ganha de "SUL", e um
  // nome de 2 letras nunca casa por acidente dentro de outra palavra.
  const ordenados = [...(grupos || [])]
    .map((g) => ({ id: String(g?.id ?? ""), name: String(g?.name ?? "") }))
    .filter((g) => g.id && normalizarParaConvenio(g.name).length >= 3)
    .sort((a, b) => normalizarParaConvenio(b.name).length - normalizarParaConvenio(a.name).length);
  for (const g of ordenados) {
    if (alvo.includes(normalizarParaConvenio(g.name))) return g;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// A DATA DA CONSULTA VELHA GRUDA NO REAGENDAR (auditoria 01/09)
// ─────────────────────────────────────────────────────────────────────────────
// No reagendar, `entities.date` preenchido faz a busca olhar SÓ aquela data. E o
// classificador copia para lá a data da consulta encontrada ("sua consulta é
// 31/08"). Resultado medido:
//
//   30/08 12:54  "Tem.data disponível na quarta?"
//                -> "não encontrei horários com LUCAS MIOTTO em quartas em 2026-08-31"
//                   (31/08 era segunda-feira)
//   31/08 14:47  Alvaro, consulta em 31/08, pediu tarde/4ª
//                -> buscas presas em 31/08, depois um único 02/09 -> escalado
//
// Negativa atrás de negativa numa agenda que TEM vaga — e cada negativa alimenta
// a Regra 7, que transfere. Conversão do reagendar: 4 de 15 conversas.
//
// A saída NÃO é "descartar a data quando for igual à da consulta original": o
// próprio Alvaro pediu "tem algum horário hoje mais tarde?" com a consulta no
// mesmo dia — ali as datas coincidem e o pedido é legítimo. Quem decide é o TURNO
// ATUAL: se o paciente acabou de falar de um dia, a data vale; se não falou, ela
// foi herdada do contexto e não pode estreitar a busca.

/** O paciente falou de um DIA nesta mensagem? ("hoje", "amanhã", "dia 12", "05/09") */
export function mensagemFalaDeDia(texto: unknown): boolean {
  const t = stripAccents(String(texto || "").toLowerCase());
  return (
    /\b(hoje|amanha|depois de amanha|ainda esta semana|essa semana|semana que vem|proxima semana)\b/.test(t) ||
    /\b\d{1,2}\s*\/\s*\d{1,2}\b/.test(t) ||          // 05/09
    /\bdia\s+\d{1,2}\b/.test(t) ||                    // dia 12
    /\b\d{1,2}\s+de\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/.test(t)
  );
}

/**
 * Dia da semana pedido NA MENSAGEM, 0=domingo. Lido do texto e não da entidade
 * porque foi exatamente aqui que o classificador falhou: "Tem.data disponível na
 * quarta?" virou busca por quartas DENTRO de 31/08, uma segunda-feira.
 */
export function diaDaSemanaPedido(texto: unknown): number | null {
  const t = stripAccents(String(texto || "").toLowerCase());
  const mapa: Array<[RegExp, number]> = [
    [/\bdomingo\b/, 0],
    [/\b(segunda|segundas|2\s*a\s*feira|2a)\b/, 1],
    [/\b(terca|tercas|3\s*a\s*feira|3a)\b/, 2],
    [/\b(quarta|quartas|4\s*a\s*feira|4a|4f)\b/, 3],
    [/\b(quinta|quintas|5\s*a\s*feira|5a|5f)\b/, 4],
    [/\b(sexta|sextas|6\s*a\s*feira|6a|6f)\b/, 5],
    [/\b(sabado|sabados)\b/, 6],
  ];
  for (const [re, dia] of mapa) if (re.test(t)) return dia;
  return null;
}

/**
 * O paciente citou ESTA hora ("HH:MM") no texto? Aceita "15:40", "15h40", "15.40",
 * "15 h 40", "15h" / "às 15" para hora cheia. Mesma lógica de `mensagemFalaDeDia`,
 * pelo mesmo motivo (19/09): `entities.time` herdava a hora da consulta velha —
 * "Dia 22/09" virava 22/09 08:40 e ia para o PUT do reagendamento sem o paciente
 * ter escolhido hora nenhuma. Hora que ele disse em QUALQUER mensagem dele vale
 * (medido de 04 a 18/09: 7 remarcações boas tinham a hora dita antes do CPF).
 */
export function mensagemCitaHora(texto: unknown, hhmm: unknown): boolean {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return false;
  const h = String(parseInt(m[1], 10));
  const mm = m[2];
  // sem o comentário de metadados: "time=17:00" é do classificador, não do paciente (10/11)
  const t = semMetadados(texto).toLowerCase();
  // 15:40 / 15h40 / 15.40 / 15 h 40 — o 0 à esquerda é opcional ("08:40" ou "8:40")
  const comMinuto = new RegExp(`(?<![\\d/])0?${h}\\s*[:h.]\\s*${mm}(?!\\d)`);
  if (comMinuto.test(t)) return true;
  // hora cheia: "15h", "15hs", "às 15" (mas não "às 21/09" nem "15/09")
  if (mm === "00") {
    if (new RegExp(`(?<![\\d/])0?${h}\\s*h(?![\\d])`).test(t)) return true;
    // (?:^|\s) e não \b: "à" é letra acentuada e o \b do JS é ASCII (mesmo tropeço do "você")
    if (new RegExp(`(?:^|\\s)[aà]s\\s+0?${h}(?![\\d/:h.])`).test(t)) return true;
  }
  return false;
}

/**
 * A hora que o paciente escreveu, como "HH:MM", ou null (27/09, caso 
 * 25/09). A escolha na lista lia "9h", "9hs", "9 horas" e "15:40", mas não "9hrs"
 * nem "às 9": "28/09 as 9hrs" casava só o DIA, e a Julia devolvia a lista do dia
 * (um horário só) quatro vezes, até o freio de repetição transferir.
 * Aceita: "15:40", "15h40", "15 h 40", "9h", "9hs", "9hrs", "9hr", "9 horas",
 * "1040h", "às 9"/"as 9". Nunca lê dia ("28/09"), CPF ou telefone. Hora fora de
 * 6h–21h é descartada (a clínica atende das 8h às 18h; margem para quem erra).
 */
/**
 * A HORA FOI ESCOLHIDA PELO PACIENTE? (27/10, Tati Cury: "especialista em mão, semana que
 * vem" + CPF → cadastro → "Seu agendamento foi confirmado… 04/11 às 08:20", um horário que
 * ela nunca viu: a lista tinha sido montada e suprimida pelo anti-responso). Vale a hora
 * dita em qualquer mensagem dela nas últimas horas ("15:40", "as 16,00", "9;40") ou a da
 * vaga que a lista de espera ofereceu ("Abriu uma vaga com…" — o aceite é "quero").
 * Replay de 30 dias: 137 de 138 marcações da Julia tinham a hora dita pelo paciente; a única
 * que não tinha é a da Tati.
 */
export function horaEscolhidaPeloPaciente(textosDoPaciente: string[], textosDaJulia: string[], hhmm: string): boolean {
  const h = String(hhmm || "").trim();
  if (!/^\d{1,2}:\d{2}$/.test(h)) return false;
  const alvo = h.padStart(5, "0");
  const doPaciente = textosDoPaciente.some((t) => mensagemCitaHora(t, alvo) || horaDoTexto(t) === alvo);
  // Da Julia valem dois textos: a vaga da lista de espera (o aceite é "quero") e a reserva
  // ("Estou segurando o horário das…"), que só sai depois de o paciente ter escolhido — é
  // por ela que a opção única aceita com "pode ser esse" chega até a marcação (16/11).
  return doPaciente || textosDaJulia.some((t) => /Abriu uma vaga com|Estou segurando o horário das/.test(String(t || "")) && mensagemCitaHora(t, alvo));
}

/**
 * ACEITE DA OPÇÃO ÚNICA (16/11, Cassia 12/11). A lista tinha um horário só ("Horários
 * disponíveis em 19/11 (quinta): 15:40 — Qual horário prefere?"), ela respondeu "Pode ser
 * esse" e ouviu "Acho que não estou conseguindo te ajudar direito": a escolha na lista
 * exige a hora dita (regra de 19/09), e com uma opção só ninguém repete a hora. Vale só
 * quando a ÚLTIMA fala da clínica é a lista de UM horário; o que a paciente aceita é
 * exatamente o que leu. "Ok" e "obrigada" não escolhem; pergunta, número e pedido de tempo
 * também não.
 */
export function aceitaOpcaoUnica(texto: unknown): boolean {
  const bruto = semMetadados(texto).trim();
  // "ok" / "obrigada" o leitor de sim e não aceita como sim; aqui não escolhem horário.
  // Pergunta, número e pedido de tempo já não passam pelo leitor nem pela frase abaixo.
  if (!bruto || soAckOuAgradecimento(bruto)) return false;
  if (respostaSimOuNao(bruto) === "sim") return true;
  const t = stripAccents(bruto.toLowerCase())
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]/gu, " ")
    .replace(/[!.,;:]+/g, " ").replace(/\s+/g, " ").trim();
  return /^(?:(?:pode ser|quero|fico com|vou querer|vou ficar com|prefiro|pode marcar|pode agendar|pode confirmar|serve|aceito|marca|agenda) )?(?:ess[ea]|est[ea])(?: mesmo)?(?: (?:horario|dia|data))?(?: mesmo)?(?: (?:por favor|pf|pfv))?$/.test(t);
}

export function horaDoTexto(texto: unknown): string | null {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  const ok = (h: number, m: number): string | null =>
    h >= 6 && h <= 21 && m >= 0 && m <= 59 ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : null;
  // 15:40 · 9;40 (tecla vizinha) · 9::20 (tecla repetida)
  let m = t.match(/(?<![\d/])(\d{1,2})\s*[:;]{1,2}\s*(\d{2})(?!\d)/);
  if (m) return ok(+m[1], +m[2]);
  // 10.40hs · 9,20 hs — só com o "h" depois (sem ele é data ou valor)
  m = t.match(/(?<![\d/.,])(\d{1,2})[.,](\d{2})\s*h(?:rs?|s|oras?)?(?![a-z\d])/);
  if (m) return ok(+m[1], +m[2]);
  // 9h · 9hs · 9hrs · 9 horas · 15h40 · 15 h 40
  m = t.match(/(?<![\d/.,])(\d{1,2})\s*h(?:rs?|s|oras?)?\s*(\d{2})?(?![a-z\d])/);
  if (m) return ok(+m[1], m[2] ? +m[2] : 0);
  // 1040h
  m = t.match(/(?<![\d/])([01]?\d|2[0-3])([0-5]\d)\s*h(?:rs?|s)?(?![a-z\d])/);
  if (m) return ok(+m[1], +m[2]);
  // "8 40" · "27/11 , 8 40" (24/11): hora e minuto separados por espaço. Só quando a LINHA é
  // isso (com a data na frente, se houver) e o minuto é de agenda (00, 10, … 50) — "2 20" no
  // meio de uma frase é outra coisa. A lista voltou igual duas vezes e a ficha foi para a equipe.
  for (const linha of t.split(/[\r\n]+/)) {
    m = linha.trim().match(/^(?:(?:dia\s+)?\d{1,2}\s*\/\s*\d{1,2}(?:\s*\/\s*\d{2,4})?\s*,?\s*)?(?:[aà]s\s+)?(\d{1,2})\s+([0-5]0)$/);
    if (m && ok(+m[1], +m[2])) return ok(+m[1], +m[2]);
  }
  // "às 9" sem o h: não vale em pergunta ("conseguiria as 13?") nem em intervalo
  // ("o almoço das 13 às 14") — ali a hora não é a escolha do paciente.
  if (t.includes("?") || /\bd[ao]s?\s+\d{1,2}\s*(?:h\w*)?\s+(?:a|as)\s+\d/.test(t)) return null;
  // "Dia 6/10 as 16,00" (Keiko 05/10): vírgula ou ponto depois do "às" é hora
  m = t.match(/(?:^|\s)as\s+(\d{1,2})[.,](\d{2})(?![\d/])/);
  if (m) return ok(+m[1], +m[2]);
  m = t.match(/(?:^|\s)as\s+(\d{1,2})(?![\d/:;.,h])/);
  if (m) return ok(+m[1], 0);
  return null;
}

/**
 * HORA PEDIDA AGORA, SEM DIA (10/11, Elaine 05–06/11). "Algum dia às 17hs", "17:00 hs",
 * "Outra data as 17:00 hs", "Somente 17hs": a paciente pediu a hora sete vezes e recebeu
 * cinco vezes a mesma lista — os 4 primeiros horários de cada dia — e "não há horário às
 * 17h"; a equipe achou 16/11 às 17:00. Devolve a hora ("HH:MM") quando a mensagem atual
 * diz a hora e NÃO diz o dia (data, dia da semana ou período de datas); senão, null — com
 * dia dito, quem decide é o caminho de data + hora.
 */
export function horaPedidaSemDia(
  mensagemAtual: unknown,
  dia: { falouDeDia?: boolean; diaDaSemana?: number | null; temJanela?: boolean },
): string | null {
  if (dia.falouDeDia || dia.temJanela || (dia.diaDaSemana !== null && dia.diaDaSemana !== undefined)) return null;
  const t = stripAccents(semMetadados(mensagemAtual).toLowerCase());
  // "não consigo às 10h", "às 10 não posso": a hora é a que NÃO serve
  if (/\bnao\s+(?:consigo|posso|vou|irei|conseguirei|poderei|da|vai\s+dar|tenho\s+como)\b/.test(t)) return null;
  // faixa ou período não é hora exata: "a partir das 14", "depois das 16h", "até as 10", "de manhã"
  if (/\b(?:a\s+partir|depois|antes|ate|apos|entre)\s+(?:d?[ao]s?\s+)?\d|\b(?:manha|tarde|noite|cedo|almoco)\b/.test(t)) return null;
  return horaDoTexto(mensagemAtual);
}

/**
 * "Não tenho" em resposta a "Você tem preferência por algum deles?" (27/09, caso
 * Manuela 24/09). A Julia listou os três especialistas em joelho e perguntou a
 * preferência; "Não tenho" e depois "não tenho preferência de profissional" caíam
 * no médico antigo grudado e o freio de repetição transferiu. Resposta curta de
 * "tanto faz" à pergunta da preferência = buscar em todos os da especialidade.
 */
// PEDIU OUTRO MÉDICO — OU QUALQUER UM (15/11/2026)
// Rosana (12/11 09:01): dor no cotovelo, "Nao teria outro ortopedista pra hoje?". A regra
// só conhecia "outro médico/doutor/profissional": a Julia repetiu a agenda do mesmo médico,
// caiu em "não estou conseguindo te ajudar" e a paciente resolveu em outro lugar. Mesmo
// pedido sem resposta em 27/10 (Renata, Guilherme) e 04/11 (Pedro, Jéssica, Ana Paula).
// "tanto faz o DIA" continua falando do dia: quem chama confere antes de limpar o médico.
const _OUTRO_MEDICO_RE =
  /\b(outr[oa]s?\s*(medi[cd][oa]s?|doutor(a|es)?|dr[a]?|profissiona(l|is)|ortopedistas?|especialistas?)|qualquer\s*(medic[oa]|doutor[a]?|dr[a]?|profissional|ortopedista|especialista|um)|pode\s*ser\s*outro|tanto\s*faz|nao\s*tenho\s*preferencia|mais\s*rapido\s*possivel|(com\s+)?quem\s+(tiver|estiver)\s+(disponivel|vaga|horario|livre))\b/;

export function pedeOutroMedico(texto: unknown): boolean {
  return _OUTRO_MEDICO_RE.test(stripAccents(semMetadados(texto).toLowerCase()));
}

/**
 * "ALGUM ESPECIALISTA EM PÉ", "ALGUM MÉDICO QUE ATENDA HOJE" (16/11). Quem pede "algum"
 * médico não escolheu um: quer qualquer um da área. Com um médico no contexto (da conversa
 * de dias atrás, ou o que o classificador supôs), a busca ficava só nele — "tem horário com
 * algum especialista em pé pra dia 12/11?" → "Em 12/11 não encontrei horário livre com
 * Ricardo" (Igor 11/11, laço), "Tem algum médico que possa me atender hoje pela manhã?" →
 * "Luiz Gustavo não tem horário, nem nos 7 dias seguintes" (03/11). 12 em 60 dias. A área
 * dita na mensagem continua valendo; só o médico sai.
 */
export function pedeQualquerMedicoDaArea(texto: unknown): boolean {
  // "medido" é erro de digitação de "médico" (17/11, Rochelle: "Tem algum outro medido amanha ?")
  return /\balgum(?:a)? (?:outr[oa] )?(?:medi[cd][oa]|doutor[a]?|dr[a]?\b|especialista|ortopedista|profissional)\b/
    .test(stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " "));
}

/**
 * O paciente escreveu o nome deste médico NESTA mensagem? Compara pelo começo de cada parte
 * do nome (4 letras), para valer "Cristhian" por Cristian e "Mioto" por Miotto. Na dúvida
 * responde que sim — quem chama só tira o médico quando o nome não aparece de jeito nenhum.
 */
export function medicoDitoNaMensagem(texto: unknown, nomeDoMedico: unknown): boolean {
  const palavras = stripAccents(semMetadados(texto).toLowerCase()).split(/[^a-z]+/).filter((p) => p.length >= 4);
  const partes = stripAccents(String(nomeDoMedico || "").toLowerCase())
    .split(/[^a-z]+/)
    .filter((p) => p.length >= 4 && !["doutor", "doutora", "medico", "medica"].includes(p));
  if (!partes.length) return true;
  return partes.some((p) => palavras.some((w) => w.slice(0, 4) === p.slice(0, 4)));
}

/**
 * CAMPO LIMPO DE PROPÓSITO NÃO VOLTA DO HISTÓRICO (16/11). A recuperação de contexto repõe
 * cada campo vazio a partir das mensagens das últimas 48 h. Quando o paciente dispensava o
 * médico ("outro médico", "pode ser outro"), a limpeza valia só para aquela mensagem: na
 * seguinte, o médico dispensado voltava de uma mensagem mais antiga — em 7 dos 20 pedidos
 * de outro médico em 60 dias (Rosana 12/11, perdida; Igor 11/11). Vale o mesmo para a data
 * apagada por "tanto faz o dia" e para data e hora apagadas na troca de médico.
 * A limpeza fica gravada na mensagem (`limpos`), e a recuperação não passa dela: recebe as
 * mensagens da mais recente para a mais antiga e devolve, para cada campo que falta, o
 * valor mais recente — parando no ponto em que o campo foi limpo.
 */
export function recuperarDoHistorico(
  faltando: readonly string[],
  mensagens: Array<{ entidades: Record<string, unknown> | null | undefined; fechaAgenda?: boolean }>,
  camposDeAgenda: ReadonlySet<string>,
): Record<string, string> {
  const achados: Record<string, string> = {};
  const bloqueados = new Set<string>();
  let passouDeMarcacao = false;
  for (const m of mensagens || []) {
    const ent = (m?.entidades || {}) as Record<string, unknown>;
    if (m?.fechaAgenda) passouDeMarcacao = true;
    for (const k of faltando) {
      if (k in achados || bloqueados.has(k)) continue;
      if (passouDeMarcacao && camposDeAgenda.has(k)) continue;
      if (ent[k]) achados[k] = String(ent[k]);
    }
    // o que ESTA mensagem limpou não volta de mensagens mais antigas que ela
    const limpos = Array.isArray(ent.limpos) ? (ent.limpos as unknown[]) : [];
    for (const k of limpos) bloqueados.add(String(k));
    if (faltando.every((k) => k in achados || bloqueados.has(k))) break;
  }
  return achados;
}

/**
 * O MÉDICO QUE O PACIENTE DISPENSOU, enquanto a dispensa vale (16/11). Recebe as falas
 * anteriores do paciente, da mais recente para a mais antiga. A dispensa ("outro médico",
 * "algum especialista") vale até ele escolher um médico: se uma fala mais nova já tem
 * médico, não há dispensa em vigor. Devolve o nome dispensado (o gravado na limpeza ou, sem
 * ele, o último médico de antes dela) ou "". Serve para o caso em que o MODELO copia do
 * histórico justamente o médico dispensado: só ESSE sai; outro médico, escolhido na lista
 * da área sem dizer o nome ("13/11 às 14:40"), fica.
 */
export function medicoDispensadoEmVigor(anteriores: Array<{ entidades: Record<string, unknown> | null | undefined }>): string {
  const lista = anteriores || [];
  for (let i = 0; i < lista.length; i++) {
    const ent = (lista[i]?.entidades || {}) as Record<string, unknown>;
    if (String(ent.doctor_name || "").trim()) return "";
    if (Array.isArray(ent.limpos) && (ent.limpos as unknown[]).includes("doctor_name")) {
      const gravado = String(ent.medico_dispensado || "").trim();
      if (gravado) return gravado;
      for (let j = i + 1; j < lista.length; j++) {
        const antes = String((lista[j]?.entidades as Record<string, unknown> | undefined)?.doctor_name || "").trim();
        if (antes) return antes;
      }
      return "";
    }
  }
  return "";
}

export function semPreferenciaDeMedico(mensagem: unknown, ultimaPerguntaDaJulia: unknown): boolean {
  const perg = stripAccents(String(ultimaPerguntaDaJulia || "").toLowerCase());
  if (!/preferencia por algum|qual (?:deles|delas|dos dois|das duas)|com qual (?:deles|delas|dos dois)|qual (?:medico|profissional|especialista) (?:voce )?prefere/.test(perg)) return false;
  const t = stripAccents(String(mensagem || "").toLowerCase()).trim();
  return /^(?:nao(?:\s+tenho)?(?:\s+preferencia)?|nenhum|nenhuma|tanto\s+faz|qualquer(?:\s+um|\s+uma)?|indiferente|sem\s+preferencia|pode\s+ser\s+qualquer(?:\s+um|\s+uma)?|o\s+que\s+tiver(?:\s+antes)?|quem\s+tiver(?:\s+antes)?)[\s.,!]*$/.test(t);
}

// LISTA DE ESPERA PARA QUEM JÁ TEM CONSULTA (27/09, caso Cristal 25/09) ─────────
// A entrada na lista só aceitava o "convite" gravado quando a Julia marca (24 h).
// A Cristal tinha consulta com o Dr. Lucas em 05/10, marcada antes, pediu a lista
// e ouviu "primeiro precisamos garantir um horário"; a conversa virou remarcação
// e a Julia disse "vou registrar dessa forma" sem registrar nada. Agora, sem
// convite, a Julia pede o CPF e procura a consulta futura no Amigo (só leitura).
export const MARCA_CPF_LISTA = "localizo a consulta que você já tem";
export const TEXTO_PEDE_CPF_LISTA =
  "Para entrar na lista de espera, preciso de uma consulta marcada — aí, se abrir uma vaga antes, eu antecipo. 😊 " +
  `Se você já tem consulta, me passa o seu CPF que eu ${MARCA_CPF_LISTA}; se ainda não tem, me diga o médico que eu vejo a agenda.`;
export const TEXTO_SEM_CONSULTA_PARA_LISTA =
  "Não encontrei consulta futura no seu CPF. 🙏 Para entrar na lista de espera, primeiro marcamos um horário — " +
  "me diga o médico que você procura que eu vejo a agenda!";

/** A consulta futura que serve de base para a lista: a do médico pedido, senão a mais próxima. */
export function consultaParaLista(
  atendimentos: Array<Record<string, unknown>>,
  hojeISO: string,
  medicoPedido?: string | null,
): { doctor_id: string; doctor_name: string; booked_date: string } | null {
  const futuras = (Array.isArray(atendimentos) ? atendimentos : [])
    .filter((a) => {
      const st = String(a.status || "").toLowerCase();
      if (st === "cancelled" || st === "cancelado" || a.canceled === true || a.canceled === "true") return false;
      const dia = String(a.start_date || a.date || "").split(" ")[0].split("T")[0];
      return !!dia && dia >= hojeISO;
    })
    .map((a) => {
      const u = (a.user || {}) as Record<string, unknown>;
      return {
        doctor_id: String(a.user_id || u.id || ""),
        doctor_name: String(a.doctor_name || a.user_name || u.name || ""),
        booked_date: String(a.start_date || a.date || "").split(" ")[0].split("T")[0],
      };
    })
    .filter((c) => c.doctor_id && c.doctor_name)
    .sort((x, y) => x.booked_date.localeCompare(y.booked_date));
  if (futuras.length === 0) return null;
  const pedido = stripAccents(String(medicoPedido || "").toLowerCase()).replace(/^(dr|dra|doutor|doutora)\.?\s+/, "").trim();
  if (pedido) {
    const primeiro = pedido.split(/\s+/)[0];
    const doPedido = futuras.find((c) => stripAccents(c.doctor_name.toLowerCase()).includes(primeiro));
    if (doPedido) return doPedido;
  }
  return futuras[0];
}

/**
 * O nome do CADASTRO achado pelo telefone só vira tratamento quando o nome do
 * WhatsApp concorda com ele (27/09). O telefone é da família: a Julia chamou a Bel
 * de "Arthur", a Juliana de "Matheus" e a Carolina de "Jonilson" (24–25/09) — o
 * número estava na ficha de outra pessoa. Concorda = um nome do WhatsApp é o
 * primeiro nome do cadastro, ou um começa pelo outro ("Dani" / "Daniela").
 * WhatsApp sem nome (emoji, ponto) não contradiz: vale o cadastro.
 * Devolve o primeiro nome do cadastro, ou "" (sem vocativo).
 */
export function nomeParaTratamento(nomeDoCadastro: unknown, nomeDoWhatsApp: unknown): string {
  const cad = stripAccents(String(nomeDoCadastro || "").toLowerCase()).match(/[a-z]+/g) || [];
  const primeiro = cad[0] || "";
  if (primeiro.length < 2) return "";
  const original = String(nomeDoCadastro || "").trim().split(/\s+/)[0] || "";
  const bonito = original ? original.charAt(0).toUpperCase() + original.slice(1).toLowerCase() : "";
  const zap = (stripAccents(String(nomeDoWhatsApp || "").toLowerCase()).match(/[a-z]+/g) || []).filter((w) => w.length >= 2);
  if (zap.length === 0) return bonito;
  const concorda = zap.some((w) => w === primeiro || (w.length >= 3 && (primeiro.startsWith(w) || w.startsWith(primeiro))));
  return concorda ? bonito : "";
}

/**
 * Data de nascimento → "YYYY-MM-DD", ou null se não for uma data de nascimento
 * possível (27/09). O cadastro só entendia "DD/MM/AAAA" e "AAAA-MM-DD": "18101983"
 * (Andréa, 25/09) virava 1900-01-01 em silêncio, e "09/03/1054" (Kurwenlucia,
 * 25/09) foi aceito. Aceita também 8 dígitos, ponto e ano com 2 dígitos; recusa
 * dia inexistente, ano antes de 1900 e data no futuro.
 */
const MESES_NASC: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

export function dataDeNascimentoISO(texto: unknown, hojeISO: string): string | null {
  const extenso = stripAccents(String(texto ?? "").toLowerCase()).match(/^\s*(\d{1,2})\s*(?:de\s*)?([a-z]+)\s*(?:de\s*)?(\d{4})\s*$/);
  const t = String(texto ?? "").trim().replace(/\s+/g, "");
  let d = 0, m = 0, y = 0;
  let r = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (extenso && MESES_NASC[extenso[2]]) { d = +extenso[1]; m = MESES_NASC[extenso[2]]; y = +extenso[3]; }
  else if (r) { y = +r[1]; m = +r[2]; d = +r[3]; }
  else if ((r = t.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2}|\d{4})$/))) { d = +r[1]; m = +r[2]; y = +r[3]; }
  else if ((r = t.match(/^(\d{2})(\d{2})(\d{4})$/))) { d = +r[1]; m = +r[2]; y = +r[3]; }
  else return null;
  const anoHoje = +hojeISO.slice(0, 4);
  if (y < 100) y += y > anoHoje % 100 ? 1900 : 2000;
  if (y < 1900 || m < 1 || m > 12 || d < 1) return null;
  const diasNoMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d > diasNoMes) return null;
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return iso <= hojeISO ? iso : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// "NÃO ENCONTREI" NÃO É INSTABILIDADE (19/09)
// ─────────────────────────────────────────────────────────────────────────────
// Status "failed" fazia o modelo dizer "tivemos uma instabilidade" (regra FALHA
// TÉCNICA do prompt) para o que era só um cadastro sem consulta futura ou um CPF
// digitado errado — 9 + 3 + 4 casos de 04 a 18/09, cada um seguido de
// transferência por "instabilidade" que não existiu. Texto fixo, sem reescrita:
// diz o que houve e o próximo passo. "Vou passar para a nossa equipe" casa a
// PROMESSA_DE_HUMANO_RE de propósito — é ela que faz a transferência acontecer.
export const TEXTO_SEM_CONSULTA_FUTURA =
  "Não encontrei nenhuma consulta futura no seu CPF aqui no sistema. Vou passar para a nossa equipe conferir e te responder por aqui.";
export const TEXTO_SEM_CONSULTA_PARA_CANCELAR =
  "Não encontrei nenhuma consulta futura no seu CPF para cancelar. Vou passar para a nossa equipe conferir e te responder por aqui.";
// O AMIGO NÃO ACEITOU A TROCA DE UMA CONSULTA MARCADA PELA EQUIPE (10/11, André: 05/11
// "Dia 23/11 as 9:20" e "23/11 as 9:40", 06/11 de novo — os três recusados com "O horário
// selecionado não está disponível"). A consulta tinha um tipo que a API do robô não expõe
// (478248); a lista veio da agenda da CONSULTA do mesmo médico e o PUT recusou todos.
// "Alguém pegou antes — me diga outra data" era falso e virava laço (freio de repetição,
// "Atendente", 2 h de espera). Quem remarca essa é a equipe, pela tela do Amigo. Casa a
// PROMESSA_DE_HUMANO_RE de propósito: é a rede da promessa que transfere. Sem "consegui
// remarcar": a guarda de confirmação falsa lê "consegui <verbo>" sem olhar o "não" e
// trocaria o texto por "Quase concluí seu agendamento!".
export const TEXTO_REMARCACAO_NAO_ACEITA =
  "Não foi possível mudar esse horário por aqui — o sistema da agenda não aceitou a troca da sua consulta. 🙏 Vou passar para a nossa equipe remarcar para você.";

/**
 * A mensagem não traz destino nenhum — nem número, nem dia, nem período? Na resposta à
 * confirmação, "Remarcar" e "Não conseguirei ir" começam pela lista dos próximos horários:
 * a data e a hora que a recuperação de contexto trouxe da conversa de ontem não são a
 * escolha de hoje (André, 06/11: "Remarcar" foi direto para o PUT com o 23/11 da véspera).
 */
export function semDestinoNoTexto(texto: unknown): boolean {
  const t = semMetadados(texto);
  if (/\d/.test(t)) return false;
  return !/(?<![\p{L}])(?:amanh[ãa]|hoje|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo|semana|m[êe]s|manh[ãa]|tarde|noite|cedo|janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?![\p{L}])/iu.test(t);
}
/** CPF sem cadastro: pede para conferir os números, sem prometer gente ainda. */
export function textoCpfNaoEncontrado(cpf?: unknown): string {
  const d = String(cpf || "").replace(/\D/g, "");
  const fmt = d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : "";
  return `Não encontrei cadastro com ${fmt ? `o CPF ${fmt}` : "esse CPF"}. Pode conferir os números e me mandar de novo? Se preferir, me diga o nome completo que eu passo para a equipe.`;
}

// "NÃO TENHO NADA ANTES DISSO" SÓ PARA QUEM PEDIU ANTES (22/09)
// ─────────────────────────────────────────────────────────────────────────────
// Quando o fluxo gera a MESMA lista de horários de 30 min atrás, o webhook troca
// a repetição por "esses são os primeiros horários — não tenho nada antes disso"
// (caso Déa, 06/07). Só que de 04 a 21/09 isso saiu 8 vezes e em 5 o paciente
// tinha perguntado outra coisa: "Qual o valor da consulta?", "Ele é de ombro?",
// "Seria especialidade coluna?", "prefiro para outubro, quais datas ele tem" — a
// Elaine (21/09) pediu o mês SEGUINTE e ouviu que não havia nada ANTES. A frase
// antiga fica para quem pediu algo mais cedo; para o resto, um texto que não
// afirma nada e pede a data. Entender "outubro" e "quinta ou sexta" é o item 6,
// fora deste conserto.
const PEDE_MAIS_CEDO_RE =
  /\b(antes|mais\s+(cedo|pr[oó]xim[oa]s?|perto|r[aá]pido|recentes?)|nada\s+(mais\s+)?cedo|primeir[oa]s?\s+(hor[aá]rio|data|vaga)|(essa|esta|nessa|nesta)\s+semana|hoje|amanh[aã]|urgente|s[oó]\s+(no\s+)?(fim|final)\s+do\s+m[eê]s|(t[aã]o|muito)\s+longe|demora)(?![\p{L}])/iu;

// OUTROS MÉDICOS DA MESMA ÁREA (29/10, "Melhorias para a Julia" prioridade alta: Karina
// pediu "antes do dia 31" e recebeu duas vezes a mesma lista do Dr. Cristian — a equipe
// achou outro médico para o dia seguinte). Área = as partes do corpo da subespecialidade
// ("Quadril, Pé e Tornozelo" → quadril, pe, tornozelo); "Geral" e nutrologia não contam.
export function partesDaArea(sub: unknown): string[] {
  return stripAccents(String(sub ?? "").toLowerCase())
    .split(/,|\be\b|\//)
    .map((p) => p.replace(/[^a-z ]/g, "").trim())
    .filter((p) => p && p !== "geral" && !/nutrolog|performance/.test(p));
}
export function medicosDaMesmaArea<T extends { doctor_id: string; doctor_name: string; subspecialty: string | null; is_schedulable: boolean }>(
  subDoAtual: unknown,
  todos: T[],
  idDoAtual: string,
): T[] {
  const area = new Set(partesDaArea(subDoAtual));
  if (!area.size) return [];
  return todos.filter((d) => d.is_schedulable && String(d.doctor_id) !== String(idDoAtual) && partesDaArea(d.subspecialty).some((p) => area.has(p)));
}
/**
 * O PRAZO EM QUE OUTRO MÉDICO DA ÁREA AJUDA (16/11). Quando o dia ou a janela pedida não tem
 * vaga com o médico, a Julia mostra os próximos horários dele e, se houver, outros médicos
 * da mesma área. O prazo desses outros era calculado em cada ponto, e na escada estava
 * errado dos dois lados:
 *  - para um DIA pedido ("dia 30/11") começava em HOJE: oferecia 19/11 a quem pediu 30/11;
 *  - terminava no último dia pedido: quem pediu 12/11 e só teria o médico em 16/11 não ficava
 *    sabendo do colega com vaga em 13/11 (Igor, 11/11).
 * O prazo certo vai do primeiro dia pedido até a véspera do primeiro horário que a Julia
 * está oferecendo com o médico pedido — é ali que outro médico atende ANTES. Se o que ela
 * oferece é anterior ao pedido (agenda ainda não aberta), vale a janela pedida. "Tem antes?"
 * sem janela: de hoje até a véspera do primeiro horário oferecido.
 */
export function prazoDosOutrosDaArea(a: {
  janela: Pick<JanelaDeDatas, "inicio" | "fim" | "datas"> | null;
  janelaNaoAtendida: boolean;
  pediuAntes: boolean;
  primeiraOferecida: string;
  hojeISO: string;
}): { ini: string; fim: string } | null {
  const iso = (d: unknown) => (/^\d{4}-\d{2}-\d{2}/.test(String(d || "")) ? String(d).slice(0, 10) : "");
  const oferecida = iso(a.primeiraOferecida);
  const vespera = oferecida ? addDaysToISO(oferecida, -1) : "";
  if (a.janelaNaoAtendida && a.janela) {
    const datas = (a.janela.datas || []).map(iso).filter(Boolean).sort();
    let ini = datas[0] || iso(a.janela.inicio) || a.hojeISO;
    if (ini < a.hojeISO) ini = a.hojeISO;
    const fimPedido = datas[datas.length - 1] || iso(a.janela.fim);
    if (!fimPedido) return null;
    const fim = vespera && vespera > fimPedido ? vespera : fimPedido;
    return ini <= fim ? { ini, fim } : null;
  }
  if (a.pediuAntes && vespera && a.hojeISO <= vespera) return { ini: a.hojeISO, fim: vespera };
  return null;
}

export function textoOutrosMedicosDaArea(achados: Array<{ medico: string; rotulo: string; slots: string[] }>): string {
  if (!achados.length) return "";
  return "\n\nCom outros médicos da mesma área, antes disso:\n" +
    achados.map((a) => `• ${a.medico} — ${a.rotulo}: ${a.slots.join(", ")}`).join("\n") +
    "\n\nSe algum servir, me diga o médico e o horário.";
}

// ─── "OUTRA DATA" SEM DIZER QUAL (16/11) ─────────────────────────────────────
// "Outra data", "Tem outra data?", "Não consigo essas datas": o paciente recusa as datas que
// a Julia mostrou e não diz qual quer. Saía a MESMA lista (ou "me diga qual data") e, na
// repetição, o laço — 24 vezes em 60 dias. A resposta certa são as datas DEPOIS das que ele
// já viu: o pedido vira a janela "depois de dd/mm" e segue pela escada que já existe (lista,
// "a agenda ainda não abriu", outros médicos da área). Quem diz a data, o dia, o período ou
// pede "antes" não entra aqui — o leitor da janela e o "tem antes?" cuidam.
const _OUTRA_DATA_RE =
  /\b(?:outr[ao]s? (?:datas?|dias?|opcao|opcoes)|(?:tem|teria|tem mais|teria mais|ha|haveria|alguma) outr[ao]s? (?:datas?|dias?|opcao|opcoes)|mais (?:datas|dias|opcoes)|nao (?:consigo|posso|da|vou conseguir|tenho como)(?: ir)? (?:em )?(?:ness[ea]s?|ess[ea]s?|nest[ea]s?|est[ea]s?)(?: (?:datas?|dias?))?|nenhum[a]? (?:dess[ea]s|dest[ea]s)|ess[ea]s? (?:datas?|dias?) (?:nao|eu nao)|mais (?:pra|para) (?:frente|a frente))\b/;
export function pedeOutraData(texto: unknown): boolean {
  const bruto = semMetadados(texto).trim();
  if (!bruto || bruto.length > 90) return false;
  const t = stripAccents(bruto.toLowerCase()).replace(/[.!,;:]+/g, " ").replace(/\s+/g, " ").trim();
  if (!_OUTRA_DATA_RE.test(t)) return false;
  // quem pede antes já tem resposta própria ("não tenho nada antes… lista de espera")
  if (pedeHorarioMaisCedo(bruto)) return false;
  // "outro dia às 15h", "outra data, 20/11": disse a hora ou a data — segue o fluxo normal
  return !horaDoTexto(bruto) && !/\d{1,2}\s*\/\s*\d{1,2}/.test(bruto);
}

// A LISTA QUE A JULIA MOSTROU, GUARDADA NA MENSAGEM ENVIADA (16/11, etapa 2, parte B).
// Até aqui, "que datas o paciente já viu?" era respondido lendo o TEXTO da lista de volta
// (datasDaLista, abaixo). O texto muda — saudação na frente, aviso no meio, o modelo
// reescrevendo — e a leitura quebra junto. A ação agora devolve a lista em
// `schedulingContext.pendente`, que vai para `ai_entities` da mensagem enviada, do mesmo
// jeito que a reserva (`pendente: { tipo: "reserva" }`, 15/11). Quem precisa lê daqui e só
// cai no texto quando a mensagem é antiga.
export interface ListaMostrada {
  tipo: "lista";
  medico: string;
  datas: Array<{ data: string; horas: string[] }>;
}
export function pendenteDaLista(medico: unknown, datas: ReadonlyArray<{ date?: unknown; slots?: unknown }>): ListaMostrada {
  return {
    tipo: "lista",
    medico: String(medico ?? "").trim(),
    datas: (datas || [])
      .map((d) => ({
        data: String(d?.date ?? "").slice(0, 10),
        horas: Array.isArray(d?.slots) ? (d.slots as unknown[]).map((h) => String(h)).filter((h) => /^\d{2}:\d{2}$/.test(h)) : [],
      }))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.data) && d.horas.length > 0),
  };
}
/** As datas (ISO, em ordem) da lista gravada; vazio se a mensagem não guardou uma lista. */
export function datasDaListaGravada(pendente: unknown): string[] {
  const p = pendente as { tipo?: unknown; datas?: unknown } | null | undefined;
  if (!p || p.tipo !== "lista" || !Array.isArray(p.datas)) return [];
  return [...new Set((p.datas as Array<{ data?: unknown }>).map((d) => String(d?.data ?? "")).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
}

/** As datas (ISO, em ordem) de uma lista "dd/mm (dia): hh:mm, …" que a Julia mandou. */
export function datasDaLista(texto: unknown, hojeISO: string): string[] {
  const ano = Number(String(hojeISO).slice(0, 4));
  const datas = new Set<string>();
  for (const m of String(texto ?? "").matchAll(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?[ \t]*\([^)]+\)[ \t]*:[ \t]*\d{1,2}\s*[:h]\s*\d{2}/g)) {
    const dd = Number(m[1]), mm = Number(m[2]);
    if (!(dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12)) continue;
    let aa = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : ano;
    let iso = `${aa}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    // lista de dezembro lida em janeiro (ou o contrário): a data sem ano é a mais próxima à frente
    if (!m[3] && iso < addDaysToISO(hojeISO, -60)) { aa += 1; iso = `${aa}${iso.slice(4)}`; }
    datas.add(iso);
  }
  return [...datas].sort();
}

/** A janela "depois das datas que eu já te mostrei" (60 dias à frente, como "a partir de"). */
export function janelaDepoisDaLista(ultimaDataMostrada: string): JanelaDeDatas | null {
  const d = String(ultimaDataMostrada || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return {
    inicio: addDaysToISO(d, 1),
    fim: addDaysToISO(d, 61),
    diasDaSemana: null,
    datas: null,
    qualquerData: false,
    rotulo: `depois de ${d.slice(8, 10)}/${d.slice(5, 7)}`,
    rotuloDias: "",
  };
}

// ─── A HORA DITA PARA UM DIA NÃO VALE PARA OUTRO (16/11) ──────────────────────
// A recuperação de contexto devolve data, hora e médico campo a campo: a hora que o
// paciente escolheu para um dia grudava no dia seguinte que ele pedia. "Quarta, 25/11 às
// 14h" e depois "Há alguma opção no dia 23/11?" → "O horário 14:00 não está disponível em
// 23/11" (Dani 11/11, virou laço); "Teria amanhã às 9:40?" e depois "só posso até sexta" →
// reserva das 09:40 num dia que ele não pediu (20/10). 9 mensagens em 60 dias. A fala mais
// recente que citou a hora decide: se ela era sobre OUTRO dia, a hora não acompanha, e o
// fluxo lista os horários do dia pedido. Dita agora, ou dita sem dia, continua valendo.
export function horaDitaParaOutroDia(
  mensagemAtual: unknown,
  falasAnteriores: Array<{ texto: unknown; data?: unknown }>, // do paciente, da mais recente para a mais antiga
  hhmm: unknown,
  dataAtualISO: unknown,
): boolean {
  const h = String(hhmm || "").trim();
  const dia = String(dataAtualISO || "").slice(0, 10);
  if (!/^\d{1,2}:\d{2}$/.test(h) || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const alvo = h.padStart(5, "0");
  const cita = (t: unknown) => mensagemCitaHora(t, alvo) || horaDoTexto(t) === alvo;
  if (cita(mensagemAtual)) return false;
  for (const f of falasAnteriores || []) {
    if (!cita(f.texto)) continue;
    const d = String(f.data ?? "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== dia;
  }
  return false;
}

export function pedeHorarioMaisCedo(texto: unknown): boolean {
  const t = typeof texto === "string" ? texto : "";
  if (!t.trim()) return false;
  return PEDE_MAIS_CEDO_RE.test(t);
}

export function textoMesmaLista(nomeDoMedico: string, pediuMaisCedo: boolean): string {
  const medico = String(nomeDoMedico || "o médico").trim() || "o médico";
  if (pediuMaisCedo) {
    return `Infelizmente esses que te passei são os primeiros horários disponíveis do(a) ${medico} — não tenho nada antes disso. 🙏 Algum deles te atende? Se quiser, também te coloco na *lista de espera*: se abrir uma vaga antes, te aviso por aqui.`;
  }
  return `Esses são os horários que encontrei com ${medico} para os próximos dias. Se você quer outra data ou outro período, me diga qual (por exemplo, "05/10" ou "semana que vem à tarde") que eu confiro a agenda. 🙏`;
}

// ─────────────────────────────────────────────────────────────────────────────
// SAUDAÇÃO PURA: CONSUMO GULOSO, NÃO UM REGEX DE UMA LINHA (auditoria 01/09)
// ─────────────────────────────────────────────────────────────────────────────
// O PURE_GREETING_RE aceitava UM token de saudação mais, no máximo, o sufixo
// "tudo bem". Qualquer vírgula, ponto, emoji ou segundo token derrubava — e a
// mensagem ia parar no LLM, voltava rotulada 'unknown' e virava combustível do
// disjuntor. Em 7 dias, 49 saudações caíram assim:
//
//   "Olá, tudo bem?"        a vírgula quebra
//   "Bom.dia"               o ponto quebra
//   "Oi, bom dia!"          dois tokens
//   "Oeeee boa tarde 🌞"    "Oeeee" não casa /oi+e?/ e o emoji sobra
//   "Olá Bom dia Tudo bem?" três tokens
//
// A saída é normalizar e ir COMENDO token de saudação enquanto houver. Se no fim
// não sobrou nada, era saudação. Se sobrou qualquer coisa ("Oi, quero agendar"),
// não era — e vai para o LLM como sempre.
// "Ótimo!" sozinho não é cumprimento (15/12, Mariana Fiore 14/12: "Ótimo!" no meio da marcação
// ouviu "Oi de novo! Em que posso te ajudar?"). Este token só vale junto de outro: "Bem e vc?"
// segue cumprimento. Em 60 dias mudam 17 mensagens: "Ótimo" (15), "Bem?" e "Tudo".
const _SO_RESPOSTA_DE_SAUDACAO = /^(bem|otimo|otima|tudo)\b/;
const _TOKENS_DE_SAUDACAO: RegExp[] = [
  /^(bom\s+dia|boa\s+tarde|boa\s+noite|boa\s+madrugada|otima\s+tarde|otimo\s+dia)\b/,
  /^(ola+|oi+e*|oie+|oe+|opa+|hey+|hi+|hello+|e\s*ai+|fala+|salve+)\b/,
  /^(tudo\s+(bem|bom|certo|otimo|joia)|td\s+(bem|bom)|como\s+vai|como\s+esta)\b/,
  /^(voltei|estou\s+de\s+volta|de\s+novo|novamente|outra\s+vez)\b/,
  _SO_RESPOSTA_DE_SAUDACAO,               // "Bem e vc?", "Tudo?"
  /^(e\s+(vc|voce|voces|ai))\b/,          // "e vc?"
  /^(com\s+voce|contigo|por\s+ai)\b/,     // "...e com você?"
  /^(dr|dra|doutor|doutora|equipe|pessoal|gente)\b/, // vocativo: "Oi equipe"
];

/**
 * A mensagem é SÓ cumprimento, sem pedido nenhum?
 *
 * Come tokens de saudação da esquerda para a direita; sobrou texto, não é pura.
 * Conservadora de propósito: na dúvida devolve false e a mensagem segue para o
 * classificador, que é o comportamento de hoje.
 */
export function ehSaudacaoPura(texto: unknown): boolean {
  let t = stripAccents(String(texto ?? "").toLowerCase())
    // emoji, pontuação e símbolos viram espaço — é a pontuação que derrubava
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return false;
  if (t.length > 60) return false; // saudação de verdade é curta

  let mudou = true;
  let cumprimento = false;
  while (mudou && t) {
    mudou = false;
    for (const re of _TOKENS_DE_SAUDACAO) {
      const m = t.match(re);
      if (m) {
        t = t.slice(m[0].length).trim();
        mudou = true;
        if (re !== _SO_RESPOSTA_DE_SAUDACAO) cumprimento = true;
        break;
      }
    }
  }
  return t.length === 0 && cumprimento;
}

// ============================================================================
// horaDoSlot — a hora de um slot do calendário do Amigo, venha na chave que vier.
// ============================================================================
// O /calendar devolve cada vaga assim:
//   {"start":"09:00","end":"09:20","timegrid_id":…,"user_id":…,"event_id":…}
// A chave é "start". Três leitores no index.ts (o do auto-agendamento pós-cadastro,
// o retry dele e o de duplicidade) liam apenas start_time/startTime/time — as três
// inexistentes — e portanto coletavam ZERO horários sempre. Medido em 01/09: 6
// auto-agendamentos após cadastro, 5 abortados com "retry também vazio", 0 vagas
// lidas. Toda paciente recém-cadastrada ouvia que o horário escolhido tinha sumido
// (caso Nirya 01/09 21:20, caso Cecilia 14:48, caso das 14:57) — e o horário
// continuava livre na agenda.
//
// ============================================================================
// horariosDoCalendario — UMA leitura da agenda do Amigo (16/11/2026, etapa 2, parte B)
// ============================================================================
// O `calendar?place_id=&event_id=&user_id=` devolve a agenda da CLÍNICA INTEIRA, seja qual
// for o médico pedido (medido em 16/11: as 18 respostas — 9 médicos × 2 tipos de consulta —
// são idênticas: 65 dias, 10 médicos, 2.327 vagas). Quem separa por médico é quem lê.
//
// Essa leitura estava copiada em NOVE pontos do index.ts (lista de datas, horários do dia,
// busca com vários médicos, remarcação, três conferências do cadastro…), cada cópia com um
// conjunto diferente de proteções: três não tinham a regra do bloco sem médico, duas não
// liam o formato alternativo, e as do cadastro passaram meses lendo a chave errada (ver
// horaDoSlot, abaixo). Agora há uma leitura só, com todas:
//   • a chave do dia: date | day | data;
//   • vagas por médico em slotsByUser (e as três outras grafias), filtradas pelo médico;
//   • FAIL-CLOSED (30/06, conversa 76): bloco sem identificação de médico numa resposta com
//     vários médicos não é de ninguém — fica de fora (entrava a mesma lista para todos);
//   • formato plano (slots direto no dia) e o dia que traz um horário só;
//   • horários sem repetição, em ordem.
// Devolve dia (como veio, "AAAA-MM-DD") → horários "HH:MM". Dia sem data fica na chave "".
// Sem `medicoId`, não filtra por médico.
export function horariosDoCalendario(calData: unknown, medicoId?: string | number | null): Map<string, string[]> {
  const porDia = new Map<string, string[]>();
  if (!Array.isArray(calData)) return porDia;
  const alvo = medicoId === undefined || medicoId === null || medicoId === "" ? "" : String(medicoId);
  const hora = (slot: Record<string, unknown>): string | null => {
    const bruto = String(slot.start_time || slot.startTime || slot.start || slot.time || slot.hour || slot.hora || "");
    const m = bruto.match(/(\d{2}:\d{2})/);
    return m ? m[1] : null;
  };
  for (const dia of calData as Array<Record<string, unknown>>) {
    if (!dia || typeof dia !== "object") continue;
    const chave = String(dia.date || dia.day || dia.data || "");
    const horarios: string[] = [];
    const porMedico = (dia.slotsByUser || dia.slots_by_user || dia.slotsbyuser || dia.SlotsByUser) as
      | Array<Record<string, unknown>>
      | undefined;
    if (porMedico && Array.isArray(porMedico)) {
      for (const bloco of porMedico) {
        const user = (bloco.user || bloco.User) as Record<string, unknown> | undefined;
        const idDoBloco = user?.id || user?.user_id || user?.Id || bloco.user_id || bloco.userId;
        if (alvo && idDoBloco && String(idDoBloco) !== alvo) continue;
        if (alvo && !idDoBloco && porMedico.length > 1) continue; // fail-closed
        const vagas = (bloco.slots || bloco.Slots || bloco.available_slots) as Array<Record<string, unknown>> | undefined;
        if (vagas && Array.isArray(vagas)) {
          for (const vaga of vagas) {
            const h = hora(vaga);
            if (h) horarios.push(h);
          }
        }
      }
    } else {
      const diretas = (dia.slots || dia.Slots || dia.available_slots || dia.availableSlots) as
        | Array<Record<string, unknown>>
        | undefined;
      if (diretas && Array.isArray(diretas)) {
        for (const vaga of diretas) {
          const idDaVaga = vaga.user_id || vaga.userId || (vaga.user as Record<string, unknown> | undefined)?.id;
          if (alvo && idDaVaga && String(idDaVaga) !== alvo) continue;
          const h = hora(vaga);
          if (h) horarios.push(h);
        }
      } else if (dia.available === true || dia.status === "available" || dia.status === "AVAILABLE") {
        const h = hora(dia);
        if (h) horarios.push(h);
      }
    }
    if (horarios.length === 0) continue;
    const juntos = [...(porDia.get(chave) || []), ...horarios];
    porDia.set(chave, [...new Set(juntos)].sort());
  }
  return porDia;
}

/** Os horários de UM dia na agenda lida (a chave vazia é o dia que veio sem data — vale para qualquer dia pedido). */
export function horariosDoDia(porDia: Map<string, string[]>, diaISO: string): string[] {
  return [...new Set([...(porDia.get(diaISO) || []), ...(porDia.get("") || [])])].sort();
}

// Um único leitor, para a chave não voltar a divergir. Aceita string solta também.
export function horaDoSlot(slot: unknown): string | null {
  const bruto =
    typeof slot === "string"
      ? slot
      : slot && typeof slot === "object"
        ? String(
            (slot as Record<string, unknown>).start_time ??
              (slot as Record<string, unknown>).startTime ??
              (slot as Record<string, unknown>).start ??
              (slot as Record<string, unknown>).time ??
              (slot as Record<string, unknown>).hour ??
              (slot as Record<string, unknown>).hora ??
              "",
          )
        : "";
  const m = bruto.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  if (!Number.isFinite(h) || h > 23) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

// ============================================================================
// mesmoMedico — "Dr. Hugo Bitencourt Fabri" e "Hugo Bitencourt Fabri" são O MESMO.
// ============================================================================
// A comparação era `a.toLowerCase() !== b.toLowerCase()`, e o LLM alterna livremente
// entre nome com e sem título, curto e completo, maiúsculo e minúsculo. Em 30h de log
// isso disparou 14 vezes "Doctor changed" — as 14 com o MESMO médico dos dois lados:
//   "Dr. Lucas Miotto José" → "Lucas Miotto José"    (título)
//   "Hugo"                  → "Hugo Bitencourt Fabri" (nome curto)
//   "Dr. Lucas Miotto"      → "LUCAS MIOTTO JOSÉ"     (caixa)
//   "Ana Paula"             → "Dra. Ana Paula"        (título feminino)
// Nenhuma troca real. Cada disparo apagava date/time no meio do fluxo — foi assim que
// a Nirya pediu 15h20 e saiu agendada 15h40 (01/09 21:22: o LLM extraiu "15:20", este
// ramo limpou, e a recuperação repôs o 15:40 velho do histórico).
//
// Critério: sem título, sem acento, sem pontuação; um conjunto de nomes contido no
// outro é a mesma pessoa. "Luiz" ⊂ "Luiz Gustavo Estephanelli" = mesmo médico.
// Se a clínica tiver dois médicos de mesmo primeiro nome e o paciente falar só ele,
// damos "mesmo" — o que preserva date/time e deixa a validação de vaga decidir, em vez
// de destruir o contexto. É estritamente melhor que o comportamento anterior.
const _TITULOS_MEDICO = /\b(dr|dra|doutor|doutora|prof|profa|professor|professora)\b/g;

function _nomesDe(v: unknown): Set<string> {
  const t = String(v ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(_TITULOS_MEDICO, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return new Set();
  // "de/da/do/dos/das/e" não distinguem ninguém
  return new Set(t.split(" ").filter((p) => p.length > 1 && !/^(de|da|do|dos|das|e)$/.test(p)));
}

export function mesmoMedico(a: unknown, b: unknown): boolean {
  const A = _nomesDe(a);
  const B = _nomesDe(b);
  if (A.size === 0 || B.size === 0) return false;
  const [menor, maior] = A.size <= B.size ? [A, B] : [B, A];
  for (const nome of menor) if (!maior.has(nome)) return false;
  return true;
}

// ============================================================================
// slotJaPassou — um horário de HOJE que já passou não é vaga, é ruído.
// ============================================================================
// Às 21:06 de 01/09 a Julia ofereceu "01/09 (terça): 10:40, 11:00" — daquela mesma
// manhã. Não era alucinação: a API do Amigo devolve a grade CONFIGURADA do dia,
// sem noção de relógio, e não havia filtro nenhum do nosso lado (o único piso de
// data no parse é `_listGateMin`, que é a string vazia — código morto). Medido:
// 17 ofertas de horário já passado em 7 dias.
//
// O "agora" entra por PARÂMETRO de propósito: mantém este módulo puro (helpers.ts
// roda sob tsc --strict no preflight e é testado com relógio fixo), e impede que a
// função apodreça quando a data do teste ficar no passado. Quem chama passa
// getNowSPParts() — America/Sao_Paulo, nunca new Date() cru.
export function slotJaPassou(
  isoDate: string,
  hhmm: string,
  agora: { hoje: string; hora: number; minuto: number },
  leadMin = 0,
): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false; // data ilegível não derruba nada
  if (!agora || !/^\d{4}-\d{2}-\d{2}$/.test(String(agora.hoje))) return false;
  if (isoDate > agora.hoje) return false;
  if (isoDate < agora.hoje) return true;
  const m = String(hhmm).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return false;
  return Number(m[1]) * 60 + Number(m[2]) < agora.hora * 60 + agora.minuto + leadMin;
}

// A JANELA DE DATAS QUE O PACIENTE PEDIU (item 6, 22/09)
// ─────────────────────────────────────────────────────────────────────────────
// O classificador extrai UMA data (YYYY-MM-DD) e UM dia da semana. Não tem como
// dizer "esta semana", "outubro", "quinta ou sexta", "depois do dia 30". Em 45
// dias, 73 mensagens de agendar/remarcar pediam um período assim — e o fluxo
// respondia com a mesma lista de sempre, pedia "qual data?" três vezes (Clarisse,
// 21/09: "quinta à tarde ou sexta", "Tanto faz" → "informe a data desejada"), ou
// aceitava o chute do modelo ("mês que vem" → 01/10; "terça dia 29" → 22/09).
//
// Aqui a janela é lida do TEXTO, determinística, e devolve o que as buscas
// precisam: um intervalo (inicio/fim), um conjunto de dias da semana, datas
// explícitas, ou "qualquer data". O rótulo é o que a Julia diz de volta
// ("na semana que vem", "em outubro", "às quintas e sextas").
//
// Regras de precedência, da mais específica para a mais genérica:
//   1. "tanto faz" apaga tudo (qualquerData).
//   2. faixa ("depois do dia 30", "até dia 25", "entre 19 e 23") vence datas
//      soltas na mesma frase — "Dia 16/09 preciso remarcar para depois do dia
//      30/09": o 16/09 é a consulta atual, não o destino.
//   3. datas explícitas ("terça dia 29", "6 ou 7 de outubro", "amanhã") vencem
//      semana e mês ("essa semana ele pode amanhã?" é amanhã).
//   4. semana ("esta semana", "semana que vem", "daqui a 2 semanas") vence mês.
//   5. mês ("outubro", "mês que vem", "meados de outubro").
//   Dias da semana ("terça ou quinta", "não posso de segunda") somam-se a
//   qualquer uma das anteriores.
// Passado não é janela: "semana passada", "fiz essa semana", "15 dias atrás",
// "em agosto" (mês já passado) devolvem nada.
export type JanelaDeDatas = {
  inicio: string | null;
  fim: string | null;
  diasDaSemana: number[] | null;
  datas: string[] | null;
  qualquerData: boolean;
  rotulo: string;
  rotuloDias: string;
};

const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_RE = "(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)";
const DIAS_NOMES = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const DIAS_PLURAL = ["domingos", "segundas", "terças", "quartas", "quintas", "sextas", "sábados"];
const DIAS_SINGULAR = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
// "segunda" também é "segunda quinzena", "segunda vez", "segunda opção"...
const DIA_RE = "(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:s)?(?:[\\s-]*feira)?(?!\\s+(?:quinzena|vez|opcao|consulta|via|etapa|metade))(?![\\p{L}])";
const JANELA_FAIXA_DIAS = 60;

function partesISO(iso: string): [number, number, number] {
  const [y, m, d] = String(iso).split("-").map(Number);
  return [y, m, d];
}
function isoDe(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function somaDias(iso: string, n: number): string {
  const [y, m, d] = partesISO(iso);
  const t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
  return isoDe(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export const somaDiasISO = somaDias;
function diaDaSemanaISO(iso: string): number {
  const [y, m, d] = partesISO(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
function ultimoDiaDoMes(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
function dataValida(y: number, m: number, d: number): boolean {
  return m >= 1 && m <= 12 && d >= 1 && d <= ultimoDiaDoMes(y, m);
}
// "dia 29" → o próximo 29 a partir de hoje (este mês se ainda não passou, senão o seguinte)
function proximoDiaDoMes(dia: number, hoje: string): string | null {
  const [y, m, d] = partesISO(hoje);
  for (let k = 0; k < 3; k++) {
    const mm = ((m - 1 + k) % 12) + 1;
    const yy = y + Math.floor((m - 1 + k) / 12);
    if (!dataValida(yy, mm, dia)) continue;
    if (k === 0 && dia < d) continue;
    return isoDe(yy, mm, dia);
  }
  return null;
}
// dd/mm[/aa]: ano corrente, ou o seguinte se a data já ficou mais de 30 dias para trás
function dataDDMM(d: number, m: number, a: string | undefined, hoje: string): string | null {
  const [hy] = partesISO(hoje);
  let y = a ? (a.length === 2 ? 2000 + Number(a) : Number(a)) : hy;
  if (!dataValida(y, m, d)) return null;
  let iso = isoDe(y, m, d);
  if (!a && iso < somaDias(hoje, -30)) {
    y += 1;
    if (!dataValida(y, m, d)) return null;
    iso = isoDe(y, m, d);
  }
  return iso;
}
// "outubro" → o próximo outubro (este ano se ainda não passou), até 6 meses à frente
function mesPedido(nome: string, hoje: string): { y: number; m: number } | null {
  const idx = MESES.indexOf(nome);
  if (idx < 0) return null;
  const [hy, hm] = partesISO(hoje);
  const m = idx + 1;
  const y = m >= hm ? hy : hy + 1;
  const distancia = (y - hy) * 12 + (m - hm);
  if (distancia < 0 || distancia > 6) return null;
  return { y, m };
}
function ddmm(iso: string): string {
  const [, m, d] = partesISO(iso);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}
function listaDeDias(dias: number[], plural: boolean): string {
  const nomes = dias.map((d) => (plural ? DIAS_PLURAL[d] : DIAS_SINGULAR[d]));
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}
// verbo no passado logo antes da expressão: "que fiz essa semana", "marcou pra semana passada"
// 08/10 (Roberta: "Ah era na terça dia 13.." recebeu o dia 20): "ah, era…" é
// CORREÇÃO do que ela pediu, não passado — o "era" depois de "ah", "na verdade",
// "desculpa", "opa", "errei", "quis dizer" não descarta a data.
function ehPassado(t: string, indice: number): boolean {
  const antes = t.slice(Math.max(0, indice - 28), indice);
  const m = /\b(fiz|feito|feita|passei|estive|realizei|tive|fui|marquei|marcou|operei|operou|foi|era)\b[^.!?]*$/.exec(antes);
  if (!m) return false;
  if (m[1] === "era" && /(^|[^\p{L}])(ah+|na\s+verdade|desculp\p{L}*|opa|ops|errei|quis\s+dizer|corrigindo)[\s,.!]*$/u.test(antes.slice(0, m.index))) return false;
  return true;
}
// "não consigo essa semana", "estou fora de SP esta semana", "volto de férias em
// outubro": o período está sendo EXCLUÍDO, não pedido. Olha antes e depois.
function ehNegado(t: string, indice: number, tamanho: number): boolean {
  const antes = t.slice(Math.max(0, indice - 32), indice);
  const depois = t.slice(indice + tamanho, indice + tamanho + 26);
  const re = /\b(nao\s+(consigo|posso|vou|estarei|estou|da|dou|tenho)|impossivel|fora\s+de|(estarei|estou|vou\s+estar|ficarei)\s+fora|viajando|viajo|viagem|ferias)\b[^.!?]*$/;
  return re.test(antes) ||
    /^[^.!?]*\b(nao\s+(consigo|posso|vou|estarei|estou|da|dou)|impossivel|estarei\s+fora|passei|fiz|estive|foi|operei|realizei|passad[oa]|atras)\b/.test(depois);
}
// "a consulta de hoje", "marcada para dia 25/09", "consulta dia 16/09": é a consulta
// que já existe, não o destino — o destino vem com "para", "semana que vem", etc.
function ehAConsultaAtual(t: string, indice: number): boolean {
  const antes = t.slice(Math.max(0, indice - 40), indice);
  // só as formas inequívocas de "já existe": "consulta de hoje", "está marcada
  // para dia 25", "tenho sessão dia 16". "marcar consulta para o dia 25" é pedido.
  return (
    /\b(consulta|sessao|retorno|infiltracao|procedimento|horario)\s+de\s+$/.test(antes) ||
    /\b(marcad[ao]|agendad[ao])\s+(?:para\s+|pra\s+|no\s+|em\s+)(?:o\s+|a\s+|essa\s+|esta\s+|nessa\s+)?(?:\w+,?\s+)?(?:dia\s+)?$/.test(antes) ||
    /\btenho\s+(?:uma\s+)?(?:consulta|horario|sessao|retorno|infiltracao)\s+(?:marcad[ao]\s+|agendad[ao]\s+)?(?:para\s+|pra\s+|no\s+|em\s+)?(?:o\s+)?(?:dia\s+)?$/.test(antes)
  );
}

// A JANELA PEDE UMA DATA? (24/11, Ale: "preciso agendar na última semana de dezembro de manhã
// terça ou quinta" recebeu só o link do site). Até aqui só contava data exata ("dia 29"); semana,
// mês e dia da semana também são contexto — a Julia segue procurando a agenda. Em 60 dias, 10 dos
// 346 links do site iam para quem já tinha dito a semana, o mês ou o dia da semana.
export function janelaPedeData(j: JanelaDeDatas | null | undefined): boolean {
  if (!j) return false;
  return !!(j.datas?.length || j.inicio || j.diasDaSemana?.length);
}

export function janelaDeDatas(texto: unknown, hoje: string): JanelaDeDatas | null {
  const bruto = typeof texto === "string" ? texto : "";
  if (!bruto.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(hoje))) return null;
  // "meu convênio mudará a partir do dia 31" é PRAZO, não início (29/10, Karina: a Julia
  // mostrou "a partir de 31/10" e ela queria antes) — vira "antes do dia 31"
  const t = stripAccents(bruto.toLowerCase()).replace(/\s+/g, " ")
    .replace(/\b(convenio|plano|carteirinha)\b([^.!?]{0,40}?)\b(muda\w*|vai\s+mudar|venc\w*|acab\w*|termin\w*|troca\w*|expira\w*)\b([^.!?]{0,15}?)\ba\s+partir\s+d[oae]\b/, "$1$2$3$4antes do");
  const vazio: JanelaDeDatas = { inicio: null, fim: null, diasDaSemana: null, datas: null, qualquerData: false, rotulo: "", rotuloDias: "" };

  if (pedeQualquerData(bruto)) return { ...vazio, qualquerData: true };

  const [hy, hm, hd] = partesISO(hoje);
  const j: JanelaDeDatas = { ...vazio };
  // "na semana do dia 21" é semana, não o dia 21: some do texto antes da leitura das datas
  const semanaDoDia = /\bsemana\s+(?:do\s+dia\s+|de\s+|do\s+)(\d{1,2})(?:\/(\d{1,2}))?(?![\d:h])/.exec(t);
  const tSemSemanaDoDia = semanaDoDia ? t.replace(semanaDoDia[0], " ".repeat(semanaDoDia[0].length)) : t;

  // ── dias da semana ──────────────────────────────────────────────────────
  {
    const diaRe = new RegExp(DIA_RE, "giu");
    const excluidos = new Set<number>();
    const pedidos: number[] = [];
    const faixa = new RegExp(`\\bde\\s+${DIA_RE}\\s+a(?:te)?\\s+${DIA_RE}`, "iu").exec(t);
    if (faixa) {
      const a = DIAS_NOMES.indexOf(faixa[1]);
      const b = DIAS_NOMES.indexOf(faixa[2]);
      if (a >= 0 && b >= 0 && a <= b) {
        for (let d = a; d <= b; d++) pedidos.push(d);
        j.rotuloDias = `de ${DIAS_SINGULAR[a]} a ${DIAS_SINGULAR[b]}`;
      }
    }
    if (pedidos.length === 0) {
      // "3a e 5a", "2ª feira", "4f" (a grafia de quem escreve rápido)
      const numericos = [...t.matchAll(/(?<![\d/:])([2-6])\s*(?:[aª]|f)(?:\s*feira)?(?![\d\p{L}])/giu)].map((m) => ({ index: m.index!, nome: DIAS_NOMES[Number(m[1]) - 1], len: m[0].length }));
      const nomeados = [...t.matchAll(diaRe)].map((m) => ({ index: m.index!, nome: m[1], len: m[0].length }));
      for (const m of [...nomeados, ...numericos].sort((a, b) => a.index - b.index)) {
        const d = DIAS_NOMES.indexOf(m.nome);
        if (d < 0) continue;
        const antes = t.slice(Math.max(0, m.index - 22), m.index);
        if (/\b(nao\s+(posso|consigo|da|dou)(\s+nem)?|nem|menos|exceto|tirando|fora|sem\s+ser|so\s+nao)\s+(de\s+|na\s+|nas\s+|as\s+|a\s+|em\s+|no\s+)?$/.test(antes)) {
          excluidos.add(d);
        } else if (ehNegado(t, m.index, m.len) || ehAConsultaAtual(t, m.index)) {
          continue; // "viajo no domingo", "estarei fora na quinta", "marcada para essa sexta"
        } else if (!pedidos.includes(d)) {
          pedidos.push(d);
        }
      }
      // a clínica não abre no fim de semana: sábado/domingo só valem quando são o
      // único pedido ("aos sábados?" recebe a resposta própria); "viajo no domingo,
      // volto terça" não pode virar busca por domingos
      if (pedidos.some((d) => d >= 1 && d <= 5)) {
        for (let i = pedidos.length - 1; i >= 0; i--) if (pedidos[i] === 0 || pedidos[i] === 6) pedidos.splice(i, 1);
      }
      if (pedidos.length > 0) {
        pedidos.sort((a, b) => a - b);
        j.rotuloDias = `às ${listaDeDias(pedidos, true)}`;
      } else if (excluidos.size > 0) {
        for (let d = 0; d <= 6; d++) if (!excluidos.has(d)) pedidos.push(d);
        j.rotuloDias = `sem ser ${listaDeDias([...excluidos].sort((a, b) => a - b), false)}`;
      }
    }
    if (pedidos.length > 0) j.diasDaSemana = pedidos;
  }

  // ── faixa: depois do dia / a partir / até / antes / entre ───────────────
  const diaOuData = (dia: string, mes?: string, nomeMes?: string): string | null => {
    const d = Number(dia);
    if (nomeMes) {
      const mp = mesPedido(nomeMes, hoje);
      return mp && dataValida(mp.y, mp.m, d) ? isoDe(mp.y, mp.m, d) : null;
    }
    if (mes) return dataDDMM(d, Number(mes), undefined, hoje);
    return proximoDiaDoMes(d, hoje);
  };
  let faixaAchada = false;
  {
    // o número precisa ser um DIA: "dia 19", "30/09" ou "19 de outubro" — "a partir
    // de 16:30", "depois de 2 semanas" e "até 3 vezes" não são datas
    // grupos, a partir de i: dia d/m (i, i+1) | dia d (i+2) | d/m (i+3, i+4) | d de mês (i+5, i+6)
    const ESPEC = "(?:dia\\s+(?:(\\d{1,2})\\/(\\d{1,2})|(\\d{1,2})(?![:\\dh/])(?!\\s*h(?:s|oras)?\\b))|(\\d{1,2})\\/(\\d{1,2})(?![\\d/:])|(\\d{1,2})\\s+de\\s+" + MESES_RE + ")";
    const lerEspec = (m: RegExpExecArray, i: number): string | null =>
      m[i] ? diaOuData(m[i], m[i + 1]) : m[i + 2] ? diaOuData(m[i + 2]) : m[i + 3] ? diaOuData(m[i + 3], m[i + 4]) : m[i + 5] ? diaOuData(m[i + 5], undefined, m[i + 6]) : null;
    const desde = new RegExp(`\\b(depois|apos|a partir)\\s+(?:do|de|da)?\\s*${ESPEC}`).exec(t);
    const emDiante = new RegExp(`\\b(?:do\\s+)?${ESPEC}\\s+em\\s+diante\\b`).exec(t);
    const ate = new RegExp(`\\b(ate|antes)\\s+(?:o\\s+|do\\s+|de\\s+)?${ESPEC}`).exec(t);
    // OCUPADO ATÉ O DIA N (02/12, Renata Rico 01/12: "ele esta em provas ate dia 8" virou "até
    // 08/12" e a Julia mostrou só 04/12; ela tinha pedido 9, 10 ou 11). Impedimento + "até" é o
    // começo da janela, no dia seguinte.
    const ateImpedido = new RegExp(`\\b(?:provas?|viagem|viajando|ferias|internad\\w*|nao\\s+(?:posso|consigo))\\b[^.!?]{0,30}?\\bate\\s+(?:o\\s+|do\\s+)?${ESPEC}`).exec(t);
    const entre = /\bentre\s+(?:os\s+dias\s+|o\s+dia\s+|dias?\s+)?(\d{1,2})(?:\/(\d{1,2}))?\s+e\s+(?:o\s+dia\s+|dia\s+)?(\d{1,2})(?:\/(\d{1,2}))?(?:\s+de\s+([a-z]+))?/.exec(t);
    const desdeRelativo = /\b(depois|apos|a partir)\s+(?:de\s+|do\s+|da\s+)?(depois\s+de\s+amanha|amanha|hoje)\b/.exec(t);
    if (desdeRelativo && !entre && !desde && !emDiante) {
      const base = desdeRelativo[2] === "hoje" ? hoje : desdeRelativo[2] === "amanha" ? somaDias(hoje, 1) : somaDias(hoje, 2);
      j.inicio = desdeRelativo[1] === "a partir" ? base : somaDias(base, 1);
      j.fim = somaDias(j.inicio, JANELA_FAIXA_DIAS);
      j.rotulo = `a partir de ${ddmm(j.inicio)}`; faixaAchada = true;
    } else if (entre) {
      const nomeMes = entre[5] && MESES.includes(entre[5]) ? entre[5] : undefined;
      let a = diaOuData(entre[1], entre[2], nomeMes);
      let b = diaOuData(entre[3], entre[4], nomeMes);
      // "entre 19 e 23" no dia 21: é este mês, que ainda não acabou
      if (a && b && !nomeMes && !entre[2] && Number(entre[3]) >= hd && Number(entre[1]) < hd) {
        a = isoDe(hy, hm, Number(entre[1]));
      }
      if (a && b && a <= b) {
        j.inicio = a; j.fim = b; j.rotulo = `de ${ddmm(a)} a ${ddmm(b)}`; faixaAchada = true;
      }
    } else if (desde || emDiante) {
      const inclusivo = emDiante ? true : desde![1] === "a partir";
      const base = desde ? lerEspec(desde, 2) : lerEspec(emDiante!, 1);
      if (base) {
        j.inicio = inclusivo ? base : somaDias(base, 1);
        j.fim = somaDias(j.inicio, JANELA_FAIXA_DIAS);
        j.rotulo = `a partir de ${ddmm(j.inicio)}`; faixaAchada = true;
      }
    } else if (ateImpedido && lerEspec(ateImpedido, 1)) {
      j.inicio = somaDias(lerEspec(ateImpedido, 1)!, 1);
      j.fim = somaDias(j.inicio, JANELA_FAIXA_DIAS);
      j.rotulo = `a partir de ${ddmm(j.inicio)}`; faixaAchada = true;
    } else if (ate) {
      const base = lerEspec(ate, 2);
      if (base) {
        j.fim = ate[1] === "antes" ? somaDias(base, -1) : base;
        j.inicio = hoje;
        j.rotulo = `até ${ddmm(j.fim)}`; faixaAchada = true;
      }
    }
  }

  // ── datas explícitas ────────────────────────────────────────────────────
  if (!faixaAchada) {
    const datas = new Set<string>();
    const dda = /\bdepois\s+de\s+amanha\b/.exec(t);
    const amanha = /\bamanha\b/.exec(t);
    const hj = /\bhoje\b/.exec(t);
    if (dda && !ehNegado(t, dda.index, dda[0].length) && !ehAConsultaAtual(t, dda.index)) datas.add(somaDias(hoje, 2));
    else if (amanha && !ehNegado(t, amanha.index, amanha[0].length) && !ehAConsultaAtual(t, amanha.index)) datas.add(somaDias(hoje, 1));
    if (hj && !/\b(hoje\s+ainda\s+(e|nao|esta)|ate\s+hoje)\b/.test(t) && !ehNegado(t, hj.index, hj[0].length) && !ehAConsultaAtual(t, hj.index)) datas.add(hoje);
    // "6 ou 7 de outubro", "16 de outubro"
    for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2}(?:\\s*(?:,|ou|e)\\s*\\d{1,2})*)\\s+de\\s+${MESES_RE}\\b`, "g"))) {
      const mp = mesPedido(m[2], hoje);
      if (!mp || ehNegado(t, m.index!, m[0].length) || ehAConsultaAtual(t, m.index!)) continue;
      for (const n of m[1].split(/\s*(?:,|ou|e)\s*/)) {
        const d = Number(n);
        if (dataValida(mp.y, mp.m, d)) datas.add(isoDe(mp.y, mp.m, d));
      }
    }
    // "dia 8/9", "16/09", "16/09/26" — não "8:20" nem CPF
    for (const m of tSemSemanaDoDia.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?(?![\d/:])/g)) {
      if (ehNegado(t, m.index!, m[0].length) || ehAConsultaAtual(t, m.index!)) continue;
      const iso = dataDDMM(Number(m[1]), Number(m[2]), m[3], hoje);
      if (iso) datas.add(iso);
    }
    // "dia 29", "dia 06 ou 07" — sem hora colada ("dia 14:00")
    for (const m of tSemSemanaDoDia.matchAll(new RegExp(`\\bdias?\\s+(\\d{1,2}(?:\\s*(?:,|ou|e)\\s*\\d{1,2})*)(?![:\\dh/])(?!\\s+de\\s+${MESES_RE})`, "g"))) {
      if (ehPassado(t, m.index!) || ehNegado(t, m.index!, m[0].length) || ehAConsultaAtual(t, m.index!)) continue;
      for (const n of m[1].split(/\s*(?:,|ou|e)\s*/)) {
        const iso = proximoDiaDoMes(Number(n), hoje);
        if (iso) datas.add(iso);
      }
    }
    // "nesta próxima quarta", "próxima terça", "essa sexta" (19/10, Ketty: na sexta 16/10
    // "nesta proxima quarta" virou 28/10). É a data, não "às quartas": a equipe lê assim
    // (sex 09/10 "próxima quinta" → 15/10; qua 07/10 "próxima sexta" → "sexta agora 09/10").
    // "Próxima" no próprio dia da semana é a da semana seguinte; "esta/essa" é hoje.
    // Só sem data explícita (que manda) e sem "semana que vem" (que é semana).
    if (datas.size === 0 && !/\b(semana\s+que\s+vem|semana\s+q\s+vem|proxima\s+semana)\b/.test(t)) {
      const proxDia = new RegExp(`\\b((?:n?est|n?ess|dest|dess)a(?:\\s+proxim[ao])?|proxim[ao])\\s+${DIA_RE}`, "giu");
      for (const m of t.matchAll(proxDia)) {
        if (ehPassado(t, m.index!) || ehNegado(t, m.index!, m[0].length) || ehAConsultaAtual(t, m.index!)) continue;
        const alvo = DIAS_NOMES.indexOf(m[2]);
        if (alvo < 0) continue;
        let delta = (alvo - diaDaSemanaISO(hoje) + 7) % 7;
        if (delta === 0 && /proxim/.test(m[1])) delta = 7;
        datas.add(somaDias(hoje, delta));
      }
    }
    for (const d of [...datas]) if (d < hoje) datas.delete(d); // "fiz a cirurgia dia 18/09" não é destino
    if (datas.size > 0) {
      j.datas = [...datas].sort();
      const dd = j.datas.map(ddmm);
      j.rotulo = `em ${dd.length <= 1 ? dd.join("") : `${dd.slice(0, -1).join(", ")} ou ${dd[dd.length - 1]}`}`;
    }
  }

  // ── semana ──────────────────────────────────────────────────────────────
  if (!faixaAchada && !j.datas) {
    const dow = diaDaSemanaISO(hoje);
    const segundaDesta = somaDias(hoje, dow === 0 ? -6 : 1 - dow);
    const semanaDe = (segunda: string, rotulo: string) => { j.inicio = segunda; j.fim = somaDias(segunda, 6); j.rotulo = rotulo; };
    const esta = /\b(esta|essa|nesta|nessa|desta|dessa)\s+semana\b|\bainda\s+(?:para\s+|pra\s+)?(?:esta|essa|desta|dessa)?\s*semana\b/.exec(t);
    const proxima = /\b(semana\s+que\s+vem|semana\s+q\s+vem|proxima\s+semana|semana\s+seguinte|outra\s+semana|semana\s+que\s+entra)\b/.exec(t);
    const daqui = /\bdaqui\s+(?:a\s+)?(\d{1,2}|uma|duas|tres)\s+semanas?\b/.exec(t);
    if (semanaDoDia) {
      const alvo = semanaDoDia[2] ? dataDDMM(Number(semanaDoDia[1]), Number(semanaDoDia[2]), undefined, hoje) : proximoDiaDoMes(Number(semanaDoDia[1]), hoje);
      if (alvo) {
        const w = diaDaSemanaISO(alvo);
        semanaDe(somaDias(alvo, w === 0 ? -6 : 1 - w), `na semana do dia ${Number(semanaDoDia[1])}`);
      }
    } else if (daqui) {
      const n = { uma: 1, duas: 2, tres: 3 }[daqui[1]] ?? Number(daqui[1]);
      if (n >= 1 && n <= 12) semanaDe(somaDias(segundaDesta, 7 * n), `daqui a ${n} semana${n > 1 ? "s" : ""}`);
    } else if (proxima && !ehPassado(t, proxima.index) && !ehNegado(t, proxima.index, proxima[0].length)) {
      semanaDe(somaDias(segundaDesta, 7), "na semana que vem");
    } else if (esta && !ehPassado(t, esta.index) && !ehNegado(t, esta.index, esta[0].length)) {
      j.inicio = hoje; j.fim = somaDias(segundaDesta, 6); j.rotulo = "esta semana";
    }
  }

  // ── mês ─────────────────────────────────────────────────────────────────
  if (!faixaAchada && !j.datas && !j.inicio) {
    const mesQueVem = /\b(mes\s+que\s+vem|proximo\s+mes|mes\s+seguinte|mes\s+q\s+vem)\b/.exec(t);
    const esteMes = /\b(este|esse|neste|nesse)\s+mes\b/.exec(t);
    const fimDoMes = /\b(fim|final)\s+do\s+mes\b/.exec(t);
    // "última semana de dezembro" (24/11, Ale: virou "em dezembro" e a lista começou em 02/12)
    const comNome = new RegExp(`\\b(?:(primeira|segunda)\\s+quinzena\\s+de\\s+|(inicio|comeco)\\s+de\\s+|(meados|metade|meio)\\s+de\\s+|(fim|final)\\s+de\\s+|(primeira|ultima)\\s+semana\\s+de\\s+)?${MESES_RE}\\b`, "g");
    let mes: { y: number; m: number } | null = null;
    let parte: "toda" | "q1" | "q2" | "inicio" | "meio" | "fim" | "sem1" | "semUlt" = "toda";
    let nome = "";
    if (mesQueVem && !ehNegado(t, mesQueVem.index, mesQueVem[0].length)) {
      mes = { y: hm === 12 ? hy + 1 : hy, m: hm === 12 ? 1 : hm + 1 }; nome = MESES[mes.m - 1];
    } else if (esteMes) {
      mes = { y: hy, m: hm }; nome = MESES[hm - 1];
    } else if (fimDoMes) {
      mes = { y: hy, m: hm }; nome = MESES[hm - 1]; parte = "fim";
    } else {
      for (const m of t.matchAll(comNome)) {
        // "16 de outubro" já virou data; "em agosto" (passado) não é janela
        if (/\d\s+de\s*$/.test(t.slice(Math.max(0, m.index! - 8), m.index!)) || ehPassado(t, m.index!) || ehNegado(t, m.index!, m[0].length)) continue;
        // "Marco Aurélio" não é março: sem cedilha, só com preposição na frente
        if (m[6] === "marco" && !/mar[çc]o/.test(bruto.toLowerCase().normalize("NFC")) && !/\b(em|para|pra|de|no|ate|durante)\s+$/.test(t.slice(Math.max(0, m.index! - 10), m.index!))) continue;
        if (m[6] === "marco" && !/ç/.test(bruto) && !/\b(em|para|pra|de|no|ate|durante)\s+$/.test(t.slice(Math.max(0, m.index! - 10), m.index!))) continue;
        const mp = mesPedido(m[6], hoje);
        if (!mp) continue;
        mes = mp; nome = m[6];
        parte = m[1] === "primeira" ? "q1" : m[1] === "segunda" ? "q2" : m[2] ? "inicio" : m[3] ? "meio" : m[4] ? "fim"
          : m[5] === "primeira" ? "sem1" : m[5] === "ultima" ? "semUlt" : "toda";
        break;
      }
    }
    if (mes) {
      const ultimo = ultimoDiaDoMes(mes.y, mes.m);
      const faixas = { toda: [1, ultimo], q1: [1, 15], q2: [16, ultimo], inicio: [1, 10], meio: [11, 20], fim: [21, ultimo], sem1: [1, 7], semUlt: [ultimo - 6, ultimo] } as const;
      const [a, b] = faixas[parte];
      const nomeBonito = nome === "marco" ? "março" : nome;
      let inicio = isoDe(mes.y, mes.m, a);
      if (inicio < hoje) inicio = hoje;
      const fim = isoDe(mes.y, mes.m, b);
      if (fim >= hoje) {
        j.inicio = inicio; j.fim = fim;
        j.rotulo = parte === "q1" ? `na primeira quinzena de ${nomeBonito}` : parte === "q2" ? `na segunda quinzena de ${nomeBonito}`
          : parte === "inicio" ? `no início de ${nomeBonito}` : parte === "meio" ? `em meados de ${nomeBonito}` : parte === "fim" ? `no fim de ${nomeBonito}`
          : parte === "sem1" ? `na primeira semana de ${nomeBonito}` : parte === "semUlt" ? `na última semana de ${nomeBonito}` : `em ${nomeBonito}`;
      }
    }
  }

  if (!j.inicio && !j.fim && !j.datas && !j.diasDaSemana) return null;
  return j;
}

// Aplica a janela a uma lista de datas ISO (na ordem em que vieram). `semPeriodo`
// solta o intervalo/datas e `semDias` solta os dias da semana — é a escada que a
// resposta honesta usa: "esta semana não tem; nas próximas, às quintas e sextas:".
export function filtrarDatasPelaJanela(
  datasISO: string[],
  janela: JanelaDeDatas | null | undefined,
  opts?: { semPeriodo?: boolean; semDias?: boolean },
): string[] {
  const lista = Array.isArray(datasISO) ? datasISO.filter((d) => /^\d{4}-\d{2}-\d{2}/.test(String(d))) : [];
  if (!janela || janela.qualquerData) return lista;
  let r = lista;
  if (!opts?.semPeriodo) {
    if (janela.datas && janela.datas.length > 0) {
      const set = new Set(janela.datas);
      r = r.filter((d) => set.has(d.slice(0, 10)));
    } else {
      if (janela.inicio) r = r.filter((d) => d.slice(0, 10) >= janela.inicio!);
      if (janela.fim) r = r.filter((d) => d.slice(0, 10) <= janela.fim!);
    }
  }
  if (!opts?.semDias && janela.diasDaSemana && janela.diasDaSemana.length > 0) {
    const set = new Set(janela.diasDaSemana);
    r = r.filter((d) => set.has(diaDaSemanaISO(d.slice(0, 10))));
  }
  return r;
}

// O texto da lista quando houve janela. Nível 1: achou dentro dela. Nível 2: nada
// no período, mas há vaga nos dias pedidos (ou sem dias). Nível 3: nem nos dias
// pedidos. `agendaAte`: a agenda do médico acaba ANTES da janela começar — ela
// ainda não foi aberta, e o texto diz até onde vai em vez de "não tem".
// Nenhum destes textos promete gente (PROMESSA_DE_HUMANO_RE) de propósito.
export function textoHorariosNaJanela(args: {
  nivel: 1 | 2 | 3;
  medico: string;
  janela: JanelaDeDatas;
  periodo?: string;
  corpo: string;
  agendaAte?: string;
  /** a lista é dos horários DEPOIS da janela pedida (15/10) — "os próximos", não "os primeiros" */
  depoisDoPedido?: boolean;
  /** sem os dias pedidos em semana nenhuma: a lista é do PERÍODO pedido, em outros dias (10/11) */
  noPeriodoOutrosDias?: boolean;
}): string {
  const medico = String(args.medico || "o médico").trim() || "o médico";
  const per = args.periodo === "manha" ? " (manhã)" : args.periodo === "tarde" ? " (tarde)" : "";
  const rot = args.janela.rotulo || "";
  const dias = args.janela.rotuloDias || "";
  const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const rodape = "\n\nAlgum desses serve? Se preferir outra data ou período, é só me dizer.";
  // DIA DA SEMANA SEM VAGA NENHUMA (10/11). A agenda que a Julia enxerga não tem as terças
  // do Dr. Guilherme, as quartas do Dr. Hugo nem as quintas do Dr. Lucas — e a equipe marca
  // nesses dias (17, 12 e 5 vezes em 45 dias). "Não há vaga às terças" era desmentido pela
  // atendente minutos depois (Jadi 06/11, Verônica 05/11). O texto continua dizendo o que a
  // Julia vê, e passa a dizer como chegar a quem vê a agenda inteira.
  const rodapeDias = dias
    ? `\n\nAlgum desses serve? Se precisar ser ${dias}, me diga *atendente*: a agenda completa fica com a nossa equipe.`
    : rodape;
  // SEM OS DIAS PEDIDOS, PRIMEIRO O QUE HÁ NO PERÍODO PEDIDO (10/11, Jadi: "semana que vem,
  // terça" recebeu "na semana que vem não encontrei horário… 18/11" com 11/11 e 13/11 livres
  // na própria semana que vem).
  if (args.noPeriodoOutrosDias && rot && dias) {
    return `Não encontrei horário com ${medico} ${dias}. ${cap(rot)}, em outros dias${per}:\n\n${args.corpo}${rodapeDias}`;
  }
  if (args.depoisDoPedido && rot && args.nivel > 1 && !args.agendaAte) {
    return `${cap(rot)} não encontrei horário livre com ${medico}. Os próximos que encontrei depois disso${per}:\n\n${args.corpo}${rodape}`;
  }
  if (args.nivel === 1) {
    return `Horários disponíveis com ${medico}${rot ? ` ${rot}` : ""}${dias ? ` ${dias}` : ""}${per}:\n\n${args.corpo}\n\nQual data e horário prefere?`;
  }
  if (args.agendaAte && rot) {
    return `A agenda de ${medico} ainda não está aberta ${rot} — por enquanto vai até ${formatDateLabel(args.agendaAte)}. Os últimos horários abertos:\n\n${args.corpo}\n\nQuer marcar um deles? Se preferir esperar, é só me chamar mais perto da data.`;
  }
  if (args.nivel === 2 && rot) {
    return `${cap(rot)} não encontrei horário livre com ${medico}${dias ? ` ${dias}` : ""}. Os primeiros que encontrei${dias ? ` ${dias}` : ""}${per}:\n\n${args.corpo}${rodape}`;
  }
  if (rot && dias) {
    return `${cap(rot)} não encontrei horário livre com ${medico}, e nas próximas semanas não há vaga ${dias}. Os primeiros horários${per}:\n\n${args.corpo}${rodapeDias}`;
  }
  if (dias) {
    return `Nas próximas semanas não há vaga com ${medico} ${dias}${per}. Os primeiros horários${per}:\n\n${args.corpo}${rodapeDias}`;
  }
  return `${cap(rot) || "Nesse período"} não encontrei horário livre com ${medico}. Os primeiros que encontrei${per}:\n\n${args.corpo}${rodape}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CANCELAR SÓ COM PEDIDO (23/09, caso Adriana)
// ─────────────────────────────────────────────────────────────────────────────
// 23/09 10h01: "Meu filho passou muito mal e não foi na escola / Preciso cuidar
// dele" foi classificado como cancelar, e a consulta daquele dia com o Dr.
// Cristian foi cancelada NA HORA — a palavra "cancelar" não aparece em lugar
// nenhum. O resto da mensagem chegou no lote seguinte: "Por isso, por favor,
// preciso remarcar a consulta". A remarcação já não achou consulta, a paciente
// perdeu a vaga e esperou das 10h03 às 13h07 pela equipe, que só tinha o dia
// seguinte.
//
// Com CPF e uma consulta futura só, o cancelar fazia o PUT sem perguntar nada.
// Agora o PUT exige pedido: verbo de cancelar/desmarcar na mensagem (ou nas
// anteriores do paciente, quando a atual é o CPF que a Julia pediu), ou o "sim"
// à pergunta da própria Julia. Aviso de ausência ("não vou conseguir ir") vira
// pergunta — cancelar OU remarcar —, que é também a chance de não perder o
// paciente. Calibrado nas 65 mensagens classificadas como cancelar de 09/08 a
// 23/09.
export type PedidoDeCancelar = "cancelar" | "remarcar" | "ausencia" | null;

const _CANCELAR_RE = /\b(?:cancel\w*|desmarc\w*|desist\w*)\b/g;
const _REMARCAR_RE =
  /\b(?:remarcar|remarque|remarcacao|reagendar|reagende|reagendamento|trocar\s+(?:o\s+|a\s+)?(?:dia|data|horario)|mudar\s+(?:o\s+|a\s+)?(?:dia|data|horario)|passar\s+(?:para|pra)\s+outr[oa]|(?:marca|marcar|agenda|agendar)\s+outr[oa]|outr[oa]\s+(?:dia|data|horario|semana)|adiar|remarca|reagenda|adia)\b/g;
// "cancela OU remarca" (rodada 3, H3): o paciente não decidiu, quem escolhe é a pergunta.
const _CANCELA_OU_REMARCA_RE =
  /\b(?:cancel\w*|desmarc\w*)\s+ou\s+(?:remarc\w*|reagend\w*|adi(?:a|ar)|troc\w*|mud\w*)\b/;
// verbos de ir/poder depois da negação: "cancela, não vou conseguir ir" é o motivo, não a recusa.
const _IR_OU_PODER_APOS_NAO =
  "(?:vou|irei|posso|consigo|poderei|conseguirei|tenho|vai|da|estarei|quero\\s+ir|vamos|podemos)";
// "cancela não", "pode cancelar nada" (rodada 3, H1): a negação DEPOIS do verbo (só espaços no meio).
const _NEGACAO_DEPOIS_RE = new RegExp(`^\\s+(?:nao|nada|nunca)\\b(?!\\s+${_IR_OU_PODER_APOS_NAO}\\b)`);
const _AUSENCIA_RE =
  /\bnao\s*(?:vou|irei|poderei|conseguirei|consigo|posso|podemos|vamos|vai|ira|podera|conseguira|consegue)\s+(?:mais\s+)?(?:conseguir\s+|poder\s+)?(?:ir|comparecer|chegar|estar|vir|levar)\b|\bnao\s+irei\b|\bimprevisto\b/;

// "não precisa cancelar", "não quero remarcar": a palavra está lá, o pedido não.
function _pedidoNegado(t: string, idx: number): boolean {
  const antes = t.slice(Math.max(0, idx - 30), idx);
  return /\bnao\s+(?:\w+\s+){0,2}$/.test(antes) || /\bsem\s+$/.test(antes);
}

function _negadoDepois(t: string, fim: number): boolean {
  return _NEGACAO_DEPOIS_RE.test(t.slice(fim, fim + 30));
}

function _temPedido(re: RegExp, t: string, comNegacaoDepois = false): boolean {
  for (const m of t.matchAll(re)) {
    if (_pedidoNegado(t, m.index ?? 0)) continue;
    if (comNegacaoDepois && _negadoDepois(t, (m.index ?? 0) + m[0].length)) continue;
    return true;
  }
  return false;
}

/** A mensagem tem verbo de cancelar NEGADO (antes ou depois): "cancela não", "não precisa cancelar". */
function _temCancelarNegado(t: string): boolean {
  for (const m of t.matchAll(_CANCELAR_RE)) {
    if (_pedidoNegado(t, m.index ?? 0) || _negadoDepois(t, (m.index ?? 0) + m[0].length)) return true;
  }
  return false;
}

/** O que a mensagem pede sobre a consulta que já existe. */
export function lerPedidoDeCancelar(texto: unknown): PedidoDeCancelar {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim()) return null;
  if (_temPedido(_REMARCAR_RE, t)) return "remarcar";
  if (_CANCELA_OU_REMARCA_RE.test(t) && _temPedido(_CANCELAR_RE, t, true)) return "remarcar";
  if (_temPedido(_CANCELAR_RE, t, true)) return "cancelar";
  if (_AUSENCIA_RE.test(t)) return "ausencia";
  return null;
}

// A pergunta que a Julia faz antes de cancelar. O "sim" do paciente só vale como
// pedido quando a última mensagem dela for esta pergunta — por isso a marca fixa.
export const PERGUNTA_CANCELAR_MARCA = "Quer que eu *cancele*";
const _SIM_AO_CANCELAR_RE =
  /^\s*(?:sim|s|pode|pode sim|isso|isso mesmo|confirmo|quero|ok|pode ser|por favor|correto|certo|exato)\b/;

// Mais formas de "sim" (rodada 3, H5): só valem a mensagem inteira (com "por favor"/"obrigada" no fim).
// "Confirmado" e "tudo bem" ficam DE FORA de propósito: "confirmado" é como o paciente diz que VAI à
// consulta (57 mensagens em 60 dias) e "tudo bem" é cumprimento — nenhum dos dois fecha um cancelamento.
const _SIM_CURTO_CANCELAR_RE =
  /^\s*(?:(?:kkk+\s*)?(?:s+i+m+|s{2,})|ok+k*|uhum|aham|claro|com certeza|beleza|blz|fechado|ta bom|essa(?:\s+mesma)?|e\s+isso|isso\s+ai|eu\s+quero|👍[\u{1F3FB}-\u{1F3FF}]?|✅\uFE0F?)(?:\s+(?:por\s+favor|pf|obrigad[oa]|valeu))?[\s.!,]*$/u;
// Ressalva depois do começo do "sim" (rodada 3, H2): negação que não é "não vou/posso/consigo…",
// pedido de tempo, "deixa", "manter", "pensar", "depois".
const _RESSALVA_NO_SIM_RE = new RegExp(
  `\\bnao\\b(?!\\s+${_IR_OU_PODER_APOS_NAO}\\b)|\\bdeix(?:a|ar|e)\\b|\\b(?:esper\\w*|aguard\\w*)\\b|\\bmant(?:er|em|enho|enha)\\b|\\bpens\\w*\\b|\\bquiet[oa]\\b|\\b(?:pra|para)\\s+la\\b|\\besquec\\w*\\b|\\bfazer\\s+depois\\b|\\bpode\\s+ser\\s+depois\\b|\\bfica\\s+(?:pra|para)\\s+depois\\b|\\bvejo\\s+depois\\b|\\bte\\s+(?:aviso|falo)\\b`,
);
function _eSimAoCancelar(t: string): boolean {
  if (/^n(?:ao|a)\b/.test(t)) return false;
  // ("sim, depois eu remarco" continua fechando — decisão da rodada 3; "sim, quero remarcar" já não fechava)
  // rodada 9: o "sim" que pede ou responde OUTRA coisa ("quero falar com atendente", "pode marcar",
  // "pode me enviar o endereço", "ok seguimos na quarta", "pode ser amanhã às 14h" — reais, 60 dias)
  // (mensagem com o verbo de cancelar em forma de pedido não chega aqui: o portão decide antes)
  if (/\b(?:marcar|marca|marque|marcacao|marcad[oa]|marquei|agend\w+|atendente|equipe|humano|endereco|localizacao|valor|preco|seguimos|selecione|menu|opcao|envi\w+|mandei|lancar)\b/.test(t)) return false;
  if (/^\s*(?:ok\W+)?pode(?:\s+ser)?\b[^.!?]*?(?:\d|\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo|amanha|semana|qualquer\s+dia)\b)/.test(t)) return false;
  // "sim vou", "ok vou", "sim, vou na consulta", "isso mesmo, vou" ("sim, não vou" e "sim, vou viajar" fecham)
  if (/(?<!\bnao\s)\bvou\s*(?:[.!,]|$|sim\b|na\b|no\b|ir\b|comparecer\b|estar\s+(?:la|ai)\b)/.test(t)) return false;
  // "sim, quero a consulta", "sim preciso da consulta"; "sim, mas só se…", "ok, mas antes…"; "sim kkk mentira";
  // sim a outra pergunta ("sim sou eu", "sim, recebi", "ok entendi", "sim, pode me ligar")
  if (/\b(?:quero|preciso|necessito)\s+(?:muito\s+)?(?:d?a|d?essa)\s+consulta\b|\bmas\s+(?:so\s+se|antes|primeiro)\b|\b(?:mentira|brincadeira|zoeira|to\s+brincando)\b/.test(t)) return false;
  if (/\b(?:sou\s+eu|e\s+minha|recebi|vi\s+a\s+mensagem|entendi|me\s+lig\w+)\b/.test(t)) return false;
  // rodada 8: "sim vou. tinha pensado em cancelar mas deu certo", "sim… aliás não, mantém"
  if (_VAI_E_CITA_CANCELAR_RE.test(t) || _RETRATACAO_DEPOIS_RE.test(t)) return false;
  if (_RESSALVA_NO_SIM_RE.test(t)) return false;
  // "pode confirmar", "confirma", "confirmo a consulta" (rodada 5): como "confirmado", é como o
  // paciente diz que VAI. Só fecha o "confirmo" sozinho (resposta direta à pergunta) ou a frase que
  // diz o que confirma ("confirmo o cancelamento").
  if (/\bconfirm/.test(t) && !/\b(?:cancel|desmarc)/.test(t) && !/^\s*(?:sim[\s,]*)?confirmo[\s.!]*$/.test(t)) return false;
  return _SIM_AO_CANCELAR_RE.test(t) || _SIM_CURTO_CANCELAR_RE.test(t) || _SIM_EXTRA_CANCELAR_RE.test(t);
}

// Mais formas de "sim" (rodada 4, I6): só a mensagem inteira.
const _SIM_EXTRA_CANCELAR_RE =
  /^\s*(?:afirmativo|positivo|yes|aham\s+pode|claro\s+(?:q|que)\s+sim|com\s+certeza\s+pode|faz\s+isso|pode\s+fazer)[\s.!,]*$/;

// O PORTÃO DA FORMA DO PEDIDO (rodada 4, 15/12/2026): o classificador rotula "cancelar" e erra; o
// portão só dá "sim, cancela agora" quando a mensagem tem um verbo EM FORMA DE PEDIDO (imperativo,
// infinitivo, gerúndio, substantivo) que não está negado, nem é hipótese/intenção passada/tentativa,
// nem cancela outra coisa que não a consulta. Passado, particípio, condicional e "eu cancelo" não pedem.
const _VERBO_DE_PEDIDO_RE =
  /\b(?:cancela|cancelar|cancele|cancelem|cancelando|cancelamento|desmarca|desmarcar|desmarque|desmarquem|desmarcando|desmarcacao|desisto|desistir|desistindo)\b/g;
const _NEGADORES_GERAIS_RE = /\bjamais\b|\bde\s+jeito\s+nenhum\b|\bnem\s+pensar\b|\bde\s+forma\s+alguma\b|\bde\s+maneira\s+nenhuma\b/;
const _ANTES_DO_VERBO_RE =
  /\b(?:ia|iria|tava|estava|pensando|pensei|penso|tentei|tentando|quase|saber\s+se|e\s+se|ver\s+se|vendo\s+se|pode\s+ser\s+que|aviso\s+(?:pra|para)|avisar\s+(?:pra|para)|pensado|pensar\s+em|provavelmente|capaz\s+(?:de|que)|quem\s+sabe|antes\s+de|em\s+vez\s+de|ao\s+inves\s+de|nao\s+sei\s+se|sera\s+que|talvez)\s+(?:\w+\s+){0,3}$/;
const _CONDICAO_DEPOIS_RE =
  /^[^.!?]{0,40}?\bse\s+(?:eu\s+)?(?:nao\s+)?(?:chegar|conseguir|puder|der|for|precisar|melhorar|piorar|confirmar)\b/;
const _MAS_VOU_DEPOIS_RE =
  /^[^.!?]{0,40}?\bmas\s+(?:eu\s+)?(?:vou|irei|consigo|consegui|quero\s+ir|quero\s+manter|prefiro\s+ir|prefiro\s+manter)\b(?!\s+(?:precisar|ter\s+que|cancelar|viajar))/;
const _OUTRA_COISA_RE =
  /^\s+(?:(?:o|a|os|as|meu|minha|esse|essa)\s+)?(?:convenio|plano|boleto|pix|pagamento|cartao|voo|viagem|alarme|pedido|compra|assinatura|uber|taxi|hotel|reuniao|compromisso)\b/;
const _MARCA_DE_PEDIDO_RE =
  /\b(?:pode|podem|podemos|poderia|poderiam|consegue|conseguem|tem\s+como|da\s+pra|da\s+para|favor|pfv|pfvr|pf|quero|queria|gostaria|(?:voce|voces|vc|vcs)\s+(?:\w+\s+){0,2}(?:cancela|desmarca))\b/;
// "preciso cancelar?" pergunta SE precisa (rodada 5) — a necessidade só vale como pedido quando a
// pergunta vem depois da vírgula ("preciso cancelar, tudo bem?")
const _MARCA_DE_NECESSIDADE_RE = /\b(?:preciso|precisava|necessito|tenho\s+q(?:ue)?|terei\s+q(?:ue)?|vou\s+(?:ter\s+q(?:ue)?|precisar))\b/;

// O QUE SE CANCELA TEM DE SER A CONSULTA (rodada 6, 15/12). "cancela os lembretes", "confirmo,
// cancela os próximos avisos", "cancela essas mensagens" cancelavam a consulta. Depois do verbo,
// artigo/possessivo + palavra: a palavra tem de ser a consulta (ou algo que a designa); o resto —
// lembrete, aviso, mensagem, cirurgia, exame, o que for — não cancela na hora.
const _OBJETO_DA_CONSULTA = new Set([
  "sessao", "sessoes", "horario", "horarios", "agendamento", "agendamentos", "atendimento", "atendimentos", "retorno", "retornos", "avaliacao",
  "fisio", "fisioterapia", "infiltracao", "aplicacao", "procedimento", "marcacao", "agenda", "reserva", "visita", "ida", "vinda", "presenca",
  "data", "dia", "hora", "de", "da", "do", "das", "dos", "que", "q", "mais", "com", "mesma", "mesmo", "gente", "tal", "dr", "dra", "doutor",
  "doutora", "senhora", "sra", "tarde", "manha", "noite", "proxima", "proximo", "proximas", "proximos", "primeira", "segunda", "terca", "quarta",
  "quinta", "sexta", "sabado", "ultima", "outra", "outras", "outro", "duas", "dois", "tudo", "todas", "todos", "partir", "principio", "tempo",
  "minha", "meu", "nova", "antiga", "recente", "teleconsulta", "referida", "dita",
  // o que vem depois de "essa"/"a" sem nomear outra coisa: "essa aqui", "a hoje", "essa pra mim"
  "aqui", "ai", "la", "hoje", "hj", "amanha", "agora", "pra", "para", "por", "pfv", "pfvr", "pf", "favor", "sim", "entao", "no", "na", "em",
  "as", "e", "ou", "ja", "tambem", "tbm", "tb", "pois", "porque", "pq", "ok", "viu", "ta", "sobre", "cedo", "entre", "ate", "so", "mesmo",
  "semana", "mes",
]);
const _OBJETO_DEPOIS_DO_VERBO_RE =
  /^\s+(?:(?:tod[ao]s?\s+)?(?:o|a|os|as|ess[ea]s?|est[ea]s?|aquel[ea]s?|meus?|minhas?|seus?|suas?|uma?|nossos?|nossas?|proxim[ao]s?|outr[ao]s?|ultim[ao]s?|primeir[ao]s?)\s+)+([a-z]+)/;
// rodada 7: o mesmo objeto SEM artigo ("cancela lembrete", "cancelar mensagens", "cancela envio"),
// depois de "de/do" ("cancelamento do lembrete", "desisto de esperar", "desisto do convênio") e
// ANTES do verbo ("os lembretes pode cancelar")
const _NAO_E_A_CONSULTA = "lembretes?|avisos?|mensage(?:m|ns)|msgs?|notificac\\w+|cadastros?|envios?|recebimento|inscricao|contatos?|sms|e-?mails?|spam|propagandas?|cobrancas?";
const _OBJETO_SEM_ARTIGO_RE = new RegExp(`^\\s+(?:${_NAO_E_A_CONSULTA})\\b|^\\s+isso\\s+d[aeo]\\b`);
const _OBJETO_ANTES_DO_VERBO_RE = new RegExp(`^\\s*(?:(?:o|os|a|as|ess[ea]s?|est[ea]s?)\\s+)?(?:${_NAO_E_A_CONSULTA})\\s+(?:\\w+\\s+){0,2}$`);
const _OBJETO_DEPOIS_DE_DE_RE = /^\s+d[aeo]s?\s+(?:(?:meus?|minhas?|ess[ea]s?|est[ea]s?|noss[ao]s?)\s+)?([a-z]+)/;
const _DEPOIS_DE_DE_OK = new Set(["ir", "comparecer", "novo", "vez", "vaga", "vagas", "fato", "verdade", "qualquer", "todo", "toda", "forma", "jeito", "maneira", "imediato", "antemao"]);
// "queria cancelar mas não posso", "…mas já paguei": desejo frustrado, não pedido
const _MAS_NAO_POSSO_DEPOIS_RE = /^[^.!?]{0,30}?\bmas\s+(?:eu\s+)?(?:nao\s+(?:posso|da|consigo|tem\s+como|quero)|ja\s+paguei)\b/;

// O PACIENTE DIZ QUE VAI e cita cancelar de passagem (rodada 8): "vou sim amanhã, qualquer imprevisto
// eu aviso pra cancelar", "tinha pensado em cancelar mas deu certo". Com a marca de presença na
// mensagem, nada cancela na hora — a Julia pergunta.
const _VAI_E_CITA_CANCELAR_RE =
  /\bvou\s+sim\b|\bestarei\s+(?:ai|la|presente)\b|\b(?:estou|to)\s+indo\b|\bconfirmo\s+(?:a\s+|minha\s+)?presenca\b|\bpresenca\s+confirmada\b|(?<!\bnao\s)\bdeu\s+certo\b|\bvou\s+comparecer\b|\birei\s+sim\b/;
// MUDOU DE IDEIA NA MESMA MENSAGEM (rodada 8): "cancela… não, pera, deixa", "cancela. aliás não,
// mantém", "cancela, mudei de ideia" — o que vem DEPOIS do verbo desfaz o pedido.
const _RETRATACAO_DEPOIS_RE =
  /\b(?:pera|perai|ops|alias|na\s+verdade|mudei\s+de\s+ideia|pensando\s+bem|melhor\s+nao|esquece|deixa\s+(?:como\s+esta|quieto|assim|pra\s+la)|mantem|mantenha)\b|\bdeixa\s*[.!]*$/;

function _verboDePedidoValido(t: string): boolean {
  if (_NEGADORES_GERAIS_RE.test(t)) return false;
  if (_VAI_E_CITA_CANCELAR_RE.test(t)) return false;
  // o paciente CITA o texto do lembrete ("Para cancelar responda Cancelar"): não está pedindo
  if (/\brespond[ae]\b/.test(t) && /\b(?:para|pra)\s+(?:cancelar|desmarcar)\b/.test(t)) return false;
  for (const m of t.matchAll(_VERBO_DE_PEDIDO_RE)) {
    const idx = m.index ?? 0;
    const fim = idx + m[0].length;
    // pergunta com "?" sem marca de pedido ("cancelar tem custo?") é dúvida — mas só a FRASE do
    // verbo conta: "Td bem? Vou ter que desmarcar a sessão de hoje" é pedido (o replay de 60 dias
    // mostrou 4 pedidos reais, 2 deles "cancelamento claro", barrados pelo "?" do cumprimento)
    const ini = Math.max(t.lastIndexOf("?", idx - 1), t.lastIndexOf(".", idx - 1), t.lastIndexOf("!", idx - 1), t.lastIndexOf("\n", idx - 1)) + 1;
    const resto = t.slice(fim);
    const corte = resto.search(/[.!?\n]/);
    const frase = t.slice(ini, corte < 0 ? t.length : fim + corte + 1);
    if (frase.trimEnd().endsWith("?") && !_MARCA_DE_PEDIDO_RE.test(frase)) {
      const fimDaOracao = resto.search(/[,;.!?\n]/);
      if (!(fimDaOracao >= 0 && resto[fimDaOracao] !== "?" && _MARCA_DE_NECESSIDADE_RE.test(frase))) continue;
    }
    // só a oração do verbo (depois da última pontuação) conta para o que vem antes
    const antes = t.slice(Math.max(0, idx - 40), idx).split(/[,.;!?\n]/).pop() ?? "";
    if (_pedidoNegado(t, idx) || _negadoDepois(t, fim)) continue;
    if (/\b(?:n|nunca)\s+(?:\w+\s+){0,2}$/.test(antes)) continue;
    if (_ANTES_DO_VERBO_RE.test(antes)) continue;
    // rodada 6: "sem chance de cancelar", "sem cancelar"; "te falo se cancela", "se precisar
    // cancelar eu ligo" ("se puder cancelar" continua pedido); "queria poder cancelar", "bem que eu queria"
    if (/\bsem\s+(?:\w+\s+){0,2}$/.test(antes)) continue;
    // rodada 8: "esquece o cancelamento", "desfaz o cancelamento", "cancela o pedido de cancelamento"
    if (/^(?:cancelamento|desmarcacao)$/.test(m[0]) &&
        /\b(?:esquec\w+|desfaz\w*|desfac\w+|desconsider\w+|ignor\w+|anul\w+|retir\w+|suspend\w+|revert\w+|cancel\w+)\s+(?:(?:o|a|esse|este|aquele|meu)\s+)?(?:(?:pedido|aviso|solicitacao)\s+d[eo]\s+)?$/.test(antes)) continue;
    // rodada 7: "em hipótese nenhuma cancela", "longe de mim cancelar"
    if (/\b(?:em\s+hipotese\s+(?:nenhuma|alguma)|longe\s+de\s+mim|deus\s+me\s+livre(?:\s+de)?)\s+$/.test(antes)) continue;
    if (/\bse\s+(?:eu\s+)?(?:(?:precis\w+|for|vou|tiver\s+que|tenho\s+que|tiver\s+de)\s+)?$/.test(antes)) continue;
    if (/\b(?:queria|gostaria\s+de|quem\s+me\s+dera)\s+poder\s+$|\bbem\s+q(?:ue)?\s+eu\s+queria\s+$/.test(antes)) continue;
    if (_RETRATACAO_DEPOIS_RE.test(t.slice(fim))) continue;
    const depois = t.slice(fim, fim + 70);
    if (_CONDICAO_DEPOIS_RE.test(depois) || _MAS_VOU_DEPOIS_RE.test(depois)) continue;
    if (/^[^.!?]{0,20}?\bso\s+se\b/.test(depois) || _MAS_NAO_POSSO_DEPOIS_RE.test(depois)) continue;
    if (_OUTRA_COISA_RE.test(depois)) continue;
    // "cancela a do hugo não", "cancela essa não": a oração do pedido termina em "não"
    if (/\bnao(?:\s+(?:k{2,}|rs+|viu|ta|hein|ne))?\s*$/.test(depois.split(/[,;.!?\n]/)[0])) continue;
    if (_OBJETO_SEM_ARTIGO_RE.test(depois) || _OBJETO_ANTES_DO_VERBO_RE.test(antes)) continue;
    const depoisDeDe = _OBJETO_DEPOIS_DE_DE_RE.exec(depois);
    if (depoisDeDe && !_OBJETO_DA_CONSULTA.has(depoisDeDe[1]) && !_DEPOIS_DE_DE_OK.has(depoisDeDe[1]) &&
        !/^(?:c[o]?n?[sc]u?l?t|horar|agend|atend|sess)/.test(depoisDeDe[1])) continue;
    // "só cancela se eu avisar", "cancela se eu não aparecer", "cancela caso precise", "cancela
    // quando eu mandar", "cancela se necessário": condição logo depois do verbo, com qualquer verbo
    // ("cancela se possível" é cortesia e continua pedido)
    if (/^[^.!?]{0,30}?\bse\s+eu\s+(?:nao\s+)?[a-z]+/.test(depois) && /\b(?:so|somente|apenas)\b/.test(antes + " " + depois.slice(0, 20))) continue;
    if (/^\s+(?:(?:so|somente|apenas|unicamente)\s+)?(?:(?:se|caso)\s+(?:(?:eu|ninguem|ele|ela)\s+)?(?:nao\s+)?(?!possivel\b|puder\b|der\b|for\s+possivel\b|nao\s+for\s+incomodo\b)[a-z]+|quando\s+eu\s+[a-z]+)/.test(depois)) continue;
    const objeto = _OBJETO_DEPOIS_DO_VERBO_RE.exec(depois);
    // erro de digitação na palavra da consulta ("cosulta", "horariu", "agendamneto") continua consulta
    if (objeto && !_OBJETO_DA_CONSULTA.has(objeto[1]) && !/^(?:c[o]?n?[sc]u?l?t|horar|agend|atend|sess)/.test(objeto[1])) continue;
    return true;
  }
  return false;
}

const _CANCELAR_HIPOTESE_RE =
  /\bse\s+eu\s+(?:cancelar|desmarcar)\b|\btalvez\b|\bsera\s+que\b|\bcaso\s+eu\b|\bdesist\w*\s+de\s+(?:cancelar|desmarcar)\b|\b(?:foi|esta|ta|estava|consta|ficou)\s+(?:como\s+)?(?:cancelad|desmarcad)|\bmulta\b|\btaxa\b|\bprazo\b|\bregra\b|\bcomo\s+funciona\b|(?<!\b(?:tem|tenho|ter|temos)\s)\bcomo\s+(?:que\s+)?(?:eu\s+)?(?:cancel\w*|desmarc\w*|faco)|\b(?:por\s*que|porque|pq)\s+(?:\w+\s+)?(?:cancel\w*|desmarc\w*)|\bpolitica\b|\bquanto\s+tempo\b|\bate\s+quando\b|\b(?:cancelaram|desmarcaram)\b|\bposso\s+(?:\w+\s+)?(?:cancelar|desmarcar)\b|\bda\s+(?:pra|para)\s+(?:cancelar|desmarcar)\s+(?:pelo|no|por|na|pela)\b/;

/**
 * O cancelar pode fazer o PUT agora, sem perguntar?
 *
 * Sim quando: a mensagem pede cancelar; ou é o "sim" à pergunta da Julia; ou é
 * continuação (CPF, número da lista) de um pedido explícito do paciente. O
 * pedido mais recente vence: quem pediu para cancelar e depois disse "prefiro
 * remarcar" não perde a consulta quando manda o CPF.
 */
export function podeCancelarSemPerguntar(a: {
  atual: unknown;
  anterioresDoPaciente?: unknown[] | null;
  ultimaDaJulia?: unknown;
  /**
   * esta conversa marcou uma consulta nos últimos minutos (marcouHaPoucoNaConversa) ou já
   * concluiu um cancelamento nas últimas 24 h: a palavra solta não cancela sem a pergunta
   */
  marcouHaPouco?: boolean;
}): boolean {
  const agora = lerPedidoDeCancelar(a.atual);
  const _ultimaEhAPergunta = String(a.ultimaDaJulia ?? "").includes(PERGUNTA_CANCELAR_MARCA);
  // "CANCELAR" SOLTO MINUTOS DEPOIS DE MARCAR (06/12, Fabi; etapa 1 de 14/12): a consulta tinha
  // sido marcada 3 min antes e a palavra solta cancelou na hora. Pedido de até 3 palavras, com
  // marcação recente na conversa, passa pela pergunta que diz qual consulta; com motivo escrito
  // ("me enganei de unidade, quero cancelar") segue direto.
  if (a.marcouHaPouco && !_ultimaEhAPergunta && agora === "cancelar" && _pedidoSolto(a.atual)) return false;
  // HIPÓTESE, PERGUNTA SOBRE A SITUAÇÃO E DESISTÊNCIA NÃO SÃO PEDIDO (revisão adversarial 14/12):
  // "foi cancelada?", "tem multa se eu cancelar", "talvez eu precise cancelar", "desisti de cancelar".
  if (agora === "cancelar" && _CANCELAR_HIPOTESE_RE.test(stripAccents(semMetadados(a.atual).toLowerCase()))) return false;
  // I1–I5 (rodada 4): o verbo tem de estar em forma de pedido, sem negação, hipótese, tentativa nem outro objeto
  if (agora === "cancelar") return _verboDePedidoValido(stripAccents(semMetadados(a.atual).toLowerCase()));
  if (agora === "remarcar") return false;
  if (_ultimaEhAPergunta) {
    const t = stripAccents(String(a.atual ?? "").toLowerCase()).trim();
    // pergunta e pedido de tempo ("Ok, vou ver e te falo") não são o "sim" (15/11)
    if (t.includes("?") || pedeParaEsperar(t)) return false;
    return _eSimAoCancelar(t);
  }
  // a mensagem ATUAL nega o cancelamento ("cancela não"): nenhum pedido antigo a reabre (rodada 3, H1)
  if (_temCancelarNegado(stripAccents(semMetadados(a.atual).toLowerCase()))) return false;
  // sem o comentário de metadados: "intent=cancelar" não é o paciente pedindo (10/11)
  const anteriores = (a.anterioresDoPaciente || []).map((x) => semMetadados(x)).slice(-6).reverse();
  for (const t of anteriores) {
    const p = lerPedidoDeCancelar(t);
    if (p === "cancelar") return true;
    if (p === "remarcar") return false;
  }
  return false;
}

/** "de hoje, às 10:00" / "de amanhã (24/09), às 15:20" / "de 25/09 (sexta)". */
export function quandoDaConsulta(dataISO: unknown, hora: unknown, hojeISO: string): string {
  const d = String(dataISO ?? "").slice(0, 10);
  const h = String(hora ?? "").slice(0, 5);
  let q = "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    if (d === hojeISO) q = "de hoje";
    else if (d === addDaysToISO(hojeISO, 1)) q = `de amanhã (${d.slice(8, 10)}/${d.slice(5, 7)})`;
    else q = `de ${formatDateLabel(d)}`;
  }
  const hh = /^\d{2}:\d{2}$/.test(h) ? `às ${h}` : "";
  return [q, hh].filter(Boolean).join(", ");
}

/** A pergunta antes de cancelar: diz QUAL consulta e oferece remarcar. Sai literal. */
export function textoPerguntaCancelar(a: { dataISO: unknown; hora: unknown; medico: unknown; hojeISO: string }): string {
  const quando = quandoDaConsulta(a.dataISO, a.hora, a.hojeISO);
  const medico = String(a.medico ?? "").trim();
  return (
    `${PERGUNTA_CANCELAR_MARCA} sua consulta${quando ? ` ${quando}` : ""}${medico ? ` com ${medico}` : ""}? ` +
    "Se preferir *remarcar* para outro dia, é só me dizer que eu vejo os horários. 🙏"
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CANCELAR A CONSULTA CERTA (14/12/2026, etapa 1 da avaliação do mês 14/11–14/12)
// ─────────────────────────────────────────────────────────────────────────────
// O número da consulta chegava ao cancelar HERDADO da conversa (o classificador o copia do
// estado ou do histórico) e o PUT saía sem ninguém conferir de que dia era aquela consulta. A
// resposta "Agendamento N cancelado com sucesso" era reescrita pelo modelo com a data e a hora
// que estavam na conversa: 25/11 "marcada para amanhã" (era a de hoje), 03/12 "às 8h40" (era
// 10h20). Com duas consultas, a lista numerada também era reescrita (sem os números internos) e
// nenhuma das 3 conversas de 60 dias concluiu (06/11, 01/12 Telma, 14/12 Renato).
//
// Regra: quem decide QUAL consulta é a lista de consultas de pé lida do Amigo, cruzada com o
// que o paciente escreveu (dia, número da lista, "sim" à pergunta que nomeou a consulta). O
// número herdado sozinho nunca decide: no máximo vira a pergunta "Quer que eu cancele sua
// consulta de …?". A exceção é a resposta à mensagem de confirmação (index.ts, _viaConfirmacaoC),
// onde a consulta vem da linha da própria mensagem.
export type ConsultaMarcada = { id: string; inicio: string; medico: string };

/** As consultas de hoje em diante, não canceladas, em ordem, lidas da resposta do Amigo. */
export function consultasFuturas(atts: unknown, hojeISO: string): ConsultaMarcada[] {
  const out: ConsultaMarcada[] = [];
  for (const bruto of Array.isArray(atts) ? atts : []) {
    if (!bruto || typeof bruto !== "object") continue;
    const a = bruto as Record<string, unknown>;
    const status = String(a.status ?? "").toLowerCase();
    if (["cancelled", "canceled", "cancelado", "cancelada"].includes(status) || a.canceled === true || a.canceled === "true") continue;
    const ini = String(a.start_date ?? a.date ?? "").replace(" ", "T").slice(0, 16);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(ini) || ini.slice(0, 10) < hojeISO) continue;
    const id = String(a.id ?? "").trim();
    if (!/^\d+$/.test(id)) continue;
    const u = a.user as Record<string, unknown> | null | undefined;
    out.push({ id, inicio: ini, medico: String(a.doctor_name ?? a.user_name ?? u?.name ?? "").trim() });
  }
  return out.sort((x, y) => (x.inicio < y.inicio ? -1 : x.inicio > y.inicio ? 1 : 0));
}

/**
 * Os dias que a mensagem cita, em ISO e em ordem: "hoje", "amanhã", "depois de amanhã",
 * "dia 11", "04/12", "4 de janeiro", "sexta". Sem interpretar (pedido, exclusão, passado): quem
 * usa cruza com as consultas que existem. Vazio = o paciente não disse dia nenhum.
 */
export function datasCitadas(texto: unknown, hojeISO: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(hojeISO))) return [];
  let t = stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " ");
  if (!t.trim()) return [];
  const out = new Set<string>();
  if (/\bdepois de amanha\b/.test(t)) {
    out.add(somaDias(hojeISO, 2));
    t = t.replace(/\bdepois de amanha\b/g, " ");
  }
  if (/\b(hoje|hj)\b/.test(t)) out.add(hojeISO);
  if (/\bamanha\b/.test(t)) out.add(somaDias(hojeISO, 1));
  // 04/12 · 4/12/26
  for (const m of t.matchAll(/(?<![\d/])(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2}|\d{4}))?(?![\d/])/g)) {
    const iso = dataDDMM(Number(m[1]), Number(m[2]), m[3], hojeISO);
    if (iso) out.add(iso);
  }
  // 4 de janeiro · dia 4 de janeiro
  const comMes = new RegExp(`\\b(\\d{1,2})\\s+de\\s+${MESES_RE}\\b`, "g");
  for (const m of t.matchAll(comMes)) {
    const mes = mesPedido(m[2], hojeISO);
    if (mes && dataValida(mes.y, mes.m, Number(m[1]))) out.add(isoDe(mes.y, mes.m, Number(m[1])));
  }
  t = t.replace(comMes, " ");
  // dia 11
  for (const m of t.matchAll(/\bdia\s+(\d{1,2})(?![\d/:h])/g)) {
    const iso = proximoDiaDoMes(Number(m[1]), hojeISO);
    if (iso) out.add(iso);
  }
  // sexta · segunda-feira: a próxima a partir de hoje (hoje conta)
  const hojeDia = diaDaSemanaISO(hojeISO);
  for (const m of t.matchAll(new RegExp(`\\b${DIA_RE}`, "gu"))) {
    const dia = DIAS_NOMES.indexOf(m[1]);
    if (dia < 0) continue;
    let n = (dia - hojeDia + 7) % 7;
    // "quinta que vem" dito numa quinta é a da semana que vem, não hoje (revisão adversarial 14/12)
    if (n === 0) {
      const ini = m.index ?? 0;
      const antes = t.slice(Math.max(0, ini - 12), ini);
      const depois = t.slice(ini + m[0].length, ini + m[0].length + 24);
      if (/\b(?:proxima|proximo|prox)\s+$/.test(antes) || /^\s*(?:que vem|da semana que vem|da outra semana)\b/.test(depois)) n = 7;
    }
    out.add(somaDias(hojeISO, n));
  }
  return [...out].sort();
}

// "Cancelar", "Cancelar por favor", "Quero cancelar": pedido sem motivo nem detalhe.
function _pedidoSolto(texto: unknown): boolean {
  const palavras = stripAccents(semMetadados(texto).toLowerCase()).replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  return palavras.length > 0 && palavras.length <= 3;
}

/**
 * Houve marcação nesta conversa nos últimos `janelaMin` minutos? Marcação = auditoria da Julia
 * (booked_event_id, em qualquer intenção: a marcação que nasce do cadastro grava "cadastrar")
 * ou a linha do site ("Agendamento via widget: …").
 */
export function marcouHaPoucoNaConversa(
  linhas: Array<{ ai_entities?: unknown; message_text?: unknown; created_at?: unknown } | null> | null | undefined,
  agoraMs: number,
  janelaMin = 30,
): boolean {
  return (linhas || []).some((l) => {
    if (!l) return false;
    const quando = Date.parse(String(l.created_at ?? ""));
    if (!Number.isFinite(quando) || agoraMs - quando > janelaMin * 60_000 || quando > agoraMs + 60_000) return false;
    const ent = (l.ai_entities || {}) as Record<string, unknown>;
    return !!ent.booked_event_id || String(l.message_text ?? "").startsWith("Agendamento via widget");
  });
}

function _ddmmDaConsulta(c: ConsultaMarcada): string {
  return `${c.inicio.slice(8, 10)}/${c.inicio.slice(5, 7)}`;
}

// A lista que a Julia mostra quando há mais de uma consulta de pé. A marca fixa identifica a
// lista no turno seguinte; a ordem que vale é a do TEXTO mostrado, não a da agenda de agora.
export const LISTA_CANCELAR_MARCA = "Qual delas você quer *cancelar*?";
export function textoListaParaCancelar(consultas: ConsultaMarcada[], _hojeISO: string): string {
  const linhas = consultas.slice(0, 5).map((c, i) =>
    `${i + 1}. ${formatDateLabel(c.inicio.slice(0, 10))} às ${c.inicio.slice(11, 16)}${c.medico ? ` com ${c.medico}` : ""}`);
  return `Encontrei mais de uma consulta no seu nome. ${LISTA_CANCELAR_MARCA}\n\n${linhas.join("\n")}\n\nResponda com o número. 🙏`;
}

// "na segunda" é o dia da semana, nunca a 2ª linha: sem "na "/"no " nos ordinais (revisão 14/12)
const _ORDINAIS_DA_LISTA: Array<[RegExp, number]> = [
  [/^(?:a |o )?primeir[ao](?: opcao| consulta)?$/, 1],
  [/^(?:a |o )?segund[ao](?: opcao| consulta)?$/, 2],
  [/^(?:a |o )?terceir[ao](?: opcao| consulta)?$/, 3],
];

// Resposta à lista (rodada 2, 15/12): dois indicadores de linha, ou "fica/vou", nunca escolhem;
// só palavras leves + UM indicador escolhem a linha.
const _FICA_OU_VAI_LISTA_RE = /\b(?:fica|fico|manter|mantem|mantenho|mantenha|eu vou|vou sim|vou na|vou no|comparec\w*|deixa a|deixar a)\b/;
const _LEVES_LISTA = new Set(["cancela", "cancelar", "cancele", "desmarca", "desmarcar", "quero", "queria", "pode", "ser", "a", "o", "e", "eh", "essa", "esse", "numero", "n", "opcao", "da", "de", "lista", "consulta", "por", "favor", "pfv", "pf", "sim", "mesmo", "obrigada", "obrigado", "obg"]);
const _PALAVRA_DE_LINHA: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, primeira: 1, primeiro: 1, segunda: 2, segundo: 2, terceira: 3, terceiro: 3 };
function _indicadoresDeLinha(t: string): number[] {
  const out: number[] = [];
  for (const m of t.matchAll(/(?<![\d:/.,])[1-9](?![\d:/]|h)/g)) out.push(Number(m[0]));
  for (const w of t.split(/[^a-z0-9]+/)) if (w in _PALAVRA_DE_LINHA) out.push(_PALAVRA_DE_LINHA[w]);
  return out;
}

/**
 * A resposta à lista numerada do cancelar. Lê o NÚMERO ("1", "a 2", "1 . 02/12 as 11h20",
 * "a segunda") contra as linhas do texto que a Julia mandou e devolve a consulta de pé com
 * aquele dia e hora. Número que contradiz o dia escrito, número fora da lista ou consulta que
 * sumiu da agenda: null (a lista volta). Resposta só com dia/hora não é lida aqui — cai na
 * regra do dia dito, que pergunta antes (14/12, Renato: "Hoje as 18 / 17" não dizia se era a
 * que ficava ou a que saía).
 */
export function escolhaNaListaDeCancelar(
  resposta: unknown,
  listaMostrada: unknown,
  futuras: ConsultaMarcada[],
  hojeISO: string,
): ConsultaMarcada | null {
  const lista = String(listaMostrada ?? "");
  if (!lista.includes(LISTA_CANCELAR_MARCA)) return null;
  const linhas = new Map<number, { ddmm: string; hora: string }>();
  for (const m of lista.matchAll(/^(\d)\. (\d{2}\/\d{2}) \([^)]*\) às (\d{2}:\d{2})/gm)) {
    linhas.set(Number(m[1]), { ddmm: m[2], hora: m[3] });
  }
  const t = stripAccents(semMetadados(resposta).toLowerCase()).replace(/\s+/g, " ").trim();
  let n: number | null = null;
  if (_FICA_OU_VAI_LISTA_RE.test(t) || new Set(_indicadoresDeLinha(t)).size > 1) return null;
  // "2 não", "a 1 nunca" (rodada 4, 15/12): a negação vem DEPOIS do número e fecha a frase — "não
  // é a 2". "2, não vou poder ir" é motivo e continua escolhendo a 2.
  if (/(?:\b[1-9]\b|\b(?:um|uma|dois|duas|tres|primeir[ao]|segund[ao]|terceir[ao])\b)\s*,?\s*(?:nao|n|nunca|jamais)\s*(?:[.!,;]|$|\s+(?:essa|esse|e|eh)\b)/.test(t)) return null;
  // "a de segunda", "na segunda", "segunda-feira": dia da semana, não a linha 2 — quem lê é a regra do dia dito
  if (/\b(?:d[aeo]|n[ao]|pra|para)\s+segunda\b(?!\s+(?:consulta|opcao|linha|da\s+lista))|\bsegunda[\s-]feira\b/.test(t)) return null;
  // número seguido de marca de hora ("2 da tarde", "2 horas", "2:00", "2 e meia") é hora, não linha
  if (/^(?:a |o |opcao |numero |n )?[1-9](?::\d{2}|\s+(?:da\s+(?:tarde|manha|noite)|horas?\b|hs?\b|hrs?\b|e\s+meia\b))/.test(t)) return null;
  const num = /^(?:a |o |opcao |numero |n )?([1-9])(?:\s*[.)\-:,ªº°]|\s|$)/.exec(t);
  if (num) n = Number(num[1]);
  else for (const [re, k] of _ORDINAIS_DA_LISTA) if (re.test(t.replace(/[.!]+$/, ""))) n = k;
  let viaLeves = "";
  if (n === null) {
    // só palavras leves + UM indicador de linha ("cancela a 2", "dois", "a primeira da lista", "2️⃣")
    const sobra = t.split(/[^a-z0-9]+/).filter((w) => w && !_LEVES_LISTA.has(w));
    if (sobra.length === 1 && (/^[1-9]$/.test(sobra[0]) || sobra[0] in _PALAVRA_DE_LINHA)) {
      n = /^[1-9]$/.test(sobra[0]) ? Number(sobra[0]) : _PALAVRA_DE_LINHA[sobra[0]];
      viaLeves = sobra[0];
    }
  }
  if (n === null) return null;
  const linha = linhas.get(n);
  if (!linha) return null;
  // "segunda" sozinho com uma segunda-feira em OUTRA linha da lista: pode ser o dia — ambíguo
  if (!num && (/^(?:a |o )?segund[ao]$/.test(t.replace(/[.!]+$/, "")) || /^segund[ao]$/.test(viaLeves))) {
    for (const [k, l] of linhas) if (k !== 2 && l && new RegExp(`^${k}\\. ${l.ddmm.replace("/", "\\/")} \\(segunda`, "m").test(lista)) return null;
  }
  const consulta = futuras.find((c) => _ddmmDaConsulta(c) === linha.ddmm && c.inicio.slice(11, 16) === linha.hora) || null;
  if (!consulta) return null;
  // "1 - 09/12" com a linha 1 em 02/12: o número e o dia não batem — não escolhe sozinho
  const resto = num ? t.slice(num[0].length) : "";
  // hora escrita que não é a da linha escolhida ("1 às 11:00" com a linha 1 às 10:00): não escolhe
  const horaDita = horaDoTexto(resto);
  if (horaDita && horaDita !== linha.hora) return null;
  const dias = datasCitadas(resto, hojeISO);
  if (dias.length && !dias.includes(consulta.inicio.slice(0, 10))) return null;
  return consulta;
}

/**
 * A consulta que a pergunta "Quer que eu *cancele* sua consulta de …?" nomeou, achada entre as
 * de pé pelo dia e pela hora escritos NA PERGUNTA. O "sim" do paciente vale para ela — não para
 * o número que o classificador trouxe no turno seguinte.
 */
export function consultaDaPerguntaDeCancelar(pergunta: unknown, futuras: ConsultaMarcada[], hojeISO: string): ConsultaMarcada | null {
  const p = String(pergunta ?? "");
  const i = p.indexOf(PERGUNTA_CANCELAR_MARCA);
  if (i < 0) return null;
  const frase = p.slice(i, p.indexOf("?", i) < 0 ? undefined : p.indexOf("?", i));
  const hora = /às (\d{2}:\d{2})/.exec(frase)?.[1] || "";
  let dia = "";
  const dm = /(\d{2})\/(\d{2})/.exec(frase);
  if (dm) dia = dataDDMM(Number(dm[1]), Number(dm[2]), undefined, hojeISO) || "";
  else if (/\bde hoje\b/.test(frase)) dia = hojeISO;
  if (!dia || !hora) return null;
  const achadas = futuras.filter((c) => c.inicio.slice(0, 10) === dia && c.inicio.slice(11, 16) === hora);
  return achadas.length === 1 ? achadas[0] : null;
}

export type DecisaoDoCancelar =
  | { acao: "cancelar"; consulta: ConsultaMarcada; por: "numero_da_lista" | "dia_dito" | "pergunta" | "confirmacao" | "unica" }
  | { acao: "perguntar"; consulta: ConsultaMarcada; por: "dia_sem_pedido" | "dia_sem_consulta" | "a_que_fica" | "herdada" }
  | { acao: "listar"; consultas: ConsultaMarcada[] }
  | { acao: "nenhuma" };

const _FICA_RE = /\b(manter|mantem|mantenho|mantenha|mantenham|ficar com|fico com|vou ficar)\b/;

// "a outra", "não é essa", "menos a…": a frase aponta para OUTRA consulta
const _APONTA_OUTRA_RES: RegExp[] = [
  // "a outra", "essa outra", "outra consulta" — mas não "outra data/dia/hora/vez/semana/unidade"
  /\b(?:a|na|da|essa|esta)\s+outra\b(?!\s+(?:data|dia|hora|horario|semana|vez|unidade|clinica))/,
  /\boutra\s+consulta\b/,
  // "não essa semana" é quando, não qual
  /\bnao\s+e\s+essa\b|\bessa\s+nao\b|\bnao\s+essa\b(?!\s+(?:semana|data|hora|vez|segunda|terca|quarta|quinta|sexta))|\bnao[\s,]+a\s+d[eoa]s?\b/,
  /\bmenos\s+a\b|\bexceto\b|\btirando\s+a\b/,
];
// "só vou na…", "eu vou", "vou comparecer": a frase diz a qual consulta o paciente VAI
const _VAI_OU_FICA_RES: RegExp[] = [
  /\bso\s+vou\s+(?!precisar|ter\s+que|cancelar|desmarcar|remarcar|reagendar)/,
  /\beu\s+vou\s*(?:[.,!;]|$|sim\b|na\b|no\b|nessa\b|nesse\b)/,
  /\bvou\s+n[ao]\s+d[oae]s?\b/,
  /\bvou\s+(?:sim|comparecer)\b/,
];
const _SEPARA_RES: RegExp[] = [..._APONTA_OUTRA_RES, ..._VAI_OU_FICA_RES];

/** A frase aponta para OUTRA consulta ("a outra", "não é essa", "menos a de amanhã") — vale mesmo com uma só de pé. */
function _apontaOutra(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " ");
  return _APONTA_OUTRA_RES.some((re) => re.test(t));
}

/** A frase separa a consulta que fica da que sai, ou aponta "a outra": não dá para saber QUAL pelo dia/médico citado. */
export function mensagemSeparaConsultas(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " ");
  if (!t.trim()) return false;
  if (_FICA_RE.test(t)) return true;
  for (const re of _SEPARA_RES) {
    const g = new RegExp(re.source, "g");
    for (const m of t.matchAll(g)) {
      // "não vou na do dia 11", "nunca vou": negado não separa nada
      const antes = t.slice(Math.max(0, (m.index ?? 0) - 8), m.index ?? 0);
      if (/\b(?:nao|nunca)\s+$/.test(antes) && /\bvou\b/.test(m[0])) continue;
      return true;
    }
  }
  return false;
}

/** O domingo que fecha a semana (segunda a domingo) do dia dado. */
function _domingoDaSemana(iso: string): string {
  const dow = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return dow === 0 ? iso : somaDias(iso, 7 - dow);
}

/**
 * A HORA, o PERÍODO ou a SEMANA/MÊS que o paciente escreveu não são os desta consulta (rodada 2
 * da revisão adversarial, 15/12): "cancela a das 14h20", "a da tarde", "a da semana que vem"
 * em resposta ao lembrete da consulta de amanhã às 10h não cancelam a das 10h. Período e semana
 * só contam na forma que APONTA ("a da tarde", "a consulta da semana que vem"); "só vou poder na
 * semana que vem, cancela" é explicação.
 */
function _horaOuPeriodoDeOutra(
  texto: unknown,
  c: { dataISO: string; hora?: string | null },
  hojeISO: string,
  /** horas ("HH:MM") das OUTRAS consultas de pé, quando quem chama tem a lista */
  horasDasOutras: string[] = [],
): boolean {
  // "trabalho até as 18h" é motivo, não a hora da consulta (rodada 4, 15/12)
  const bruto = semMetadados(texto).replace(/\bat[eé]\s+(?:[aà]s?\s+)?\d{1,2}(?:\s*[:h]\s*\d{0,2})?\s*(?:hs|hrs?|horas?)?/gi, " ");
  // "semana q vem", "prox semana": a abreviação não era lida e a consulta do lembrete era cancelada
  const t = stripAccents(bruto.toLowerCase()).replace(/\s+/g, " ").replace(/\bq\b/g, "que").replace(/\bprox\b\.?/g, "proxima");
  const hora = String(c.hora ?? "").slice(0, 5);
  const temHora = /^\d{2}:\d{2}$/.test(hora);
  const dita = horaDoTexto(bruto);
  if (dita && temHora && dita !== hora) {
    // "às 15h" para a consulta das 15h20: hora cheia, sem minutos escritos, na mesma hora — é ela
    // (o paciente arredonda). Não vale se outra consulta de pé for exatamente nessa hora cheia.
    const semMinutos = dita.endsWith(":00") && !/\d{1,2}\s*(?::|h|hs|hrs?|horas?)\s*00\b/.test(t);
    if (!(semMinutos && dita.slice(0, 2) === hora.slice(0, 2) && !horasDasOutras.includes(dita))) return true;
  }
  let periodo = /(?:\ba|\bas|\bconsulta|\bsessao|\bhorario)\s+d[aeo]\s+(tarde|manha|semana que vem|proxima semana|outra semana|semana seguinte|mes que vem|proximo mes)\b/.exec(t)?.[1] ?? "";
  if (!periodo) {
    // "cancela a semana q vem", "cancela a q é semana q vem", "cancelar pois semana que vem estarei
    // viajando": o período está na oração do pedido e ali ninguém fala em remarcar — é de quando é a
    // consulta que ele quer cancelar. "cancela a de amanhã, semana que vem eu remarco" não entra.
    for (const o of t.split(/[,.;!?\n]+/)) {
      if (!/\b(?:cancel|desmarc)/.test(o) || /\b(?:remarc|reagend|marc|agend)/.test(o)) continue;
      const m = /\b(semana que vem|proxima semana|outra semana|semana seguinte|mes que vem|proximo mes)\b/.exec(o);
      if (m) { periodo = m[1]; break; }
    }
  }
  if (!periodo) return false;
  const dia = String(c.dataISO ?? "").slice(0, 10);
  if (periodo === "tarde") return temHora && hora < "12:00";
  if (periodo === "manha") return temHora && hora >= "12:00";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  if (periodo.includes("semana")) return dia <= _domingoDaSemana(hojeISO);
  return dia.slice(0, 7) === hojeISO.slice(0, 7);
}

// A MENSAGEM DESIGNA UMA CONSULTA POR ALGO QUE NÃO SE CONFERE COM ESTA (rodada 3 da revisão
// adversarial, 15/12). As rodadas 1 e 2 foram fechando, uma a uma, as formas de dizer "é a outra";
// a rodada 3 achou mais: data em forma que o leitor de datas não lê ("a de 22", "22.12", "22/dez",
// "vinte e dois"), posição ("a última", "a 2ª consulta", "a de depois", "a mais longe"), "a
// diferente", "a que não é a das 10h", nome sem "dr" ("a do lucas"), dia que já passou ("a de
// 12/12"). Em vez de mais uma lista do que aponta OUTRA, a pergunta virou: tudo o que a frase usa
// para designar uma consulta CONFERE com esta? Número que não é o dia, o mês, a hora nem o minuto
// dela; palavra de posição; "a do/da/de X" em que X não é dia, período nem o médico dela — nada
// disso cancela na hora. Quem chama mostra a lista ou pergunta.
const _POSICAO_RE =
  /\b(?:primeir[ao](?!\s+vez)|terceir[ao]|ultim[ao]|penultim[ao]|seguinte|posterior|anterior|diferente)\b|\bsegund[ao]\s+(?:consulta|opcao|sessao|da\s+lista)\b|\b(?:a|o)\s+proxim[ao]\b(?!\s+(?:semana|segunda|terca|quarta|quinta|sexta|sabado|domingo|mes|ano|vez))|\bproxim[ao]\s+(?:consulta|sessao)\b/;
// número por extenso só quando DESIGNA ("as duas", "a do vinte e dois", "dia vinte"): "trabalhando
// em dois períodos" e "três crianças doentes" são motivo, não consulta (medido nos 60 dias)
const _NUMERO_POR_EXTENSO_RE =
  /\b(?:as\s+duas|os\s+dois|ambas|todas|(?:a|o|dia|d[aeo])\s+(?:dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta))\b/;
// Número com unidade é MOTIVO, não consulta ("febre há 3 dias", "filho de 3 anos", "40 minutos no
// trânsito", "trabalho até as 18h") — a rodada 3 tinha apertado demais e isso virava lista.
const _UNIDADE_DO_MOTIVO =
  "dias?|semanas?|mes(?:es)?|anos?|min(?:utos?)?|filh[oa]s?|criancas?|compromissos?|reuni(?:ao|oes)|vezes|graus?|kg|reais|pessoas?|exames?|turnos?|periodos?|empregos?|plant(?:ao|oes)|provas?|cirurgias?";
const _NUMERO_DO_MOTIVO_RE = new RegExp(`\\bate\\s+(?:as?\\s+)?\\d{1,2}(?:\\s*[:h]\\s*\\d{0,2})?\\s*(?:hs|hrs?|horas?)?|\\d+\\s*(?:${_UNIDADE_DO_MOTIVO})\\b`, "g");
// "cancela a X": o que pode vir depois do artigo sem designar OUTRA consulta. Fora disso ("a nova",
// "a antiga", "a errada", "a repetida", "a depois do natal") a frase escolhe por algo que não dá
// para conferir — lista ou pergunta (rodada 4, 15/12).
const _DEPOIS_DO_ARTIGO_CONHECIDO = new Set([
  "sessao", "sessoes", "avaliacao", "fisioterapia", "fisio", "infiltracao", "aplicacao", "marcacao", "agenda", "agendamento", "reserva",
  "visita", "ida", "vinda", "presenca", "data", "hora", "minha", "minhas", "nossa", "de", "da", "do", "das", "dos", "que", "mais", "com",
  "mesma", "gente", "partir", "principio", "tempo", "senhora", "sra", "dra", "doutora", "tarde", "noite", "manha", "proxima",
  "segunda", "terca", "quarta", "quinta", "sexta", "outra", "ultima", "primeira", "esta", "essa", "aquela", "este", "esse", "tal", "referida",
]);
const _DESIGNADOR_CONHECIDO = new Set([
  "dia", "hoje", "hj", "amanha", "manha", "tarde", "noite", "segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo",
  "semana", "mes", "consulta", "sessao", "lembrete", "mensagem", "confirmacao", "minha", "meu", "nossa", "nosso", "proxima", "proximo",
]);

function _designaOutraConsulta(
  texto: unknown,
  c: { dataISO: string; hora?: string | null; medico?: string | null },
  hojeISO: string,
  o: {
    /** duas ou mais consultas de pé: qualquer número solto ou por extenso conta ("estou com 2 filhos doentes" só custa a lista) */
    numerosSoltos: boolean;
    /** quem chama NÃO tem a lista de consultas (atalho do lembrete): "com o lucas" também tira do atalho */
    semLista?: boolean;
  },
): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " ").replace(/\bq\b/g, "que").replace(_NUMERO_DO_MOTIVO_RE, " ");
  if (!t.trim()) return false;
  const dia = String(c.dataISO ?? "").slice(0, 10);
  const hora = String(c.hora ?? "").slice(0, 5);
  // dia escrito que não é o desta consulta — inclusive o que já passou ("cancela a de 12/12"); data
  // antiga (nascimento) não conta
  const limite = somaDias(hojeISO, -60);
  if (datasCitadas(texto, hojeISO).some((d) => d >= limite && d !== dia)) return true;
  if (_POSICAO_RE.test(t)) return true;
  if (o.numerosSoltos && _NUMERO_POR_EXTENSO_RE.test(t)) return true;
  // "cancela só uma", "cancela o restante" (rodada 6): com duas ou mais de pé, não diz qual
  if (o.numerosSoltos && /\b(?:so|somente|apenas)\s+uma\b|\buma\s+(?:so|delas|das\s+duas)\b|\b(?:restantes?|resto)\b/.test(t)) return true;
  // rodada 7 — o mesmo no masculino e com demonstrativo, sempre colado ao verbo de cancelar:
  // "cancela o outro", "aquela outra", "uma outra", "aoutra" ("outro dia", "outra hora" não contam)
  if (/\b(?:cancel\w*|desmarc\w*)\s+(?:(?:o|a|os|as|um|uma|ess[ea]|est[ea]|aquel[ea])\s+)*a?outr[ao]s?\b(?!\s+(?:dia|data|hora|horario|vez|momento|semana|mes|coisa|compromisso)\b)/.test(t)) return true;
  // "cancela o mais longe", "esse mais distante", "o que é mais longe" ("o mais rápido possível" é pressa)
  if (/\b(?:cancel\w*|desmarc\w*)\s+(?:o|os|ess[ea]|est[ea]|aquel[ea])\s+(?:que\s+(?:e|eh|fica|esta|ta)\s+)?mais\s+(?!de\b|rapido\b|breve\b|depressa\b|urgente\b|cedo\s+possivel\b)/.test(t)) return true;
  // "cancela o da tarde", "essa de tarde", "aquele da manhã": o período tem de ser o desta consulta
  const periodoDito = /\b(?:cancel\w*|desmarc\w*)\s+(?:o|os|ess[ea]|est[ea]|aquel[ea])\s+d[ae]\s+(tarde|manha|noite)\b/.exec(t);
  if (periodoDito) {
    const h = Number((c.hora || "").slice(0, 2));
    const periodoDela = !c.hora ? "" : h < 12 ? "manha" : h < 18 ? "tarde" : "noite";
    if (periodoDela !== periodoDito[1]) return true;
  }
  // "cancela alguma", "qualquer uma", "uma aí", "o que for", "tanto faz", "cancela tudo": não diz qual
  if (o.numerosSoltos && (/\b(?:cancel\w*|desmarc\w*)\s+(?:\w+\s+)?(?:alguma|qualquer|sei\s+la|uma\s+ai|o\s+que\s+for)\b|\btanto\s+faz\b/.test(t) ||
      /\b(?:cancel\w*|desmarc\w*)\s+(?:tudo|todas|todos)\b(?!\s+(?:bem|bom|certo|ok|os|as)\b)/.test(t))) return true;
  // números: valem o dia, o mês, o ano, a hora e o minuto DESTA consulta. CPF, telefone e data
  // completa (quem julga a data é a leitura de datas, acima) ficam de fora.
  const ok = new Set<number>();
  if (/^\d{4}-\d{2}-\d{2}$/.test(dia)) for (const n of [dia.slice(8, 10), dia.slice(5, 7), dia.slice(2, 4), dia.slice(0, 4)]) ok.add(Number(n));
  if (/^\d{2}:\d{2}$/.test(hora)) for (const n of [hora.slice(0, 2), hora.slice(3, 5)]) ok.add(Number(n));
  const semId = t
    .replace(/\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}/g, " ")
    // CPF e telefone, com ou sem ponto, traço e espaço ("111 222 333-44"): 8 dígitos ou mais no grupo
    .replace(/\d[\d .\-]*\d/g, (g) => (g.replace(/\D/g, "").length >= 8 ? " " : g))
    .replace(/\d{5,}/g, " ");
  const reNumero = o.numerosSoltos ? /(?<!\d)(\d{1,4})(?!\d)/g : /\b(?:a|as|o)\s+(?:d[aeo]s?\s+)?(\d{1,2})(?!\d)/g;
  for (const m of semId.matchAll(reNumero)) if (!ok.has(Number(m[1]))) return true;
  // "a do lucas", "a de depois", "a que não é…", "a mais longe"
  const nomes = new Set(_tokensDeMedico(String(c.medico ?? "")));
  const doMedico = (x: string) => nomes.has(x.replace(/z/g, "s"));
  // "a consulta mais distante", "a consulta de depois" (rodada 5): com "consulta" no meio o
  // designador sumia. "a consulta que tenho amanhã" e "a consulta de amanhã" não entram aqui.
  const tG = t.replace(/(?:\b(?:a|as|minha|essa|esta|aquela)\s+)?\b(?:consultas?|sessao|sessoes)\s+(?=(?:mais|de\s+depois)\b)/g, "a ");
  for (const m of tG.matchAll(/\b(a|as|aquela|essa|esta|o|esse)\s+(d[aeo]s?|que|mais|com)\s+(?:o\s+|a\s+)?(?:dra?\.?\s+|doutora?\s+)?([a-z0-9]+)/g)) {
    const [, artigo, prep, x] = m;
    const ehDe = /^d[aeo]s?$/.test(prep);
    if (!ehDe && !["a", "as", "aquela"].includes(artigo)) continue;
    if (!ehDe) {
      if (prep === "com" && doMedico(x)) continue;
      if (prep === "mais" && x === "de") continue; // "a mais de 2 semanas com dor": tempo, não consulta
      return true; // "a que…", "a mais…", "a com o…"
    }
    if (/^\d/.test(x)) continue; // número: conferido acima
    if (x === "depois") {
      if (!/\bdepois de amanha\b/.test(t)) return true;
      continue;
    }
    if (_DESIGNADOR_CONHECIDO.has(x) || doMedico(x)) continue;
    return true;
  }
  // "cancela a nova", "sim, a antiga": depois do verbo de cancelar (ou do "sim" que responde à
  // pergunta), artigo + palavra que não é a consulta nem algo que se confere com ela
  for (const m of t.matchAll(/(?:\b(?:cancel\w*|desmarc\w*)\b\s+|^\s*(?:sim|isso|ss|s|eh|e)\b[\s,!.]*)(?:a|as)\s+([a-z]+)/g)) {
    const x = m[1];
    if (_DEPOIS_DO_ARTIGO_CONHECIDO.has(x) || /^c[o]?n?[sc]u?l?t/.test(x) || doMedico(x)) continue; // "consulta" e os erros de digitação dela
    if (x === "depois" && /\bdepois de amanha\b/.test(t)) continue;
    return true;
  }
  if (o.semLista) {
    // sem a lista não dá para saber se "lucas" é médico de outra consulta: qualquer "com X" que não
    // seja o médico desta tira a mensagem do atalho (custa só a leitura da lista, que então decide)
    for (const m of t.matchAll(/\bcom\s+(?:o\s+|a\s+)?(?:dra?\.?\s+|doutora?\s+)?([a-z]{4,})/g)) if (!doMedico(m[1])) return true;
    // "a consulta do lucas" (rodada 5): depois de "consulta do/da/de", nome que não é o médico desta
    for (const m of t.matchAll(/\b(?:consultas?|sessao|sessoes)\s+d[aeo]s?\s+(?:dra?\.?\s+|doutora?\s+)?([a-z]{3,})/g)) {
      if (!doMedico(m[1]) && !_DESIGNADOR_CONHECIDO.has(m[1]) && !/^(?:fisio|fisioterapia|retorno|rotina|avaliacao|ortopedia|acupuntura)$/.test(m[1])) return true;
    }
  }
  return false;
}

/** A mensagem aponta para OUTRA consulta que não esta (outro dia, outra hora, outro médico, "a outra"). */
export function mensagemApontaOutraConsulta(
  texto: unknown,
  consulta: { dataISO: string; hora?: string | null; medico?: string | null },
  hojeISO: string,
): boolean {
  if (mensagemSeparaConsultas(texto)) return true;
  const dia = String(consulta.dataISO ?? "").slice(0, 10);
  if (datasCitadas(texto, hojeISO).filter((d) => d >= hojeISO).some((d) => d !== dia)) return true;
  if (_horaOuPeriodoDeOutra(texto, consulta, hojeISO)) return true;
  const citados = medicosCitadosNoTexto(semMetadados(texto));
  const medico = String(consulta.medico ?? "").trim();
  if (citados.length && (!medico || !citados.some((m) => medicoParecido(m, medico)))) return true;
  // quem chama esta função não tem a lista de consultas (atalho do lembrete, "cancelamento claro"):
  // qualquer designação que não se confere com ESTA consulta sai do atalho
  return _designaOutraConsulta(texto, consulta, hojeISO, { numerosSoltos: true, semLista: true });
}

// DUAS OU MAIS CONSULTAS DE PÉ: o dia escrito só manda o cancelamento quando está COLADO ao
// pedido (rodada 2, 15/12). "consigo ir dia 22, cancela", "cancela, só posso dia 22", "pode
// cancelar. dia 22 eu consigo ir" citam o dia da consulta a que o paciente VAI — e cancelavam
// justamente essa. Vale: (i) o dia logo depois do verbo de cancelar, na mesma oração, só com
// palavras leves em volta ("cancela a do dia 22 por favor"); (ii) a oração que diz que NÃO vai
// nesse dia ("amanhã não vou conseguir ir, pode cancelar"). Qualquer outra forma: a lista.
const _PALAVRA_DE_DATA = new Set([
  "hoje", "hj", "amanha", "depois", "dia", "dias", "segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo", "feira",
  "que", "vem", "proxima", "proximo", "prox", "semana", "mes", "janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro", "manha", "tarde", "noite", "cedo", "as", "a", "h", "hs", "hr", "hrs",
  "hora", "horas", "min", "de", "do", "da",
]);
const _LEVES_DO_PEDIDO = new Set([
  "o", "os", "das", "dos", "no", "na", "nos", "nas", "em", "minha", "meu", "consulta", "consultas", "sessao", "horario",
  "agendamento", "atendimento", "retorno", "marcada", "marcado", "agendada", "agendado", "para", "pra", "pro", "com", "tenho",
  "tinha", "esta", "essa", "esse", "este", "por", "favor", "pfv", "pf", "fv", "gentileza", "obrigada", "obrigado", "obg", "ok",
  "e", "la", "mesmo", "dr", "dra", "doutor", "doutora", "so", "apenas", "somente", "tambem", "ja", "eu", "sr", "sra",
  // cortesia no fim do pedido ("E cancelar amanhã Muito obrigada", 03/12)
  "muito", "muita", "grata", "grato", "agradeco", "desculpa", "desculpe", "infelizmente", "se", "possivel", "puder",
  // "a de amanhã por volta das 10h", "lá pelas 10h", "cancelar a ida amanhã" (rodada 4)
  "volta", "pelas", "umas", "aproximadamente", "ida", "fisioterapia", "fisio", "avaliacao",
]);
const _NAO_VAI_RE = /\bnao\s+(?:vou|irei|consigo|posso|poderei|conseguirei|tenho como|vai dar|da|estarei|comparecerei)\b/;
const _CANCELAR_NEGADO_RE = /\bnao\s+(?:\w+\s+){0,2}(?:cancel\w*|desmarc\w*)\b/;
const _DESCREVE_A_CONSULTA_RE = /\b(?:tenho|tinha|estou com|to com|marquei|agendei)\b/;
// "agendei OUTRA para o dia 22, cancela": o dia é o da consulta NOVA — a que sai é a antiga
const _DIZ_QUE_VAI_RE = /\b(?:consigo|posso|venho|prefiro|irei|estarei|manter|mantenho|mantem|fica|fico|quero ir|vou ir|vou sim|eu vou|essa eu|outra|outro|nova|novo|de novo|novamente|remarquei|reagendei|troquei|mudei)\b/;
/** Um "vou" que diz que ele VAI à consulta ("tenho consulta dia 22 e vou"), e não "não vou", "vou precisar cancelar", "vou viajar". */
function _vouQueVai(o: string): boolean {
  return /\bvou\b/.test(
    o.replace(/\bnao\s+vou\b/g, " ").replace(/\bvou\s+(?:precisar|ter\s+que|ter\s+de|cancelar|desmarcar|remarcar|reagendar|viajar|faltar|estar\s+fora|trabalhar)\b/g, " "),
  );
}

function _diaColadoAoPedido(msg: string, dia: string, hojeISO: string, consultas: ConsultaMarcada[]): boolean {
  const plano = stripAccents(semMetadados(msg).toLowerCase());
  const nomes = new Set(consultas.flatMap((c) => stripAccents(String(c.medico ?? "").toLowerCase()).split(/[^a-z]+/).filter(Boolean)));
  // ponto e vírgula entre dígitos são da hora/data ("15.40"), não fim de oração
  // (o ponto de "Dr." também não fecha oração)
  const oracoes = plano
    .replace(/\b(dra?|sra?)\.\s*/g, "$1 ")
    .split(/(?<!\d)[.,](?!\d)|[.,](?=\s|$)|[!?;\n]+/).map((o) => o.trim()).filter(Boolean);
  for (const o of oracoes) {
    if (!datasCitadas(o, hojeISO).includes(dia)) continue;
    // (ii) a oração diz que NÃO vai nesse dia — e não é um "não vou cancelar"
    if (_NAO_VAI_RE.test(o) && !_CANCELAR_NEGADO_RE.test(o)) return true;
    // (iii) a oração DESCREVE a consulta que ele tem ("tenho uma consulta marcada para amanhã",
    // "eu agendei pra hoje às 17h") e não diz que vai a ela — o pedido de cancelar é dela
    if (_DESCREVE_A_CONSULTA_RE.test(o) && !_DIZ_QUE_VAI_RE.test(o) && !_vouQueVai(o) && !_CANCELAR_NEGADO_RE.test(o)) return true;
    // (i) o dia vem logo depois do verbo de cancelar, só com palavras leves em volta
    const verbos = [...o.matchAll(/\b(?:cancel\w*|desmarc\w*)\b/g)];
    const v = verbos[verbos.length - 1];
    if (!v || _CANCELAR_NEGADO_RE.test(o)) continue;
    const depois = o.slice((v.index ?? 0) + v[0].length);
    if (!datasCitadas(depois, hojeISO).includes(dia)) continue;
    const sobra = depois
      .replace(/\b(?:dra?|doutora?)\s+[a-z]+/g, " ") // "com dr hugo": o primeiro nome depois de "dr"
      .split(/[^a-z]+/).filter((w) => w && !_PALAVRA_DE_DATA.has(w) && !_LEVES_DO_PEDIDO.has(w) && !nomes.has(w));
    if (!sobra.length) return true;
  }
  return false;
}

const _DIAS_DA_SEMANA = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];

/**
 * QUAL consulta o paciente quer cancelar. Não decide SE cancela agora — isso é de
 * podeCancelarSemPerguntar (pedido explícito, "sim" à pergunta). Ordem:
 *  1. resposta à lista numerada → a linha escolhida;
 *  2. dia escrito na mensagem → a consulta daquele dia (com o verbo de cancelar na frase,
 *     cancela; sem ele, pergunta; "manter dia 11" → pergunta pela outra; dia sem consulta →
 *     pergunta ou lista, nunca cancela a de outro dia);
 *  3. "sim" à pergunta → a consulta que a pergunta nomeou;
 *  4. resposta à mensagem de confirmação → a consulta daquela mensagem;
 *  5. uma consulta só → ela; mais de uma → pergunta pela herdada, ou lista.
 */
export function qualConsultaCancelar(a: {
  futuras: ConsultaMarcada[];
  mensagem: unknown;
  ultimaDaJulia?: unknown;
  /** número que veio do classificador / do estado da conversa */
  idHerdado?: unknown;
  /** consulta da mensagem de confirmação a que o paciente responde */
  idDaConfirmacao?: unknown;
  hojeISO: string;
}): DecisaoDoCancelar {
  const r = _qualConsultaCancelarBase(a);
  // UMA SÓ DE PÉ E A FRASE MANDA CANCELAR "A DE <OUTRO DIA>" (rodada 8, 15/12): "a de amanhã eu vou,
  // a de 22 cancela" — a consulta de 22 não está na lista (outro cadastro, ou já saiu) e cancelar "a
  // única" cancelava justamente a que o paciente mantinha. Só o designador com número conta: palavra
  // de ir/ficar com uma só de pé continua sendo explicação (rodada 2, sem laço).
  if (r.acao === "cancelar" && (a.futuras || []).length === 1) {
    const c = r.consulta;
    const t = stripAccents(semMetadados(a.mensagem).toLowerCase());
    const dia = Number(c.inicio.slice(8, 10));
    for (const m of t.matchAll(/\ba\s+d[eo]\s+(?:dia\s+)?(\d{1,2})\b(?!\s*(?:h\b|hs\b|horas?\b|:|\/))/g)) {
      if (Number(m[1]) !== dia) return { acao: "perguntar", consulta: c, por: "herdada" };
    }
  }
  return r;
}

function _qualConsultaCancelarBase(a: {
  futuras: ConsultaMarcada[];
  mensagem: unknown;
  ultimaDaJulia?: unknown;
  idHerdado?: unknown;
  idDaConfirmacao?: unknown;
  hojeISO: string;
}): DecisaoDoCancelar {
  const todas = a.futuras || [];
  if (!todas.length) return { acao: "nenhuma" };
  const msg = semMetadados(a.mensagem);
  const ultima = String(a.ultimaDaJulia ?? "");
  const listar = (cs: ConsultaMarcada[]): DecisaoDoCancelar => ({ acao: "listar", consultas: cs });

  // 1. resposta à lista
  if (ultima.includes(LISTA_CANCELAR_MARCA)) {
    const c = escolhaNaListaDeCancelar(msg, ultima, todas, a.hojeISO);
    if (c) return { acao: "cancelar", consulta: c, por: "numero_da_lista" };
    // resposta que não é número, nem dia, nem médico ("nenhuma", "as duas", número que não
    // bate): a lista volta — nunca cai nas regras de baixo, que escolheriam sozinhas
    const _comNumero = /^\s*(?:a |o |opcao |numero |n )?\d(?:\s*[.)\-:,]|\s|$)/i.test(stripAccents(msg.toLowerCase()));
    if (_comNumero || (!datasCitadas(msg, a.hojeISO).some((d) => d >= a.hojeISO) && !medicosCitadosNoTexto(msg).length)) return listar(todas);
  }

  // médico dito na mensagem separa consultas de médicos diferentes
  let futuras = todas;
  const citados = medicosCitadosNoTexto(msg);
  // O médico citado NÃO é o desta consulta (15/12): "quero cancelar a do Dr. Lucas" com só a do
  // Dr. Hugo de pé nunca cancela a do Dr. Hugo — pergunta, dizendo qual. "o dr pediu para cancelar"
  // não acusa nada: o medicoParecido ignora palavra de frase (sem nome para comparar, não é troca).
  const outroMedico = (c: ConsultaMarcada): boolean =>
    citados.length > 0 && !!String(c.medico ?? "").trim() && !citados.some((m) => medicoParecido(m, c.medico));
  if (citados.length) {
    const doMedico = todas.filter((c) => c.medico && citados.some((m) => medicoParecido(m, c.medico)));
    if (doMedico.length) futuras = doMedico;
  }

  // NOME DE MÉDICO SEM "DR" (rodada 3, 15/12): "cancela a do lucas" em resposta ao lembrete da
  // consulta do Dr. Hugo cancelava a do Dr. Hugo — só nome depois de "dr" era lido. O nome é
  // conferido contra os médicos das consultas DE PÉ. Ele só SEGURA (pergunta pela consulta desse
  // médico, ou lista); nunca cancela sozinho, porque "Lucas" também pode ser o nome do paciente.
  const _palavras = new Set(stripAccents(msg.toLowerCase()).split(/[^a-z]+/).filter(Boolean).map((w) => w.replace(/z/g, "s")));
  const porNome = citados.length ? [] : todas.filter((c) => _tokensDeMedico(String(c.medico ?? "")).some((tk) => _palavras.has(tk)));
  const nomeAponta = porNome.length > 0 && porNome.length < todas.length;
  const foraDoNome = (c: ConsultaMarcada): boolean => nomeAponta && !porNome.some((x) => x.id === c.id);
  const peloNome = (): DecisaoDoCancelar => (porNome.length === 1 ? { acao: "perguntar", consulta: porNome[0], por: "herdada" } : listar(porNome));
  // tudo o que a frase usa para designar uma consulta confere com ESTA? (ver _designaOutraConsulta)
  const designaOutra = (c: ConsultaMarcada): boolean =>
    _designaOutraConsulta(msg, { dataISO: c.inicio.slice(0, 10), hora: c.inicio.slice(11, 16), medico: c.medico }, a.hojeISO, { numerosSoltos: todas.length > 1 });
  const horaDeOutra = (c: ConsultaMarcada): boolean =>
    _horaOuPeriodoDeOutra(
      msg, { dataISO: c.inicio.slice(0, 10), hora: c.inicio.slice(11, 16) }, a.hojeISO,
      todas.filter((x) => x.id !== c.id).map((x) => x.inicio.slice(11, 16)),
    );

  // 1b. A FRASE SEPARA "a que fica" DE "a que sai" ou aponta "a outra" (revisão adversarial
  // 14/12): o dia ou o médico citado pode ser o da que FICA — nunca decide o PUT. Pergunta ou lista.
  const pede = lerPedidoDeCancelar(msg);
  const perguntaAberta = ultima.includes(PERGUNTA_CANCELAR_MARCA);
  // Exceção que já era regra: "manter dia 11 e cancelar amanhã" — só "manter" separa, e o dia
  // que vem DEPOIS do verbo de cancelar aponta uma consulta só: a regra 2 (dia escrito) decide.
  let _soFicaEDiaDepois = false;
  {
    const plano = stripAccents(msg.toLowerCase());
    const fica = _FICA_RE.exec(plano);
    if (fica && pede === "cancelar" && !mensagemSeparaConsultas(plano.replace(new RegExp(_FICA_RE.source, "g"), " "))) {
      const verbos = [...plano.matchAll(/\b(?:cancel\w*|desmarc\w*)\b/g)];
      const ultimo = verbos[verbos.length - 1];
      if (ultimo && fica.index < (ultimo.index ?? 0)) {
        const ds = datasCitadas(plano.slice((ultimo.index ?? 0) + ultimo[0].length), a.hojeISO).filter((d) => d >= a.hojeISO);
        _soFicaEDiaDepois = futuras.filter((c) => ds.includes(c.inicio.slice(0, 10))).length === 1;
      }
    }
  }
  // Com UMA consulta de pé não há o que separar: "só vou poder semana que vem, cancela" é
  // explicação. Só "a outra"/"não é essa" continuam segurando o cancelamento (rodada 2).
  if (!_soFicaEDiaDepois && mensagemSeparaConsultas(msg) && (pede === "cancelar" || perguntaAberta) && (todas.length > 1 || _apontaOutra(msg))) {
    const cPerg = perguntaAberta ? consultaDaPerguntaDeCancelar(ultima, todas, a.hojeISO) : null;
    // "sim, só vou poder ir mês que vem": o "sim" foi para a consulta da pergunta — repete a
    // pergunta sobre ELA (o "sim" seco fecha), em vez de perguntar da outra
    if (cPerg && !_apontaOutra(msg) && _SIM_AO_CANCELAR_RE.test(stripAccents(msg.toLowerCase()))) {
      return { acao: "perguntar", consulta: cPerg, por: "herdada" };
    }
    if (cPerg) {
      const outras = todas.filter((c) => c.id !== cPerg.id);
      if (outras.length === 1) return { acao: "perguntar", consulta: outras[0], por: "a_que_fica" };
      if (outras.length > 1) return listar(outras);
      return { acao: "perguntar", consulta: cPerg, por: "herdada" };
    }
    return todas.length === 1 ? { acao: "perguntar", consulta: todas[0], por: "herdada" } : listar(todas);
  }

  // 2. dia escrito na mensagem
  // dia que já passou (data de nascimento, "a consulta de ontem") não aponta consulta de pé
  const dias = datasCitadas(msg, a.hojeISO).filter((d) => d >= a.hojeISO);
  if (dias.length) {
    const noDia = (ds: string[]) => futuras.filter((c) => ds.includes(c.inicio.slice(0, 10)));
    let alvo = noDia(dias);
    if (alvo.length > 1) {
      // dois dias na frase: vale o que vem depois do (último) verbo de cancelar
      const plano = stripAccents(msg.toLowerCase());
      const verbos = [...plano.matchAll(/\b(?:cancel\w*|desmarc\w*)\b/g)];
      const ultimo = verbos[verbos.length - 1];
      if (ultimo) {
        const depois = noDia(datasCitadas(plano.slice((ultimo.index ?? 0) + ultimo[0].length), a.hojeISO));
        if (depois.length === 1) alvo = depois;
      }
      if (alvo.length > 1) {
        const hora = horaDoTexto(msg);
        const naHora = hora ? alvo.filter((c) => c.inicio.slice(11, 16) === hora) : [];
        if (naHora.length === 1) alvo = naHora;
      }
    }
    if (alvo.length === 1) {
      if (pede === "cancelar") {
        const diaAlvo = alvo[0].inicio.slice(0, 10);
        // o dia é de uma consulta e o nome ou a hora são de outra ("cancela 16/12 com lucas",
        // "cancela amanhã às 14h20" com a de amanhã às 10h): lista; com uma só de pé, pergunta
        if (foraDoNome(alvo[0])) return listar(todas);
        if (horaDeOutra(alvo[0])) return todas.length > 1 ? listar(todas) : { acao: "perguntar", consulta: alvo[0], por: "dia_sem_pedido" };
        // duas ou mais de pé: o dia só decide quando está colado ao pedido (ver _diaColadoAoPedido)
        if (todas.length > 1 && !_diaColadoAoPedido(msg, diaAlvo, a.hojeISO, todas)) return listar(todas);
        // "terça" dito numa terça, com consulta hoje E na terça que vem: qual das duas? (rodada 2)
        const planoDia = stripAccents(msg.toLowerCase());
        if (
          diaAlvo === a.hojeISO && !/\b(?:hoje|hj)\b|\bdia\s+\d|\d{1,2}\/\d{1,2}/.test(planoDia) &&
          new RegExp(`\\b${_DIAS_DA_SEMANA[new Date(`${a.hojeISO}T12:00:00Z`).getUTCDay()]}\\b`).test(planoDia)
        ) {
          const em7 = futuras.filter((c) => c.inicio.slice(0, 10) === somaDias(a.hojeISO, 7));
          if (em7.length) return listar([alvo[0], ...em7]);
        }
        return { acao: "cancelar", consulta: alvo[0], por: "dia_dito" };
      }
      if (_FICA_RE.test(stripAccents(msg.toLowerCase()))) {
        const outras = futuras.filter((c) => c.id !== alvo[0].id);
        if (outras.length === 1) return { acao: "perguntar", consulta: outras[0], por: "a_que_fica" };
        if (outras.length > 1) return listar(outras);
      }
      return { acao: "perguntar", consulta: alvo[0], por: "dia_sem_pedido" };
    }
    if (alvo.length > 1) return listar(alvo);
    return futuras.length === 1 ? { acao: "perguntar", consulta: futuras[0], por: "dia_sem_consulta" } : listar(futuras);
  }

  // 3. "sim" à pergunta que nomeou a consulta
  if (ultima.includes(PERGUNTA_CANCELAR_MARCA)) {
    const c = consultaDaPerguntaDeCancelar(ultima, todas, a.hojeISO);
    // médico citado que não é o da pergunta: o "sim"/pedido não vale para a consulta dela (D3);
    // segue para a regra 5, com as consultas do médico citado
    const foraDoMedico = !!c && ((citados.length > 0 && !futuras.some((f) => f.id === c.id)) || outroMedico(c));
    // a hora ou o período escritos não são os da consulta da pergunta ("Sim, a das 14h20"): não vale
    const outraHora = !!c && horaDeOutra(c);
    // o nome dito é o do médico de OUTRA consulta de pé: pergunta por ela
    if (c && !foraDoMedico && foraDoNome(c)) return peloNome();
    // a resposta designa uma consulta por algo que não se confere com a da pergunta ("sim, a
    // última", "sim, a de 22"): lista; com uma só de pé, repete a pergunta
    if (c && !foraDoMedico && !outraHora && designaOutra(c)) return todas.length > 1 ? listar(todas) : { acao: "perguntar", consulta: c, por: "herdada" };
    if (c && !foraDoMedico && !outraHora) return { acao: "cancelar", consulta: c, por: "pergunta" };
    // A pergunta era sobre uma consulta que não está mais de pé (ou não dizia qual): o "sim"
    // foi para ELA e não vale para outra — pergunta de novo, dizendo qual.
    if (!c) return futuras.length === 1 ? { acao: "perguntar", consulta: futuras[0], por: "herdada" } : listar(futuras);
  }

  // 4. resposta à mensagem de confirmação daquela consulta
  const daConf = String(a.idDaConfirmacao ?? "").trim();
  const cConf = daConf ? todas.find((c) => c.id === daConf) : undefined;
  // médico citado que não é o da confirmação: a consulta dela não vale (D3)
  if (
    cConf && !(citados.length > 0 && !futuras.some((f) => f.id === cConf.id)) && !outroMedico(cConf) &&
    // "cancela a das 14h20" / "a da tarde" / "a da semana que vem" em resposta ao lembrete da das 10h
    !horaDeOutra(cConf)
  ) {
    if (foraDoNome(cConf)) return peloNome();
    if (designaOutra(cConf)) return todas.length > 1 ? listar(todas) : { acao: "perguntar", consulta: cConf, por: "herdada" };
    return { acao: "cancelar", consulta: cConf, por: "confirmacao" };
  }

  // 5. uma só, ou a herdada vira pergunta
  const herdado = /^\d+$/.test(String(a.idHerdado ?? "").trim()) ? String(a.idHerdado).trim() : "";
  if (futuras.length === 1) {
    // a conversa vinha falando de OUTRA consulta (número herdado diferente da única de pé):
    // pergunta, dizendo qual, em vez de cancelar a que sobrou
    if (herdado && herdado !== futuras[0].id) return { acao: "perguntar", consulta: futuras[0], por: "herdada" };
    // a única de pé é de OUTRO médico que não o citado: pergunta, dizendo qual
    if (outroMedico(futuras[0]) || horaDeOutra(futuras[0]) || designaOutra(futuras[0])) {
      return { acao: "perguntar", consulta: futuras[0], por: "herdada" };
    }
    return { acao: "cancelar", consulta: futuras[0], por: "unica" };
  }
  // só o nome do médico, sem dia e sem pergunta aberta: pergunta pela consulta dele
  if (nomeAponta) return peloNome();
  const cHerdada = herdado ? futuras.find((c) => c.id === herdado) : undefined;
  if (cHerdada) return { acao: "perguntar", consulta: cHerdada, por: "herdada" };
  return listar(futuras);
}

/**
 * A consulta com ESTE número entre as que o Amigo devolveu para o paciente (não cancelada). É o
 * registro cru do Amigo: quem usa lê dele a data, a hora, o médico e o status de verdade — o
 * texto da resposta sai daqui, não do que estava na conversa (14/12: "Mantém o horário" confirmou
 * a consulta de 15/12 e a resposta disse "confirmado para 17/12").
 */
export function consultaDoNumero(atts: unknown, numero: unknown): Record<string, unknown> | null {
  const id = String(numero ?? "").trim();
  if (!/^\d+$/.test(id)) return null;
  for (const bruto of Array.isArray(atts) ? atts : []) {
    if (!bruto || typeof bruto !== "object") continue;
    const a = bruto as Record<string, unknown>;
    if (String(a.id ?? "").trim() !== id) continue;
    const status = String(a.status ?? "").toLowerCase();
    if (["cancelled", "canceled", "cancelado", "cancelada"].includes(status) || a.canceled === true || a.canceled === "true") return null;
    return a;
  }
  return null;
}

/** "Pronto, sua consulta de amanhã (04/12) às 10:20 com o(a) Fulano foi cancelada." — sai literal. */
export function textoConsultaCancelada(c: ConsultaMarcada, hojeISO: string): string {
  const dia = c.inicio.slice(0, 10);
  const nomes = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const quando = dia === hojeISO ? "hoje" : dia === somaDias(hojeISO, 1) ? "amanhã" : nomes[diaDaSemanaISO(dia)];
  return `Pronto, sua consulta de ${quando} (${_ddmmDaConsulta(c)}) às ${c.inicio.slice(11, 16)}${c.medico ? ` com o(a) ${c.medico}` : ""} foi cancelada. ` +
    "Se quiser marcar para outro dia, é só escrever aqui. 😊";
}

/** O médico citado no texto de um cancelamento concluído (os dois formatos que a Julia escreve). */
export function medicoDaConsultaCancelada(texto: unknown): string {
  const t = String(texto ?? "");
  const m = /\bcom o\(a\) (.+?) foi cancelada/i.exec(t) || /A consulta com (.+?) foi cancelada/i.exec(t);
  return m ? m[1].trim() : "";
}

/**
 * REMARCAR LOGO DEPOIS DE CANCELAR vira marcação nova — mas sem a data e a hora da consulta que
 * acabou de ser cancelada (06/12, Fabi: "Reagendar" remarcou o mesmo 09/12 14h20 sem perguntar).
 * Só fica o dia ou a hora que o paciente escreveu NESTA mensagem.
 */
export function semDataHerdadaDepoisDeCancelar(
  mensagem: unknown,
  atual: { date?: unknown; time?: unknown },
  hojeISO: string,
): { date: string; time: string } {
  // O dia/hora que o paciente diz que NÃO pode não é o dia novo (revisão adversarial 14/12) —
  // mas só o que está na ORAÇÃO negada: em "sextas não consigo. Pode ser segunda dia 11/1?" o
  // dia 11/1 é o pedido e fica (15/12).
  const _NEGA = /\bnao\s+(?:vou\s+poder|vou\s+conseguir|vai\s+dar|posso|consigo|vou|da|poderei|estarei|estou|rola|tenho\s+como|podera|vai\s+poder)\b|\bnao(?=\s*[,.;!?]|\s*$)/;
  const texto = semMetadados(mensagem);
  // sem negação, a mensagem inteira vale como sempre valeu (a hora "15.40", "8,40" é lida inteira)
  if (!_NEGA.test(stripAccents(texto.toLowerCase()))) {
    return {
      date: datasCitadas(texto, hojeISO).length > 0 ? String(atual.date ?? "") : "",
      time: horaDoTexto(texto) ? String(atual.time ?? "") : "",
    };
  }
  // ponto e vírgula ENTRE dígitos são da hora ("15.40", "8,40"), não fim de oração
  const oracoes = texto.split(/(?<!\d)[.,](?!\d)|[.,](?=\s)|[!?;\n]+|\bmas\b|\bporem\b|\bporém\b/i).map((o) => o.trim()).filter(Boolean);
  const nega = (o: string) => _NEGA.test(stripAccents(o.toLowerCase()));
  const afirmadas = oracoes.filter((o) => !nega(o));
  const negadas = oracoes.filter(nega);
  const diasAfirmados = afirmadas.flatMap((o) => datasCitadas(o, hojeISO));
  const horasAfirmadas = afirmadas.map((o) => horaDoTexto(o)).filter(Boolean) as string[];
  let date = diasAfirmados.length > 0 ? String(atual.date ?? "") : "";
  let time = horasAfirmadas.length > 0 ? String(atual.time ?? "") : "";
  if (date && negadas.some((o) => datasCitadas(o, hojeISO).includes(date)) && !diasAfirmados.includes(date)) date = "";
  if (time && negadas.some((o) => horaDoTexto(o) === time) && !horasAfirmadas.includes(time)) time = "";
  return { date, time };
}

// ─────────────────────────────────────────────────────────────────────────────
// PEDIDO DE NOVA MARCAÇÃO LOGO DEPOIS DE MARCAR/CANCELAR (23/09, Adriana 10h02)
// ─────────────────────────────────────────────────────────────────────────────
// A trava pós-marcação (index.ts, "POST-BOOKING GUARD") existe para um "ok" ou
// "obrigada" não reabrir uma marcação que acabou de acontecer. Mas ela só
// reconhecia data com barra ("30/09") ou frases como "semana que vem": "É
// possível agendar para amanhã?", logo depois do cancelamento, virou "unknown",
// e a Julia respondeu duas vezes que ia "verificar e já te informo" — sem
// verificar nada. Agora a data em palavras é lida pelo mesmo leitor da janela de
// datas (item 6): amanhã, hoje, sexta, outubro, "depois do dia 5". Depois de
// CANCELAR, o pedido de marcar de novo vale mesmo sem data — o contexto antigo já
// foi apagado de propósito. Despedida ("até amanhã") não é pedido.
// A TRAVA NÃO ARMA EM CIMA DE UMA OFERTA NOVA (17/11, Gerson). Ele marcou o Dr. Hugo às
// 18h00, pediu o Dr. Lucas, recebeu a lista às 18h05 e escolheu "Ok. 9:20". A trava, armada
// pela marcação de 5 min antes, jogou a escolha para "unknown" e a Julia disse duas vezes que
// ia passar para um atendente. Igual em 28/09 ("As 10:20"). Se a ÚLTIMA saída da conversa é
// uma lista ou uma reserva do agendar feita DEPOIS da marcação, o paciente já está numa
// marcação nova — pedida por ele, porque só pedido explícito passa pela trava.
export function ofertaNovaDepoisDaMarcacao(
  ultimaSaida: { ai_intent?: unknown; action_status?: unknown; created_at?: unknown } | null | undefined,
  marcouEmMs: number,
): boolean {
  if (!ultimaSaida || String(ultimaSaida.ai_intent || "") !== "agendar") return false;
  if (!["needs_info", "needs_registration"].includes(String(ultimaSaida.action_status || ""))) return false;
  return Date.parse(String(ultimaSaida.created_at || "")) > marcouEmMs;
}

export function pedidoDeNovaMarcacao(texto: unknown, hojeISO: string, depoisDeCancelar: boolean): boolean {
  const bruto = String(texto ?? "").trim();
  if (!bruto || isClosingThanks(bruto)) return false;
  const t = stripAccents(bruto.toLowerCase()).replace(
    /\bate\s+(?:amanha|logo|mais|breve|la|segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g,
    " ",
  );
  const j = janelaDeDatas(t, hojeISO);
  if (j && (j.inicio || j.fim || (j.datas && j.datas.length > 0) || (j.diasDaSemana && j.diasDaSemana.length > 0))) return true;
  if (
    depoisDeCancelar &&
    /\b(?:agendar|marcar|remarcar|reagendar|nova consulta|outra consulta|outro horario|outra data)\b/.test(t)
  ) {
    return true;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// MANHÃ/TARDE NA BUSCA COM VÁRIOS MÉDICOS (23/09, casos Deia e Mari)
// ─────────────────────────────────────────────────────────────────────────────
// No caminho de um médico só, o período filtrava os horários. No de vários
// médicos, não: a lista enchia com as primeiras datas (todas à tarde) e o
// modelo respondia, honesto, "não encontrei atendimento de manhã" — havia 07/10
// às 08h40, que a Glaucia achou em seguida.
export function filtrarPeloPeriodo(slots: string[], periodo?: string | null): string[] {
  if (periodo === "manha") return slots.filter((t) => String(t).slice(0, 5) < "12:00");
  if (periodo === "tarde") return slots.filter((t) => String(t).slice(0, 5) >= "12:00");
  return slots;
}

/** Nenhum médico tem vaga no período pedido: diz isso e mostra o que há. Sai literal. */
export function textoSemHorarioNoPeriodo(a: { periodo: string; quem: string; rotulo?: string; corpo: string }): string {
  const per = a.periodo === "manha" ? "de manhã" : "à tarde";
  const rot = String(a.rotulo || "").trim();
  return (
    `Não encontrei horário ${per} com ${a.quem}${rot ? ` ${rot}` : ""}. Os horários que encontrei:\n\n${a.corpo}\n\n` +
    "Algum desses serve? Se preferir outra data ou período, é só me dizer."
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// O TETO DO AMIGO COM O TEXTO CERTO (23/09, caso Karina)
// ─────────────────────────────────────────────────────────────────────────────
// O `POST /attendances` do robô às vezes devolve "Limite de atendimentos
// atingido". A Julia explicava com a consulta MAIS ANTIGA do paciente — a
// Karina ouviu "você já tem uma consulta marcada para 31/08", e respondeu "31/08
// já passou". A que pesava era a de 15/09.
//
// O que se sabe do teto (medido em 23/09, 13 pacientes bloqueados e 38 marcações
// aceitas desde 27/08): NÃO é "uma por mês" — a Julia marcou a segunda consulta
// do mês para Carolina, Ju Michelan, GHD e Rodrigo. Em 11 dos 13 bloqueios havia
// consulta até 16 dias antes da data pedida (o tipo CONSULTA do Amigo tem
// `comeback_days: 16`, o prazo de retorno), e em 4 dos 13 era a própria marcação
// repetida (o site marcou e a Julia tentou de novo; Maria Inês, Renan, Giulia,
// Ana Carolina). A equipe marca esses casos pela tela do Amigo, em geral como
// outro tipo de atendimento e sem convênio. O Amigo não documenta a regra.
//
// Então o texto diz o que dá para afirmar:
//   mesmo dia  → a consulta já existe; confirma e NÃO transfere
//   futura     → cita a futura e oferece trocar (a equipe remarca)
//   recente    → cita a última consulta (até 30 dias antes) e passa para a equipe
//   nenhuma    → texto neutro e passa para a equipe
export type AtendimentoDoAmigo = {
  start_date?: unknown;
  date?: unknown;
  status?: unknown;
  canceled?: unknown;
  user?: unknown;
  doctor_name?: unknown;
  user_name?: unknown;
};

// RETORNO PELA JULIA (17/11, decisão do dono: "retorno, Julia pode marcar também"). O teto do
// Amigo recusa a CONSULTA (comeback_days 16) de quem teve consulta há pouco; a equipe marca esses
// casos com o tipo RETORNO (478248), sempre sem convênio (37 de 37 de 17/11 a 10/12). A Julia faz
// o mesmo, só no caso "recente": consulta passada nos últimos 30 dias e NENHUMA futura. Com
// consulta futura é a marcação repetida que o teto segura (o site marcou e a Julia tentaria de
// novo) — essa continua com a equipe.
export const EVENTO_RETORNO_ID = "478248";
export function podeMarcarComoRetorno(tipo: string): boolean {
  return tipo === "recente";
}

export function textoDoLimiteDeAtendimentos(a: {
  atendimentos: AtendimentoDoAmigo[] | null | undefined;
  dataPedida: string;
  hoje: string;
  /** relógio de SP; com ele, consulta de HOJE que já passou conta como passada (07/10, Catarina) */
  agora?: { hoje: string; hora: number; minuto: number };
  /** 16/10: o médico e a hora que o paciente escolheu — vão no texto para a equipe marcar exatamente isso */
  medicoPedido?: string;
  horaPedida?: string;
}): { tipo: "mesmo_dia" | "mesmo_dia_outro_medico" | "futura" | "recente" | "nenhuma"; transferir: boolean; texto: string } {
  const vivos = (Array.isArray(a.atendimentos) ? a.atendimentos : [])
    .map((x) => {
      const st = String(x?.status ?? "").toLowerCase();
      const cancelada = x?.canceled === true || x?.canceled === "true" || /^cancel/.test(st);
      const bruto = String(x?.start_date ?? x?.date ?? "");
      const dia = bruto.slice(0, 10);
      const hora = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(bruto) ? bruto.slice(11, 16) : "";
      const u = x?.user && typeof x.user === "object" ? (x.user as Record<string, unknown>).name : "";
      const medico = String(u || x?.doctor_name || x?.user_name || "").trim();
      return { cancelada, dia, hora, medico };
    })
    .filter((v) => !v.cancelada && /^\d{4}-\d{2}-\d{2}$/.test(v.dia))
    .sort((x, y) => `${x.dia} ${x.hora}`.localeCompare(`${y.dia} ${y.hora}`));

  type V = (typeof vivos)[number];
  // CONSULTA DE HOJE QUE JÁ ACONTECEU NÃO É "JÁ MARCADA" (07/10, Catarina): pediu o
  // retorno para 20/10 às 14h53 e ouviu "você já tem consulta marcada para 07/10 às
  // 11:00" — era a consulta daquela manhã. Ela é a "recente" (o retorno pesa por ela).
  const jaPassou = (v: V) => v.dia < a.hoje || (!!a.agora && v.dia === a.hoje && !!v.hora && consultaDeHojeJaPassou(`${v.dia} ${v.hora}`, a.agora));
  const quando = (v: V) => `*${formatDateLabel(v.dia)}*${v.hora ? ` às *${v.hora}*` : ""}`;
  const com = (v: V) => (v.medico ? ` com ${v.medico}` : "");

  const escolhido = /^\d{4}-\d{2}-\d{2}$/.test(a.dataPedida)
    ? `: ${formatDateLabel(a.dataPedida)}${/^\d{2}:\d{2}$/.test(String(a.horaPedida || "")) ? ` às ${a.horaPedida}` : ""}`
    : "";
  const mesmoDia = vivos.find((v) => v.dia === a.dataPedida && !jaPassou(v));
  // SEGUNDO MÉDICO NO MESMO DIA (15/10, Luiz Felipe: consulta 21/10 16h20 com o Dr.
  // Guilherme e queria também o Dr. Lucas às 15h40 — ouviu "Não precisa marcar de
  // novo" três vezes e entrou em laço). Com outro médico, é marcação nova: a equipe.
  if (mesmoDia && a.medicoPedido && mesmoDia.medico && !medicoParecido(a.medicoPedido, mesmoDia.medico)) {
    return {
      tipo: "mesmo_dia_outro_medico",
      transferir: true,
      texto:
        `Você já tem consulta em ${quando(mesmoDia)}${com(mesmoDia)}. Uma segunda consulta no mesmo dia, com ${/[a-z]/.test(String(a.medicoPedido)) ? String(a.medicoPedido).trim() : _tituloDeNome(String(a.medicoPedido))}, ` +
        `quem marca é a nossa equipe. Já passei para elas o horário que você escolheu${escolhido} — elas te confirmam por aqui. 🙏`,
    };
  }
  if (mesmoDia) {
    return {
      tipo: "mesmo_dia",
      transferir: false,
      texto:
        `Você já tem consulta marcada para ${quando(mesmoDia)}${com(mesmoDia)}. ✅ ` +
        "Não precisa marcar de novo — se quiser trocar o horário, é só me dizer.",
    };
  }
  const futura = vivos.find((v) => v.dia >= a.hoje && !jaPassou(v));
  if (futura) {
    return {
      tipo: "futura",
      transferir: true,
      texto:
        `Não consegui marcar esse horário: você já tem uma consulta marcada para ${quando(futura)}${com(futura)}, ` +
        "e o sistema da clínica não aceitou uma segunda. Já chamei uma atendente — se você quiser *trocar* a consulta " +
        "que já existe por esse novo horário, ela resolve rapidinho. 🙏",
    };
  }
  const limiteRecente = addDaysToISO(a.dataPedida, -30);
  const ultima = [...vivos].reverse().find((v) => jaPassou(v) && v.dia >= limiteRecente);
  if (ultima) {
    return {
      tipo: "recente",
      transferir: true,
      // 16/10 (Adriana Willets, Ivan): o texto diz o horário escolhido — a equipe
      // marca exatamente esse — e não soa como falha do sistema
      texto:
        `Como você teve consulta em ${quando(ultima)}${com(ultima)}, essa nova entra como *retorno* — e retorno quem marca é a nossa equipe. ` +
        `Já passei para elas o horário que você escolheu${escolhido} — elas te confirmam por aqui. 🙏`,
    };
  }
  return {
    tipo: "nenhuma",
    transferir: true,
    texto:
      "Não consegui concluir esse agendamento: o sistema da clínica não aceitou a marcação. " +
      "Já chamei uma atendente para finalizar com você. 🙏",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSULTA PARA OUTRA PESSOA (23/09, caso Karina)
// ─────────────────────────────────────────────────────────────────────────────
// 22/09 13h27: "teria um horário para atender minha filha de 12 anos?". No dia
// seguinte, "Se ainda tiver na sexta às 15h" — e a Julia tentou marcar no CPF da
// MÃE, que o cache achou pelo telefone. Só não virou consulta no nome errado
// porque o Amigo recusou por outro motivo. É a mesma família do caso Andrea
// (16/09): o telefone é de quem escreve, a consulta pode não ser.
//
// Quando a conversa diz que a consulta é de outra pessoa, o CPF que o PACIENTE
// não digitou (veio do cache, do telefone ou de uma busca antiga) não vale: a
// Julia segura o horário e pede nome completo e CPF de quem vai ser atendido.
// A mensagem mais recente decide — "agora quero marcar para mim" desfaz.
export type ConsultaDeOutraPessoa = { relacao: string; comArtigo: string; pronome: "dela" | "dele" };

const _RELACOES_FEM: Record<string, string> = {
  filha: "filha", mae: "mãe", esposa: "esposa", mulher: "esposa", irma: "irmã", sogra: "sogra", neta: "neta",
  namorada: "namorada", companheira: "companheira", enteada: "enteada", sobrinha: "sobrinha", tia: "tia",
  prima: "prima", cunhada: "cunhada", nora: "nora", crianca: "criança",
  // 05/10 (Marly: "consulta com Dr Guilherme, para uma amiga" — marcou no cadastro dela)
  amiga: "amiga", colega: "colega", vizinha: "vizinha", conhecida: "conhecida", funcionaria: "funcionária", patroa: "patroa",
};
const _RELACOES_MASC: Record<string, string> = {
  filho: "filho", pai: "pai", marido: "marido", esposo: "esposo", irmao: "irmão", sogro: "sogro", neto: "neto",
  namorado: "namorado", companheiro: "companheiro", enteado: "enteado", sobrinho: "sobrinho", tio: "tio",
  primo: "primo", cunhado: "cunhado", genro: "genro", bebe: "bebê",
  amigo: "amigo", vizinho: "vizinho", conhecido: "conhecido", funcionario: "funcionário", patrao: "patrão", chefe: "chefe",
};
// Papéis fora da família (amiga, colega, funcionária…) só valem em "para (a) minha/uma
// amiga": "Meu amigo indicou vocês e queria passar na consulta" é o próprio paciente.
const _PAPEIS_FORA_DA_FAMILIA = ["amiga", "colega", "vizinha", "conhecida", "funcionaria", "patroa", "amigo", "vizinho", "conhecido", "funcionario", "patrao", "chefe"];
const _REL = `(${[...Object.keys(_RELACOES_FEM), ...Object.keys(_RELACOES_MASC), "avo"].filter((k) => !_PAPEIS_FORA_DA_FAMILIA.includes(k)).join("|")})`;
const _REL_PARA = `(${[...Object.keys(_RELACOES_FEM), ...Object.keys(_RELACOES_MASC), "avo"].join("|")})`;
// "para uma amiga" / "pra um colega" também (05/10) — só depois de "para", onde o
// artigo indefinido é de quem vai ser atendido ("um amigo me indicou" não casa).
const _PARA_OUTRA_RE = new RegExp(`\\b(?:para|pra|pro|p/)\\s+(?:o\\s+|a\\s+)?(?:meu|minha|uma|um)\\s+${_REL_PARA}\\b`);
const _ACAO_PARA_OUTRA_RE = new RegExp(
  `\\b(?:atender|atendimento|consulta|horario|agendar|marcar|levar|trazer|consultar|examinar|avaliar)\\b[^.?!\\n]{0,40}?\\b(?:meu|minha)\\s+${_REL}\\b`,
);
const _OUTRA_PRECISA_RE = new RegExp(
  `\\b(?:meu|minha)\\s+${_REL}\\b[^.?!\\n]{0,80}?\\b(?:precisa|precisaria|precisar|quer|queria|vai|tem que|teria|machucou|esta com|sente|sentindo|com dor|caiu|torceu|quebrou|passou|operou)\\b`,
);
const _SOU_RESPONSAVEL_RE = /\b(?:sou|aqui e)\s+(?:a|o)\s+(?:mae|pai|responsavel|avo)\s+d([oa])\s+[a-z]/;
const _PARA_MIM_RE = /\b(?:para|pra)\s+mim\b|\beu\s+mesm[oa]\b|\bminha\s+(?:propria\s+)?consulta\b|\bsou\s+eu\b/;

function _descreverRelacao(chave: string, original: string): ConsultaDeOutraPessoa {
  if (chave === "avo") {
    const fem = /\bav[óo]\b/.test(original) && original.includes("avó");
    return fem
      ? { relacao: "avó", comArtigo: "a sua avó", pronome: "dela" }
      : { relacao: "avô", comArtigo: "o seu avô", pronome: "dele" };
  }
  if (_RELACOES_FEM[chave]) return { relacao: _RELACOES_FEM[chave], comArtigo: `a sua ${_RELACOES_FEM[chave]}`, pronome: "dela" };
  const m = _RELACOES_MASC[chave] || chave;
  return { relacao: m, comArtigo: `o seu ${m}`, pronome: "dele" };
}

/** A consulta é de outra pessoa? Lê as mensagens do paciente (ordem cronológica), da mais nova para a mais velha. */
export function consultaParaOutraPessoa(textosDoPaciente: unknown[] | null | undefined): ConsultaDeOutraPessoa | null {
  const lista = (textosDoPaciente || []).map((x) => String(x ?? "")).filter((x) => x.trim());
  for (let i = lista.length - 1; i >= 0; i--) {
    const original = lista[i].toLowerCase();
    const t = stripAccents(original);
    if (_PARA_MIM_RE.test(t)) return null;
    const sou = _SOU_RESPONSAVEL_RE.exec(t);
    if (sou) return sou[1] === "a" ? _descreverRelacao("filha", original) : _descreverRelacao("filho", original);
    const m = _PARA_OUTRA_RE.exec(t) || _ACAO_PARA_OUTRA_RE.exec(t) || _OUTRA_PRECISA_RE.exec(t);
    if (m) return _descreverRelacao(m[1], original);
  }
  return null;
}

// ROBÔ DE ATENDIMENTO DO OUTRO LADO (URA/SAC) — 08/07 (Ultrafarma) e 10/11 (CREMESP).
// Nenhum paciente escreve "sou o assistente virtual" nem "digite o número da opção".
// A URA do CREMESP (04 para 05/11) mandou 163 mensagens a cada 30 min; a Julia respondeu
// 48 vezes e passou 3 vezes para a fila, porque as frases dela não estavam aqui
// ("selecione a *opção desejada*", "Visualizar Menu", "ainda não captei nenhuma
// resposta", "como você não está respondendo, vou finalizar"). Em 90 dias as frases
// novas só aparecem nesse número.
const ROBO_DE_ATENDIMENTO_RE =
  /\b(sou\s+(o|a)\s+assistente\s+virtual|atendimento\s+eletr[oô]nico|digite\s+(o\s+n[uú]mero|uma?\s+op[cç][aã]o)|escolha\s+uma\s+op[cç][aã]o|selecione\s+uma\s+das\s+op[cç][oõ]es|protocolo\s+de\s+atendimento\s+n[uú]?|central\s+de\s+atendimento\s+da)\b/i;
const ROBO_DE_ATENDIMENTO_URA_RE =
  /selecione\s+a\s+\*?op[cç][aã]o\s+desejada|visualizar\s+menu|preciso\s+que\s+voc[eê]\s+escolha\s+uma\s+op[cç][aã]o|ainda\s+n[aã]o\s+captei\s+nenhuma\s+resposta|como\s+voc[eê]\s+n[aã]o\s+est[aá]\s+respondendo,?\s+vou\s+finalizar|reiniciar\s+o\s+atendimento,?\s+[eé]\s+s[oó]\s+enviar/i;
// ROBÔ DA CLARO (14/12, visita técnica da internet da clínica em 11/12: 8 respostas da Julia em 4
// minutos, até o disjuntor passar para a fila). Duas frases assim e a conversa inteira é dele.
const ROBO_DE_OPERADORA_RE =
  /\baqui\s+[eé]\s+[oa]\s+assistente\s+virtual\b|\b(?:app|site|acesse\s+o)\s+minha\s+claro\b|tive\s+um\s+problema\s+para\s+enviar\s+a\s+pr[oó]xima\s+mensagem/i;

/** A mensagem tem assinatura de robô de atendimento (e não cita a Julia nem a CBT)? */
export function pareceRoboDeAtendimento(texto: unknown): boolean {
  const t = String(texto ?? "");
  if (!t || /\b(julia|cbt)\b/i.test(t)) return false;
  return ROBO_DE_ATENDIMENTO_RE.test(t) || ROBO_DE_ATENDIMENTO_URA_RE.test(t) || ROBO_DE_OPERADORA_RE.test(t);
}

/** Motivo gravado quando a Julia cala para um robô — a contagem por conversa lê este texto. */
export const MOTIVO_ROBO = "outro robô";
/** Quantas mensagens de robô em `JANELA_CONVERSA_DE_ROBO_H` fazem a conversa inteira ser dele. */
export const MINIMO_CONVERSA_DE_ROBO = 2;
export const JANELA_CONVERSA_DE_ROBO_H = 6;

// LOTE DE MENSAGENS: A MAIS VELHA PENDENTE É A LÍDER VIVA DA MINHA RAJADA? (10/11)
// Kyscila, 09/11 08h59: quatro mensagens em 12 s. As quatro execuções travaram 7 s e
// acordaram juntas, com a mais velha a 25 s — acima do corte de "zumbi" (24 s). As três
// seguidoras "assumiram" o lote de uma líder viva, cada uma juntou as quatro mensagens e
// saíram quatro respostas diferentes em 5 s. Rajada = pendentes em sequência com menos de
// `silencioMs` entre uma e a próxima. Quem está na rajada da mais velha é processada por
// ela — a menos que ela já tenha passado do teto de espera com folga (aí a execução dela
// morreu e vale assumir).
export function liderVivaDaRajada(a: {
  pendentes: Array<{ id?: unknown; created_at?: unknown }> | null | undefined;
  meuId: unknown;
  agoraMs: number;
  silencioMs: number;
  esperaMaxMs: number;
  folgaMs?: number;
}): boolean {
  const p = [...(a.pendentes || [])]
    .map((m) => ({ id: String(m?.id ?? ""), t: Date.parse(String(m?.created_at ?? "")) }))
    .filter((m) => m.id && Number.isFinite(m.t))
    .sort((x, y) => x.t - y.t);
  const i = p.findIndex((m) => m.id === String(a.meuId ?? ""));
  if (i <= 0) return false; // sou a mais velha, ou não estou entre as pendentes
  for (let k = 1; k <= i; k++) {
    if (p[k].t - p[k - 1].t >= a.silencioMs) return false; // a rajada quebrou antes de mim
  }
  return a.agoraMs - p[0].t <= a.esperaMaxMs + (a.folgaMs ?? 20_000);
}

// FALA DO PACIENTE × METADADOS (10/11). O histórico que o webhook monta
// (`fetchConversationHistory`) cola em cada fala do paciente um comentário com o que o
// CLASSIFICADOR extraiu: "<!-- intent=cancelar cpf=… date=… time=… -->". Serve ao modelo;
// não é o que a pessoa escreveu. Toda checagem de "o paciente disse X?" feita sobre esse
// texto lia também o comentário, e três proteções deixavam de funcionar:
//   • consulta "para o meu marido" marcada no cadastro de quem escrevia (CPF "digitado");
//   • "Não conseguirei ir" + CPF cancelando sem perguntar ("intent=cancelar" lido como
//     pedido — 5 dos 52 cancelamentos em 60 dias, a Silvia de 29/10 entre eles);
//   • hora que só o classificador achou indo para o PUT do remarcar (13 de 115 em 45 dias).
// Quem decide pelo que o paciente disse usa `falasDoPaciente`/`semMetadados`.

/** Tira o comentário de metadados ("<!-- intent=… cpf=… -->") colado na fala. */
export function semMetadados(texto: unknown): string {
  return String(texto ?? "").replace(/<!--[\s\S]*?-->/g, " ").trim();
}

/** As falas do PACIENTE no histórico, na ordem, só com o que ele escreveu. */
export function falasDoPaciente(historico: unknown): string[] {
  const lista = Array.isArray(historico) ? (historico as Array<Record<string, unknown> | null | undefined>) : [];
  return lista.filter((m) => m?.role === "user").map((m) => semMetadados(m?.content));
}

/** O CPF apareceu digitado pelo paciente em alguma mensagem? (Senão veio do cache ou do telefone.)
 *
 *  O COMENTÁRIO DE METADADOS NÃO É FALA DO PACIENTE (10/11, Karina/Leandro, Carlos e
 *  Camila/José Rodolfo): o histórico chega com "<!-- intent=agendar cpf=… -->" colado em
 *  cada fala — é o CPF que o CLASSIFICADOR achou (cache, telefone do dono), não o que a
 *  pessoa digitou. Lido junto, todo CPF parecia "digitado" e a consulta "para o meu
 *  marido" ia para o cadastro de quem escrevia: 3 marcações no paciente errado de 03 a
 *  09/11. O comentário sai antes de procurar os dígitos. */
export function cpfDigitadoNaConversa(cpf: unknown, textos: unknown[] | null | undefined): boolean {
  const d = String(cpf ?? "").replace(/\D/g, "");
  if (d.length !== 11) return false;
  return (textos || []).some((t) => semMetadados(t).replace(/\D/g, "").includes(d));
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DA AVALIAÇÃO DE TERÇA, 29/09
// ─────────────────────────────────────────────────────────────────────────────

// 1. CONFIRMAR CONSULTA QUE JÁ PASSOU (Neide e "DEUS É", 29/09)
// "Estou no aguardo da nota fiscal" (16h42) e um link do CamScanner (15h10) viraram
// `confirmar`; o fluxo escolheu a consulta DE HOJE (14h00 e 14h20, já atendidas), o
// Amigo recusou confirmar consulta vencida e o modelo escreveu "tivemos uma
// instabilidade". Nas duas vezes a consulta já tinha passado. Consulta de hoje que
// começou há mais de 30 min não é candidata a confirmação — quem chega atrasado
// (15 min depois) continua podendo confirmar.
export const MARGEM_CONSULTA_PASSADA_MIN = 30;

export function consultaDeHojeJaPassou(
  inicio: unknown,
  agora: { hoje: string; hora: number; minuto: number },
  margemMin = MARGEM_CONSULTA_PASSADA_MIN,
): boolean {
  const s = String(inicio ?? "").replace("T", " ");
  const m = s.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})/);
  if (!m || m[1] !== agora.hoje) return false;
  return slotJaPassou(m[1], m[2], agora, -margemMin);
}

export function textoConsultaJaPassou(hhmm: string, medico?: string): string {
  const doc = String(medico || "").trim();
  return (
    `Sua consulta de hoje estava marcada para as ${hhmm}${doc ? ` com ${doc}` : ""} — esse horário já passou, então não há o que confirmar. ` +
    `Vou passar sua mensagem para a nossa equipe, que te responde por aqui. 🙏`
  );
}

// O PUT de confirmação recusado não é "instabilidade" (o modelo escrevia isso a
// partir do texto de erro). Texto pronto; a rede da promessa garante a equipe.
export const TEXTO_CONFIRMACAO_NAO_REGISTRADA =
  "Não consegui registrar a confirmação pelo sistema. Vou passar para a nossa equipe conferir e te responder por aqui. 🙏";

// 2. "SIM" À PERGUNTA "É ESSA QUE DESEJA REAGENDAR?" (Luiz Flavio, 29/09)
// O aceite da vaga da lista de espera ("quero") leva a "Encontrei sua consulta…
// É essa que deseja reagendar?". O "sim" dependia do modelo marcar
// reagendar_confirmed — não marcou; veio "Confirma que deseja reagendar este
// agendamento?", outro "sim", e a terceira resposta foi engolida como duplicata.
// A resposta curta afirmativa a essas duas perguntas é confirmação, sem modelo.
const _PERGUNTA_REAGENDAR_RE = /(é essa que deseja reagendar\?|confirma que deseja reagendar)/i;
const _SIM_CURTO_RE =
  /^(sim|s|isso|isso mesmo|essa|essa mesma|é essa|e essa|essa ai|essa aí|pode|pode ser|pode sim|confirmo|confirmado|ok|okay|exato|correto|certo|claro|quero|positivo)[\s!.,;:)👍🙏😊✅]*$/iu;

export function respostaConfirmaReagendamento(mensagem: unknown, ultimaSaidaDaJulia: unknown): boolean {
  const pergunta = String(ultimaSaidaDaJulia ?? "");
  if (!_PERGUNTA_REAGENDAR_RE.test(pergunta)) return false;
  const t = String(mensagem ?? "").trim();
  if (!t || t.length > 30) return false;
  return _SIM_CURTO_RE.test(t);
}

// "É ESSA?" DIZ DE QUEM É A CONSULTA (08/10, acompanhante do Antônio):
// "Encontrei sua consulta com *Arnaldo Vilela dos Santos* no dia *09/10/2026*" foi
// lido como se Arnaldo fosse o paciente ("Não é Antônio dos Santos Cruz") — e a
// resposta seguinte, igual à anterior, foi engolida como duplicata. A pergunta
// diz de quem é a consulta e a hora; o "não" a ela recebe uma pergunta própria.
function _tituloDeNome(n: string): string {
  return String(n || "").trim().toLowerCase().replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
}
export function textoEncontreiConsulta(nomePaciente: string, medico: string, inicio: string): string {
  const s = String(inicio || "").trim();
  const dia = s.slice(0, 10);
  const hora = (/[ T](\d{2}:\d{2})/.exec(s) || [])[1] || "";
  const data = /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia.split("-").reverse().join("/") : dia;
  const nome = _tituloDeNome(nomePaciente);
  const de = nome ? `a consulta de *${nome}*` : "sua consulta";
  return `Encontrei ${de} com *${medico || "médico"}* no dia *${data}*${hora ? ` às *${hora}*` : ""}. É essa que deseja reagendar?`;
}
export const TEXTO_NAO_E_ESSA_CONSULTA =
  "Entendi! Me conta o que está diferente: é a consulta de outra pessoa, com outro médico ou em outra data? Se for de outra pessoa, me passa o CPF dela. 😊";
// ─── O PUT DO REMARCAR PRECISA DE UMA ESCOLHA OU DE UM "SIM" (10/11) ────────────────
// Em 90 dias, 54 trocas foram enviadas ao Amigo; em 7 a mensagem não era escolha nem
// aceite: "Isso é mão né?" (03/11), "Consulta para meu marido Jose Roberto" (07/10),
// "Como ficou?" (01/10), "Convenio" (25/09), "Convênio Bradesco" (04/09), "Remarcar"
// (06/11) e "Lucas miotto" (10/09). O classificador marcou reagendar_confirmed e a data e
// a hora vieram do contexto. Nas outras 47, a mensagem trazia número (hora, data, CPF) ou
// era um aceite. A regra: a mensagem ATUAL autoriza a troca quando traz número ou é
// um aceite; senão a Julia pergunta uma vez ("posso remarcar … para dd/mm/aaaa às HH:MM?")
// e o "sim" a essa pergunta faz a troca. "Não" ou qualquer outra coisa depois da pergunta
// não remarca nada.
const _ACEITE_DO_REMARCAR_RE =
  /^(?:sim|s|ss|isso|ess[ae]|este|esta|pode|confirm[a-z]*|ok|okay|exato|exatamente|corret[oa]|cert[oa]|certinho|claro|positivo|perfeito|fechado|combinado|beleza|blz|otimo|por favor|pfv|aceito|fechou|show|maravilha|tudo bem|tudo certo|ta bom|ta otimo|esta bom|esta otimo|eu aceito|eu confirmo|vou querer|fico com|por mim|tenho interesse|com certeza|uhum|aham|yes|gostaria sim|vamos)(?![a-z])/;
const _PERGUNTA_DESTINO_DO_REMARCAR_RE =
  /posso remarcar a sua consulta[^?]*? para \*(\d{2})\/(\d{2})\/(\d{4})\* às \*(\d{2}:\d{2})\*\?/i;

export type AutorizacaoDoRemarcar = "autoriza" | "perguntar" | "nao_remarcar";

/** A mensagem atual autoriza o PUT do remarcar? Ver o comentário acima. */
export function autorizacaoDoRemarcar(mensagem: unknown, ultimaSaidaDaJulia: unknown): AutorizacaoDoRemarcar {
  const bruto = semMetadados(mensagem).trim();
  if (/\d/.test(bruto)) return "autoriza"; // hora, data, CPF, "a opção 2"
  if (/^[\s👍✅👌🙏😊]+$/u.test(bruto) && /[👍✅👌]/u.test(bruto)) return "autoriza";
  const t = stripAccents(bruto.toLowerCase())
    .replace(/^(?:oi+|ola|bom dia|boa tarde|boa noite)[\s,!.]*/, "")
    .trim();
  const jaPerguntei = _PERGUNTA_DESTINO_DO_REMARCAR_RE.test(String(ultimaSaidaDaJulia ?? ""));
  // Pergunta não é aceite, e aceite com "não" no meio também não ("Este horário eu não
  // consigo, mas agradeço" — resposta real a uma vaga da lista de espera, 05/11).
  // "Ok, vou ver e te falo" começa com "ok" e não é aceite: quem pede tempo não autoriza (15/11)
  if (!/\?/.test(bruto) && !pedeParaEsperar(bruto) && !/(?<![a-z])(?:nao|nunca|nem|infelizmente)(?![a-z])/.test(t)) {
    if (_ACEITE_DO_REMARCAR_RE.test(t)) return "autoriza";
    // "quero", "quero sim", "quero esse" aceitam; "quero remarcar", "quero outro dia",
    // "quero sair da lista" não
    if (/^(?:eu )?quero(?![a-z])/.test(t) && !/(remarc|reagend|mudar|troc|alter|cancel|desmarc|outr[oa]|saber|sair|lista de espera|tirar|remov|desist)/.test(t)) return "autoriza";
  }
  if (/^(?:nao|n|nunca|negativo)(?![a-z])/.test(t)) return "nao_remarcar";
  return jaPerguntei ? "nao_remarcar" : "perguntar";
}

/**
 * A pergunta de confirmação do destino. O formato é lido de volta por
 * `destinoPerguntadoNoRemarcar`. Termina em "?" e NÃO diz "responda sim": a guarda de ACK
 * solto trata "Responda … SIM" como o lembrete de confirmação do Amigo e calaria o "sim".
 * Sem a palavra "confirmar", para o classificador não ler o "sim" como confirmação de presença.
 */
export function textoConfirmaDestinoDoRemarcar(dataISO: string, hhmm: string, medico?: string): string {
  const [a, m, d] = String(dataISO || "").slice(0, 10).split("-");
  const med = String(medico || "").trim();
  return `Antes de trocar: posso remarcar a sua consulta${med ? ` com ${med}` : ""} para *${d}/${m}/${a}* às *${String(hhmm || "").slice(0, 5)}*?`;
}

/** Data e hora da pergunta "posso remarcar a sua consulta … para *dd/mm/aaaa* às *HH:MM*?", ou null. */
export function destinoPerguntadoNoRemarcar(ultimaSaidaDaJulia: unknown): { dataISO: string; hhmm: string } | null {
  const m = String(ultimaSaidaDaJulia ?? "").match(_PERGUNTA_DESTINO_DO_REMARCAR_RE);
  return m ? { dataISO: `${m[3]}-${m[2]}-${m[1]}`, hhmm: m[4] } : null;
}

/**
 * Depois de "não" (ou de outra coisa) à pergunta do destino: nada foi trocado. Sem promessa
 * de gente e sem "remarquei" — a guarda de confirmação falsa lê o verbo sem olhar o "não".
 */
export const TEXTO_NAO_REMARQUEI =
  "Tudo bem — não fiz nenhuma troca: a sua consulta continua como estava. Me diga a data e o horário que você prefere, ou *atendente* se quiser falar com a nossa equipe.";

export function respostaNegaReagendamento(mensagem: unknown, ultimaSaidaDaJulia: unknown): boolean {
  if (!_PERGUNTA_REAGENDAR_RE.test(String(ultimaSaidaDaJulia ?? ""))) return false;
  const t = String(mensagem ?? "").trim();
  if (!t || t.length > 80) return false;
  return /^(n[ãa]o|nao|n)(?![\p{L}])/iu.test(t);
}

// 3. ANTECIPAR NÃO É IR PARA DEPOIS (Amarylis, 29/09)
// "Tenho consulta com Dr Gustavo hoje / Será que não consigo adiantar um pouco?"
// (consulta 14h40) recebeu "encontrei estas opções: 13/10… 20/10". Em 60 dias, 5
// conversas pediram para antecipar e receberam data DEPOIS da consulta atual ou
// "instabilidade". Quem quer antecipar só vê horário antes da consulta atual; sem
// nenhum, ouve isso e a oferta da lista de espera.
// 19/10 (Fabio): "precisamos jogar a consulta mais adiante" casava "adiant+e" e ouviu
// "não há horário antes da sua consulta". "Adiante" é PARA DEPOIS — só conta como
// antecipar no imperativo com objeto ("adiante a consulta").
const _ANTECIPAR_RE = /\b(adiant(ar|a|o|ando|asse)|adiante\s+(a|o|minha|meu|essa|esta)\s+(consulta|hor[aá]rio|retorno)|antecip(ar|a|o|e|ando|asse|ação|acao)|mais\s+cedo)\b/iu;

export function querAntecipar(textos: unknown[] | null | undefined): boolean {
  return (textos || []).some((x) => {
    const t = String(x ?? "");
    if (/antecipadamente/i.test(t) && !_ANTECIPAR_RE.test(t.replace(/antecipadamente/gi, ""))) return false;
    return _ANTECIPAR_RE.test(t);
  });
}

// ADIAR (19/10, Fabio): "jogar a consulta mais adiante", "tem que ser depois dessa
// data", "adiar". O remarcar só mostra horário DEPOIS da consulta atual.
// "daqui pra frente" é "de agora em diante", não adiar.
const _ADIAR_RE =
  /\b(adiar|adie|adiasse|adiando|adiamos|postergar|prorrogar|mais\s+adiante|(?<!daqui\s)(?:mais\s+)?(?:pra|para)\s+frente|(?:jogar|deixar|passar|empurrar|levar)\s+(?:a\s+|minha\s+|essa\s+)?consulta\s+(?:mais\s+)?(?:adiante|pra\s+frente|para\s+frente|para\s+depois|pra\s+depois)|depois\s+dess[ae]\s+data)\b/iu;

export function querAdiar(textos: unknown[] | null | undefined): boolean {
  return (textos || []).some((x) => {
    const t = String(x ?? "");
    if (/\bdaqui\s+(?:pra|para)\s+frente\b/i.test(t) && !_ADIAR_RE.test(t.replace(/\bdaqui\s+(?:pra|para)\s+frente\b/gi, ""))) return false;
    return _ADIAR_RE.test(t);
  });
}

/** Horários (data ISO + HH:MM) anteriores ao início da consulta atual ("YYYY-MM-DD HH:MM"). */
export function antesDaConsultaAtual(isoDate: string, hhmm: string, consultaAtual: string): boolean {
  const atual = String(consultaAtual || "").replace("T", " ").slice(0, 16);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(atual)) return true; // sem referência, não corta nada
  const h = String(hhmm || "").padStart(5, "0");
  return `${isoDate} ${h}` < atual;
}

export function textoSemHorarioAntes(consultaAtual: string, medico: string, hojeISO: string): string {
  const atual = String(consultaAtual || "").replace("T", " ");
  const [d, h] = [atual.slice(0, 10), atual.slice(11, 16)];
  const quando = d === hojeISO ? `hoje, às ${h}` : `${d.slice(8, 10)}/${d.slice(5, 7)}, às ${h}`;
  const doc = String(medico || "").trim() || "o médico";
  return (
    `Procurei aqui e não há horário com ${doc} antes da sua consulta atual (${quando}) — ela continua marcada. 🙏 ` +
    `Se quiser, posso te colocar na lista de espera: se abrir uma vaga antes, eu te aviso por aqui.`
  );
}

// 5. PERGUNTA DE PREÇO NO MEIO DA AGENDA (Renata, 29/09)
// "Gostaria de saber valor da consulta Dr Luís / E qual próxima data" recebeu só a
// lista; "Qual o valor da consulta" recebeu "Esses são os horários que encontrei…".
// Em 60 dias, 9 perguntas de preço dentro do agendar ficaram sem o valor. O valor
// está no script da clínica ("Consulta Particular com Ortopedistas: R$ 500").
const _PRECO_RE = /\b(valor(es)?|pre[çc]o|quanto\s+(custa|fica|[ée]|sai|cobra))\b/iu;

export function perguntaDePreco(texto: unknown): boolean {
  const t = String(texto ?? "");
  if (!t.trim() || t.length > 300) return false;
  if (/reembols/i.test(t)) return false; // "valor do reembolso" é outra conversa
  return _PRECO_RE.test(t);
}

export function precoDaConsulta(notas: unknown): string | null {
  const m = String(notas ?? "").match(/Consulta\s+Particular\s+com\s+Ortopedistas:?\**:?\s*(R\$\s*\d[\d.]*(?:,\d{2})?)/i);
  return m ? m[1].replace(/\s+/g, " ") : null;
}

// 15/10 (Jack perguntou valor E retorno): o valor já sai com o retorno de 30 dias
// (resposta da equipe — a mesma de textoConsultaInclui).
export function textoPrecoDaConsulta(preco: string): string {
  return `A consulta particular com nossos ortopedistas é ${preco}, com direito a retorno em até 30 dias.`;
}

// 7. AVISO DE ATRASO (Mari e Andrea, 29/09)
// "Vou chegar às 9 😔" virou "Vou conferir os horários reais da agenda…" (bloqueio da
// antialucinação pela hora citada), e em ~7 de 25 avisos de atraso em 30 dias o
// modelo disse "já deixei a equipe avisada" sem avisar ninguém. Aviso de atraso sem
// pergunta nem pedido recebe um texto pronto e verdadeiro.
const _ATRASO_RE =
  /\b((me\s+)?atrasarei|(me\s+)?atrasaremos|(vou|vamos|devo|irei|iremos|vai|vamos\s+nos)\s+(chegar|me\s+atrasar|atrasar)|atrasad[oa]s?|atraso|chego\s+(em|daqui|umas?|uns|às|as|j[aá])|(muito|bastante|um\s+pouco\s+de)\s+tr[aâ]nsito|(estou|est[aá]|to|tô|preso)\s+(no\s+|num\s+|muito\s+)?tr[aâ]nsito|(estou|to|tô)\s+a\s+caminho)\b/iu;
// Volta da consulta (27/10, Renato: "Acabei de sair daí… Mas está muito trânsito pra eu
// voltar" recebeu "vou passar para a recepção confirmar se dá para te atender nesse horário").
const _VOLTA_DA_CONSULTA_RE =
  /\b(pra|para)\s+(eu\s+|a\s+gente\s+)?voltar\b|\bacabei\s+de\s+sair\b|\bj[aá]\s+sa[ií]\b|\bsa[ií]\s+(da[ií]|de\s+l[aá]|agora|agorinha)\b|\bdepois\s+da\s+consulta\b/iu;
const _ATRASO_NAO_E_AVISO_RE =
  /\?|\b(remarc|desmarc|cancel|reagend|antecip|adiant|outro\s+hor[aá]rio|mais\s+tarde|n[aã]o\s+(vou|vamos|irei)\s+(conseguir|poder)|n[aã]o\s+conseguirei|n[aã]o\s+consigo\s+(ir|comparecer|mais|nesse|neste|nessa|nesta)\b|gostaria\s+de\s+saber|queria\s+saber|ser[aá]\s+que|caso\s+eu|me\s+atende)/iu;

// "CHEGANDO EM 10 MINUTOS" (30/11, Dani 27/11 17h01: "Apenas pra informar que estou chegando em
// 10 minutos" foi para a recepção "confirmar se dá para te atender" e ninguém respondeu). Com os
// minutos ditos, o aviso entra no "pode vir" de até 20 min. Só com número de minutos (sem ele,
// "estou chegando" segue para a recepção — regra de atendimento do dono). Em 60 dias, 1 mensagem.
const _CHEGANDO_EM_N_RE = /\bchegando\s+em\s+\d{1,2}\s*(?:min|minutos)\b/iu;

// "PODE SER QUE ATRASAMOS UNS 10 MINUTOS" (01/12, Lori 30/11 13h45: presa num congestionamento,
// ouviu "vou encaminhar para a equipe" e depois "procure um pronto-socorro"). O atraso dito como
// possibilidade ("pode ser que", "talvez", "acho que") não estava no leitor. Só com a palavra de
// possibilidade na frente: "nos atrasamos ontem" é passado. Em 60 dias, 1 mensagem.
const _TALVEZ_ATRASE_RE =
  /\b(?:pode\s+ser\s+que|talvez|acho\s+que)\s+(?:eu\s+|a\s+gente\s+|n[oó]s\s+|nos\s+|me\s+)*(?:atrasamos|atrasemos|atrase)\b/iu;

// "BOM DIA, TUDO BEM? VOU ATRASAR UNS 10 MINUTINHOS" (09/12, relatório de 08/12 item 8: Daisy
// 10h22, "Bom dia / Tudo wb / Bem? / Vou atrasar uns 10 minutinhos" — o lote juntou — foi para a
// recepção "confirmar se dá para te atender" e ninguém respondeu). O "?" da saudação no começo
// contava como pergunta e o aviso não era lido. Sai só a saudação do começo ("tudo bem?", com até
// uma palavra no meio, para o "tudo wb bem?"); "?" depois do aviso segue valendo.
const _SAUDACAO_COM_PERGUNTA_RE =
  /^(?:(?:oi+|ol[aá]|bom\s+dia|boa\s+tarde|boa\s+noite)[\s,.!]*)*tudo\s+(?:\S+\s+)?(?:bem|bom|certo|ok)\s*\?+[\s,.!]*/iu;

export function ehAvisoDeAtraso(texto: unknown): boolean {
  const t = String(texto ?? "").trim();
  if (!t || t.length > 200) return false;
  // "Vou atrasar uns 20 min, tudo bem?" (27/10, Bruna Fialho) é aviso: o "?" é só cortesia
  const semCortesia = t.replace(_SAUDACAO_COM_PERGUNTA_RE, "").replace(/[\s,.!]*(tudo\s+bem|ok|t[áa]\s+bom|beleza|sem\s+problema(s)?)\s*\?+\s*$/iu, "").trim();
  if (_ATRASO_NAO_E_AVISO_RE.test(semCortesia) || _VOLTA_DA_CONSULTA_RE.test(t)) return false;
  return _ATRASO_RE.test(t) || _CHEGANDO_EM_N_RE.test(t) || _TALVEZ_ATRASE_RE.test(t);
}

/** Fala de atraso/trânsito a caminho da consulta (pergunta ou aviso). 08/10, Ketty. */
export function falaDeAtraso(texto: unknown): boolean {
  const t = String(texto ?? "").trim();
  return !!t && t.length <= 400 && _ATRASO_RE.test(t);
}

export const TEXTO_AVISO_DE_ATRASO =
  "Obrigada por avisar! 🙏 Venha com calma e com segurança — quando chegar, é só se apresentar na recepção.";

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DA AVALIAÇÃO DA SEMANA 28/09–02/10
// ─────────────────────────────────────────────────────────────────────────────
/**
 * ESTA CONVERSA JÁ CANCELOU ESSA CONSULTA? (18/11, relatório de 17/11 item 8). "Pode cancelar"
 * cancelou a consulta pela resposta à confirmação; o "Por favor" de 2 s depois virou outro
 * `cancelar`, a recuperação do histórico trouxe o MESMO número de consulta, o Amigo respondeu
 * 404 e a paciente ouviu "não consegui concluir o cancelamento". `linhas` são as mensagens de
 * entrada da conversa nas últimas 24 h; vale só cancelamento que deu certo, da mesma consulta.
 */
export function jaCanceladaNaConversa(
  attId: unknown,
  linhas: Array<{ ai_intent?: unknown; action_status?: unknown; ai_entities?: unknown } | null> | null | undefined,
): boolean {
  const id = String(attId ?? "").trim();
  if (!/^\d+$/.test(id)) return false;
  return (linhas || []).some((l) => {
    if (!l || l.ai_intent !== "cancelar" || l.action_status !== "success") return false;
    const ent = (l.ai_entities || {}) as Record<string, unknown>;
    return String(ent.attendance_id ?? "").trim() === id;
  });
}

export const TEXTO_CONSULTA_JA_CANCELADA =
  "Sua consulta já está cancelada, não precisa fazer mais nada. 😊 Se quiser marcar para outro dia, é só escrever aqui.";

// ─────────────────────────────────────────────────────────────────────────────
// CADASTRO DUPLICADO (21/11/2026, avaliação da semana 16–21/11; pedido do dono: "Corrige o
// cadastro duplicado"). A equipe marca pela tela do Amigo muitas vezes só com o NOME, sem CPF.
// Depois a paciente manda o CPF para a Julia, o `patients/exists` não acha e a Julia criava um
// segundo cadastro e marcava "CONSULTA 1° VEZ". Casos: Zildete (20/11, tinha acabado de
// confirmar a consulta com o Dr. Lucas nesta mesma conversa) e Rosimar (19/11, consulta de 10/11
// marcada pela equipe só pelo nome; na prática era retorno). Agora, antes de criar o paciente,
// a Julia compara o nome dado com os nomes que esta conversa já conhece (as confirmações que ela
// mandou, com "paciente *Nome*") e com o cadastro local do telefone. Se é o mesmo nome, ela não
// cria: passa para a equipe com o horário escolhido. Nome diferente (filha, marido) segue como
// antes — telefone é compartilhado e nunca decide QUEM é o paciente, só impede a duplicata.
// ─────────────────────────────────────────────────────────────────────────────
const _PARTICULAS_DO_NOME = new Set(["de", "da", "do", "das", "dos", "e"]);

function _partesDoNome(nome: unknown): string[] {
  return String(nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !_PARTICULAS_DO_NOME.has(t));
}

/** Mesmo primeiro nome e pelo menos um sobrenome em comum (acento e caixa não contam). */
export function mesmoNomeDePaciente(a: unknown, b: unknown): boolean {
  const x = _partesDoNome(a);
  const y = _partesDoNome(b);
  if (x.length < 2 || y.length < 2 || x[0] !== y[0]) return false;
  const sobrenomes = new Set(y.slice(1));
  return x.slice(1).some((t) => sobrenomes.has(t));
}

/** Nomes de paciente citados nas confirmações que a Julia mandou ("paciente *Nome*" e "• *Nome* com"). */
export function nomesNasConfirmacoes(textos: unknown[] | null | undefined): string[] {
  const nomes: string[] = [];
  for (const t of textos || []) {
    const s = String(t ?? "");
    for (const m of s.matchAll(/paciente\s+\*([^*\n]{3,80})\*/giu)) nomes.push(m[1].trim());
    for (const m of s.matchAll(/•\s*\*([^*\n]{3,80})\*\s+com\b/giu)) nomes.push(m[1].trim());
  }
  return nomes;
}

/** O nome que a Julia ia cadastrar já é de um paciente que esta conversa conhece? Devolve esse nome. */
export function cadastroQueJaExiste(nomeNovo: unknown, conhecidos: unknown[] | null | undefined): string | null {
  for (const c of conhecidos || []) {
    if (mesmoNomeDePaciente(nomeNovo, c)) return String(c).trim();
  }
  return null;
}

export function textoCadastroJaExiste(p: { data?: unknown; hora?: unknown; medico?: unknown }): string {
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(p.data ?? ""))
    ? String(p.data).slice(8, 10) + "/" + String(p.data).slice(5, 7)
    : "";
  const hora = /^\d{1,2}:\d{2}$/.test(String(p.hora ?? "")) ? String(p.hora) : "";
  const medico = String(p.medico ?? "").trim();
  const horario = data && hora ? ` o horário de ${data} às ${hora}${medico ? ` com ${medico}` : ""}` : " o seu horário";
  return (
    "Achei na clínica um cadastro com o seu nome, mas o CPF que você mandou não aparece nele. " +
    `Para não abrir um cadastro em dobro, vou passar para a nossa equipe concluir${horario} no seu cadastro de sempre. 🙏`
  );
}

export const TEXTO_CANCELAMENTO_NAO_CONCLUIDO =
  "Não consegui concluir o cancelamento pelo sistema. Vou passar para a nossa equipe finalizar e te responder por aqui. 🙏";

/** A resposta traz o script de preço da fisioterapia e o paciente não falou de fisioterapia? */
export function respostaFalaDeFisioSemPedido(resposta: unknown, mensagemDoPaciente: unknown): boolean {
  const r = String(resposta ?? "");
  if (!/nossa\s+fisioterapia\s+funciona/i.test(r)) return false;
  return !/fisio|sess[ãa]o|sess[õo]es|reabilita/i.test(String(mensagemDoPaciente ?? ""));
}

/** Depois de uma marcação, o paciente dá o nome de OUTRA pessoa (05/10, Marly): a consulta ficou no cadastro do telefone. */
export function textoMarcacaoEmOutroNome(nomeDito: string): string {
  const primeiro = String(nomeDito || "").trim().split(/\s+/)[0] || "";
  const nome = primeiro ? primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase() : "";
  return (
    `A consulta que acabei de marcar ficou no cadastro deste número${nome ? `, não no nome da(o) ${nome}` : ""}. ` +
    `Vou passar para a nossa equipe colocar a consulta no nome certo e te responder por aqui. 🙏`
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 06–07/10 (pedido do dono: "vamos em busca da nota 9")
// ─────────────────────────────────────────────────────────────────────────────
export const TEXTO_ACEITE_COM_ATENDENTE = "Como você pediu, vou passar para a nossa equipe também — elas te respondem por aqui. 🙏";

/** Mensagem que só fala de convênio/plano (sem data, hora nem pedido de marcar). 07/10, Elimar. */
export function mensagemSoDeConvenio(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 160) return false;
  if (/\d{1,2}\s*[\/.-]\s*\d{1,2}/.test(t) || horaDoTexto(t)) return false;
  if (/\b(marcar|agendar|remarcar|desmarcar|cancelar|antecipar|outro\s+dia|outra\s+data|horario)\b/.test(t)) return false;
  return citaConvenio(t);
}

/** A mensagem cita convênio/plano (nome ou a palavra). */
export function citaConvenio(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  return /\b(convenio|plano|carteirinha|bradesco|sul\s*america|sulamerica|porto|amil|unimed|notre\s*dame|hapvida|intermedica|care\s*plus|omint|gama|mediservice|prevent|medsenior|particular)\b/.test(t);
}

export function textoConvenioPosMarcacao(dataISO: string, hhmm: string): string {
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d;
  const quando = data ? ` para ${data}${hhmm ? ` às ${hhmm}` : ""}` : "";
  return (
    `Anotado! A consulta continua marcada${quando}. ✅ ` +
    `A atualização do convênio no cadastro é com a nossa equipe — vou passar para elas, que te respondem por aqui. 🙏`
  );
}

/** "Vocês fazem/realizam/têm X?" — pergunta de serviço, não de consulta marcada (07/10, Lucas). */
export function perguntaSobreServico(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 300) return false;
  return /\b(voces|vcs|vc|a\s+clinica|ai)\s+(ainda\s+)?(fazem|faz|realizam|realiza|tem|teem|oferecem|oferece|trabalham\s+com)\b|\b(fazem|realizam|oferecem)\s+(o\s+|a\s+|os\s+|as\s+)?(procedimento|exame|terapia|tratamento|cirurgia|onda|infiltra|raio|ultrassom|resson|fisio|rpg|acupuntura|pilates|densitometria|eletro)/.test(t);
}

/** "cotovelo e punho", "pé/tornozelo", "ombro, joelho" → partes com 3+ letras (07/10). */
export function partesDaQueixa(texto: unknown): string[] {
  return String(texto ?? "")
    .split(/\s*(?:\/|,|;|\+|&|\be\b|\bou\b)\s*/i)
    .map((x) => x.trim())
    .filter((x) => x.replace(/[^\p{L}]/gu, "").length >= 3);
}

/** "o que inclui a consulta?", "raio-x está incluso?", "tem retorno?" (06–07/10, Milla). */
export function perguntaDeInclusao(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 300) return false;
  // "inclusive", "incluir na lista", "incluiu o exame" NÃO contam: só a pergunta sobre o
  // que a consulta/valor cobre (replay de 60 dias: 21 → 3, os 3 da Milla).
  const inclui = /\b(inclus[oa]|inclui|incluid[oa]|incluem)\b/.test(t) && /\b(consulta|valor|preco|exame|raio)\b/.test(t);
  const raioCobrado = /\braio[\s-]*x\b[\s\S]{0,40}\b(cobra\w*|pag\w*|a\s+parte|junto|valor)\b/.test(t);
  return (inclui || raioCobrado) && !/\blista\s+de\s+espera\b|\bpedido\b/.test(t);
}

export function textoConsultaInclui(preco: string | null): string {
  return `A consulta particular${preco ? ` (${preco})` : ""} dá direito a retorno em até 30 dias. O raio-X e outros exames são cobrados à parte.`;
}

/** O paciente pediu um dia que também não tem vaga; a lista já foi enviada (07/10, Filippe). */
export function textoMesmaListaNaData(medico: string, dataISO: string): string {
  const doc = String(medico || "o médico").trim() || "o médico";
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d;
  return `Em ${data} também não há horário livre com ${doc}. 🙏 Os horários que te passei acima são os primeiros disponíveis — algum deles te atende? Se quiser, me diga outra data que eu confiro.`;
}

/** A instrução da infiltração liberada no PDF Visco leva esta marca: só aí a resposta pode dizer que foi liberada. */
export const MARCA_LIBERACAO_CONFERIDA = "LIBERAÇÃO CONFERIDA NO SISTEMA DA CLÍNICA";

/**
 * Instrução da infiltração: quem diz que JÁ está autorizado não recebe pedido de documento (06/10, Karina Yoshida).
 * Só o PDF Visco confirma a liberação. Quando é o paciente quem diz, a Julia não confirma: a Rozania (30/10) ouviu
 * "que bom que a autorização saiu!" e a guia ainda estava em análise.
 */
export function instrucaoDaInfiltracao(texto: unknown, destino: string, liberadaNoPdfVisco = false): string {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (liberadaNoPdfVisco) {
    return `A infiltração do paciente está liberada (${MARCA_LIBERACAO_CONFERIDA}). NÃO peça carteirinha, documento nem laudo. Diga que estamos encaminhando para ${destino}, que segue com o agendamento do procedimento por aqui. NÃO peça dados cadastrais. NÃO tente agendar consulta.`;
  }
  const jaAutorizada = /\b(autoriz\w*|aprovad\w*|liberad\w*|guia\s+(saiu|liberada))\b/.test(t);
  if (jaAutorizada) {
    return `O paciente DIZ que a autorização da infiltração saiu (ou pergunta do andamento), mas a clínica ainda NÃO conferiu. NÃO afirme que foi autorizada, liberada ou aprovada, e NÃO diga "que bom que saiu". NÃO peça carteirinha, documento nem laudo. Diga que estamos encaminhando para ${destino}, que confere a autorização e segue com o agendamento do procedimento por aqui. NÃO peça dados cadastrais. NÃO tente agendar consulta.`;
  }
  return `O paciente falou de infiltração. NÃO cite o nome de nenhuma atendente. Informe que pode enviar por aqui mesmo a foto da carteirinha do convênio, um documento pessoal (RG ou CNH) e o laudo da ressonância, e que estamos encaminhando para ${destino} que dará continuidade. NÃO peça dados cadastrais. NÃO tente agendar consulta.`;
}

/** "O Dr. Luiz falou pra dar um alô pra vocês" sem dizer o que quer (07/10, Marcello). */
export function recadoDoMedicoSemPedido(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 250) return false;
  const recado = /\b(dr\.?a?|doutora?|medic[oa])\b[\s\S]{0,50}\b(falou|pediu|disse|mandou|orientou|tinha\s+falado|tinh\s+falado)\b[\s\S]{0,30}\b(dar\s+um\s+alo|entrar\s+em\s+contato|falar\s+com\s+voces|procurar\s+voces|mandar\s+(uma\s+)?mensagem|chamar\s+voces)/.test(t);
  if (!recado) return false;
  return !/\b(marcar|agendar|consulta|retorno|horario|exame|laudo|receita|atestado|pedido|cirurgia|infiltra|fisio|encaixe)\b/.test(t);
}

/**
 * Teleconsulta (14/12/2026, fato dado pelo dono: existe, mas é exceção).
 * "pergunta" = quer saber se dá para consultar por vídeo; "marcada" = fala da teleconsulta que já tem
 * (link, "meu modelo é teleconsulta"); null = não é sobre isso.
 * "online" colado em agendar/marcar na mesma frase é o AGENDAMENTO ("agendar online"), não a consulta.
 */
export function assuntoDeTeleconsulta(texto: unknown): "pergunta" | "marcada" | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 300) return null;
  if (propostaComercial(texto)) return null;
  // negação: "Não estou solicitando uma consulta online"
  if (/\bnao\s+(estou\s+)?(solicitando|pedindo|quero|queria|preciso)\b[\s\S]{0,25}?\b(consulta|atendimento|teleconsulta|telemedicina)/.test(t)) return null;
  const ONLINE = "online|on\\s+line|on-line|virtual|por\\s+video|video\\s*chamada|a\\s+distancia|remota|remoto";
  const palavraTele = /\b(teleconsulta|telemedicina|teleatendimento|tele\s+consulta)\b/.test(t);
  // 14/12 (revisão adversarial): gente online ("tem atendente online?") e pagamento online não são consulta por vídeo.
  if (!palavraTele && /\batendentes?\b|\brecepcao\b|\brecepcionista\b|\bwhatsapp\b|\balguem\s+online\b|\bonline\s+agora\b/.test(t)) return null;
  if (/\bpag\w+|\bpix\b|\bboleto\b|\bcartao\b|\bnota\s+fiscal\b|\breembolso\b/.test(t) &&
    !/\b(teleconsulta|tele\s+consulta|telemedicina|video|videochamada|chamada\s+de\s+video)\b/.test(t)) return null;
  const forte = palavraTele || /\bvideo\b|\bvirtual\b|\ba\s+distancia\b|\bremot[ao]\b/.test(t);
  // "consulta os exames online": o médico VÊ o exame pela internet; exame/resultado/laudo/imagem
  // entre a palavra e o online tira o par.
  const comOnline = new RegExp(
    `\\b(consulta|atendimento|retorno|atend\\w*|consultar|passar)\\b(?:(?!exames?|resultados?|laudos?|imagens?)[^.?!\\n]){0,40}?\\b(${ONLINE})(?![\\p{L}])`,
    "u",
  ).test(t);
  const podeSer = /\b(pode\s+ser|poderia\s+ser|teria\s+como\s+ser|tem\s+como\s+ser)\b[\s\S]{0,10}?\b(online|on\s+line|on-line|virtual|por\s+video|remoto|a\s+distancia)(?![\p{L}])/u.test(t);
  if (!palavraTele && !comOnline && !podeSer) return null;
  // "online" é o agendamento: agend…/marc… ANTES do online, na mesma frase, e nenhuma palavra de tele.
  if (!forte && !podeSer) {
    for (const frase of t.split(/[.?!\n]+/)) {
      const m = /\b(online|on\s+line|on-line)\b/.exec(frase);
      if (!m) continue;
      const pre = frase.slice(0, m.index);
      const v = /\b(agend\w*|marc\w*|marqu\w*)/.exec(pre);
      if (!v) continue;
      // passado ou substantivo: já marcou / "agendamento" pelo site
      if (/\b(marquei|agendei|marcamos|agendamos|marcou|agendou|marcado|agendado|marcada|agendada|agendamento|marcacao)\b/.test(pre)) return null;
      const meio = pre.slice(v.index + v[0].length);
      if (/\bretorno\b/.test(meio)) continue; // "marcar o retorno on-line": teleconsulta
      if (/\bconsulta\b/.test(meio)) {
        // "consulta" só conta se a mensagem inteira diz que é o MODO da consulta
        if (/\b(apenas|so\s+para|so\s+pra|somente|mostrar|renovar|nao\s+(consigo|posso)\s+ir|moro|longe|viajando|outra\s+cidade|outro\s+estado|fora\s+de\s+sao\s+paulo)\b|\bver\s+(os\s+|o\s+)?(exames?|resultados?)/.test(t)) continue;
        return null;
      }
      return null; // "agendar online", "marcar online": é o agendamento
    }
  }
  if (/\blink\b|\bsera\s+enviado\b|\bvao\s+enviar\b|\bvai\s+ser\s+enviado\b|\brecebo\b|\breceber\s+o\s+link\b|\bmeu\s+modelo\s+e\b|\bminha\s+consulta\s+(e|sera|vai\s+ser)\b|\bminha\s+teleconsulta\b|\bentrar\s+na\s+consulta\b|\bnao\s+consegui\s+(entrar|acessar)\b|\bperdi\s+a\s+(minha\s+)?(consulta|teleconsulta)\b/.test(t)) {
    return "marcada";
  }
  // mensagem curta só com a palavra de tele: "Teleconsulta", "tele consulta?"
  if (palavraTele && t.trim().split(/\s+/).length <= 3) return "pergunta";
  if (/\?|\btem\s+jeito\b|\btem\s+como\b|\bteria\s+como\b|\bda\s+(pra|para)\b|\be\s+possivel\b|\bseria\s+possivel\b|\bpoderia\b|\bpode\s+ser\b|\bgostaria\b|\bqueria\b|\bquero\b|\bpreciso\b|\bvoces\s+fazem\b|\bfazem\b|\batende\b/.test(t)) {
    return "pergunta";
  }
  return null;
}
export const TEXTO_TELECONSULTA =
  "A consulta por vídeo existe aqui na clínica, mas é exceção — depende do caso e do médico. Vou pedir para a nossa equipe ver se é possível para você e te responder por aqui. 🙏";
export const TEXTO_TELECONSULTA_MARCADA =
  "A consulta por vídeo é combinada com a nossa equipe. Vou passar para a nossa equipe te responder por aqui. 🙏";

// PROCEDIMENTO JÁ LIBERADO PELO CONVÊNIO NÃO É CONSULTA (08/10, Jorge Zaza: "tenho
// uma solicitação já liberada pelo convênio médico. Gostaria de agendar" recebeu a
// lista de consultas do Dr. Luiz). Guia autorizada é procedimento — quem agenda é a
// equipe. Infiltração tem fluxo próprio (Lidiane) e fica de fora.
export function procedimentoJaLiberado(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || /\binfiltra/.test(t)) return false;
  return /\b(solicitac[aã]o|procedimento|guia|cirurgia|autorizac[aã]o|pedido)\b[\s\S]{0,40}\b(ja\s+)?(liberad[ao]|autorizad[ao]|aprovad[ao])\b|\b(convenio|plano)\s+(ja\s+)?(liberou|autorizou|aprovou)\b/.test(t);
}
export const TEXTO_PROCEDIMENTO_LIBERADO =
  "Que bom que já foi liberado! 😊 O agendamento de procedimento autorizado é com a nossa equipe — vou passar para elas, que te respondem por aqui. Se puder, mande a foto da guia/autorização por aqui. 🙏";

// "VOCÊS TIRAM RAIO-X NO LOCAL?" (08/10, Thelma): virou solicitar_exame e foi para a
// fila — a Glaucia respondeu "Tiramos sim!" 1h50 depois. Pergunta de sim/não sobre o
// serviço tem resposta pronta; pedido, resultado e laudo de exame seguem com a equipe.
export function perguntaFazRaioXNoLocal(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return false;
  // 20/10 (Julia Adati): "raio X panorâmico" recebeu "Sim, fazemos" — não fazemos.
  if (tipoDeRaioXEspecifico(texto)) return false;
  if (/\b(pedido|resultado|laudo|imagens?|guia|marcar|agendar|valor|preco|quanto|custa)\b/.test(t)) return false;
  // criança/bebê/gestante: a resposta pronta não sabe — fica com a equipe
  if (/\b(crianc|bebe|gestant|gravid|filh)/.test(t)) return false;
  return /\b(tira[mr]?|faz(em)?|realiza[mr]?|tem|tem\s+como\s+fazer|da\s+pra\s+fazer)\b[\s\S]{0,25}\b(rx|raio[\s-]*x|radiografia)\b/.test(t) &&
    (/\?/.test(t) || /\b(voces|vcs|ai|no\s+local|na\s+clinica)\b/.test(t));
}
export const TEXTO_RAIO_X_NO_LOCAL = "Sim, fazemos raio-X aqui na clínica! 😊 Posso te ajudar com mais alguma coisa?";

export const TEXTO_RECADO_DO_MEDICO =
  "Que bom que você nos procurou! 😊 Me conta o que o médico pediu: marcar uma consulta ou retorno, ou é outra coisa (exame, laudo, receita)? Assim eu já te ajudo.";

/**
 * ULTRASSOM E TOMOGRAFIA A CLÍNICA NÃO FAZ (14/12/2026, fato dado pelo dono). "Vocês fazem
 * ultrassom?" ia para a fila (8 vezes em 60 dias) ou, junto do raio-X, recebia só "Sim, fazemos
 * raio-X" e o ultrassom ficava sem resposta. Pergunta se a clínica faz ultrassom ou tomografia:
 * devolve o texto pronto, ou null (pedido misto, exame em mãos, criança etc. seguem como sempre).
 */
export function textoExameQueNaoFazemos(texto: unknown): string | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return null;
  if (propostaComercial(texto)) return null;
  // 14/12 (revisão adversarial): "ultra" solto só é exame no fim da frase ou antes de "de/do/da/no/na X"
  // ("ultra rapido", "ultra cedo" não são).
  const ULTRA_SOLTO = "ultra(?=\\s*(?:$|[.,;:!?]|(?:de|do|da|no|na)\\s+[a-z]))";
  // exame fora da lista na mesma pergunta: a resposta normal cuida da pergunta inteira
  if (/\b(ressonanc\w*|densitometr\w*|eletroneuro\w*|eletromiograf\w*|cintilograf\w*|exame\s+de\s+sangue|hemograma)/.test(t)) return null;
  const EXAME_US = new RegExp(`\\b(ultras{1,2}o(?:m|ns)|ultra[\\s-]som|ultrassonografia|usg|${ULTRA_SOLTO})\\b`);
  const EXAME_TOMO = /\b(tomografias?)\b/;
  const EXAME_RX = /\b(rx|raio[\s-]*x|radiografia)\b/;
  const us = EXAME_US.test(t);
  const tomo = EXAME_TOMO.test(t);
  if (!us && !tomo) return null;
  // mandando exame, pedido, resultado, infiltração guiada, pedido misto, criança/gestante: segue o fluxo de sempre
  if (/\b(pedido|resultado|laudo|imagens?|envi\w*|mandar|mandei|levar|trazer)\b/.test(t)) return null;
  if (/\b(infiltra|guiad)/.test(t)) return null;
  if (/\b(marcar|agendar|agendamento|consultas?|encaixe|retorno)\b/.test(t)) return null;
  if (/\b(crianc|bebe|gestant|gravid|filh)/.test(t)) return null;
  if (tipoDeRaioXEspecifico(texto)) return null;
  const exame = `(ultras{1,2}o(?:m|ns)|ultra[\\s-]som|ultrassonografia|usg|${ULTRA_SOLTO}|tomografias?)`;
  const verbo = "(faz|fazem|realiza|realizam|tem|tira|tiram|oferece|oferecem|da\\s+pra\\s+fazer|tem\\s+como\\s+fazer)";
  const comVerbo = new RegExp(`\\b${verbo}\\b[\\s\\S]{0,30}\\b${exame}\\b`).test(t);
  const soONome = /\?/.test(t) &&
    t.replace(new RegExp(`\\b(ultras{1,2}o(?:m|ns)|ultra[\\s-]som|ultrassonografia|usg|${ULTRA_SOLTO}|tomografias?|rx|raio[\\s-]*x|radiografia|e|ou|oi+|ola)\\b`, "g"), "").replace(/[^a-z0-9]/g, "") === "";
  if (!comVerbo && !soONome) return null;
  if (!soONome && !(/\?/.test(t) || /\b(voces|vcs|ai|no\s+local|na\s+clinica|a\s+clinica)\b/.test(t))) return null;
  const lista = us && tomo ? "ultrassom e tomografia" : us ? "ultrassom" : "tomografia";
  if (EXAME_RX.test(t)) {
    return `Raio-X nós fazemos aqui na clínica, sim! 😊 Já ${lista}, não. Posso te ajudar com mais alguma coisa?`;
  }
  return `${lista.charAt(0).toUpperCase()}${lista.slice(1)} nós não fazemos aqui na clínica. 🙏 Posso te ajudar com mais alguma coisa?`;
}

/** "Fisioterapia pélvica" (a clínica não faz): não é pedido da nossa fisioterapia. */
export function fisioterapiaQueNaoFazemos(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return false;
  // 14/12 (revisão adversarial): pedido de consulta/cancelamento, negação da pélvica e outra parte do corpo seguem o fluxo normal.
  if (/\b(marcar|agendar|agendamento|consulta|cancel\w*|desmarc\w*|remarc\w*|reagend\w*)\b/.test(t)) return false;
  if (/\bpelvica\s+nao\b|\bnao\s+e\s+(?:fisio\w*\s+)?pelvica\b|\bnao\s+quero\s+(?:fisio\w*\s+)?pelvica\b/.test(t)) return false;
  if (/\b(joelho|ombro|coluna|quadril|tornozelo|punho|cotovelo|lombar|cervical|pe|mao)\b/.test(t)) return false;
  return /\bfisio\w*\s+(?:d[oae]s?\s+)?(?:pelvic[ao]s?|assoalho\s+pelvic[ao]s?|uroginecologica)\b/.test(t);
}
export const TEXTO_SEM_FISIOTERAPIA_PELVICA =
  "Fisioterapia pélvica nós não fazemos aqui na clínica. 🙏 Posso te ajudar com mais alguma coisa?";

/** Consulta existe e o paciente vai manter: confirmação simples (07/10, Vivi). */
export function textoConsultaMantida(inicio: string, medico: string, hojeISO: string): string {
  const s = String(inicio || "").replace("T", " ");
  const d = s.slice(0, 10), h = s.slice(11, 16);
  const quando = /^\d{4}-\d{2}-\d{2}$/.test(d) ? (d === hojeISO ? "hoje" : `${d.slice(8, 10)}/${d.slice(5, 7)}`) : "";
  const doc = String(medico || "").trim();
  return `Combinado! ✅ Sua consulta continua marcada${quando ? ` para ${quando}` : ""}${/^\d{2}:\d{2}$/.test(h) ? ` às ${h}` : ""}${doc ? ` com ${doc}` : ""}. Te esperamos! 😊`;
}

// CONFIRMAÇÃO COM A DATA DA CONSULTA, NÃO A DA CONVERSA (27/10, Ana Paula Franklin: pediu
// 30/10, não havia vaga, escreveu "Manter o horário atual" → o PUT confirmou a consulta de
// 03/11 11:00 e o modelo escreveu "sua consulta foi confirmada para 30/10/2026"). Texto pronto.
export function textoConsultaConfirmada(inicio: string, medico: string, hojeISO: string): string {
  const s = String(inicio || "").replace("T", " ");
  const d = s.slice(0, 10), h = s.slice(11, 16);
  const quando = /^\d{4}-\d{2}-\d{2}$/.test(d) ? (d === hojeISO ? "de hoje" : `de ${d.slice(8, 10)}/${d.slice(5, 7)}`) : "";
  const doc = String(medico || "").trim();
  return `Pronto! ✅ Sua consulta${quando ? ` ${quando}` : ""}${/^\d{2}:\d{2}$/.test(h) ? ` às ${h}` : ""}${doc ? ` com ${doc}` : ""} está confirmada. Te esperamos! 😊`;
}

export const TEXTO_CUMPRIMENTO_CURTO = "Oi de novo! 😊 Em que posso te ajudar?";

// CPF DE OUTRA PESSOA: CONFIRMAR ANTES DE MARCAR (07/10, Roberto → "Sonia")
export function textoConfirmaPaciente(nomeDoCadastro: string, medico: string, dataISO: string, hhmm: string): string {
  const nome = String(nomeDoCadastro || "").trim().toLowerCase().replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "";
  const quando = data ? ` (${data}${hhmm ? ` às ${hhmm}` : ""}${medico ? `, ${medico}` : ""})` : "";
  // termina em "?" de propósito: é o que faz o "sim" curto passar pela guarda de ACK solto
  return `Esse CPF está no cadastro de *${nome}*. Posso confirmar a consulta${quando} para ${nome.split(" ")[0]}?`;
}

// 08/10 (Sidy: "consulta para minha Mãe" + "Maria da Conceição Ramos Prexedes, CPF…"
// recebeu "Esse CPF está no cadastro de Maria… Posso confirmar…?" — o nome ela mesma
// tinha digitado; a pergunta só atrasou e o "Sim" ficou preso na guarda de humano).
// O nome do cadastro foi DIGITADO quando o primeiro E o último nome dele aparecem,
// como palavras, num dos textos (nome que o paciente informou, mensagem atual).
// Só o primeiro nome não basta: mãe e filha dividem "Maria".
const _PARTICULAS_DE_NOME = new Set(["da", "de", "do", "das", "dos", "e"]);
function _palavrasDeNome(t: string): string[] {
  return stripAccents(String(t || "").toLowerCase()).split(/[^a-z]+/).filter((w) => w.length >= 2 && !_PARTICULAS_DE_NOME.has(w));
}
export function nomeDoCadastroFoiDigitado(nomeDoCadastro: unknown, ...textos: unknown[]): boolean {
  const c = _palavrasDeNome(String(nomeDoCadastro ?? ""));
  if (c.length < 2) return false;
  const primeiro = c[0];
  const ultimo = c[c.length - 1];
  return textos.some((t) => {
    const w = new Set(_palavrasDeNome(String(t ?? "")));
    return w.has(primeiro) && w.has(ultimo);
  });
}

export function ehPerguntaConfirmaPaciente(texto: unknown): boolean {
  return /Esse CPF está no cadastro de \*[^*]+\*\. Posso confirmar a consulta[\s\S]*\?\s*$/.test(String(texto ?? ""));
}

// ────────────────────────────────────────────────────────────────
// UM LEITOR SÓ PARA "SIM" E "NÃO" (15/11/2026)
// ────────────────────────────────────────────────────────────────
// <paciente> (13/11 13:50): à pergunta "Posso confirmar a consulta (27/11 às 10:20…) para
// <paciente>?" ela respondeu "Só um minuto por favor" — e a consulta foi marcada. O leitor
// antigo aceitava a letra "s" sozinha seguida de \b, e \b do JavaScript não conhece
// acento: em "Só", o "ó" vale como fim de palavra. "Sábado pode ser?", "São duas
// consultas", "Sério?" e "Pode ser outro dia?" também eram "sim"; "Nós vamos" era "não".
// Havia sete leitores de aceite no código, cada um com a sua expressão.
//
// Regra deste leitor: só é "sim" ou "não" quando a mensagem INTEIRA é isso (com
// cumprimento e cortesia em volta). Pergunta, condição, pedido de espera e qualquer
// assunto a mais dão null — e null nunca autoriza marcação, troca nem cancelamento.
// Conferido em 215 respostas reais (15/08 a 15/11) às perguntas de sim ou não da Julia.
// 03/12: "no momento não", "por enquanto não", "por ora não" também são "não" (Jeferson,
// 02/12: "No momento não, obrigado" à pergunta do particular ouviu a pergunta de novo;
// em 60 dias, 11 mensagens mudam, todas recusas a "Deseja agendar?" e parecidas).
const _RS_SIM =
  "(?:s+i+m+|s|ss|isso(?: mesmo| ai)?|exat[oa](?:mente)?|corret[oa]|cert[oa]|certinho|certissimo|pode(?: sim| ser| confirmar| marcar| agendar| fechar| remarcar| trocar| cancelar| desmarcar)?" +
  "|confirm[oa]|confirmad[oa]|confirmar|ok+|okay|okey|blz|beleza|claro(?: que sim)?|com certeza|positivo|perfeito|fechado|fechou|combinado|quero(?: sim)?|aceito" +
  "|e (?:sim|isso|ess[ae]|el[ae]|para el[ae]|pra el[ae]|a mesma|o mesmo|eu)|ess[ae](?: mesm[ao])?|sou eu(?: mesm[ao])?|eu mesm[ao]|a propria|o proprio|otimo|ta (?:bom|otimo|certo)|esta (?:bom|otimo|certo)|tudo (?:bem|certo)|show|maravilha)";
const _RS_NAO =
  "(?:n+a+o+|n|nn|negativo|nao e(?: el[ae]| ess[ae]| isso| eu)?|nao sou eu|agora nao|ainda nao|melhor nao|(?:no|neste|nesse) momento nao|por (?:enquanto|ora) nao|nao quero(?: mais)?|nao pode|nao precisa|nao posso|nao consigo|nao da|deixa(?: pra la| quieto)?|errado|incorreto)";
const _RS_CORTESIA = "(?:por favor|pfv|pfvr|por gentileza|obrigad[oa]s?|obg|brigad[oa]|muito obrigad[oa]|valeu|grat[oa]|julia|querida|moca|doutora|dra|dr|sr|sra|amor|linda|anjo)";
const _RS_ABERTURA = "(?:oi+|ola+|opa|bom dia|boa tarde|boa noite|ah|entao|olha|bem)";
const _RS_SIM_RE = new RegExp(`^(?:${_RS_ABERTURA} )*${_RS_SIM}(?: (?:${_RS_SIM}|${_RS_CORTESIA}))*$`);
const _RS_NAO_RE = new RegExp(`^(?:${_RS_ABERTURA} )*${_RS_NAO}(?: (?:${_RS_NAO}|${_RS_CORTESIA}))*$`);
const _RS_ESPERA_RE =
  /\b(so um (minuto|momento|instante|segundo|pouco|minutinho|momentinho)|(um|1) (minuto|momento|instante|segundo|minutinho|momentinho)|aguarde|aguarda ai|espere|espera(r)? (ai|um pouco|so um)|pera|perai|pera ai|ja (te )?(falo|respondo|retorno|volto|aviso|confirmo|digo)|vou (ver|verificar|confirmar|checar|pensar|conversar|falar|perguntar|olhar|conferir)|(estou|to|tou) (vendo|verificando|olhando|conferindo|checando)|deixa eu (ver|verificar|confirmar|pensar|olhar|conferir)|te (aviso|falo|confirmo|respondo|retorno(?! (?:com|d[aeo]s?)\b))|depois (eu )?(te )?(falo|aviso|confirmo|vejo|respondo|entro em contato))\b/;

/** Minúsculas, sem acento, sem pontuação nem emoji: o texto como os leitores de resposta o comparam. */
function _rsNormal(texto: unknown): string {
  return stripAccents(semMetadados(texto).toLowerCase())
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Só um minuto", "vou ver e te falo", "aguarde": o paciente pediu tempo, não respondeu. */
export function pedeParaEsperar(texto: unknown): boolean {
  // "Fico no aguardo" não entra: ali quem espera é o paciente.
  // "Agendar te retorno com o Dr" também não (17/11, Jéh: quis dizer "agendar retorno com o
  // Dr" e ouviu "Sem pressa! Fico no aguardo"): "te retorno com/do/da" é a consulta de
  // retorno, não "eu te respondo depois". 1 das 157 mensagens que este leitor pegou em 60 dias.
  return _RS_ESPERA_RE.test(_rsNormal(texto));
}

/** A resposta curta a uma pergunta de sim ou não. Ver o comentário acima. */
export function respostaSimOuNao(texto: unknown): "sim" | "nao" | null {
  const bruto = semMetadados(texto).trim().replace(/^\s*(?:oi+e?|ol[aá]+|opa)?[\s,!.]*(?:tudo\s+)?(?:bem|bom|joia|certo)\s*\?+\s*/i, "");
  if (!bruto || bruto.length > 60 || bruto.includes("?")) return null;
  if (/^[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]+$/u.test(bruto)) {
    if (/👎/u.test(bruto)) return "nao";
    return /[👍✅👌]/u.test(bruto) ? "sim" : null;
  }
  const t = _rsNormal(bruto);
  if (!t) return null;
  if (_RS_NAO_RE.test(t)) return "nao";
  if (_RS_SIM_RE.test(t)) return "sim";
  return null;
}

// A CONFIRMAÇÃO DE PRESENÇA SÓ SAI COM PEDIDO DE CONFIRMAR (15/11/2026)
// Em 60 dias, 88 confirmações foram mandadas ao Amigo pelo fluxo comum (fora do "SIM" à
// mensagem da véspera) e em cerca de 20 a mensagem não pedia isso: "Por gentileza", "Já
// está agendado", "Esse mesmo", "até", "envio exame", "é minha carteirinha do convênio",
// "bradesco saúde top nacional plus", "devo chegar umas 16:10", um aviso automático de
// laboratório — e o "Ok" da Santa (13/11), que confirmou a consulta a que ela tinha dito
// que não iria. A mensagem ATUAL tem de falar em confirmar ou manter, ser o "sim" a uma
// pergunta da Julia sobre a consulta, ou ser o CPF que a Julia pediu para confirmar.
const _CONF_VERBO_RE =
  /\b(confirm\w*|mante\w*|manter|mantenho|mantem|deixa\w* (como esta|assim|o dia|dia|pra dia|para dia|no dia)|pode deixar|fica (como esta|assim|conforme)|estarei|irei|comparecerei|vou (sim|comparecer|estar|ir|la)|nesse dia mesmo|nessa data|esse (dia|horario) mesmo)\b/;
const _CONF_NEGA_RE =
  /\bnao (vou|irei|posso|consigo|confirm\w*|poderei|conseguirei|quero confirmar|comparecerei)\b|(?<!\bnao (quero|vou|preciso|precisa) )(?<!\bsem )\b(cancel\w*|desmarc\w*|remarc\w*|reagend\w*)\b/;
const _CONF_PERGUNTA_DA_JULIA_RE =
  /(responda somente|confirmar a (sua )?(presenca|consulta)|confirme a sua presenca|e essa (a consulta|que)|quer (manter|confirmar)|posso confirmar|(consulta|agendamento|atendimento|horario)[^?]{0,160}\?\s*$)/;

/** Onze dígitos de CPF, com ou sem pontuação. */
export const TEM_CPF_RE = /\d{3}\D{0,2}\d{3}\D{0,2}\d{3}\D{0,2}\d{2}/;

/** A última fala da clínica no histórico (Julia, equipe ou mensagem automática), sem o comentário de metadados. */
export function ultimaFalaDaClinica(historico: ReadonlyArray<{ role?: string; content?: unknown }> | null | undefined): string {
  const h = Array.isArray(historico) ? historico : [];
  for (let i = h.length - 1; i >= 0; i--) if (h[i]?.role === "assistant") return semMetadados(h[i]?.content);
  return "";
}

export const TEXTO_FICO_NO_AGUARDO = "Sem pressa! Fico no aguardo por aqui. 😊";

export function autorizaConfirmarPresenca(mensagem: unknown, ultimaSaidaDaJulia: unknown): boolean {
  const t = _rsNormal(mensagem);
  if (!t) return false;
  const pergunta = stripAccents(String(ultimaSaidaDaJulia ?? "").toLowerCase());
  const juliaPerguntou = _CONF_PERGUNTA_DA_JULIA_RE.test(pergunta);
  // o CPF que a Julia pediu para confirmar (a frase dela varia: basta falar de confirmar e de CPF)
  if (/confirm/.test(pergunta) && /cpf/.test(pergunta) && TEM_CPF_RE.test(String(mensagem ?? ""))) return true;
  if (pedeParaEsperar(t) || _CONF_NEGA_RE.test(t)) return false;
  if (_CONF_VERBO_RE.test(t) && !String(mensagem ?? "").includes("?")) return true;
  return juliaPerguntou && respostaSimOuNao(mensagem) === "sim";
}

/** Resposta a "Posso confirmar a consulta (…) para X?". Desde 15/11 é o leitor único. */
export function respostaAPerguntaDoPaciente(texto: unknown): "sim" | "nao" | null {
  const r = respostaSimOuNao(texto);
  if (r) return r;
  // "Não, é para mim": a recusa pode vir com a explicação junto — ela não escreve nada no
  // Amigo, só faz a Julia pedir o nome e o CPF de quem vai ser atendido.
  const t = _rsNormal(texto);
  return t.length <= 60 && /^(?:nao|n)(?: |$)/.test(t) ? "nao" : null;
}

export const TEXTO_PEDE_CPF_DO_PACIENTE = "Tudo bem! 🙏 Me passa, por favor, o nome completo e o CPF de quem vai ser atendido.";

// "LISTA" É SIM AO CONVITE DA LISTA DE ESPERA (24/11, Mauricio: a marcação terminou com "se
// quiser eu te coloco na lista de espera… É só responder lista de espera", ele respondeu
// "Lista" e foi para a fila "verificar a inclusão"; ninguém respondeu e o atendimento foi
// encerrado). Só vale logo depois do convite (o webhook confere). Em 60 dias, 115 primeiras
// respostas ao convite: "Lista" era a única que dizia sim e não entrava.
export function aceitaConviteDaListaDeEspera(texto: unknown): boolean {
  if (respostaAPerguntaDoPaciente(texto) === "sim") return true;
  const t = stripAccents(String(texto ?? "").toLowerCase())
    .replace(/[\p{Extended_Pictographic}!.,;]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!t) return false;
  const fecho = "(?: sim| por favor| pf| por gentileza)?";
  return new RegExp(`^(?:sim |quero |pode )?(?:a |na )?lista${fecho}$`).test(t) ||
    new RegExp(`^(?:sim )?(?:pode|podem) (?:me )?(?:colocar|incluir|por)${fecho}$`).test(t) ||
    new RegExp(`^(?:sim )?(?:me )?(?:coloca|coloque|inclui|inclua)${fecho}$`).test(t);
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 08/10
// ─────────────────────────────────────────────────────────────────────────────
// Convênio digitado em outra ordem/grafia ("Notre Dame / Hapvida" × "HAPVIDA /
// NOTREDAME"): casa quando um nome PRÓPRIO do grupo (4+ letras, fora das palavras
// genéricas) aparece no que o paciente escreveu, juntando as palavras ("notre dame"
// → "notredame"). Mais de um grupo casando = ambíguo, não escolhe.
const _PALAVRAS_GENERICAS_DE_CONVENIO = new Set([
  "saude", "seguro", "seguros", "plano", "planos", "medica", "medico", "assistencia", "sistema",
  "nacional", "brasil", "servicos", "odonto", "empresa", "companhia", "grupo", "rede",
]);
export function convenioPorPalavra<T extends Record<string, unknown>>(escolha: unknown, grupos: T[]): T | undefined {
  const compacta = stripAccents(String(escolha ?? "").toLowerCase()).replace(/[^a-z]/g, "");
  if (compacta.length < 4 || !Array.isArray(grupos)) return undefined;
  const casados = grupos.filter((g) => {
    const palavras = stripAccents(String(g?.name ?? "").toLowerCase()).split(/[^a-z]+/)
      .filter((w) => w.length >= 4 && !_PALAVRAS_GENERICAS_DE_CONVENIO.has(w));
    return palavras.some((w) => compacta.includes(w));
  });
  return casados.length === 1 ? casados[0] : undefined;
}

// PORTO SEGURO: A EQUIPE CONFIRMA, SEM INTERROGATÓRIO (08/10, Joel: "Porto Seguro ouro
// max copar, vcs aceitam?" ouviu três vezes "qual é a rede?" — "Não entendi, pode
// explicar?" — e só a Glaucia respondeu "Atendemos sim"). O script manda acionar a
// equipe; o modelo pergunta e não aciona. Pergunta de cobertura da Porto → texto
// pronto que passa para a equipe (casa PROMESSA_DE_HUMANO_RE de propósito).
export function perguntaConvenioPortoSeguro(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  return /\bporto\b/.test(t) && /\b(seguro|saude|plano|convenio|conv)\b/.test(t);
}
export const TEXTO_PORTO_SEGURO_EQUIPE =
  "Na Porto Seguro a cobertura depende do plano, e quem confirma o seu é a nossa equipe. Vou passar para elas, que te respondem por aqui — se puder, mande uma foto da carteirinha. 🙏";

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 13/10
// ─────────────────────────────────────────────────────────────────────────────
export const TEXTO_FISIO_CONVENIO =
  "A fisioterapia aqui não é pelo convênio: funciona por *reembolso* — você paga a sessão e pede o reembolso ao seu plano com a nota fiscal e o relatório que emitimos. " +
  "Sessão avulsa R$ 180 ou pacote de 10 sessões por R$ 1.500 (em até 3x), e a *avaliação é gratuita*. 😊 Vou te passar para nossa equipe agendar sua avaliação!";

// 19/10 (Thalita: "Vcs atendem o convênio Central Nacional Unimed, para
// fisioterapia?"): a resposta estava certa, mas o texto terminava em "Vou te passar
// para nossa equipe agendar sua avaliação!" e a conversa ia para a fila sem ela ter
// pedido para agendar — e ficou lá. Quem só pergunta do convênio recebe a resposta e
// a pergunta; o "sim/quero" depois é que passa para a equipe.
export const TEXTO_FISIO_CONVENIO_PERGUNTA =
  "A fisioterapia aqui não é pelo convênio: funciona por *reembolso* — você paga a sessão e pede o reembolso ao seu plano com a nota fiscal e o relatório que emitimos. " +
  "Sessão avulsa R$ 180 ou pacote de 10 sessões por R$ 1.500 (em até 3x), e a *avaliação é gratuita*. 😊 Quer agendar a avaliação?";

export const TEXTO_FISIO_AVALIACAO_ACEITA =
  "Combinado! Vou passar para a nossa equipe agendar sua avaliação gratuita — elas te respondem por aqui. 🙏";

/** "Sim", "quero", "pode", "quero agendar" — curto, sem negação nem outra pergunta. */
export function aceitaAvaliacaoDaFisio(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase()).trim();
  if (!t || t.length > 60 || /\?/.test(t)) return false;
  if (/\b(nao|n|agora\s+nao|depois)\b/.test(t)) return false;
  return /^(sim|s|quero|pode|pode\s+ser|gostaria|claro|ok|vamos|bora|isso|por\s+favor)\b|\b(quero|gostaria\s+de|pode)\s+(agendar|marcar)\b/.test(t);
}

// "ME AVISA SE TIVER DESISTÊNCIA" É LISTA DE ESPERA (13/10, Lázara: "Se tiver alguma
// desistência a partir das 14. Me avisa" virou reagendar → "é essa?" → lista de 27/10
// → "confirmar" → loop → atendente). Quem pede aviso de vaga quer a lista, não remarcar.
export function pedeAvisoDeDesistencia(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 300) return false;
  if (/\b(sair|tirar|remover|retirar|cancelar)\b[^.?!\n]{0,30}\blista\b/.test(t)) return false;
  // pedido de AVISO ("se tiver… me avisa", "caso surja…"), não pergunta de agenda agora
  // ("tem alguma desistência amanhã?" quer resposta já — segue o fluxo normal)
  // 19/10 (Andrea): "Se você tiver alguma desistência me coloca" — o "você" no meio
  const condicional = /\b(se|caso)\s+(por\s+acaso\s+)?(?:(?:voce|voces|vc|vcs)\s+)?(tiver|houver|haja|tenha|surgir|surja|abrir|abra|liberar|libere|vagar|aparecer|alguem\s+desistir)\b[\s\S]{0,50}\b(desist\w*|vaga|horario|encaixe|antes|cedo|hoje|amanha)\b/.test(t) ||
    /\b(se|caso)\s+(alguem\s+)?(desistir|cancelar|desmarcar)\b/.test(t) ||
    /\b(se|caso)\s+(liberar|surgir|abrir)\s+(um\s+|uma\s+|algum\s+|alguma\s+)?(horario|vaga)\b/.test(t);
  const pedeAviso = /\b(me\s+)?(avis\w*|chame|chama|comuni\w*|liga|ligue)\b|\bme\s+(coloca|coloque|poe|ponha|inclui|inclua|encaixa|encaixe)\b|\beu\s+quero\b|\b(consigo|eu)\s+(ir|vou)\b|\bestou\s+(a\s+disposicao|por\s+aqui)\b/.test(t);
  return (condicional && (pedeAviso || /\bdesist/.test(t))) || /\bme\s+avis\w*\b[\s\S]{0,40}\b(vaga|vagar|desist\w*|abrir|surgir|liberar|antes|encaixe)\b/.test(t);
}

// "Sexta-feira de manhã, demais dias à tarde" (13/10, Adriana) era gravado e dito como
// "qualquer horário". A fila só guarda manhã/tarde/qualquer — a preferência mista fica
// "qualquer" (para não perder vaga), mas a resposta repete o que a pessoa disse.
export function periodoDeEsperaMisto(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  return /\bmanha\b|\bcedo\b/.test(t) && /\btarde\b/.test(t) && !/\b(qualquer|tanto\s+faz|os\s+dois|ambos|indiferente)\b/.test(t);
}
export function textoPeriodoDeEsperaMisto(texto: string): string {
  const pref = String(texto || "").trim().replace(/\s+/g, " ").slice(0, 80);
  return `Anotado! ✅ Sua preferência: "${pref}". Vou te avisar das vagas que abrirem — se o horário oferecido não servir, é só responder *não* que a vaga passa adiante e você continua na lista. 😊`;
}

// PORTO SEGURO P220 / P320 / P470: A EQUIPE NÃO ATENDE (13/10: P320Q três vezes no
// mesmo dia; 23/09 P320; 05/10 P220; 02/09 P470 Q — todas "não atendemos"). O P420
// teve resposta contraditória (09/09) e fica com a equipe. Resposta direta, com a
// alternativa que a Vânia ofereceu: particular com reembolso.
export function portoPlanoNaoAtendido(texto: unknown): string | null {
  const t = String(texto ?? "");
  const m = /\bp\s*-?\s*(220|320|470)\s*-?\s*(q\b|e\b)?/i.exec(t);
  return m ? `P${m[1]}${m[2] ? m[2].toUpperCase() : ""}` : null;
}
export function textoPortoNaoAtendido(plano: string): string {
  return `Esse plano da Porto Seguro (${plano}) a clínica não atende pelo convênio. 🙏 Mas você pode consultar como particular (R$ 500) e pedir o reembolso ao seu plano — a gente fornece a nota fiscal. Quer que eu veja um horário?`;
}

// TROCAR DE MÉDICO NO REMARCAR (13/10, Antonio: marcou com o Dr. Arnaldo pelo site e
// queria um de joelho; a Julia só procurou na agenda do Arnaldo, três voltas). Trocar
// de médico não é remarcar a mesma consulta — a equipe ajusta.
export function querTrocarDeMedico(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  return /\b(trocar|mudar|alterar)\s+(o\s+|de\s+)?(medico|doutor|doutora|dr|dra|profissional|especialista)\b|\boutr[oa]\s+(medic[oa]|doutor[a]?|profissional|especialista)\b|\b(um|uma)\s+(medic[oa]|doutor[a]?|profissional|especialista)\s+(que|de|para)\s+(avali\w+|cuid\w+|trat\w+|joelho|ombro|coluna|quadril|mao|pe)\b/.test(t);
}
export const TEXTO_TROCA_DE_MEDICO =
  "Para trocar de médico, quem ajusta a consulta é a nossa equipe — vou passar para elas, que te respondem por aqui. 🙏";

// ATRASO COM A FICHA NA MÃO DE UMA ATENDENTE CALADA (13/10, João Henrique: "estou perto
// / Será que consigo às 16h25" ficou 50 min sem resposta, consulta às 16h). É coisa de
// minutos: a Julia responde e passa para a recepção (casa PROMESSA_DE_HUMANO_RE).
export const TEXTO_ATRASO_PARA_RECEPCAO =
  "Obrigada por avisar! 🙏 Vou passar agora para a recepção confirmar se dá para te atender nesse horário — elas te respondem por aqui.";

export const TEXTO_PERGUNTA_CONVENIO_CADASTRO =
  "Quase lá! 😊 Você tem convênio? Se tiver, me diga o nome do convênio e o plano (como está na carteirinha). Se não, é só responder *particular*.";

// Atraso para a guarda de humano (mais estrito que falaDeAtraso): "se não houver atraso,
// pode ser às 15h" é negociação de horário; "vou chegar no horário" não é atraso.
export function atrasoACaminho(texto: unknown): boolean {
  const t = String(texto ?? "");
  // + "estou perto", "quase chegando", "imprevisto… chego" (João Henrique, 13/10)
  const aCaminho = falaDeAtraso(t) || (t.length <= 400 && /\b(estou|to|tô|t[oô])\s+(perto|chegando|quase\s+(chegando|a[ií]))\b|\bimprevisto\b[\s\S]{0,60}\b(perto|chego|chegar)\b|\bhor[áa]rio\s+que\s+(est[áa]\s+dando\s+que\s+)?chego\b/i.test(t));
  if (!aCaminho) return false;
  if (/\bse\s+n[ãa]o\s+houver\s+atraso|\bno\s+hor[áa]rio\b|\b(remarc|desmarc|cancel|reagend|marcar|agendar|pode\s+ser)/i.test(t)) return false;
  if (_VOLTA_DA_CONSULTA_RE.test(t)) return false;
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 14/10 (validado pelo dono em 15/10)
// ─────────────────────────────────────────────────────────────────────────────
// BRADESCO EFETIVO: só o especialista em ombro e cotovelo atende pelo plano (Glaucia
// 14/10 duas vezes, Laiz 08/09: "Efetivo IV apenas o especialista em ombro"). Para as
// outras regiões, particular com reembolso.
export function perguntaBradescoEfetivo(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (/\b(amil|unimed|porto|notre\s*dame|notredame|hapvida|sul\s*america|care\s*plus|omint|prevent)\b/.test(t)) return false;
  return /\befetivo\b/.test(t) && (/\bbradesco\b/.test(t) || /\b(plano|convenio|atende|aceita)\w*/.test(t));
}
export const TEXTO_BRADESCO_EFETIVO =
  "No Bradesco Efetivo, pelo convênio quem atende é o Dr. Luiz Gustavo Estephanelli, especialista em ombro e cotovelo. 😊 " +
  "Para as outras regiões, dá para consultar como particular (R$ 500) e pedir o reembolso ao seu plano — a gente fornece a nota fiscal. Quer que eu veja um horário?";

// CONVÊNIO ATENDIDO EM TODOS OS PLANOS, PERGUNTADO NO MEIO DA AGENDA (14/10, Jack:
// "Se atende o plano care plus" recebeu o preço e a lista, sem resposta do convênio).
// Só os que a tabela do script diz "todos" — o resto (Bradesco, Porto, Hapvida) tem regra própria.
const _CONVENIOS_TODOS: Array<{ nome: string; re: RegExp }> = [
  { nome: "SulAmérica", re: /\bsul\s*am[eé]rica\b/i },
  { nome: "Care Plus", re: /\bcare\s*plus\b/i },
  { nome: "Gama Saúde", re: /\bgama(\s+sa[uú]de)?\b/i },
  { nome: "Mediservice", re: /\bmedi\s*service\b/i },
  { nome: "Omint", re: /\bomint\b/i },
];
const _OUTROS_CONVENIOS_RE = /\b(amil|unimed|bradesco|porto|notre\s*dame|notredame|hapvida|prevent|golden|intermedica|interm[eé]dica|cassi|cabesp|geap|allianz|seguros\s+unimed)\b/i;
export function convenioAtendidoPerguntado(texto: unknown): string | null {
  const t = String(texto ?? "");
  // PERGUNTA de cobertura ("atende/aceita…?"), não cadastro ("Convênio: Care Plus")
  if (!/\b(atende[mr]?|aceita[mr]?)\b/i.test(t)) return null;
  // outro convênio na mesma mensagem ("mudou de SulAmérica para Amil, atendem?") = a pergunta é sobre ele
  if (_OUTROS_CONVENIOS_RE.test(t)) return null;
  const achados = _CONVENIOS_TODOS.filter((c) => c.re.test(t));
  return achados.length === 1 ? achados[0].nome : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 15/10 (16/10)
// ─────────────────────────────────────────────────────────────────────────────
// palavras que aparecem depois de "Dr." e não são nome ("o Dr. não conseguirá
// comparecer", "o doutor escolhido trata pé", "Dr Gustavo hoje") — replay de 60 dias
const _NAO_E_NOME_DE_MEDICO = new Set([
  "vilela", "santos", "silva", "para", "hoje", "amanha", "escolhido", "escolhida", "conseguira", "conseguiu", "consegue",
  "pediu", "falou", "disse", "mandou", "esta", "estava", "tambem", "mesmo", "mesma", "responsavel", "medico", "medica",
  "atende", "atendeu", "trata", "cuida", "quer", "queria", "seria", "pode", "podia", "vai", "vem", "nao", "dele", "dela",
]);
function _tokensDeMedico(nome: string): string[] {
  return stripAccents(String(nome || "").toLowerCase()).replace(/\b(dr|dra|doutor|doutora)\b\.?/g, " ")
    .split(/[^a-z]+/).filter((w) => w.length >= 4 && !_NAO_E_NOME_DE_MEDICO.has(w))
    // "Luís" e "Luiz" são o mesmo nome (17/11, Sol: "tenho horário com o Dr. Luís, não vou
    // conseguir chegar" → "para trocar de médico, quem ajusta é a equipe")
    .map((w) => w.replace(/z/g, "s"));
}
/** Mesmo médico? Basta um nome próprio (5 primeiras letras) em comum — "Cristina" ≈ "Cristian", "Stephanelli" ≈ "Estephanelli". */
export function medicoParecido(a: string, b: string): boolean {
  const ta = _tokensDeMedico(a);
  const tb = _tokensDeMedico(b);
  if (!ta.length || !tb.length) return true; // sem nome para comparar: não acusa troca
  const pref = (w: string) => w.slice(0, 5);
  return ta.some((x) => tb.some((y) => pref(x) === pref(y) || y.includes(x) || x.includes(y)));
}
// "Na verdade é com o Dr. Arnaldo" (15/10, Mariana: a Julia marcou com o Dr. Cristian
// e ela queria o Dr. Arnaldo; o remarcar seguiu na agenda do Cristian e o modelo
// disse que o Arnaldo "não tinha horário" sem olhar a agenda dele). O médico citado
// na mensagem, quando não é o da consulta encontrada, é troca de médico.
export function medicoCitadoNoTexto(texto: unknown): string {
  const m = /\b(?:dr|dra|doutor|doutora)\.?\s+([\p{L}]{3,}(?:\s+[\p{L}]{3,})?)/iu.exec(String(texto ?? ""));
  return m ? m[1].trim() : "";
}
/** Todos os médicos citados com "Dr./Dra." na mensagem, na ordem em que aparecem. */
export function medicosCitadosNoTexto(texto: unknown): string[] {
  const re = /\b(?:dr|dra|doutor|doutora)\.?\s+([\p{L}]{3,}(?:\s+[\p{L}]{3,})?)/giu;
  return [...String(texto ?? "").matchAll(re)].map((m) => m[1].trim());
}
// Só é troca quando NENHUM dos médicos citados é o da consulta (17/11). Com um só olhar para o
// primeiro, "o dr Hugo fez o relatório? E pode remarcar minha consulta com o dr Lucas" (Santa,
// 11/11) virava troca de médico — a consulta era com o Dr. Lucas. Em 60 dias, 2 das 6 vezes
// que a Julia disse "para trocar de médico, quem ajusta é a equipe" eram o mesmo médico.
export function medicoCitadoDiferente(texto: unknown, medicoDaConsulta: string): string {
  if (!medicoDaConsulta) return "";
  const citados = medicosCitadosNoTexto(texto).filter((c) => _tokensDeMedico(c).length > 0);
  if (!citados.length) return "";
  return citados.some((c) => medicoParecido(c, medicoDaConsulta)) ? "" : citados[0];
}

// "NÃO CONSEGUI" LOGO DEPOIS DE UM SUCESSO DE VERDADE (15/10, Flavia e Mariana): duas
// mensagens processadas em paralelo — uma marcou (ou confirmou), a outra falhou por já
// estar feito — e a paciente leu "confirmado" e, no mesmo minuto, "não consegui".
export const RESPOSTA_DE_FALHA_RE =
  /\bn[ãa]o\s+consegui\s+(confirmar|marcar|registrar|concluir|finalizar|agendar|fazer)\b|\binstabilidade\b/i;
export function textoConsultaJaFeita(dataISO: string, hhmm: string, confirmacao: boolean): string {
  const d = String(dataISO || "").slice(0, 10).split("-");
  const quando = d.length === 3 ? ` para ${d[2]}/${d[1]}${/^\d{2}:\d{2}/.test(String(hhmm || "")) ? ` às ${String(hhmm).slice(0, 5)}` : ""}` : "";
  return confirmacao
    ? `Tudo certo: sua consulta${quando} já está confirmada. ✅`
    : `Tudo certo: sua consulta${quando} já está marcada. ✅`;
}

// HORÁRIO QUE A JULIA OFERECEU E SUMIU (15/10, André Dias: escolheu 26/10 9h40 uma hora
// depois da lista e ouviu "não tem horário" e, depois, "me confundi"). Foi preenchido
// nesse meio tempo — o texto diz isso e mostra o que há.
export function textoHorarioPreenchido(dataLabel: string, hhmm: string, medico: string, linhas: string): string {
  return `O horário de ${dataLabel}${hhmm ? ` às ${hhmm}` : ""} que te passei foi preenchido nesse meio tempo 😕 — as vagas mudam rápido. ` +
    `Estas são as próximas datas que ${medico || "o médico"} tem:\n${linhas}\n\nAlguma delas te atende?`;
}

// PROPOSTA COMERCIAL NÃO É PACIENTE (15/10, Groohub foi para a fila de pacientes).
// Exige dois sinais de venda, para não pegar paciente que menciona "parceria" de plano.
const _VENDA_RE = [
  /\bparceir[ao]\s+oficial\b/i, /\bnossa\s+(empresa|solu[çc][ãa]o|plataforma)\b/i, /\b(aumentar|aumento\s+de)\s+(o\s+)?faturamento\b/i,
  /\bcapta[çc][ãa]o\s+de\s+pacientes\b/i, /\bn[ãa]o\s+sou\s+paciente\b/i, /\b(parte|setor|[áa]rea)\s+comercial\b/i,
  /\bproposta\s+(comercial|de\s+parceria)\b/i, /\b(representante|consultor[ae]?)\s+(comercial|de\s+vendas)\b/i,
  /\bmarketing\s+(m[ée]dico|para\s+cl[íi]nicas)\b/i, /\b(gostar[íi]amos|queremos)\s+de\s+(apresentar|oferecer)\b/i,
  // 20/10 (Potavell, Groohub): venda de produto e de serviço para a secretária
  /\baqui\s+[ée]\s+(a|o)\s+consultor[ae]?\b/i, /\bparcelas\s+fixas\b/i, /\bsem\s+entrada\b/i, /\bpurificador/i,
  /\b\d+\s+anos\s+(cuidando|no\s+mercado|de\s+experi[êe]ncia)\b/i, /\b(rotina|carga)\s+operacional\b/i,
  /\b(da|de\s+sua|da\s+sua)\s+secret[áa]ria\b/i, /\bpotencial\s+real\b/i, /\bcomo\s+voc[êe]s\s+trazem\s+paciente/i,
  // 24/11 (Doctoralia virou "pedido de encaixe"; MediCo virou fisioterapia com "valor e pix"):
  // convite de plataforma e de diretório de saúde
  /\bperfil\s+gratuito\b/i, /\bmilh[õo]es\s+de\s+pacientes\b/i, /\besteja\s+vis[íi]vel\b/i, /\bportal\s+de\s+sa[úu]de\b/i,
  /\bpacientes\s+(buscam|procuram)\s+(seus|os\s+seus|por\s+seus)\s+servi[çc]os\b/i, /(?:^|\s)[ée]\s+uma\s+plataforma\b/i,
  /\bcadastro\s+[ée]\s+gratuito\b/i, /\bsem\s+mensalidade\b/i, /\bol[áa],?\s+equipe\s+d[ao]\b/i, /\bvimos\s+que\s+(a|o|voc[êe]s|sua)\b/i,
  // 03/12 (relatório de 02/12: gestor de Google Ads e consultora de processos foram para a fila)
  /\bgestor[ae]?\s+de\s+google\s+ads\b/i, /\ban[áa]lise\s+gratuita\b/i,
  /\bconsultor[ae]?\s+de\s+processos\b/i, /\bmeu\s+portf[óo]lio\b/i,
  // 04/12 (relatório de 03/12: convite do "ECO DAY DA VIRADA" para gestores foi para a fila)
  /\bempres[áa]rios,?\s+(gestores,?\s+)?e\s+profissionais\b/i, /\bvis[ãa]o\s+(mais\s+)?estrat[ée]gica\b/i,
  // 07/12 (relatório de 04–06/12: convite do congresso do Cremesp ouviu "gostaria de marcar uma consulta?")
  /\btrajet[óo]ria\s+profissional\b/i, /\bparticipa[çc][ãa]o\s+[ée]\s+(totalmente\s+)?gratuita\b/i,
  // 08/12 (relatório de 07/12: "gerente de contas do Google" e amostras da Pequi Power foram para a fila)
  /\bgerente\s+de\s+contas\b/i, /\ban[úu]ncios\s+do\s+google\b/i,
  /\bcl[íi]nicas\s+selecionadas\b/i, /\blevar\s+(algumas\s+)?amostras\b/i,
  // 14/12 (relatório de 11–13/12: vendedor da Coreolis foi para a fila; propaganda de remédio
  // "Olá, Dr.(a)!… digite SAIR" e os convites do Cremesp ouviram "gostaria de agendar uma consulta?")
  /\bequipe\s+comercial\b/i, /\bapresentar\s+nosso\s+cat[áa]logo\b/i,
  /\bdr\.?\s*\(a\)/i, /\bcaso\s+n[ãa]o\s+deseje\s+mais\s+receber\s+mensagens\b/i,
  /\bcongresso\b[\s\S]{0,40}\bcremesp\b|\bcremesp\b[\s\S]{0,60}\bcongresso\b/i,
  /\bvagas\s+(s[ãa]o\s+limitadas|est[ãa]o\s+(se\s+esgotando|acabando))/i,
  // 15/12 (relatório de 14/12: tirzepatida da Exacta virou "dúvida clínica" na fila; evento de
  // fisioterapia "no seu espaço" da Dicas de Carvalho virou fisioterapia)
  /\batendemos\s+consult[óo]rios\b/i, /\bvi\s+que\s+(?:a|o)\s+(?:dra?|doutora?)\.?\s+trabalha\b/i,
  /\bno\s+seu\s+espa[çc]o\b/i, /\bpara\s+os\s+seus\s+clientes\b/i,
];
export function propostaComercial(texto: unknown): boolean {
  const t = String(texto ?? "");
  return _VENDA_RE.filter((r) => r.test(t)).length >= 2;
}
/** Disparo em massa para médicos: "Olá, Dr.(a)!" + linha de descadastro. Paciente não escreve assim. */
export function propagandaEmMassa(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  const tratamento = /\bdra?\.?\s*\(\s*[ao]\s*\)/.test(t);
  const descadastro = /caso\s+nao\s+deseje\s+mais\s+receber|\b(digite|responda)\s+["'\u201c\u201d]?sair\b/.test(t);
  return tratamento && descadastro;
}
// 14/12/2026 (decisão do dono): propaganda é "agradecer e encerrar". O texto antigo prometia
// registrar para a administração e retornar; ninguém faz isso. O começo (até "pacientes") é a
// chave que o index.ts procura no banco para reconhecer conversa de vendedor: não mudar.
export const TEXTO_PROPOSTA_COMERCIAL =
  "Obrigada pelo contato! 😊 Este WhatsApp é o atendimento de pacientes da clínica, então não damos andamento a esse tipo de mensagem por aqui. Agradecemos a compreensão! 🙏";

// "NÃO É POSSÍVEL CONFIRMAR UM ATENDIMENTO CONFIRMADO" (24/11, Santa 23/11): ela disse "vou
// manter o de hoje", o Amigo respondeu 400 com essa frase — a consulta JÁ estava confirmada —
// e a Julia disse "não consegui registrar a confirmação" e passou para a equipe. É confirmada.
export function amigoDizQueJaEstavaConfirmado(resposta: { status?: unknown; data?: unknown } | null | undefined): boolean {
  if (!resposta || Number(resposta.status) !== 400) return false;
  let corpo = "";
  try { corpo = typeof resposta.data === "string" ? resposta.data : JSON.stringify(resposta.data ?? ""); } catch { corpo = ""; }
  return /confirmar\s+um\s+atendimento\s+(j[áa]\s+)?confirmado/i.test(corpo);
}

// O LINK DO SITE NÃO RESPONDE ISTO (24/11). Em 60 dias, 7 de 7 pessoas que vieram do botão da
// PÁGINA DE AGENDAMENTO do site ("Vim pelo site da CBT (agendamento)…") receberam de volta o
// link da mesma página; e quem pergunta por horário ou período ("ainda teria algum desses
// horários pela manhã?", Maria do Rosário 23/11) também recebia só o link. Nesses dois casos
// a Julia segue a conversa (pergunta o médico ou a região) em vez de mandar o link.
export function linkDoSiteNaoResponde(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  if (/\bvim\s+pelo\s+site\b[^\n]{0,20}\(\s*agendamento\s*\)/.test(t)) return true;
  return t.includes("?") && /\b(horarios?|vagas?)\b/.test(t) && /\b(manha|tarde|cedo|hoje|amanha|semana|segunda|terca|quarta|quinta|sexta|desses|destes)\b/.test(t);
}

// "VOCÊS TÊM ATENDIMENTO DE URGÊNCIA HOJE?" (15/10, Rosana): a palavra "urgência"
// disparou a Regra 4 com pronto-socorro; a resposta que a Laiz deu 1h26 depois foi
// "não trabalhamos com pronto atendimento, só hora marcada". Pergunta sobre o serviço.
export function perguntaSobreProntoAtendimento(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 250) return false;
  const servico = /\b(tem|tem\s+algum|existe|voces\s+tem|vcs\s+tem|fazem|atendem|atende|teria|ha)\b[\s\S]{0,30}\b(atendimento\s+(de|na|em)\s+(urgencia|emergencia)|pronto[\s-]*(atendimento|socorro)|plantao|urgencia|emergencia)\b/.test(t);
  return servico && (/\?/.test(t) || /\b(gostaria\s+de\s+saber|queria\s+saber|saber\s+se)\b/.test(t));
}
export const TEXTO_SEM_PRONTO_ATENDIMENTO =
  "A clínica não tem pronto atendimento: atendemos só com hora marcada. 🙏 Se for uma emergência, procure um pronto-socorro. " +
  "Se quiser, me conta a região (joelho, coluna, ombro…) que eu procuro o primeiro horário disponível para você.";

// ─────────────────────────────────────────────────────────────────────────────
// DOR É URGÊNCIA ANTES DA PALAVRA-CHAVE (14/12/2026, etapa 2 da avaliação do mês)
//
// Medido em 60 dias (194 mensagens com urgência clínica): o bloco da urgência só rodava quando
// nenhuma palavra-chave tinha decidido antes, e "cirurgia", "infiltra", "fisio" e o pedido de
// atendente passavam na frente. 08/12 17h38: "Fiz cirurgia com ele a 4 semanas e estou com muita
// dor" virou "prefere que eu deixe registrado?"; 09/11: dor e inchaço 12 dias depois da
// infiltração seguiu como assunto de infiltração. A guarda de ficha com gente calou outras 100;
// a parte dela está no resgate (decidirResgate, _shared/atendimento.ts), que usa este leitor.
//
// `dorDoPaciente` é o crivo comum, de propósito mais estreito que o leitor de urgência:
//  · tiradas as palavras do serviço (urgência, emergência, pronto-socorro, plantão), a mensagem
//    ainda é urgência clínica para o leitor de sempre, com as exceções dele: "fisioterapia com
//    urgência" e "fazem cirurgia de emergência?" são agenda e pergunta, e quem só conta que já
//    passou no pronto-socorro não é urgência de novo — seguem pela palavra-chave;
//  · o paciente NOMEIA dor ou sinal agudo (inchaço, febre, secreção, sangramento, travou, não
//    consegue andar). "Machuquei o outro ombro, talvez precise de infiltração nele também
//    hahaha" (19/11) e "meu joelho está inflamado, essa infiltração ajuda?" (26/11) disparam o
//    leitor de urgência, mas são assunto de infiltração — ficam com a palavra-chave;
//  · propaganda que cita dor não conta (Torxis, 27/10 e 25/11).
const _PALAVRAS_DO_SERVICO_DE_URGENCIA_RE =
  /urg[eê]n(?:cia|te)s?|emerg[eê]ncias?|pronto[\s-]*(?:atendimento|socorro)|plant[aã]o/gi;
const _PARTE_DO_CORPO_RE = /\b(?:joelho|coluna|costas|lombar|pescoco|ombro|perna|braco|quadril|dedo|mao|pe|tornozelo|cotovelo|punho)\b/;
const _SINAL_DE_DOR_RE =
  /\b(?:dor|dores|doendo|doi|doer|dolorid[oa]s?|inchad[oa]s?|inchaco|inchou|febre|febril|secrecao|infeccao|infeccionad[oa]|sangrando|sangramento)\b|\b(?:com|saindo|tem) pus\b|\bpus (?:nao|saindo)\b|\bnao (?:consigo|posso) (?:andar|caminhar|pisar|levantar|mexer|dobrar)\b/;
// A dor passou ou não há dor (E2a, revisão adversarial de 14/12): "a dor forte passou, obrigada!",
// "não tenho mais tanta dor". A melhora NEGADA ("não melhorou", "não passou") continua sendo dor.
// "melhorou"/"aliviou" valem soltos; "passou"/"sumiu" só quando o sujeito é a dor ("a dor forte
// passou", "já passou a dor") — "passou mal", "passou uma semana", "passou o efeito da infiltração",
// "meu filho sumiu com o pedido" não dizem que a dor passou (ajuste de 14/12, depois do 1º corte).
const _MARCAS_DE_DOR_QUE_PASSOU = [
  /\b(?:melhorou|melhorei|melhorando|aliviou)\b/g,
  /\b(?:dor|dores|incomodo)\b[^.!?;]{0,40}?\b(?:passou|sumiu)\b(?!\s+(?:o|a|os|as|um|uma|uns|umas|mal|no|na|nos|nas|pelo|pela|por|em|com|de|do|da|\d))/g,
  /\b(?:passou|sumiu)\s+(?:a|as|minha|essa|aquela)\s+dor(?:es)?\b/g,
  /(?<!\bnao\b[^.!?]{0,25})\bsem dor\b/g,
  /\bnao tenho (?:mais )?(?:tanta |muita |nenhuma )?dor\b/g,
  /\bnao estou (?:mais )?com dor\b/g,
  /\bnao sinto (?:mais )?dor\b/g,
  /\bnao (?:esta|ta) (?:mais )?doendo\b/g,
];
const _MELHORA_NEGADA_RE = /\bnao (?:\w+ )?(?:\w+ )?(?:melhorou|melhorei|passou|aliviou|sumiu)\b/g;
// depois da melhora, a dor continua: "melhorou um pouco mas ainda dói", "passou uns dias mas voltou"
const _DOR_PERSISTE_RE = /\b(?:ainda|continua|continuo|continuam|voltou|voltaram|de novo|novamente|piorou|piorando)\b/;

function _dorPassou(norm: string): boolean {
  // tira as melhoras negadas e vê se sobra alguma marca de que a dor passou — sem "ainda dói" depois
  const t = norm.replace(_MELHORA_NEGADA_RE, " ");
  for (const re of _MARCAS_DE_DOR_QUE_PASSOU) {
    for (const m of t.matchAll(re)) {
      if (!_DOR_PERSISTE_RE.test(t.slice((m.index ?? 0) + m[0].length))) return true;
    }
  }
  return false;
}

export function dorDoPaciente(mensagem: unknown): boolean {
  const t = String(mensagem ?? "");
  if (!t.trim()) return false;
  if (propostaComercial(t)) return false;
  const semServico = t.replace(_PALAVRAS_DO_SERVICO_DE_URGENCIA_RE, " ");
  if (classificarUrgencia(semServico) !== "clinica") return false;
  const norm = stripAccents(semServico.toLowerCase());
  if (_dorPassou(norm)) return false;
  if (_SINAL_DE_DOR_RE.test(norm)) return true;
  // "travou" só é sinal de dor se o texto cita uma parte do corpo ("o site travou" não é)
  return /\b(?:travou|travad[oa])\b/.test(norm) && _PARTE_DO_CORPO_RE.test(norm);
}

// As palavras-chave que perdem para a dor. A lista de espera fica de fora de propósito: quem
// pede a lista dizendo que está com dor quer a lista ("Não posso / Sair" já foi lido como
// urgência, 12/11).
const _INTENTS_QUE_PERDEM_PARA_A_DOR = new Set(["falar_com_atendente", "solicitar_infiltracao", "solicitar_fisioterapia"]);

/** A palavra-chave decidiu `intentDaPalavra`, mas a mensagem é dor: a urgência passa na frente? */
export function urgenciaVenceAPalavraChave(mensagem: unknown, intentDaPalavra: unknown): boolean {
  if (!_INTENTS_QUE_PERDEM_PARA_A_DOR.has(String(intentDaPalavra ?? ""))) return false;
  // a mensagem INTEIRA também tem de ser urgência: o bloco da urgência decide sobre o texto todo
  // (E3); sem isso a palavra-chave cairia e nada a substituiria.
  return dorDoPaciente(mensagem) && classificarUrgencia(String(mensagem ?? "")) === "clinica";
}

// "EU FIZ A RESSONÂNCIA" NÃO É PEDIDO DE CONSULTA (15/10, Tania: era para autorizar a
// infiltração e recebeu horários de dois médicos). Aviso de exame feito, sem verbo de
// marcar, recebe uma pergunta — não uma lista.
export function avisaExameFeito(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return false;
  if (/\b(marcar|agendar|consulta|horario|retorno|vaga|encaixe|disponivel|disponibilidade|quando)\b/.test(t)) return false;
  // exame que AINDA vai fazer ("tenho que fazer dia 19 ressonância") não é exame feito
  if (/\b(tenho\s+que|vou|preciso|irei)\s+(fazer|realizar)\b/.test(t)) return false;
  return /\b(fiz|ja\s+fiz|realizei|saiu|sairam|ficou\s+pronto|ficaram\s+prontos|estou\s+com|tenho)\b[\s\S]{0,25}\b(a\s+|o\s+|os\s+|as\s+|meu\s+|minha\s+)?(ressonancia|exame|exames|raio[\s-]*x|ultrassom|tomografia|resultado|laudo)/.test(t);
}
export const TEXTO_EXAME_FEITO =
  "Que bom! 😊 Você quer marcar uma consulta para o médico ver o resultado, ou é para enviar o exame para a nossa equipe (por exemplo, para a autorização de uma infiltração)? Se for só enviar, pode mandar por aqui.";

// FISIOTERAPIA: PIX / PAGAMENTO DE SESSÃO FEITA (15/10, Suely: "fiz uma sessão…
// poderia enviar pix e valor?" recebeu a tabela de preço).
export const TEXTO_FISIO_PAGAMENTO =
  "Já passei para a nossa equipe, que cuida da fisioterapia, te mandar o valor e o pix por aqui. 🙏";
// 04/12 (relatório de 03/12, Renata: "parcelei em três vezes… não estou achando… os boletos"
// ouviu "vamos te mandar o valor e o pix"). Quem fala de boleto ou parcela recebe o boleto.
export const TEXTO_FISIO_BOLETO =
  "Já passei para a nossa equipe, que cuida da fisioterapia, te mandar o boleto por aqui. 🙏";
export function textoFisioPagamento(texto: unknown): string {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  // "recebi um boleto" (Priscila 14/10, Luisa 27/10) conta o que chegou, não pede boleto
  return /\b(boletos?|parcelas?)\b/.test(t) && !/\brecebi\s+(um|o)\s+boleto\b/.test(t)
    ? TEXTO_FISIO_BOLETO
    : TEXTO_FISIO_PAGAMENTO;
}

// CONVÊNIO NO CADASTRO, COM O HORÁRIO ESCOLHIDO (15/10, Márcio Cal: a pergunta saiu
// sem lembrar o horário, ele parou e o horário ficou solto até a equipe marcar).
export function textoPerguntaConvenioCadastro(dataISO?: string, hhmm?: string, medico?: string): string {
  const d = String(dataISO || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return TEXTO_PERGUNTA_CONVENIO_CADASTRO;
  const quando = `${formatDateLabel(d)}${/^\d{2}:\d{2}/.test(String(hhmm || "")) ? ` às ${String(hhmm).slice(0, 5)}` : ""}${medico ? ` com ${medico}` : ""}`;
  return `Quase lá! 😊 Falta só o convênio para eu marcar ${quando}. Você tem convênio? Se tiver, me diga o nome do convênio e o plano (como está na carteirinha). Se não, é só responder *particular*.`;
}

/** CPF sem cadastro ao cancelar/confirmar (15/10, Matias): conferir — ou a consulta é de outra pessoa. */
export function textoCpfNaoEncontradoConsulta(cpf?: unknown): string {
  return `${textoCpfNaoEncontrado(cpf)} Se a consulta estiver no nome de outra pessoa (filho, cônjuge…), me passa o CPF dela.`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE 16–17/10 (recebido em 19/10)
// ─────────────────────────────────────────────────────────────────────────────

const _REGIOES_DO_CIRURGIAO: Array<[RegExp, string]> = [
  [/^coluna$/, "coluna"], [/^lombar$/, "lombar"], [/^cervical$/, "cervical"], [/^joelhos?$/, "joelho"],
  [/^ombros?$/, "ombro"], [/^quadril$|^quadris$/, "quadril"], [/^pes?$/, "pé"], [/^tornozelos?$/, "tornozelo"],
  [/^maos?$/, "mão"], [/^punhos?$/, "punho"], [/^cotovelos?$/, "cotovelo"],
];

/**
 * "Cirurgião de coluna" (16/10, Laura) virou falar_com_atendente e foi transferida —
 * a Glaucia respondeu com o Dr. Lucas. Em 60 dias "especialista/ortopedista de X"
 * sempre foi para o agendar; só "cirurgião de X" ia para a fila (2 casos, os 2
 * pedidos de consulta). Devolve a região, ou null. "Cirurgia de X" (o procedimento)
 * e pedido de atendente ficam como estão.
 */
export function cirurgiaoDaRegiao(texto: unknown): string | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 120) return null;
  if (/\b(atendente|humano|pessoa|falar\s+com|recepcao|vania|lidiane|glaucia|laiz|mardila)\b/.test(t)) return null;
  const m = /\bcirurgi(?:ao|oes|a)\s+(?:de|da|do|em|para|pra)\s+(\p{L}+)/u.exec(t);
  if (!m || !/cirurgi(ao|oes)/.test(m[0])) return null;
  for (const [re, nome] of _REGIOES_DO_CIRURGIAO) if (re.test(m[1])) return nome;
  return null;
}

/** "Dr. Guilherme atende em domicílio?", "Precisava de um médico que viesse aqui" (16/10, Angélica). */
export function perguntaAtendimentoDomiciliar(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 400) return false;
  if (/\b(parceir\w*|convidar|proposta|nossa\s+empresa)\b/.test(t)) return false;
  return /\b(atend\w*|consulta\w*|visita\w*)\s+(em\s+|a\s+)?domicili\w*|\bdomiciliar\b|\bhome\s*care\b|\b(medico|doutora?|dr\.?a?)\s+que\s+(viesse|venha|possa\s+vir)\b|\b(vir|venha|viesse)\s+(aqui\s+)?(em|na)\s+(casa|minha\s+casa)\b/.test(t);
}

export const TEXTO_SEM_ATENDIMENTO_DOMICILIAR =
  "Não temos atendimento domiciliar — as consultas são aqui na clínica (Rua Pascal, 697 - Campo Belo). Se quiser, eu vejo um horário para você. 😊";

/** "a próxima consulta daqui a um mês é considerada retorno ou outra consulta?" (16/10, Ligia). */
export function perguntaRegraDoRetorno(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 300) return false;
  return /\bconsiderad[ao]\s+(como\s+)?retorno\b|\be\s+retorno\s+ou\b|\bretorno\s+ou\s+(outra|nova)\b|\bconta\s+como\s+retorno\b|\bprazo\s+(do|de|para\s+o)\s+retorno\b|\bquantos\s+dias\s+(tenho\s+|e\s+|para\s+|pro\s+|o\s+)?(o\s+)?retorno\b|\bainda\s+(e|conta\s+como|vale\s+como|seria)\s+retorno\b|\bainda\s+tenho\s+(direito\s+a[o]?\s+)?retorno\b/.test(t);
}

export const TEXTO_REGRA_DO_RETORNO =
  "O retorno vale por até 30 dias depois da consulta: dentro desse prazo conta como retorno; depois disso, é uma nova consulta. 😊";

// "O RETORNO É COBRADO?" (17/11, Paulo: "o valor específico do retorno não está informado no
// sistema, fale com a recepção" — e ele foi ligar). A própria Julia já diz, no preço da
// consulta, "com direito a retorno em até 30 dias". Em 60 dias a pergunta veio 6 vezes; nas 3
// que a Julia respondeu, respondeu outra coisa. "Aguardando o retorno de vocês" (retorno =
// resposta) e "quero marcar o retorno" não entram: precisa da cobrança ou do valor na frase.
export function perguntaSeRetornoECobrado(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase()).replace(/\s+/g, " ").trim();
  if (!t || t.length > 200) return false;
  return /\bretorno\b[^.!?]{0,40}\b(cobrad[oa]s?|pag[oa]s?|gratuit[oa]|gratis|de graca)\b/.test(t) ||
    /\b(cobra[mr]?|cobranca|valor|preco|custo|quanto custa|quanto e|quanto fica)\b[^.!?]{0,12}\b(o|do|pelo|de|no) retorno\b/.test(t);
}
export const TEXTO_RETORNO_COBRADO =
  "A consulta particular dá direito a retorno em até 30 dias, sem nova cobrança. Depois desse prazo, é uma nova consulta. Pelo convênio, vale a regra do seu plano. 😊";

/** Pergunta de preço/plano da nutróloga (16/10, Enzo: a Julia transferiu e não respondeu o valor). */
export function perguntaPrecoNutrologa(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 500) return false;
  // "Ana Paula Franklin / … / Sul America Plano" é cadastro de paciente: só "nutróloga" ou "Dra. Ana Paula"
  return /\bnutr(o|i)log\w*|\bdra\.?\s+ana\s+paula\b/.test(t) && /\b(valor|preco|quanto|plano|convenio|particular)\b/.test(t);
}

export function precoDaNutrologa(notas: unknown): string | null {
  const m = String(notas ?? "").match(/Consulta\s+Particular\s+com\s+Nutr[óo]loga:?\**:?\s*(R\$\s*\d[\d.]*(?:,\d{2})?)/i);
  return m ? m[1].replace(/\s+/g, " ") : null;
}

export function textoPrecoNutrologa(preco: string): string {
  return `A Dra. Ana Paula (nutróloga) atende somente particular — a consulta é ${preco}.`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÕES DO RELATÓRIO DE SEGUNDA 19/10 (recebido em 20/10)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Nome completo mandado sozinho (Renata: "Renata Mayer Klecz"; Kris: "Arthur mendes dos
 * Santos"). 2 a 7 palavras de letras, sem número, sem pergunta, sem palavra de conversa.
 */
export function pareceNomeCompleto(texto: unknown): boolean {
  let t = String(texto ?? "").trim().replace(/\s+/g, " ");
  t = t.replace(/^(paciente|nome|o nome [ée]|meu nome [ée]|nome completo|aqui [ée]h?( a| o)?|sou( a| o)?|est[aá] no nome d[eao])[:\s]+/i, "");
  if (!t || t.length > 70 || /\d|\?|@/.test(t)) return false;
  const palavras = t.split(" ");
  if (palavras.length < 2 || palavras.length > 7) return false;
  if (!palavras.every((p) => /^[\p{L}'.-]+$/u.test(p))) return false;
  const n = stripAccents(t.toLowerCase());
  if (/\b(obrigad|ok|sim|nao|quero|tem|vc|voce|agenda|amanha|hoje|quinta|sexta|segunda|terca|quarta|consulta|horario|conseguiu|localizar|bom|boa|dia|tarde|noite|por favor|certo|isso)\b/.test(n)) return false;
  // FRASE NÃO É NOME (13/11, Lara: "essa é a carteirinha" virou "localizar o cadastro de
  // *essa é a carteirinha*"). Verbo "é", demonstrativo, possessivo e papel não aparecem
  // em nome de gente; "de/da/do/dos" e "e" entre nomes continuam valendo. "meu nome",
  // "convênio X" e "para minha filha Fulana" ficam: trazem o nome junto (replay de 60 dias).
  if (/(^|\s)(é|está|são)(\s|$)/i.test(t)) return false;
  if (/\b(essa|esse|esta|este|isto|aqui|segue|seguem|carteirinha|foto|imagem|documento|documentos|pedido|laudo|exame|exames|guia|atestado|receita)\b/.test(n)) return false;
  return palavras.filter((p) => p.replace(/[^\p{L}]/gu, "").length >= 2).length >= 2;
}

export function textoCadastroPeloNome(nome: string): string {
  const n = String(nome || "").trim().replace(/^(paciente|nome|o nome [ée]|meu nome [ée]|nome completo|aqui [ée]h?( a| o)?|sou( a| o)?|est[aá] no nome d[eao])[:\s]+/i, "");
  return `Obrigada! Vou passar para a nossa equipe localizar o cadastro de *${n}* e seguir com o seu pedido — elas te respondem por aqui. 🙏`;
}

export const TEXTO_CPF_NAO_ACHADO_DE_NOVO =
  "Não localizei o cadastro por esse CPF de novo. Vou passar para a nossa equipe procurar pelo nome — se puder, me mande o nome completo do paciente. Elas te respondem por aqui. 🙏";

/** Raio-X de tipo que a clínica pode não fazer (20/10, Julia Adati: panorâmico). A lista fixa é do dono. */
export function tipoDeRaioXEspecifico(texto: unknown): string | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  const m = /\b(panoramic\w*|escanometria|telerradiografia|teleradiografia|panoramica|corpo\s+inteiro|coluna\s+total|panoramico)\b/.exec(t);
  if (!m) return null;
  const k = m[1];
  if (/panoramic/.test(k)) return "panorâmico";
  if (/escanometria/.test(k)) return "escanometria";
  if (/tele/.test(k)) return "telerradiografia";
  return k;
}

export function textoRaioXTipoEquipe(tipo: string): string {
  return `Fazemos raio-X aqui na clínica, mas o tipo ${tipo} eu preciso confirmar com a equipe. Vou passar para elas, que te respondem por aqui. 🙏`;
}

const _SO_REEMBOLSO: Array<[RegExp, string]> = [
  [/\bamil\b/, "Amil"], [/\bunimed\b/, "Unimed"], [/\bprevent(\s+senior)?\b/, "Prevent Senior"],
];

/** Pergunta "aceita/atende X?" sobre convênio que a clínica só atende por reembolso (script: Unimed, Amil, Prevent Senior). */
export function convenioSoReembolsoPerguntado(texto: unknown): string | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return null;
  // verbo de cobertura: "aceita/atende/cobre"; "tenho que pedir o reembolso pela Unimed?" não é pergunta de cobertura
  if (!/\b(aceita|aceitam|atende|atendem|cobre|cobrem|trabalham?\s+com)\b/.test(t)) return null;
  const achados = _SO_REEMBOLSO.filter(([re]) => re.test(t));
  if (achados.length !== 1) return null;
  if (citaConvenioAlem(t, achados[0][0])) return null;
  return achados[0][1];
}
function citaConvenioAlem(t: string, re: RegExp): boolean {
  return /\b(bradesco|sul\s*america|sulamerica|porto|notre\s*dame|hapvida|care\s*plus|omint|gama|mediservice)\b/.test(t.replace(re, ""));
}

export function textoConvenioReembolsoPosMarcacao(convenio: string, preco: string | null, dataISO: string, hhmm: string): string {
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d;
  return (
    `A ${convenio} a clínica atende por *reembolso*: a consulta é particular${preco ? ` (${preco})` : ""} e emitimos a nota fiscal para você pedir o reembolso ao seu plano. ` +
    `Sua consulta de ${data}${hhmm ? ` às ${hhmm}` : ""} continua marcada — quer manter?`
  );
}

// CONVÊNIO QUE NÃO ESTÁ NA LISTA NÃO VIRA PARTICULAR SEM O PACIENTE DIZER (10/11).
// Andréia, 03/11: pediu consulta "através do plano de saúde MedSenior Black 5". A Julia
// respondeu "Não encontrei o convênio MedSenior Black 5 no sistema… escolha uma das opções…
// se preferir particular, responda particular". Ela escreveu "Não há" — não há o plano DELA
// na lista —, o classificador leu "particular" e a consulta foi marcada como particular;
// no dia seguinte a equipe cancelou. Depois dessa pergunta, só a palavra do paciente
// ("particular", "sem convênio", "reembolso") marca como particular; qualquer outra resposta
// recebe a explicação e a pergunta.
export function convenioNaoEncontradoNaPergunta(ultimaDaJulia: unknown): string | null {
  const m = String(ultimaDaJulia ?? "").match(
    /n[ãa]o\s+encontrei\s+o\s+conv[êe]nio\s+[*“”"'‘’]*([^*“”"'‘’\n]{2,60}?)[*“”"'‘’]*\s+no\s+sistema/i,
  );
  return m ? m[1].trim() : null;
}

/** O paciente ESCREVEU que é particular / sem convênio? (a palavra dele, não a leitura do classificador) */
export function pacienteDisseParticular(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  return /\bparticular\b|\breembolso\b|\bnao\s+tenho\s+(?:conv|plano)|\bsem\s+(?:conv|plano)|\bdo\s+(?:meu\s+)?bolso\b/.test(t);
}

export function textoConvenioForaDaLista(convenio: string, preco: string | null, dataISO: string, hhmm: string): string {
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "";
  const quando = data ? ` o horário de ${data}${hhmm ? ` às ${hhmm}` : ""}` : " a consulta";
  return (
    `O convênio *${convenio}* não está entre os que a clínica atende. 🙏 ` +
    `Sem convênio da lista, a consulta é *particular*${preco ? ` (${preco})` : ""}, e emitimos a nota fiscal para você pedir reembolso ao seu plano. ` +
    `Quer que eu confirme${quando} como particular? Responda *particular* para confirmar — ou me diga outro convênio.`
  );
}

// PERGUNTA DE COBERTURA LOGO DEPOIS DE MARCAR (10/11). "Vcs atendem Omint?" (Paula 04/11),
// "Atendem plano Hapvida?" (Celso 03/11) e "Ele ainda atende convênio do Bradesco?" (Karen
// 09/11) recebiam "Anotado! A consulta continua marcada… a atualização do convênio é com a
// nossa equipe" — texto de quem INFORMA o convênio, não de quem pergunta — e iam para a fila
// (a Karen ficou o dia sem resposta). Pergunta tem resposta: o convênio atendido em todos os
// planos é confirmado na hora; as outras seguem para o fluxo que responde sobre convênios.
export function ehPerguntaDeCobertura(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  // "Preciso da confirmação se o atendimento será pelo plano X" (Andréia 03/11) também pergunta
  return t.includes("?") || /\b(?:atende[mr]?|aceita[mr]?|cobre[m]?|trabalha[m]?\s+com)\b|\b(?:sera|seria|vai\s+ser|e)\s+pelo\s+(?:plano|convenio)\b|\bconfirma\w*\s+se\b/.test(t);
}

export function textoConvenioAtendidoPosMarcacao(convenio: string, dataISO: string, hhmm: string): string {
  const d = String(dataISO || "");
  const data = /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d;
  return (
    `Atendemos ${convenio}, sim. 😊 Sua consulta${data ? ` de ${data}${hhmm ? ` às ${hhmm}` : ""}` : ""} continua marcada. ` +
    `Se ela foi marcada como particular e você quer usar o convênio, me diga *atendente*.`
  );
}

/** "Estou tentando agendar mas dá erro", "o sistema dá erro", "o link não abre" (20/10, M7sato e Marcelo). */
export function siteDeuErro(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim()) return false;
  return /\b(d[aá]|deu|dando|aparece|apareceu)\s+(um\s+)?erro\b|\b(site|link|sistema|pagina|aplicativo|app)\b[\s\S]{0,30}\b(nao\s+(abre|funciona|carrega|vai|deixa)|travou|trava|fora\s+do\s+ar)\b|\bnao\s+(consigo|estou\s+conseguindo)\s+(agendar|marcar)\s+(pelo|no|pela)\s+(site|link|sistema|internet|online)\b/.test(t);
}

/** "Pode marcar o procedimento?" (20/10, Gustavo) — procedimento é com a equipe, não o link de consulta. */
export function pedeMarcarProcedimento(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 250) return false;
  if (/\bconsulta\b/.test(t)) return false;
  return /\b(marcar|agendar|marca|agenda|marque|agende)\s+(o\s+|meu\s+|um\s+|esse\s+|este\s+)?procedimento\b/.test(t);
}
export const TEXTO_PROCEDIMENTO_COM_EQUIPE =
  "Procedimento quem agenda é a nossa equipe, junto com você. Vou passar para elas — se puder, me diga qual é o procedimento e com qual médico. Elas te respondem por aqui. 🙏";

/** "Dr Hugo é especialista em joelho, certo?" (20/10, Elaine) — pergunta, não pedido de horário. */
export function perguntaEspecialidadeDoMedico(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  if (!t.trim() || t.length > 200) return false;
  if (/\b(marcar|agendar|horario|vaga|agenda|disponivel|disponibilidade|consulta)\b/.test(t)) return false;
  return /\b(e|eh|seria)\s+(o\s+)?(especialista|ortopedista|medico)\s+(em|de|da|do)\b/.test(t) &&
    (/\?/.test(t) || /\bcerto\b|\bne\b/.test(t));
}

/** "enviei a carteirinha", "a carteirinha que enviei" (20/10, Mercia). A Julia não lê imagem. */
export function falaDeCarteirinhaEnviada(texto: unknown): boolean {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  // "Eu enviei a foto / Consegue ver na conversa?" (17/11, Patrícia: depois de a Julia pedir a
  // foto da carteirinha, ouviu quatro vezes "qual é o seu convênio e plano?" e "vejo que você
  // enviou a foto" — a Julia não vê imagem). Foto de outra coisa ("do exame", "do pedido") não.
  if (/\b(enviei|mandei|ja enviei|ja mandei|segue|te mandei|te enviei)\s+(a|uma)?\s*foto\b(?!\s+d[oa]s?\s+(exame|pedido|receita|laudo|ressonancia|raio|guia|atestado|documento))|\bconsegue\s+ver\s+(a\s+foto|a\s+imagem|na\s+conversa)\b/.test(t)) return true;
  return /\b(enviei|mandei|te\s+mandei|ja\s+mandei|ja\s+enviei)\s+(a\s+|uma\s+)?(foto\s+da\s+)?carteirinha\b|\bcarteirinha\s+que\s+(eu\s+)?(enviei|mandei)\b/.test(t) ||
    // 13/11 (Lara): "essa é a carteirinha", "segue a carteirinha", "aqui está a carteirinha"
    /\b(essa|esta|aqui)\s+(e|eh|esta)\s+(a\s+)?(foto\s+da\s+)?(minha\s+)?carteirinha\b|\bsegue\s+(a\s+)?(foto\s+da\s+)?(minha\s+)?carteirinha\b|\b(aqui|ai)\s+(esta|vai)\s+(a\s+)?(foto\s+da\s+)?(minha\s+)?carteirinha\b/.test(t);
}

/** Falar da carteirinha não é cancelar, remarcar nem confirmar — salvo se a mensagem pede isso. */
export function carteirinhaSemPedidoDeAgenda(texto: unknown): boolean {
  const t = stripAccents(semMetadados(texto).toLowerCase());
  return falaDeCarteirinhaEnviada(t) && !/(cancel|desmarc|remarc|reagend|confirm|mudar|trocar|adiar|antecip)/.test(t);
}
// "MUDEI PARA AS 9H" É AVISO, NÃO PEDIDO (17/11, Cristina: respondeu à confirmação da consulta
// dizendo que já tinha mudado o horário com a equipe; a Julia entendeu pedido de remarcar e
// mandou outras datas). Verbo de mudança no PASSADO, dito por quem já resolveu — sem pergunta,
// sem pedido, sem "vou".
export function avisaQueJaMudou(texto: unknown): boolean {
  const bruto = String(texto ?? "").trim();
  if (!bruto || bruto.length > 160 || bruto.includes("?")) return false;
  const t = stripAccents(bruto.toLowerCase());
  if (/\b(quero|queria|preciso|gostaria|vou|posso|pode|podemos|consigo|da pra|cancel\w*|desmarc\w*)\b/.test(t)) return false;
  if (/\bmudei de ideia\b/.test(t)) return false;
  // a mudança é de dia ou horário ("meu convênio mudou para Sul América", "mudou a dose do remédio
  // para 150" não são — 2 das 4 frases de 60 dias)
  if (!/\b\d{1,2}\s*(h|hs|hrs|horas?|:\d{2})\b|\b\d{1,2}:\d{2}\b|\bdia\s+\d|\b\d{1,2}\/\d{1,2}\b|\b(segunda|terca|quarta|quinta|sexta|sabado|amanha|hoje)\b|\b(horario|consulta|data)\b/.test(t)) return false;
  return /\b(ja\s+)?(mudei|troquei|remarquei|reagendei|alterei|mudou|trocou|remarcou|reagendou|alterou|foi (mudad|remarcad|alterad|trocad)\w*)\b[^.!]{0,30}\b(para|pra|pro|as|dia|na|no)\b/.test(t);
}
export const TEXTO_OBRIGADA_POR_AVISAR =
  "Obrigada por avisar! ✅ Fica valendo o horário novo que você combinou com a nossa equipe.";

/** As consultas da mesma mensagem de confirmação (enviadas no mesmo minuto que a mais recente). */
export function consultasDaMesmaMensagem<T extends { attendance_id?: unknown; enviada_em?: unknown }>(linhas: readonly T[]): T[] {
  const validas = (linhas || []).filter((l) => l && Number(l.attendance_id) > 0 && Date.parse(String(l.enviada_em || "")));
  if (!validas.length) return [];
  const ultima = Math.max(...validas.map((l) => Date.parse(String(l.enviada_em))));
  const vistas = new Set<string>();
  return validas.filter((l) => {
    if (ultima - Date.parse(String(l.enviada_em)) > 60_000) return false;
    const k = String(l.attendance_id);
    if (vistas.has(k)) return false;
    vistas.add(k);
    return true;
  });
}

// DUAS CONSULTAS NA MESMA CONFIRMAÇÃO (17/11, Elaine 16/11: o lembrete tinha a consulta dela e a
// da filha; ela pediu "24/11, 15h40 e 16h00 — são 2 horários", a Julia remarcou a dela duas vezes
// e a da filha ficou no dia antigo). A remarcação na resposta à confirmação só sabe mover UMA
// consulta; com duas, a equipe faz — o texto promete a equipe e a rede da promessa transfere.
export function textoDuasConsultasNaConfirmacao(
  linhas: ReadonlyArray<{ paciente_nome?: unknown; data_consulta?: unknown; hora?: unknown; medico_nome?: unknown }>,
): string {
  if (!linhas || linhas.length < 2) return "";
  const itens = linhas.map((l) => {
    const d = String(l.data_consulta || "").slice(0, 10).split("-");
    const quando = d.length === 3 ? `${d[2]}/${d[1]}` : "";
    const hora = String(l.hora || "").slice(0, 5);
    const nome = String(l.paciente_nome || "").trim().split(/\s+/)[0] || "";
    const med = String(l.medico_nome || "").trim();
    return `• ${nome ? `${_tituloDeNome(nome)}: ` : ""}${quando}${hora ? ` às ${hora}` : ""}${med ? ` com ${med}` : ""}`;
  });
  return `Vi que são duas consultas nessa mensagem:\n${itens.join("\n")}\n\n` +
    "Para remarcar as duas juntas, vou passar para a nossa equipe, que acerta os dois horários e te responde por aqui. 🙏";
}

/** Outros médicos citados ("Dr. X") que não são o médico da lista de espera. */
export function outrosMedicosCitados(texto: unknown, medicoDaLista: string): string[] {
  return medicosCitadosNoTexto(texto).filter((c) => _tokensDeMedico(c).length > 0 && !medicoParecido(c, medicoDaLista));
}
// LISTA DE ESPERA DE OUTRO MÉDICO (17/11, Dora 16/11: pediu a lista do Dr. Paulo "e do Dr. Lucas
// também" e ouviu só "te coloquei na lista do Dr. Paulo"). A lista de espera antecipa a consulta
// que já existe, com o mesmo médico; com outro médico seria uma consulta nova. O texto diz isso.
export function textoListaSoDoMedicoDaConsulta(medicoDaLista: string, outros: readonly string[]): string {
  if (!outros || !outros.length) return "";
  return `\n\nA lista de espera fica com o médico da sua consulta (${medicoDaLista}). Com ${outros.join(" e ")} seria uma consulta nova — se quiser, me peça os horários dele(a) que eu vejo.`;
}

// "OUTRO PROFISSIONAL" NUMA ÁREA COM UM MÉDICO SÓ (17/11, Cléo 16/11: dor no braço, ombro e
// cotovelo; "com outro profissional, tem nessa semana?" recebeu de novo a lista do Dr. Luiz
// Gustavo, sem explicar que é o único da área).
export function textoSoEsseMedicoNaArea(medico: string): string {
  return `Para essa região, só o(a) ${medico} atende aqui na clínica — os horários que te passei são os primeiros dele(a). 🙏 ` +
    "Se quiser, te coloco na *lista de espera*: se abrir uma vaga antes, te aviso por aqui.";
}

export const TEXTO_CARTEIRINHA_SEM_LEITURA =
  "Eu não consigo abrir imagens por aqui. 🙏 Me diga o nome do plano que está escrito na carteirinha (por exemplo: Top Nacional, Nacional III, Especial 100) que eu confiro na hora.";

/** Hora da consulta de HOJE no lembrete do Amigo ("Dia: 19/10/2026, Horário: 09:20"). */
export function horaDaConsultaDeHoje(textos: unknown[], hojeISO: string): string | null {
  const [y, m, d] = String(hojeISO || "").split("-");
  if (!y || !m || !d) return null;
  for (const x of [...(textos || [])].reverse()) {
    const r = /Dia:\s*(\d{2})\/(\d{2})\/(\d{4}),\s*Hor[áa]rio:\s*(\d{2}:\d{2})/.exec(String(x ?? ""));
    if (r && r[1] === d && r[2] === m && r[3] === y) return r[4];
  }
  return null;
}

/** Minutos de atraso: "atrasar uns 15 minutos", ou a hora de chegada contra a da consulta. Negativo = chega antes.
 *  `agora` ("HH:MM", São Paulo): "chego em 10" / "chego daqui 15 min" é a chegada daqui a N minutos
 *  (26/11, J.B 25/11: "Chego em 10 / Desculpe" às 16h10, consulta às 16h, foi para a recepção). */
export function minutosDeAtraso(texto: unknown, horaConsulta: string | null, agora?: string | null): number | null {
  const t = stripAccents(String(texto ?? "").toLowerCase());
  // passado ("eu ia chegar uns 20 min atrasada… tentei contato") não é aviso de agora
  if (/\b(ia|tinha|tentei|cheguei|atrasei|chegou|atrasou)\b/.test(t)) return null;
  const daqui = /\b(?:chego|chegando|chegarei|estou\s+ai|to\s+ai|estarei\s+ai)\s+(?:em|daqui(?:\s+a)?)\s+(?:uns\s+|umas\s+)?(\d{1,2})(?![\d/:.,h])\s*(?:min|mins|minutos|minutinhos)?\b/.exec(t);
  if (daqui) {
    const n = Number(daqui[1]);
    const hm = /^\d{2}:\d{2}$/;
    if (!agora || !horaConsulta || !hm.test(agora) || !hm.test(horaConsulta)) return n;
    const mm = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
    return mm(agora) + n - mm(horaConsulta);
  }
  const min = /\b(\d{1,2})\s*(min|mins|minutos|minutinhos)\b/.exec(t);
  if (min && /\b(atras|chego|chegar|chegando|transito)/.test(t)) return Number(min[1]);
  if (!horaConsulta || !/^\d{2}:\d{2}$/.test(horaConsulta)) return null;
  let chegada = horaDoTexto(t);
  if (!chegada) {
    const h = /\b(?:chego|chegar|chegando|estarei\s+ai)\s+(?:as\s+|às\s+|umas\s+|por\s+volta\s+das\s+)?(\d{1,2})\s*h(?:s|rs)?\b/.exec(t);
    if (h) chegada = `${h[1].padStart(2, "0")}:00`;
  }
  if (!chegada) return null;
  const mins = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
  return mins(chegada) - mins(horaConsulta);
}

export function textoAtrasoPodeVir(horaConsulta: string | null, minutos: number): string {
  if (minutos <= 0 && horaConsulta) {
    return `Obrigada por avisar! 😊 Pode vir com calma — sua consulta é às ${horaConsulta}, você chega a tempo.`;
  }
  return `Obrigada por avisar! 🙏 Pode vir — até 20 minutos de atraso o médico consegue te atender${horaConsulta ? ` (sua consulta é às ${horaConsulta})` : ""}. Venha com calma e segurança.`;
}

/** A resposta é o "pode vir" do atraso de até 20 min? (10/11: com a ficha aberta, o texto
 *  da recepção passava por cima dele — Osvaldo 04/11, 15 min de atraso, foi para a fila.) */
export function ehTextoAtrasoPodeVir(texto: unknown): boolean {
  return /^Obrigada por avisar! \S+ Pode vir/u.test(String(texto ?? ""));
}

/** O modelo disse "parece urgente" logo depois de a Julia mandar a lista (20/10, Bruna). */
export const TEXTO_DOR_COM_HORARIOS =
  "Sinto muito pela dor. 🙏 Os horários que te mandei acima são os primeiros disponíveis — é só me dizer qual prefere. Se a dor ficar muito forte antes da consulta, procure um pronto-socorro.";

/** Hora que veio do contexto e contradiz o período pedido agora (20/10, Fabi: 17:20 × "pela manhã"). */
export function horaContradizPeriodo(hora: unknown, periodo: unknown): boolean {
  const h = String(hora ?? "").trim();
  if (!/^\d{1,2}:\d{2}/.test(h)) return false;
  const hh = h.padStart(5, "0");
  if (periodo === "manha") return hh >= "12:00";
  if (periodo === "tarde") return hh < "12:00";
  return false;
}
