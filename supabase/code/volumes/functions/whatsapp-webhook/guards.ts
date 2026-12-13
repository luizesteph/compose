// guards.ts — Modularizacao M4 (04/07).
// As PROTECOES CLINICAS do bot vivem aqui: sanitizacao de resposta (JSON/
// [object Object]/repeticao patologica -> FALLBACK), guard anti-alucinacao de
// horarios (tokens de agenda so saem com respaldo verificado), pre-book guard
// (fim de semana / fora do expediente) e dedup de respostas quase-identicas.
// Extraido byte a byte do index.ts — comportamento identico. Sem @ts-nocheck.
import { stripAccents, isClosingThanks, PROMESSA_DE_HUMANO_RE, MARCA_LIBERACAO_CONFERIDA, soAckOuAgradecimento, falaEsperaResposta, formatDateLabel, respostaSimOuNao, mensagemCitaHora, horaDoTexto } from "./helpers.ts";
import { ehOrigemDoSite } from "../_shared/origem.ts";
import { FRASE_ENCERRAMENTO, pertoDoEncerramento, expedienteAberto, fraseForaDoExpediente } from "../_shared/atendimento.ts";

export function normalizeForSimilarity(s: string): string {
  return stripAccents(String(s || "").toLowerCase())
    .replace(/\s+/g, " ")
    .replace(/[^\w\s]/g, "")
    .trim();
}

export function nearDuplicate(a: string, b: string): boolean {
  const na = normalizeForSimilarity(a);
  const nb = normalizeForSimilarity(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (Math.abs(na.length - nb.length) > Math.max(na.length, nb.length) * 0.25) return false;
  if (na.includes(nb) || nb.includes(na)) {
    const shorter = Math.min(na.length, nb.length);
    const longer = Math.max(na.length, nb.length);
    return shorter / longer >= 0.8;
  }
  // Token-level Jaccard for short replies (~< 200 chars)
  if (Math.max(na.length, nb.length) > 400) return false;
  const ta = new Set(na.split(" ").filter((t) => t.length > 2));
  const tb = new Set(nb.split(" ").filter((t) => t.length > 2));
  if (ta.size === 0 || tb.size === 0) return false;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union > 0 && inter / union >= 0.85;
}

export async function isDuplicateReply(
  supabase: any,
  conversationId: string | null | undefined,
  text: string,
  windowSec = 300,
): Promise<{ duplicate: boolean; matchedText?: string; matchedAgeSec?: number; matchedAtMs?: number }> {
  if (!supabase || !conversationId || !text) return { duplicate: false };
  try {
    const cutoff = new Date(Date.now() - windowSec * 1000).toISOString();
    const { data } = await supabase
      .from("webhook_messages")
      .select("message_text, created_at")
      .eq("conversation_id", conversationId)
      .eq("direction", "outgoing")
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(3);
    for (const row of data || []) {
      const prev = String((row as any).message_text || "");
      if (nearDuplicate(prev, text)) {
        // A IDADE separa dois casos que exigem respostas opostas (caso Camila
        // 06/08): duas mensagens processadas em CORRIDA (segundos de diferença —
        // suprimir é certo) e o paciente que escreveu de novo um minuto depois e
        // recebeu a mesma frase (aí suprimir deixa ele no VÁCUO, sem resposta
        // nenhuma). Quem chama decide; aqui só entregamos o dado.
        const t = Date.parse(String((row as any).created_at || ""));
        const idade = Number.isFinite(t) ? Math.round((Date.now() - t) / 1000) : undefined;
        return { duplicate: true, matchedText: prev, matchedAgeSec: idade, matchedAtMs: Number.isFinite(t) ? t : undefined };
      }
    }
  } catch (e) {
    console.warn(`[isDuplicateReply] error: ${(e as Error).message}`);
  }
  return { duplicate: false };
}

// ─────────────────────────────────────────────────────────────────�
// A TRAVA DE REPETIÇÃO OLHA OS FATOS E O ESTADO, NÃO SÓ O TEXTO (16/11)
// ─────────────────────────────────────────────────────────────────�
// Quando a resposta a enviar era "quase igual" a uma dos últimos 5 minutos, saía "Acho que
// não estou conseguindo te ajudar direito por aqui… me diga *atendente*". 42 vezes em 60
// dias (12 na semana de 10 a 15/11), e em mais da metade a Julia tinha a resposta certa:
//
//  1. "Quase igual" comparava PALAVRAS (85% das palavras em comum). A reserva das 09:20 e a
//     das 08:20 (Cristina, 12/11: "Desculpa, dia 02/12 às 9:20"), "Em 12/11 também não há
//     horário" e "Em 11/11…", "não há vaga às terças" e "…às segundas" diferem numa palavra
//     só — justamente a que importa. Agora duas respostas só são a mesma se os FATOS forem
//     os mesmos: números (data, hora, valor), dia da semana, período e médico.
//  2. Em 12 das 42 o caso JÁ ESTAVA com a equipe (a Julia tinha dito "vou passar para a
//     nossa equipe") e o paciente só acrescentou uma informação ("Eu acabei de cancelar pelo
//     site", um CPF). Pedir para ele escrever "atendente" não fazia sentido: o estado está
//     gravado em `pending_human_transfers`. Agora a resposta diz isso uma vez, e depois cala.
//  3. "Ok" / "Muito obrigada" depois de uma fala que não pergunta nada não pede resposta
//     repetida nem "não estou conseguindo te ajudar": silêncio.
//  4. Reserva pendente (o horário está seguro, falta o CPF) e o paciente responde "Pode
//     confirmar" ou repete o horário (Dani, 11/11): a reserva continua valendo — a Julia diz
//     isso com outras palavras em vez de desistir.
// O que sobra (a agenda não tem outra resposta) segue com o texto antigo, e é a etapa da
// função única de agenda.

/** Os fatos de uma resposta: números (datas, horas, valores), dia da semana, período e médico citado. */
export function fatosDaResposta(texto: unknown): string {
  const bruto = String(texto ?? "");
  const t = stripAccents(bruto.toLowerCase());
  const numeros = (t.match(/\d+(?:[:\/h.,]\d+)*/g) || []).map((n) => n.replace(/^0+(?=\d)/, ""));
  const dias = (t.match(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)s?\b/g) || []).map((d) => d.replace(/s$/, ""));
  const periodos = t.match(/\b(?:manha|tarde|noite)\b/g) || [];
  const medicos = [...bruto.matchAll(/\bcom (?:o |a )?(?:Dra?\.? )?(\p{Lu}[\p{L}]+(?: (?:d[aeo]s? )?\p{Lu}[\p{L}]+){0,4})/gu)]
    .map((m) => stripAccents(m[1].toLowerCase()));
  const unicos = (l: string[]) => [...new Set(l)].sort().join(" ");
  return [numeros.join(" "), unicos(dias), unicos(periodos), unicos(medicos)].join(" # ");
}

/** A mesma resposta de verdade: parecida no texto E com os mesmos fatos. */
export function mesmaResposta(anterior: string, candidata: string): boolean {
  return nearDuplicate(anterior, candidata) && fatosDaResposta(anterior) === fatosDaResposta(candidata);
}

/** O que está pendente na conversa, lido do que está GRAVADO (não do texto da última mensagem). */
export type PendenciaDaConversa =
  | { tipo: "com_a_equipe"; jaAvisado: boolean }
  | { tipo: "reserva"; medico: string; dataISO: string; hora: string; jaReafirmada: boolean }
  | null;

export type DecisaoDaRepeticao =
  | { acao: "enviar"; motivo: "fatos_diferentes" }
  | { acao: "calar"; motivo: "agradecimento_repetido" | "ja_avisado_que_esta_com_a_equipe" | "desculpa_sem_pedido" }
  | { acao: "texto"; texto: string; motivo: "com_a_equipe" | "reserva_so_falta_cpf" | "hora_fora_da_lista" }
  | { acao: "laco" };

export const MARCA_JA_ESTA_COM_A_EQUIPE = "já está com a nossa equipe";
/** O caso já foi passado e o paciente acrescentou algo: diz que está com a equipe (e quando respondem, se fechado). */
export function textoJaEstaComAEquipe(quandoRespondem: string | null | undefined): string {
  return quandoRespondem
    ? `Anotado! 🙏 O seu caso ${MARCA_JA_ESTA_COM_A_EQUIPE}. O atendimento está fechado agora, e elas respondem por aqui ${quandoRespondem}.`
    : `Anotado! 🙏 O seu caso ${MARCA_JA_ESTA_COM_A_EQUIPE}, que responde por aqui.`;
}

export const MARCA_RESERVA_CONTINUA = "continua guardado para você";
/** A reserva continua valendo: o mesmo estado dito com outras palavras, pedindo o que falta. */
export function textoReservaSoFaltaCpf(medico: string, dataISO: string, hora: string): string {
  return `O horário das ${hora} do dia ${formatDateLabel(dataISO)}${medico ? ` com ${medico}` : ""} ${MARCA_RESERVA_CONTINUA} — ` +
    `ainda *não* está confirmado. Para eu fechar a marcação só falta o CPF. Pode me passar?`;
}

// DOIS CASOS QUE AINDA CAÍAM NO LAÇO (24/11; cinco "não estou conseguindo te ajudar" em dois dias):
//  - "Desculpe" sozinho depois de uma lista que já respondia (Mercedes, 23/11): não pede nada.
//  - Hora que não está na lista ("9hs" quando o dia só tinha 09:20 — Edwin, 23/11): a Julia
//    repetia a lista sem dizer que aquela hora não existe. Agora diz, uma vez, e mostra a lista.
//    O texto só afirma que a hora não está ENTRE AS QUE ELA MOSTRA — a lista pode ser um recorte.
export const MARCA_HORA_FORA_DA_LISTA = "não está entre os que tenho aqui";
export function textoHoraForaDaLista(hhmm: string, lista: string): string {
  const [h, m] = hhmm.split(":");
  const rotulo = `${Number(h)}h${m === "00" ? "" : m}`;
  return `O horário das ${rotulo} ${MARCA_HORA_FORA_DA_LISTA}. 🙏\n\n${lista}`;
}
const _SO_DESCULPA_RE = /^(?:ah |opa |ops |nossa )?(?:me )?(?:desculp[ae]|perdao|foi mal)(?: (?:ai|viu|ta|mesmo|julia))?$/;

/**
 * A resposta a enviar é "quase igual" a uma recente e NÃO é corrida (o paciente leu a
 * anterior e escreveu de novo). O que fazer — ver o bloco acima.
 */
export function decidirRepeticao(a: {
  anterior: string;
  candidata: string;
  mensagemDoPaciente: string;
  pendencia: PendenciaDaConversa;
  quandoRespondem?: string | null;
  /** a Julia já disse, nesta conversa, que a hora pedida não está na lista (o aviso sai uma vez) */
  jaAvisouHoraFora?: boolean;
}): DecisaoDaRepeticao {
  if (fatosDaResposta(a.anterior) !== fatosDaResposta(a.candidata)) return { acao: "enviar", motivo: "fatos_diferentes" };
  // só reconhecimento, e a fala anterior não perguntava nada: não há o que repetir
  if (soAckOuAgradecimento(a.mensagemDoPaciente) && !falaEsperaResposta(a.anterior)) {
    return { acao: "calar", motivo: "agradecimento_repetido" };
  }
  const p = a.pendencia;
  // já passado para a equipe, e a resposta repetida é a própria passagem
  if (p?.tipo === "com_a_equipe" && PROMESSA_DE_HUMANO_RE.test(a.candidata)) {
    return p.jaAvisado
      ? { acao: "calar", motivo: "ja_avisado_que_esta_com_a_equipe" }
      : { acao: "texto", texto: textoJaEstaComAEquipe(a.quandoRespondem), motivo: "com_a_equipe" };
  }
  if (p?.tipo === "reserva" && !p.jaReafirmada && /^\d{4}-\d{2}-\d{2}$/.test(p.dataISO) && /^\d{2}:\d{2}$/.test(p.hora)) {
    // só para quem ACEITOU ou repetiu o horário reservado ("Pode confirmar", "25/11 às 14h").
    // Quem recusou ("Essa data não tenho interesse") não ouve a reserva de novo.
    const m = stripAccents(String(a.mensagemDoPaciente || "").toLowerCase());
    const aceitou = respostaSimOuNao(a.mensagemDoPaciente) === "sim" || mensagemCitaHora(a.mensagemDoPaciente, p.hora) ||
      (/\bconfirm/.test(m) && !/\bnao\b/.test(m) && !m.includes("?"));
    if (aceitou) return { acao: "texto", texto: textoReservaSoFaltaCpf(p.medico, p.dataISO, p.hora), motivo: "reserva_so_falta_cpf" };
  }
  const _fala = stripAccents(String(a.mensagemDoPaciente || "").toLowerCase()).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (_SO_DESCULPA_RE.test(_fala)) return { acao: "calar", motivo: "desculpa_sem_pedido" };
  const _pedida = horaDoTexto(a.mensagemDoPaciente);
  const _daLista = extrairHoras(a.candidata);
  if (_pedida && _daLista.length > 0 && !_daLista.includes(_pedida) && !a.jaAvisouHoraFora && !a.anterior.includes(MARCA_HORA_FORA_DA_LISTA)) {
    return { acao: "texto", texto: textoHoraForaDaLista(_pedida, a.candidata), motivo: "hora_fora_da_lista" };
  }
  return { acao: "laco" };
}

// "SUA CONSULTA ESTÁ REGISTRADA COMO PARTICULAR" (24/11, Alessandra 23/11). No consultar o
// modelo recebe a ficha do Amigo e deduziu "particular" porque o retorno que a equipe marca
// não leva convênio — e disse "a mudança de convênio não altera"; a paciente corrigiu ("será
// pelo Bradesco"). Não é dado, é dedução: a frase sai da resposta. 2 respostas em 60 dias.
const _PARTICULAR_DEDUZIDO_RE =
  /\b(registrad[oa]s?|cadastrad[oa]s?|marcad[oa]s?|agendad[oa]s?|lan[çc]ad[oa]s?|consta|constam)\s+como\s+(?:atendimento\s+|consulta\s+)?particular(?:es)?\b/i;
export function semParticularDeduzido(resposta: unknown): { texto: string; mudou: boolean } {
  const original = String(resposta ?? "");
  if (!_PARTICULAR_DEDUZIDO_RE.test(original)) return { texto: original, mudou: false };
  // a linha que ficou vazia por causa da frase retirada sai junto; as linhas em branco do texto ficam
  const texto = original.split("\n")
    .map((linha) => ({ antes: linha, depois: linha.split(/(?<=[.!?…])\s+/).filter((frase) => !_PARTICULAR_DEDUZIDO_RE.test(frase)).join(" ").trim() }))
    .filter((l) => l.depois !== "" || l.antes.trim() === "")
    .map((l) => l.depois)
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
  // se a resposta inteira era essa frase, não há o que enviar no lugar: fica como estava
  return texto.replace(/[^\p{L}]/gu, "").length >= 20 ? { texto, mudou: true } : { texto: original, mudou: false };
}

/**
 * CORRIDA DE VERDADE (20/10): a resposta igual saiu DEPOIS de esta mensagem chegar — as
 * duas foram processadas juntas. Se saiu ANTES, o paciente leu e escreveu de novo (Fabi
 * "Ele tem pela manhã?", Renata e Kris mandando o nome): suprimir era deixá-lo sem resposta.
 */
export function ehCorrida(saidaAnteriorMs: number | null | undefined, chegouMs: number | null | undefined): boolean {
  if (typeof saidaAnteriorMs !== "number" || !Number.isFinite(saidaAnteriorMs)) return false;
  if (typeof chegouMs !== "number" || !Number.isFinite(chegouMs)) return true; // sem a hora de chegada, o comportamento antigo
  return saidaAnteriorMs >= chegouMs;
}

// EMOJI EM RESPOSTA A EMOJI NÃO É DEFEITO (04/12, relatório de 03/12, ruth 13h19): depois de
// confirmar a consulta ela mandou "👍🏻🙏"; a conversa ainda estava num estado de remarcação, a
// Regra 9 não calou, o modelo respondeu "😊" e o sanitizeReply ("curta demais") trocou por
// "tive uma dificuldade técnica, vou transferir" e passou a ficha para a equipe. Em 60 dias,
// as 2 vezes que esse texto saiu foram isto (05/10 com "🙏" e 03/12). Só emoji, e só quando a
// mensagem do paciente é despedida (isClosingThanks).
export function respostaDeEmojiParaDespedida(resposta: unknown, mensagem: unknown): boolean {
  if (typeof resposta !== "string") return false;
  const r = resposta.trim();
  if (!/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f)+$/u.test(r)) return false;
  return isClosingThanks(String(mensagem ?? ""));
}

export function sanitizeReply(text: unknown): { valid: boolean; cleaned: string } {
  const FALLBACK = "Desculpe, tive uma dificuldade técnica. Vou transferir você para nossa equipe de atendimento. 🙏";

  // Not a string at all
  if (typeof text !== "string") {
    console.log(`[sanitizeReply] ❌ Not a string: ${typeof text}`);
    return { valid: false, cleaned: FALLBACK };
  }

  let t = text.trim();

  // Empty or too short
  if (t.length < 5) {
    console.log(`[sanitizeReply] ❌ Too short (${t.length} chars)`);
    return { valid: false, cleaned: FALLBACK };
  }

  // === P5: REPETIÇÃO PATOLÓGICA ===
  // Caso Conv. 38 (18/06): LLM gerou centenas de repeticoes de "gợi ý"
  // (vietnamita = "sugestao"). Falha no token de parada do Gemini. Resposta
  // virou texto sem sentido pro paciente, gerou ruido enorme.
  //
  // Heuristica: pega palavras com >= 3 chars (e nao "and"/"the" comuns) e
  // conta ocorrencias. Se a palavra mais frequente aparece > 15x E representa
  // > 30% do texto, considera patologico.
  // Limiar conservador pra nao bloquear listas legitimas tipo "08:00, 08:20,
  // 08:40, 09:00, 09:20" (slots tem numeros, nao palavras repetidas).
  try {
    const words = t
      .toLowerCase()
      .replace(/[\d:.\-,;!?(){}\[\]"'`*_]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    if (words.length > 20) {
      const counts = new Map<string, number>();
      for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
      let topWord = "";
      let topCount = 0;
      for (const [w, c] of counts) {
        if (c > topCount) { topWord = w; topCount = c; }
      }
      const ratio = topCount / words.length;
      if (topCount >= 15 && ratio > 0.30) {
        console.log(
          `[sanitizeReply] ❌ Pathological repetition: "${topWord}" x${topCount} (${Math.round(ratio * 100)}% of ${words.length} words)`,
        );
        return { valid: false, cleaned: FALLBACK };
      }
    }
    // Variacao do mesmo problema: substring CURTA (3-20 chars) que se repete
    // muitas vezes seguidas. Pega casos como "ababab..." ou "gợi ý gợi ý gợi ý".
    const seqRepeatMatch = t.match(/(\S.{2,19}?\S)(?:\s*\1){9,}/);
    if (seqRepeatMatch) {
      console.log(
        `[sanitizeReply] ❌ Repeated substring: "${seqRepeatMatch[1].slice(0, 30)}" 10+ times in sequence`,
      );
      return { valid: false, cleaned: FALLBACK };
    }
  } catch (e) {
    console.log(`[sanitizeReply] repetition check error (non-blocking): ${(e as Error).message}`);
  }

  // Contains [object Object] or raw JSON artifacts
  if (t.includes("[object Object]") || t.includes("[object object]")) {
    console.log(`[sanitizeReply] ❌ Contains [object Object]`);
    return { valid: false, cleaned: FALLBACK };
  }

  // Entire message is JSON (starts with { or [)
  if (/^\s*[\[{]/.test(t) && /[\]}]\s*$/.test(t)) {
    try {
      JSON.parse(t);
      console.log(`[sanitizeReply] ❌ Entire message is valid JSON — not human-readable`);
      return { valid: false, cleaned: FALLBACK };
    } catch {
      /* not valid JSON, probably OK */
    }
  }

  // Too long (> 3000 chars) — truncate
  if (t.length > 3000) {
    console.log(`[sanitizeReply] ⚠️ Truncating from ${t.length} to 3000 chars`);
    t = t.substring(0, 2997) + "...";
  }

  // Remove stray unrendered curly/square brackets patterns like {key: value} or {"key":"value"}
  const jsonSnippetPattern = /\{[^}]*"[^"]*"\s*:\s*[^}]*\}/g;
  if (jsonSnippetPattern.test(t)) {
    console.log(`[sanitizeReply] ⚠️ Removing embedded JSON snippets`);
    t = t
      .replace(jsonSnippetPattern, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (t.length < 5) return { valid: false, cleaned: FALLBACK };
  }

  // Detect leaked technical terms that should never reach the patient.
  // NOTA: códigos HTTP nus (404/500/502/503) FORAM REMOVIDOS daqui — como substring
  // solta, "500" barrava o VALOR da consulta (R$ 500!) e a Julia respondia
  // "dificuldade técnica" a TODA pergunta de valor (caso Nara 18/07 + os
  // "valores → dificuldade técnica" dos relatórios). Passaram para o check
  // contextual httpErrorLeak abaixo, que só dispara em contexto de erro.
  const technicalTerms = [
    "error",
    "undefined",
    "exception",
    "Route Not Found",
    "lockPresentedSlots",
    "stack trace",
    "ECONNREFUSED",
    "ETIMEDOUT",
    "TypeError",
    "ReferenceError",
    "SyntaxError",
    "fetch failed",
    "network error",
    "status code",
  ];
  const tLower = t.toLowerCase();
  for (const term of technicalTerms) {
    if (tLower.includes(term.toLowerCase())) {
      console.log(`[sanitizeReply] ❌ Technical term leaked: "${term}"`);
      return { valid: false, cleaned: FALLBACK };
    }
  }

  // Códigos HTTP (404/500/502/503/504) só contam como vazamento em CONTEXTO DE ERRO —
  // precedidos de "erro/status/http/gateway…" OU seguidos de "Bad Gateway/Not Found…".
  // Assim "R$ 500", "500 reais", "consulta 500,00 à vista" passam normalmente.
  const httpErrorLeak =
    /\b(?:erro|error|status|http|c[oó]digo|gateway|response|falha|retornou|devolveu)\W{0,4}\b(?:404|500|502|503|504)\b/i.test(t) ||
    /\b(?:404|500|502|503|504)\b\s*[-—:]?\s*(?:bad\s*gateway|internal\s*server|not\s*found|service\s*unavailable|gateway\s*time?out|server\s*error)/i.test(t);
  if (httpErrorLeak) {
    console.log(`[sanitizeReply] ❌ HTTP error code leaked (contexto de erro)`);
    return { valid: false, cleaned: FALLBACK };
  }

  return { valid: true, cleaned: t };
}

export function containsScheduleTerms(text: string): { has: boolean; tokens: string[] } {
  const tokens: string[] = [];
  if (!text) return { has: false, tokens };
  // HH:MM (08:00, 14:30) — most common slot format
  const hhmm = text.match(/\b\d{1,2}:\d{2}\b/g);
  if (hhmm) tokens.push(...hhmm);
  // 8h, 14h30, 14h
  const hForm = text.match(/\b\d{1,2}h(?:\d{2})?\b/gi);
  if (hForm) tokens.push(...hForm);
  // explicit date references (DD/MM, dia 28/04)
  const ddmm = text.match(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g);
  if (ddmm) tokens.push(...ddmm);
  return { has: tokens.length > 0, tokens };
}

// Um token de agenda da resposta ECOA a mensagem do paciente? (caso Tathi 10/07)
// Datas expandem para o dia isolado ("22/07" casa "dias 22, 23 e 24"); horas
// casam em formatos equivalentes (14:30 = 14h30 = 14h), mas NUNCA por hora nua
// (para uma hora só ser eco quando o paciente realmente a digitou).
export function scheduleTokenEchoedInText(token: string, patientText: string): boolean {
  const pm = stripAccents(String(patientText || "").toLowerCase());
  if (!pm) return false;
  const ddmm = token.match(/^(\d{1,2})\/(\d{1,2})/);
  if (ddmm) {
    const d = parseInt(ddmm[1], 10);
    const m = parseInt(ddmm[2], 10);
    if (pm.includes(`${d}/${m}`) || pm.includes(token.toLowerCase())) return true;
    return new RegExp(`\\b${d}\\b`).test(pm); // dia isolado
  }
  const hhmm = token.match(/^(\d{1,2}):(\d{2})$/);
  if (hhmm) {
    const h = parseInt(hhmm[1], 10);
    const mm = hhmm[2];
    const forms = [`${h}:${mm}`, `${h}h${mm}`];
    if (mm === "00") forms.push(`${h}h`);
    return forms.some((f) => pm.includes(f));
  }
  const hForm = token.match(/^(\d{1,2})h(\d{2})?$/i);
  if (hForm) {
    const h = parseInt(hForm[1], 10);
    const mm = hForm[2] || "";
    const forms = [`${h}h${mm}`, `${h}h`, mm ? `${h}:${mm}` : `${h}:00`];
    return forms.some((f) => pm.includes(f));
  }
  return false;
}

// Horas citadas num texto, normalizadas para "HH:MM". Aceita o que aparece dos dois
// lados: "10:40" e "10:40:00" (JSON da API), "10h40", "10h" e "às 10 horas" (texto da
// Julia). Usado para conferir se o horário que a Julia escreveu EXISTE no dado da API
// (caso Renan 31/07 — ela disse 07:40 para uma consulta de 10:40).
export function extrairHoras(texto: string): string[] {
  const t = String(texto || "");
  const achadas = new Set<string>();
  // HH:MM (pega também o HH:MM de "HH:MM:SS")
  for (const m of t.matchAll(/\b(\d{1,2}):(\d{2})\b/g)) {
    const h = Number(m[1]);
    if (h <= 23) achadas.add(`${String(h).padStart(2, "0")}:${m[2]}`);
  }
  // HHhMM e HHh
  for (const m of t.matchAll(/\b(\d{1,2})\s*h(?:oras?)?\s*(\d{2})?\b/gi)) {
    const h = Number(m[1]);
    if (h <= 23) achadas.add(`${String(h).padStart(2, "0")}:${m[2] ?? "00"}`);
  }
  return [...achadas];
}

export function validateScheduleTerms(
  reply: string,
  ctx: {
    intent: string;
    actionStatus: string;
    verifiedSchedule: boolean;
    bypassAiRewrite: boolean;
    actionErrorText: string;
    actionResponseText: string;
    patientMessageText?: string;
  },
): { allowed: boolean; reason?: string; cleaned: string; tokens: string[] } {
  const FALLBACK_NO_SCHEDULE =
    "Vou conferir os horários reais da agenda antes de te passar uma opção, para não te informar nada incorreto. Pode me confirmar o médico e a melhor data ou período pra você?";

  // Bypass paths that send literal pre-built text (widget link, masked CPF, real slot lists)
  if (ctx.bypassAiRewrite) return { allowed: true, cleaned: reply, tokens: [] };

  const det = containsScheduleTerms(reply);
  if (!det.has) return { allowed: true, cleaned: reply, tokens: [] };

  // Real successful API actions are allowed to mention the booked time/date
  const isRealSuccess = ctx.actionStatus === "success";
  if (isRealSuccess) {
    // CASO RENAN (31/07): o `consultar` achou a consulta (status=success) e o guard
    // liberava QUALQUER horário sem conferir. O paciente estava marcado às 10:40 e a
    // Julia afirmou "às 07:40" — três horas antes, e num horário que NEM EXISTE (a
    // clínica abre às 08:00). O modelo tratou o horário da API como se fosse UTC e
    // converteu. Ele repetiu o erro na mensagem seguinte, e o paciente quase foi no
    // dia errado. "Sucesso da ação" prova que a consulta EXISTE — não prova que o
    // horário que o modelo escreveu é o horário dela.
    //
    // Regra: quando a resposta da ação traz agendamento (tem start_date), TODO
    // horário citado na resposta precisa existir nesse dado. Escopo estreito de
    // propósito — só horas, e só quando há agendamento no payload:
    //   • datas continuam livres (a API manda "2026-08-05", a Julia escreve "05/08");
    //   • texto sem agendamento (ex.: horário de funcionamento) não passa por aqui.
    const temAgendamento = /"?start_date"?\s*[:=]/i.test(ctx.actionResponseText || "");
    if (temAgendamento) {
      const horasDitas = extrairHoras(reply);
      if (horasDitas.length > 0) {
        const horasReais = new Set(extrairHoras(ctx.actionResponseText || ""));
        const inventadas = horasDitas.filter((h) => !horasReais.has(h));
        if (inventadas.length > 0) {
          return {
            allowed: false,
            reason: `horario_nao_confere_com_api:${inventadas.join(",")}|api:${[...horasReais].join(",")}`,
            cleaned: FALLBACK_NO_SCHEDULE,
            tokens: det.tokens,
          };
        }
      }
    }
    return { allowed: true, cleaned: reply, tokens: det.tokens };
  }

  // Action explicitly verified slots from live calendar
  if (ctx.verifiedSchedule) {
    // CASO CAIO MUNIZ (11/08). `verifiedSchedule` era passe livre para QUALQUER
    // horário. A ação tinha verificado apenas a DATA ("as datas disponíveis
    // começam a partir do dia 22/08") e o modelo completou o resto de cabeça:
    // "os primeiros horários disponíveis (...) são às 08:30, 09:10 e 10:20" —
    // num SÁBADO, dia em que a clínica não abre. O paciente escolheu 09:10 e
    // ouviu de volta que aquele dia não tinha horário nenhum. Foi daí que veio
    // toda a sequência de contradições da conversa.
    //
    // A ação ter verificado a data não prova nada sobre a HORA. Escopo estreito,
    // igual ao do caso Renan: DATAS continuam livres (a API manda "2026-08-22" e
    // a Julia escreve "22/08"); toda HORA citada precisa existir no texto
    // verificado da ação — ou ter saído da boca do próprio paciente.
    const horasDitas = extrairHoras(reply);
    if (horasDitas.length > 0) {
      const horasComRespaldo = new Set([
        ...extrairHoras(`${ctx.actionErrorText}\n${ctx.actionResponseText}`),
        ...extrairHoras(ctx.patientMessageText || ""),
      ]);
      const inventadas = horasDitas.filter((h) => !horasComRespaldo.has(h));
      if (inventadas.length > 0) {
        return {
          allowed: false,
          reason: `hora_sem_respaldo_apesar_de_verifiedSchedule:${inventadas.join(",")}|respaldadas:${[...horasComRespaldo].join(",")}`,
          cleaned: fallbackSemAgenda(ctx.patientMessageText),
          tokens: det.tokens,
        };
      }
    }
    return { allowed: true, cleaned: reply, tokens: det.tokens };
  }

  // Otherwise: every schedule token MUST appear literally in the action's
  // verified text (error/response from executeAction). If not, treat as hallucination.
  const haystack = `${ctx.actionErrorText}\n${ctx.actionResponseText}`.toLowerCase();
  const allTokensVerified = det.tokens.every((t) => haystack.includes(t.toLowerCase()));
  if (allTokensVerified) {
    return { allowed: true, cleaned: reply, tokens: det.tokens };
  }

  // Relatorio 06/07 conversas 91/92: "na sexta a clinica funciona?" — a resposta
  // fala do HORARIO DE FUNCIONAMENTO (dado estatico do clinic_info, nao agenda
  // medica) e era bloqueada como alucinacao, gerando o fallback "vou conferir os
  // horarios reais" fora de contexto. Bypass ESTREITO: a resposta trata de
  // funcionamento E nao oferece consulta/medico nem lista de slots (3+ horarios).
  const _funcionamento =
    /\b(funciona\w*|funcionamento|expediente|atendemos|abrimos|abre|fecham?o?s?|aberta?o?s?)\b/i.test(reply);
  const _ofereceAgenda =
    /\b(consulta|agendar|marcar|remarcar|reagendar|vaga|encaixe|dispon[ií]ve)\b/i.test(reply) ||
    /\bdr[a]?\.?\s+[a-zà-ú]/i.test(reply) ||
    /\d{1,2}:\d{2}[\s\S]*\d{1,2}:\d{2}[\s\S]*\d{1,2}:\d{2}/.test(reply);
  if (_funcionamento && !_ofereceAgenda) {
    return { allowed: true, cleaned: reply, tokens: det.tokens };
  }

  // ECHO BYPASS (caso Tathi 10/07): a resposta apenas ECOA as datas/horas que o
  // PACIENTE pediu ("vou verificar os dias 22, 23 e 24") SEM afirmar
  // disponibilidade. Ecoar o que o paciente digitou não é alucinação —
  // alucinação é ASSERIR que existe vaga/horário. Bypass ESTREITO: (1) TODOS os
  // tokens estão na mensagem do paciente E (2) a resposta não afirma
  // disponibilidade/reserva nem oferece uma hora específica ("às 14h").
  if (ctx.patientMessageText) {
    const _allEchoed = det.tokens.every((t) => scheduleTokenEchoedInText(t, ctx.patientMessageText!));
    const _assertsAvail =
      /\b(dispon[ií]ve\w*|livres?|vagas?|encaixe|temos|abert[oa]s?)\b/i.test(reply) ||
      /\b(reserv\w+|agend(ei|ado|amos|ou|ada)|marqu(ei|ado|ou|ada)|confirm(ei|ado|ou|ada)|garant\w+)\b/i.test(reply) ||
      /\b[aà]s\s+\d{1,2}\s*[:h]/i.test(reply);
    if (_allEchoed && !_assertsAvail) {
      return { allowed: true, reason: "echo_of_patient_dates", cleaned: reply, tokens: det.tokens };
    }
  }

  // Unknown / unknown_intent: never allow schedule terms
  // needs_info / failed without verified schedule: block
  return {
    allowed: false,
    reason: `unverified_schedule_terms intent=${ctx.intent} status=${ctx.actionStatus} tokens=[${det.tokens.join(",")}]`,
    cleaned: fallbackSemAgenda(ctx.patientMessageText),
    tokens: det.tokens,
  };
}

// CASO RENAN (31/07): o paciente escreveu "Doutor Guilherme Fonseca, no período da
// tarde" e a Julia respondeu "Pode me confirmar o médico e a melhor data ou período
// pra você?" — pedindo EXATAMENTE o que ele acabou de dizer. Ele não respondeu de
// novo; a conversa morreu e o breaker transferiu.
//
// O texto agora pergunta só o que FALTA. Quando já temos médico e data/período, faz
// uma pergunta que o paciente consegue responder com "sim" — e que RE-DISPARA o
// fluxo. De propósito NÃO promete "já te retorno": nada no sistema volta sozinho, e
// promessa não cumprida é o erro que mais custou caro aqui.
export function fallbackSemAgenda(mensagemDoPaciente?: string): string {
  const t = String(mensagemDoPaciente || "");
  const temMedico = /\b(dr\.?|dra\.?|doutor|doutora)\s*[a-zà-ú]/i.test(t);
  // (?![\p{L}]) em vez de \b no fim: "manhã", "amanhã" e "terça" terminam em letra
  // acentuada e o \b do JS é ASCII — com \b, "amanhã" NÃO casava (mesmo tropeço do
  // "você" no FalseConfirmGuard).
  const temPeriodo = /\b(manh[aã]|tarde|noite)(?![\p{L}])/iu.test(t);
  const temData =
    /\b\d{1,2}\s*[\/-]\s*\d{1,2}\b/.test(t) ||
    /\b(hoje|amanh[aã]|depois\s+de\s+amanh[aã]|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)(?![\p{L}])/iu.test(t);

  const base = "Vou conferir os horários reais da agenda antes de te passar uma opção, para não te informar nada incorreto.";
  if (temMedico && (temPeriodo || temData)) {
    return `${base} Quer que eu veja as próximas datas disponíveis?`;
  }
  const falta: string[] = [];
  if (!temMedico) falta.push("o médico");
  if (!temPeriodo && !temData) falta.push("a melhor data ou período pra você");
  return `${base} Pode me confirmar ${falta.join(" e ")}?`;
}

// ─────────────────────────────────────────────────────────────────────────────
// O TEXTO DA PRÓPRIA AÇÃO VALE MAIS QUE O TEXTO GENÉRICO (19/09)
// ─────────────────────────────────────────────────────────────────────────────
// Quando o guard barra a resposta do modelo, o que saía era o `fallbackSemAgenda`
// ("Vou conferir os horários reais da agenda... me confirma o médico e a data?").
// Só que em 19 dos 28 bloqueios de 04 a 18/09 a ação JÁ tinha uma pergunta pronta
// para o paciente — "Encontrei sua consulta com X no dia 16/09. É essa que deseja
// reagendar?", a lista real de horários, "preciso do seu CPF" — e o modelo
// reescrevia acrescentando a hora que o paciente pediu. O texto da ação vem da
// API, não do modelo: é ele que deve sair. Só `needs_info` tem texto voltado ao
// paciente; `needs_registration` descreve o caso em terceira pessoa ("O paciente
// solicitou infiltração mas não está cadastrado") e fica de fora.
export function textoDaAcaoParaOPaciente(
  acao: { status?: unknown; response?: unknown; error?: unknown } | null | undefined,
): string {
  if (!acao || String(acao.status || "") !== "needs_info") return "";
  for (const bruto of [acao.response, acao.error]) {
    const t = String(bruto || "").trim();
    if (!t) continue;
    if (t.startsWith("[")) continue;                                  // "[PreBookGuard] ..." é marcador interno
    if (/^o\s+paciente\b/i.test(t)) continue;                         // fala DO paciente, não COM ele
    if (/\{"|\[object Object\]|\bundefined\b|\bnull\b/.test(t)) continue;
    return t;
  }
  return "";
}

// REAFIRMAR UMA MARCAÇÃO QUE ACABOU DE ACONTECER NÃO É CONFIRMAÇÃO FALSA (22/09)
// ─────────────────────────────────────────────────────────────────────────────
// Caso Ana Carolina (21/09, 16:45): a Julia marcou 22/09 às 10h40, a paciente
// respondeu "Obrigada", o modelo repetiu "Agendamento confirmado ... 22/09, às
// 10h40" e o FalseConfirmGuard — que só olha o status da AÇÃO desta mensagem
// (unknown_intent) — trocou a frase por "Quase concluí seu agendamento! Pode me
// repetir?". Foram 15 minutos de voltas em cima de uma consulta já marcada. Desde
// 04/09, 4 dos 7 bloqueios da guarda eram isto: "Pode", o nome completo, um
// "obrigada" — todos segundos depois de uma marcação real.
//
// A regra é estreita de propósito: a resposta só passa se TODA hora e TODA data
// que ela cita forem as da marcação real (ou se não citar nenhuma). O caso da
// Elyanna (09/09) — marcou 11:00, pediu 10:20, o modelo "confirmou" 10:20 sem
// remarcar — continua bloqueado. Sem marcação, ou sem data/hora legível nela,
// bloqueia como antes (fail-closed).
function dataDaMarcacao(bruta: unknown): { ano: number | null; mes: number; dia: number } | null {
  const s = String(bruta || "").trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
  m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/);
  if (m) return { ano: m[3] ? Number(m[3]) : null, mes: Number(m[2]), dia: Number(m[1]) };
  return null;
}

export function repeteMarcacaoRecente(
  resposta: unknown,
  marcacao: { date?: unknown; time?: unknown } | null | undefined,
): boolean {
  const texto = String(resposta || "").trim();
  if (!texto || !marcacao) return false;
  const data = dataDaMarcacao(marcacao.date);
  const hora = extrairHoras(String(marcacao.time || ""))[0];
  if (!data || !hora) return false;
  for (const h of extrairHoras(texto)) if (h !== hora) return false;
  for (const m of texto.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)) {
    if (Number(m[1]) !== data.dia || Number(m[2]) !== data.mes) return false;
    if (m[3] && m[3].length === 4 && data.ano !== null && Number(m[3]) !== data.ano) return false;
  }
  return true;
}

// A marcação real mais recente da conversa (últimos 30 min), com data e hora para
// conferir. Só conta o que de fato foi ao Amigo: marcação com auditoria
// (`booked_event_id`, gravada pelo agendar e — desde 22/09 — pelo cadastro que
// agenda) ou remarcação bem-sucedida. "agendar/success" sem auditoria é o link do
// site ("Agendar consulta" → link), não marcação. Sem data/hora legível, null:
// não dá para conferir, então a guarda bloqueia.
export async function marcacaoRecenteDaConversa(
  supabase: any,
  conversationId: string | null | undefined,
  // 19/10 (Rodrigo): marcou pelo site, mandou o plano, e a Julia perguntou "Quer que
  // eu siga com o agendamento?". Com `incluirSite`, a linha "Agendamento via widget:
  // … em AAAA-MM-DD HH:MM" conta — só com a origem gravada pelo servidor (booking_source),
  // nunca pelo texto, que o paciente pode digitar.
  opts?: { incluirSite?: boolean },
): Promise<{ date: string; time: string } | null> {
  if (!supabase || !conversationId) return null;
  try {
    const desde = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("webhook_messages")
      .select("ai_intent, action_status, ai_entities, created_at, message_text, booking_source")
      .eq("conversation_id", conversationId)
      .eq("direction", "incoming")
      .eq("action_status", "success")
      .in("ai_intent", ["agendar", "cadastrar", "reagendar"])
      .gte("created_at", desde)
      .order("created_at", { ascending: false })
      .limit(10);
    for (const linha of (data || []) as Array<Record<string, unknown>>) {
      const e = (linha.ai_entities && typeof linha.ai_entities === "object" ? linha.ai_entities : {}) as Record<string, unknown>;
      if (opts?.incluirSite && ehOrigemDoSite(linha.booking_source)) {
        const site = /^Agendamento via widget:.*\bem\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/.exec(String(linha.message_text || ""));
        if (site) return { date: site[1], time: site[2] };
      }
      const marcou = Boolean(e.booked_event_id) || String(linha.ai_intent || "") === "reagendar";
      if (!marcou) continue;
      const date = String(e.date || "").trim();
      const time = String(e.time || "").trim();
      return date && time ? { date, time } : null;
    }
  } catch (e) {
    console.warn(`[marcacaoRecenteDaConversa] error: ${(e as Error).message}`);
  }
  return null;
}

export function validateBookingDate(
  startDate: string, // canonical "YYYY-MM-DD HH:mm"
  opts?: { businessOpenHour?: number; businessCloseHour?: number },
): { allowed: boolean; reason?: string; patientMessage?: string } {
  const openH = opts?.businessOpenHour ?? 8;
  const closeH = opts?.businessCloseHour ?? 18;
  if (!startDate || !/^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}/.test(startDate)) {
    return { allowed: true }; // can't parse — let downstream handle it
  }
  const [datePart, timePart] = startDate.split(" ");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  // Construct in São Paulo TZ (Brazil): use UTC date constructor to avoid local TZ skew
  // Day-of-week: 0=Sunday, 6=Saturday
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  if (dow === 0 || dow === 6) {
    return {
      allowed: false,
      reason: "blocked_weekend_booking",
      patientMessage:
        "Não fazemos atendimento aos sábados e domingos. Pode me passar uma data em dia útil (segunda a sexta) que eu confiro a agenda real pra você?",
    };
  }
  if (hh < openH || hh >= closeH) {
    return {
      allowed: false,
      reason: `blocked_outside_business_hours (${hh}h fora de ${openH}h-${closeH}h)`,
      patientMessage:
        `Nosso horário de atendimento é das ${openH}h às ${closeH}h. Pode me sugerir um horário dentro dessa faixa que eu confiro a agenda?`,
    };
  }
  return { allowed: true };
}

// As regras de atendimento humano moraram aqui por um tempo; foram para
// _shared/atendimento.ts quando o cron human-transfer-timeout passou a precisar
// das mesmas funções. Re-exportadas para não quebrar quem já importava daqui.
export { exigeRespostaDaAtendente, prazoDeRespostaEmMinutos, pertoDoEncerramento, FRASE_ENCERRAMENTO } from "../_shared/atendimento.ts";

// ─────────────────────────────────────────────────────────────────────────────
// COMBUSTÍVEL DO DISJUNTOR: só conta o que foi FALHA DE VERDADE (auditoria 01/09)
// ─────────────────────────────────────────────────────────────────────────────
// O disjuntor #1 conta toda saída rotulada 'unknown' (3 em 10min → transfere).
// Mas o classificador rotula 'unknown' tanto o que ele não entendeu quanto a
// resposta contextual perfeita a uma pergunta que a própria Julia fez. Resultado
// medido: 5 disparos em 7 dias, 5 falsos positivos.
//
// O caso Yvo (31/08), linha por linha — as cinco respostas antes do disparo:
//   15:40  "Boa tarde, Yvo! 👋 Eu sou a Julia..."
//   15:41  "Aqui na CBT Ortopedia somos uma clínica especializada..."
//   15:42  "De nada! Se precisar de qualquer suporte..."
//   15:43  "Entendo perfeitamente, Yvo! Uma pena não termos encaixe para amanhã..."
//   15:44  "Por nada, Yvo! Se precisar de algo, estamos por aqui."
//   15:44  DISPAROU — e engoliu "Se houver desistência amanhã, me chame, quem sabe?"
// Cinco respostas boas viraram combustível, e o pedido de lista de espera morreu.
//
// A separação é o TEXTO que saiu: se a Julia respondeu de verdade, não houve
// falha para acumular. Só conta quando ela disse, de uma forma ou de outra, que
// não conseguiu ajudar.
//
// A mensagem do PRÓPRIO disjuntor entra na lista de propósito: ela é persistida
// como 'unknown' para manter o contador armado e evitar o dente-de-serra do caso
// Alessandra (176 mensagens). Tirá-la daqui desarmaria essa trava em silêncio.
const FALHA_DE_VERDADE_RE = [
  /dificuldade\s+pra\s+te\s+ajudar/i,        // a mensagem do próprio disjuntor
  /dificuldade\s+t[ée]cnica/i,               // FALLBACK do sanitizeReply e do helpers
  /n[ãa]o\s+(consegui|entendi)\s+(entender|te\s+ajudar|o\s+que)/i,
  /pode\s+repetir\s+(por\s+favor|de\s+outro\s+jeito)/i,
  /n[ãa]o\s+tenho\s+essa\s+informa[çc][ãa]o/i,
];

/**
 * Esta resposta da Julia é uma FALHA (combustível do disjuntor) ou foi uma
 * resposta de verdade que só ficou mal rotulada?
 *
 * `true`  → a Julia disse que não conseguiu ajudar. Conta.
 * `false` → respondeu com conteúdo. Não conta, por mais que o rótulo diga unknown.
 */
export function respostaFoiFalha(texto: unknown): boolean {
  const t = String(texto || "");
  if (!t.trim()) return true; // saída vazia é falha, e das piores
  return FALHA_DE_VERDADE_RE.some((re) => re.test(t));
}

// ─────────────────────────────────────────────────────────────────────────────
// LINK DO GOOGLE MAPS SEMPRE O CADASTRADO (15/09)
// ─────────────────────────────────────────────────────────────────────────────
// A resposta ao paciente passou para o GPT-5.6 Luna. No teste de 13/09, com o
// prompt no tamanho real da produção, ele copiou o link do mapa com o ÚLTIMO
// CARACTERE a menos em 7 de 12 respostas: `…JW5b7` virou `…JW5b` — link quebrado
// para quem está tentando chegar à clínica. O link chegava inteiro na entrada;
// o erro é de cópia do modelo, e só aparece com contexto grande (com prompt curto
// acertou 6 de 6).
//
// Não dá para pedir ao modelo que copie direito. Dá para não depender dele: todo
// link curto do Maps que aparecer na resposta vira o link cadastrado da clínica.
// A clínica tem um endereço só, então não há link "certo" diferente do oficial.

/**
 * Troca qualquer link curto do Google Maps no texto pelo link oficial da clínica.
 * Sem link oficial válido, devolve o texto intacto.
 */
export function corrigirLinkDoMapa(texto: string, linkOficial?: string | null): string {
  if (typeof texto !== "string" || !texto) return texto;
  const oficial = String(linkOficial || "").trim();
  if (!/^https?:\/\/\S+$/.test(oficial)) return texto;
  return texto.replace(
    /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/[A-Za-z0-9_-]*/g,
    (achado) => (achado === oficial ? achado : oficial),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// A PARTIR DAS 17H30, A PROMESSA DE ATENDENTE VIRA A FRASE DO DONO (15/09)
// ─────────────────────────────────────────────────────────────────────────────
// Ver FRASE_ENCERRAMENTO em _shared/atendimento.ts. Aqui é o texto: o TRECHO que
// promete gente ("vou te transferir", "já passei para a Lidiane", "em instantes
// nossa equipe já vai te atender") vira a frase do dono, e o "Só um instante!"
// que vinha junto sai — ele só existia para a promessa.
//
// Troca o trecho, não a mensagem: o que vem ANTES na mesma frase fica ("Como se
// trata de infiltração, vou tentar passar para a Lidiane..."), e o que vem depois
// de um travessão também ("... antes do encerramento do atendimento — se você
// quiser remarcar, é só me dizer"). Se a promessa citava uma atendente, o nome
// fica: quem cuida de infiltração e cirurgia é informação útil para o paciente.
//
// Ensaiado nas 115 mensagens reais da Julia nessa janela em 21 dias. A primeira
// versão quebrava "Dr. Hugo" como fim de frase ("...do atendimento. Hugo para o
// dia 18/09.") e deixava passar "ela vai te responder por aqui" logo depois da
// troca — os dois viraram teste.
//
// Não mexe em: oferecimento ("se preferir falar com um atendente, é só me pedir"
// não é promessa); frase sem gente do outro lado ("vou te passar os horários",
// "já vou transferir sua consulta para o dia 14"); mensagem que já diz quando a
// equipe responde ("encerra às", "equipe volta em", "amanhã de manhã").
//
// FORA DO EXPEDIENTE (15/09, caso Cristiano): da noite até 7h30 e no fim de
// semana, a mesma troca usa fraseForaDoExpediente — "Vou deixar seu caso com a
// nossa equipe — o atendimento de hoje já encerrou, então te respondem amanhã de
// manhã." Durante o expediente (7h30–17h30) nada muda.

// "ela" só conta como gente quando vem com verbo de promessa ("já estou
// encaminhando sua mensagem para ela", Fabio 08/09); "dela" não é "ela".
const ALVO_HUMANO_RE = /(atendente|equipe|colega|recep[çc][ãa]o|pessoa|humano|algu[ée]m|lidiane|v[âa]nia|glaucia|la[ií]z|mardila|(?<![\p{L}])elas?(?![\p{L}]))/iu;
// Promessa de resposta que não começa por "eu": "em instantes nossa equipe já vai
// te atender", "ela vai te responder por aqui". PROMESSA_DE_HUMANO_RE não cobre.
const PROMESSA_DE_RESPOSTA_RE = /em\s+instantes|j[áa]\s+j[áa]|(equipe|atendentes?|colegas?|ela|elas)\s+(j[áa]\s+)?(vai|v[ãa]o|ir[áa])\s+(te\s+)?(atender|responder|retornar|continuar)(?![\p{L}])|(equipe|atendentes?|colegas?|ela|elas)\s+(j[áa]\s+)?(entra|entram|vai\s+entrar|v[ãa]o\s+entrar|entrar[áa])\s+em\s+contato/iu;
const SO_ESPERA_RE = /^[\s\p{Extended_Pictographic}️]*(s[óo]\s+)?(aguardar\s+)?(um|uns)\s+(instante|momento|minutinho)s?(,?\s*por\s+favor)?[\s!.…\p{Extended_Pictographic}️]*$/iu;
// Fim de frase — menos depois de abreviação ("Dr. Hugo", "Sra. Keiko").
const FIM_DE_FRASE_RE = /((?<=[.!?…])(?<!\b(?:Dr|Dra|Sr|Sra|Srta|Prof|Profa|Av)\.)\s+)/u;
const NOMES_NA_PROMESSA: Array<[string, string]> = [
  ["lidiane", "Lidiane"], ["vania", "Vânia"], ["glaucia", "Glaucia"], ["laiz", "Laiz"], ["mardila", "Mardila"],
];

/** Onde começa a promessa de gente neste trecho, ou -1. */
function inicioDaPromessa(trecho: string): number {
  if (!ALVO_HUMANO_RE.test(trecho)) return -1;
  const a = PROMESSA_DE_HUMANO_RE.exec(trecho);
  const b = PROMESSA_DE_RESPOSTA_RE.exec(trecho);
  const ids = [a?.index, b?.index].filter((x): x is number => typeof x === "number");
  return ids.length ? Math.min(...ids) : -1;
}

/** Quebra mantendo o separador que seguia cada pedaço. */
function emPedacos(texto: string, sep: RegExp): Array<{ t: string; sep: string }> {
  const partes = texto.split(sep);
  const out: Array<{ t: string; sep: string }> = [];
  for (let i = 0; i < partes.length; i += 2) out.push({ t: partes[i], sep: partes[i + 1] ?? "" });
  return out;
}

/**
 * Das 17h30 às 18h15 (seg–sex), troca a promessa de atendimento humano pela frase
 * do dono; fora do expediente, pela versão da noite. Das 7h30 às 17h30, ou sem
 * promessa, devolve o texto intacto.
 */
export function avisoDeEncerramento(
  texto: string,
  agora: { diaDaSemana: number; hora: number; minuto: number; hojeISO?: string },
): string {
  if (typeof texto !== "string" || !texto.trim()) return texto;
  const noturno = !expedienteAberto(agora);
  if (!noturno && !pertoDoEncerramento(agora)) return texto;
  // Já diz quando a equipe responde: não repetir. "Como estamos fora do horário
  // comercial, assim que a equipe iniciar o expediente pela manhã eles te
  // responderão" (27/08 01h13) virava a frase da noite MAIS a frase original.
  if (/encerramento do atendimento|encerra às|equipe volta em|assim que voltarmos|amanh[ãa] de manh[ãa]|segunda-feira de manh[ãa]|hoje de manh[ãa]|pr[óo]ximo dia [úu]til|fora do hor[áa]rio|pela manh[ãa]|in[íi]cio do expediente|iniciar o expediente/i.test(texto)) {
    return texto;
  }

  const estado = { trocou: false, maos: false };
  const frasesSaida: Array<{ t: string; sep: string }> = [];

  for (const frase of emPedacos(texto, FIM_DE_FRASE_RE)) {
    const trechosSaida: Array<{ t: string; sep: string; dono?: boolean }> = [];
    for (const tr of emPedacos(frase.t, /(\s+[—–]\s+|;\s+)/)) {
      const ini = inicioDaPromessa(tr.t);
      if (ini >= 0) {
        if (tr.t.includes("🙏")) estado.maos = true;
        if (!estado.trocou) {
          estado.trocou = true;
          // Nome no próprio trecho; se o trecho só diz "para ela", o nome está antes
          // na mensagem ("...agendamento específico com a Lidiane. Já estou
          // encaminhando sua mensagem para ela").
          const acha = (x: string) => NOMES_NA_PROMESSA.find(([chave]) => stripAccents(x.toLowerCase()).includes(chave));
          const nome = acha(tr.t) || (/(?<![\p{L}])elas?(?![\p{L}])/iu.test(tr.t) ? acha(texto) : undefined);
          let dono = noturno
            ? fraseForaDoExpediente(agora, nome?.[1] ?? null)
            : nome ? FRASE_ENCERRAMENTO.replace("para um atendente", `para a ${nome[1]}`) : FRASE_ENCERRAMENTO;
          const antes = tr.t.slice(0, ini);
          if (/^[\s\p{Extended_Pictographic}\uFE0F]+$/u.test(antes)) {
            // só emoji antes ("😊 Já avisei a Vânia"): o emoji fica
            dono = antes + dono;
          } else if (/(,|\se)\s*$/u.test(antes) && antes.trim().length >= 3) {
            // o motivo ou o "recebi seu pedido e" ficam: "Recebi seu pedido e vou deixar..."
            dono = antes + dono.charAt(0).toLowerCase() + dono.slice(1);
          }
          trechosSaida.push({ t: dono, sep: tr.sep, dono: true });
        }
        continue;   // promessa repetida depois da troca: sai
      }
      if (estado.trocou && SO_ESPERA_RE.test(tr.t)) {
        if (tr.t.includes("🙏")) estado.maos = true;
        continue;
      }
      trechosSaida.push(tr);
    }
    if (!trechosSaida.length) continue;
    const t = trechosSaida
      .map((x, i) => {
        const ultimo = i === trechosSaida.length - 1;
        // a frase do dono termina em ponto; seguida de outro trecho, o ponto sai
        const corpo = !ultimo && x.dono && x.t.endsWith(".") ? x.t.slice(0, -1) : x.t;
        return corpo + (ultimo ? "" : (x.sep || " — "));
      })
      .join("");
    frasesSaida.push({ t, sep: frase.sep });
  }
  if (!estado.trocou) return texto;

  let r = frasesSaida.map((f, i) => f.t + (i < frasesSaida.length - 1 ? (f.sep || " ") : "")).join("").trim();
  if (estado.maos && !r.includes("🙏")) r += " 🙏";
  return r;
}

// ─────────────────────────────────────────────────────────────────────────────
// VOCATIVO ERRADO (23/09)
// ─────────────────────────────────────────────────────────────────────────────
// "Julia, para realizar seu cadastro..." — o paciente era o Rodrigo: o modelo
// pegou o nome da própria Julia (da apresentação dela) e chamou o paciente
// assim, duas vezes (23/09 18h09 e 18h10). Na véspera, a mãe que avisou
// "Bernardo está a caminho" ouviu "Tudo bem, Bernardo!" (22/09 15h26). A regra
// do dono (11/08) é "se não tiver um nome, não use nenhum" — o prompt já diz
// isso e o modelo às vezes desobedece; aqui é determinístico, na resposta final.
//
// Só tira VOCATIVO — o nome entre vírgula/exclamação no começo do parágrafo, ou
// depois de "Tudo bem,"/"Claro," —, nunca menção: "Eu sou a Julia, assistente
// virtual" e "o Dr. Hugo atende" ficam como estão. Nome de terceiro só conta
// quando o paciente o escreveu no meio da frase e em terceira pessoa ("para a
// Laura", "Bernardo está"); quem se apresenta ("aqui é o Bernardo") e o nome do
// próprio WhatsApp continuam valendo.
const _semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function _nomeComoRegex(nomeSemAcento: string): string {
  const vogais: Record<string, string> = { a: "[aáàâã]", e: "[eéê]", i: "[ií]", o: "[oóôõ]", u: "[uúü]", c: "[cç]" };
  return nomeSemAcento
    .split("")
    .map((ch) => vogais[ch] || ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("");
}

const _NAO_SAO_NOMES = new Set([
  "dr", "dra", "doutor", "doutora", "cbt", "ortopedia", "julia", "segunda", "terca", "quarta", "quinta", "sexta",
  "sabado", "domingo", "janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro",
  "outubro", "novembro", "dezembro", "bradesco", "sulamerica", "sul", "america", "porto", "seguro", "amil",
  "unimed", "hapvida", "omint", "mediservice", "gama", "care", "plus", "whatsapp", "pix",
]);

export function corrigirVocativo(
  texto: unknown,
  ctx: { interlocutores?: Array<unknown>; mensagemDoPaciente?: unknown } = {},
): string {
  let s = String(texto ?? "");
  if (!s) return s;
  const primeiros = new Set<string>();
  for (const n of ctx.interlocutores || []) {
    const p = _semAcento(String(n ?? "").trim()).split(/\s+/)[0];
    if (p) primeiros.add(p);
  }
  const original = String(ctx.mensagemDoPaciente ?? "");
  const msg = _semAcento(original);
  const ruins = new Set<string>();
  if (!primeiros.has("julia")) ruins.add("julia");
  for (const m of original.matchAll(/(?<![\p{L}])(\p{Lu}\p{Ll}{2,})(?![\p{L}])/gu)) {
    const antes = original.slice(0, m.index ?? 0).trimEnd();
    if (!antes || /[.!?\n]$/.test(antes)) continue; // começo de frase: maiúscula não prova nome
    const n = _semAcento(m[1]);
    if (primeiros.has(n) || _NAO_SAO_NOMES.has(n)) continue;
    if (new RegExp(`\\b(?:sou|aqui e|meu nome e|me chamo|quem fala e|falando)\\s+(?:o\\s+|a\\s+)?${n}\\b`).test(msg)) continue;
    const terceira = new RegExp(
      `\\b(?:o|a|meu|minha|do|da|pro|pra|para o|para a|com o|com a)\\s+${n}\\b|\\b${n}\\s+(?:esta|estara|vai|foi|tem|teve|precisa|chegou|ficou|machucou|chega|sente|sentiu|nao|ja|mora|trabalha)\\b`,
    );
    if (terceira.test(msg)) ruins.add(n);
  }
  for (const n of ruins) {
    const N = _nomeComoRegex(n);
    // "Julia, para..." / "Bernardo! Obrigada" no começo do parágrafo → sem o nome
    s = s.replace(
      new RegExp(`(^|\\n)([ \\t]*)${N}[ \\t]*[,!][ \\t]*(\\S)`, "giu"),
      (_m, a: string, b: string, c: string) => `${a}${b}${c.toUpperCase()}`,
    );
    // "Tudo bem, Bernardo!" → "Tudo bem!"
    s = s.replace(new RegExp(`,[ \\t]*${N}[ \\t]*([!.?])`, "giu"), "$1");
    // "Claro, Laura, vou" → "Claro, vou"
    s = s.replace(new RegExp(`,[ \\t]*${N}[ \\t]*,`, "giu"), ",");
  }
  return s;
}

// ─────────────────────────────────────────────────────────────────────────────
// RESGATE: a resposta que chega depois de 30 min pede desculpa uma vez (23/09)
// ─────────────────────────────────────────────────────────────────────────────
export const DESCULPA_PELA_DEMORA = "Desculpe a demora para te responder! 🙏";

export function comDesculpasPelaDemora(texto: unknown): string {
  const s = String(texto ?? "");
  if (!s.trim()) return s;
  if (/desculp\w*\s+(?:a|pela)\s+demora/i.test(s)) return s;
  const saudacao = /^((?:Bom dia|Boa tarde|Boa noite|Ol[áa]|Oi)[^\n]*\n\n)/i.exec(s);
  if (saudacao) return `${saudacao[1]}${DESCULPA_PELA_DEMORA}\n\n${s.slice(saudacao[1].length)}`;
  return `${DESCULPA_PELA_DEMORA}\n\n${s}`;
}

// ───────────────────────────────────────
// A JULIA NÃO CONFIRMA AUTORIZAÇÃO (03/11/2026, pedido do dono)
// ───────────────────────────────────────
// Rozania (30/10): "Saiu a autorização da minha infiltração" → "que bom que a autorização
// da sua infiltração saiu!". A guia estava em análise, e ela mostrou a mensagem à clínica
// como prova. Em 60 dias (83 respostas que falam de autorização) foram 7 assim: "A
// infiltração já foi autorizada" (Lucia), "a guia já está autorizada na recepção", "Fico
// feliz que a autorização da sua esposa já tenha sido liberada"... Quem confirma é o PDF
// Visco (Liberados) ou a equipe. A frase que afirma vira o texto neutro; a que só promete
// conferir ("a Lidiane vai verificar se foi liberada") fica.
export const TEXTO_EQUIPE_CONFERE_AUTORIZACAO = "A nossa equipe vai conferir a autorização e seguir com você por aqui.";

const _AUT_SUBST = "(autorizac\\w*|guias?|infiltrac\\w*|procedimentos?|cirurgias?|aplicac\\w*)";
const _AUT_VERBO = "(liberad\\w*|autorizad\\w*|aprovad\\w*)";
const AFIRMA_AUTORIZACAO_RES = [
  new RegExp(`\\b(que bom|fico feliz|otimo|perfeito|maravilha)\\b[^.!?]{0,80}\\b${_AUT_SUBST}\\b[^.!?]{0,50}\\b(sai[ur]|sairam|${_AUT_VERBO})\\b`),
  new RegExp(`\\b(que bom|fico feliz|otimo|maravilha)\\b[^.!?]{0,30}\\b${_AUT_VERBO}\\b`),
  new RegExp(`\\b${_AUT_SUBST}\\b[^.!?]{0,40}\\b(foi|foram|esta|estao|ficou|ficaram|sido)\\s+(ja\\s+)?${_AUT_VERBO}\\b`),
];
// antes do trecho que afirma: é pergunta, promessa de conferir, condição ou o que o paciente disse
const _AUT_NAO_AFIRMA_RE =
  /\b(verificar|verifica|confirmar|confirma|conferir|confere|checar|saber|consultar|ver|olhar)\b|\bse\s+(a|o|as|os|sua|seu|suas|seus|ja|foi|esta)\b|\b(assim que|quando|caso|ate que)\b|\b(voce|vc)\s+(comentou|disse|falou|informou|mencionou)\b|\bnao\b/;

const _COMEMORACAO_RE = /^\s*(que bom|que otimo|que maravilha|otima noticia|boa noticia|maravilha|otimo)\b[^.!?]{0,25}[!.]\s*$/;

function afirmaAutorizacao(frase: string): boolean {
  const t = stripAccents(frase.toLowerCase());
  for (const re of AFIRMA_AUTORIZACAO_RES) {
    const m = re.exec(t);
    if (m && !_AUT_NAO_AFIRMA_RE.test(t.slice(0, m.index))) return true;
  }
  return false;
}

/** Troca a frase que afirma autorização pelo texto neutro (uma vez); com a liberação conferida, não mexe. */
export function naoConfirmaAutorizacao(resposta: string, liberacaoConferida: boolean): string {
  if (liberacaoConferida || !resposta) return resposta;
  let trocou = false;
  const partes = resposta.split(/(?<=[.!?])(\s+)/);
  const saida: string[] = [];
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i];
    if (/^\s+$/.test(p) || !afirmaAutorizacao(p)) {
      saida.push(p);
      continue;
    }
    if (!trocou) {
      // "Que bom, Marcio!" / "Ótima notícia, Bruno!" logo antes também comemoram a autorização
      const anterior = saida.length >= 2 ? saida[saida.length - 2] : "";
      if (/^\s+$/.test(saida[saida.length - 1] ?? "") && _COMEMORACAO_RE.test(stripAccents(anterior.toLowerCase()))) {
        saida.splice(saida.length - 2, 2);
      }
      saida.push(TEXTO_EQUIPE_CONFERE_AUTORIZACAO);
    }
    else if (/^\s+$/.test(partes[i + 1] ?? "")) i++;
    trocou = true;
  }
  return saida.join("").trim();
}

// A LIDIANE NÃO RECEBE A TRANSFERÊNCIA (03/11, pedido do dono; caso Mauri 30/10).
// Desde 30/08 toda transferência vai para os pendentes, sem dona — mas o script e o
// prompt ainda mandavam dizer "estou te encaminhando para a Lidiane". O Mauri ouviu
// isso, o ticket ficou na fila e a Lidiane só achou o caso procurando. Em 30 dias,
// 93 respostas da Julia citaram a Lidiane; quase todas prometiam passar para ela.
// Agora a resposta diz "a nossa equipe". Fica o nome só quando a ficha está mesmo
// com ela (caso longo: "a mensagem ficou com a Lidiane", com ela dona do ticket).
//
// A VÂNIA TAMBÉM (03/11, pedido do dono): a cirurgia segue sendo dela, mas a
// transferência cai nos mesmos pendentes — "vou encaminhar para a Vânia" era a mesma
// promessa falsa (75 respostas em 30 dias). A Vânia é nome comum de paciente, então
// só sai com artigo ("a Vânia", "para a Vânia", "da Vânia"): "Vânia, sua consulta…" e
// "confirmar a consulta para Vania?" são a paciente. E nenhuma das duas é trocada
// quando é o nome de alguém da conversa (WhatsApp, quem escreve, paciente).
const _ATENDENTES_DA_FILA: Array<{ chave: string; prep: RegExp; solto: RegExp }> = [
  {
    chave: "lidiane",
    prep: /(?<![\p{L}])(para|pra|com|pela|da|de|à)\s+(?:a\s+)?lidiane(?![\p{L}])/giu,
    solto: /(?<![\p{L}])(?:(a)\s+)?lidiane(?![\p{L}])/giu,
  },
  {
    chave: "vania",
    prep: /(?<![\p{L}])(para\s+a|com\s+a|pra|pela|da|à)\s+v[aâ]nia(?![\p{L}])/giu,
    solto: /(?<![\p{L}])(a)\s+v[aâ]nia(?![\p{L}])/giu,
  },
];

function _semAcentoMin(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Troca "a Lidiane"/"a Vânia" por "a nossa equipe". Não mexe na que está com a
 *  ficha (`fichaCom`), nem em nome que é de alguém da conversa (`pessoas`). */
export function semNomeDeAtendente(
  resposta: string,
  opts: { fichaCom?: string | null; pessoas?: Array<unknown> } = {},
): string {
  let s = String(resposta ?? "");
  const dona = _semAcentoMin(String(opts.fichaCom ?? "")).split(/\s+/)[0];
  const pessoas = (opts.pessoas || []).map((p) => _semAcentoMin(String(p ?? "")));
  const prep: Record<string, string> = { da: "da", de: "da", pela: "pela", "à": "à", pra: "pra" };
  for (const a of _ATENDENTES_DA_FILA) {
    if (!_semAcentoMin(s).includes(a.chave) || dona === a.chave) continue;
    if (pessoas.some((p) => new RegExp(`(^|[^a-z])${a.chave}([^a-z]|$)`).test(p))) continue;
    // Nome em negrito é cadastro de paciente ("Esse CPF está no cadastro de *Vania…*").
    if (new RegExp(`\\*\\s*${a.chave}`).test(_semAcentoMin(s))) continue;
    s = s
      .replace(a.prep, (_m, p: string) => {
        const p1 = p.replace(/\s+a$/i, "");
        const base = prep[p1.toLowerCase()] ?? `${p1} a`;
        return `${p[0] === p[0].toUpperCase() ? base[0].toUpperCase() + base.slice(1) : base} nossa equipe`;
      })
      .replace(a.solto, (_m, _art: string | undefined, off: number, t: string) =>
        off === 0 || /[.!?]\s*$/.test(t.slice(0, off)) ? "A nossa equipe" : "a nossa equipe");
  }
  return s;
}

/** A instrução que a Julia recebeu traz a liberação conferida no PDF Visco? */
export function temLiberacaoConferida(...textos: unknown[]): boolean {
  return textos.some((t) => String(t ?? "").includes(MARCA_LIBERACAO_CONFERIDA));
}

// INFILTRAÇÃO JÁ LIBERADA NÃO PEDE DOCUMENTO (08/12, relatório de 07/12: Ricardo Henrique, Carol
// Prado, Amanda e Lori responderam ao aviso de liberação e ouviram "pode enviar carteirinha, RG e
// laudo"; a Carol respondeu "o último laudo já está com vocês"). A instrução da liberação conferida
// diz "NÃO peça carteirinha, documento nem laudo", mas a instrução geral da infiltração manda
// oferecer o envio "do que ainda faltar", e o modelo às vezes segue a segunda: 6 das 92 respostas
// com a liberação conferida em 60 dias. Aqui é determinístico: se a resposta pede ou oferece o
// envio de documento, sai o texto pronto. Sem a liberação conferida, nada muda.
export const TEXTO_LIBERADA_SEM_DOCUMENTO =
  "Sua infiltração já está liberada, então não precisa enviar nenhum documento. 😊 " +
  // "Estou te encaminhando" de propósito: é a redação que `avisoDeEncerramento` reconhece (às 17h30 e à
  // noite vira a frase do dono) — a transferência já aconteceu neste fluxo (`transferred_infiltracao`).
  "Estou te encaminhando para a nossa equipe, que segue com o agendamento do procedimento por aqui.";
// só "documento": nas 6 respostas reais a palavra estava lá ("documento pessoal", "algum documento");
// "carteirinha" e "laudo" sozinhos saíram por não terem caso que os exigisse.
const _DOC_DA_INFILTRACAO_RE = /\bdocumentos?\b/;
const _PEDE_ENVIO_RE = /\bpode(ra)?\s+enviar\b/;

/** Com a liberação conferida, a resposta que pede (ou oferece) o envio de documento vira o texto pronto. */
export function semPedidoDeDocumentoNaLiberada(resposta: string, liberacaoConferida: boolean): string {
  if (!liberacaoConferida || !resposta) return resposta;
  const pede = String(resposta).split(/(?<=[.!?])\s+|\n+/).some((frase) => {
    const t = stripAccents(frase.toLowerCase());
    return _DOC_DA_INFILTRACAO_RE.test(t) && _PEDE_ENVIO_RE.test(t);
  });
  return pede ? TEXTO_LIBERADA_SEM_DOCUMENTO : resposta;
}

// ───────────────────────────────────────
// O MODELO SÓ AFIRMA O QUE A AÇÃO FEZ (15/11/2026)
// ───────────────────────────────────────
// Dani (11/11 07:54): escreveu "Sair" depois de recusar uma vaga da lista de espera. A
// mensagem virou `unknown`, nenhuma ação rodou e o modelo respondeu "Removi você da lista
// de espera do Dr. Cristian". Ela continuou na fila e recebeu mais quatro ofertas. A mesma
// família aparece em quase todo relatório desde setembro: "vou te incluir na fila",
// "localizei seu cadastro pelo nome", "já deixei a equipe avisada", "Verifiquei seu
// cadastro e está tudo certo" depois de o paciente só dizer o nome (11 em 60 dias).
//
// Regra: cada verbo de coisa feita tem uma ação que o sustenta (intenção + resultado). Sem
// ela, a frase sai — ou a resposta inteira vira a passagem para a equipe, que a rede da
// promessa cumpre de verdade. Marcação e remarcação ficam com a guarda de confirmação
// falsa, que já olha a marcação recente. Replay em 5.804 respostas de 60 dias: 17 mudam,
// as 17 afirmações falsas.
export const TEXTO_ACAO_NAO_FEITA =
  "Isso eu não consigo resolver por aqui. 🙏 Vou passar para a nossa equipe, que cuida disso com você.";

type AcaoDaMensagem = { intent: string; status: string };
type RegraDeAfirmacao = {
  nome: string;
  re: RegExp;
  /** a ação desta mensagem sustenta a frase? */
  sustenta: (a: AcaoDaMensagem) => boolean;
  /** "frase": tira só a frase; "tudo": a resposta inteira vira a passagem para a equipe */
  troca: "frase" | "tudo";
};

const _CONSULTA_AO_CADASTRO = new Set(["agendar", "cadastrar", "reagendar", "confirmar", "consultar", "cancelar", "entrar_lista_espera", "solicitar_infiltracao"]);
const REGRAS_DE_AFIRMACAO: RegraDeAfirmacao[] = [
  {
    nome: "saiu_da_lista",
    re: /\b(removi|retirei|tirei|exclui)\b[^.!?]{0,40}\b(lista|fila)\b|\bvoce (nao esta mais|ja saiu|saiu) (na|da) (lista|fila)\b/,
    sustenta: (a) => a.intent === "sair_lista_espera",
    troca: "tudo",
  },
  {
    nome: "entrou_na_lista",
    re: /\b(coloquei|inclui|adicionei|inseri)\b[^.!?]{0,50}\b(lista|fila) de espera\b|\b(vou|irei) (te |lhe |voce )?(colocar|incluir|adicionar|inserir)[^.!?]{0,40}\b(lista|fila) de espera\b/,
    sustenta: (a) => ["entrar_lista_espera", "confirmar_periodo_espera", "recusar_vaga_espera"].includes(a.intent),
    troca: "tudo",
  },
  {
    nome: "cancelou",
    re: /\b(cancelei|desmarquei)\b/,
    sustenta: (a) => a.intent === "cancelar" && a.status === "success",
    troca: "tudo",
  },
  {
    nome: "cadastro",
    re: /(?<!\bnao )\b(localizei|encontrei|achei)\b[^.!?]{0,30}\bcadastro\b|\bverifiquei (o |seu |teu )?cadastro\b|\b(atualizei|alterei|corrigi)\b[^.!?]{0,40}\b(cadastro|convenio|plano|dados|telefone|email)\b/,
    sustenta: (a) => _CONSULTA_AO_CADASTRO.has(a.intent),
    troca: "frase",
  },
  {
    nome: "avisou_equipe",
    re: /\b(avisei|informei|comuniquei|notifiquei)\b[^.!?]{0,40}\b(equipe|recepcao|medico|doutor|dr|atendente)\b|\b(equipe|recepcao)\b[^.!?]{0,20}\bja esta (ciente|avisada|informada)\b/,
    sustenta: (a) => a.intent === "falar_com_atendente" || /^transferred/.test(a.status),
    troca: "tudo",
  },
  {
    nome: "enviou",
    re: /\b(enviei|mandei)\b[^.!?]{0,40}\b(e-?mail|documento|guia|laudo|nota fiscal|recibo|atestado|boleto|receita)\b/,
    sustenta: () => false,
    troca: "tudo",
  },
  // LEVAR AO MÉDICO (26/11, Nadja e Marcelo 25/11: "Já encaminhei os dois laudos para o Dr. Luiz"
  // e "Sim, os exames foram direcionados para o Dr. Luiz" — quem leva ao médico é a equipe, e
  // ninguém tinha feito). A Julia nunca entrega nada ao médico; "encaminhei para a equipe" fica.
  // 60 dias: 5 respostas, as 5 falsas.
  {
    nome: "levou_ao_medico",
    re: /\b(encaminhei|enviei|repassei|direcionei|mandei|levei|entreguei)\b[^.!?]{0,60}?\b(para [oa] |ao |a )(dr|dra|doutor|doutora|medico|medica)\b|\b(foi|foram) (encaminhad|enviad|repassad|direcionad|levad)[oa]s? (para [oa] |ao |a )(dr|dra|doutor|doutora|medico|medica)\b|\bja (esta|estao) com o (dr|medico|doutor)\b/,
    sustenta: () => false,
    troca: "tudo",
  },
];

/** Qual afirmação a resposta faz sem a ação por trás? null = nenhuma. */
export function afirmacaoSemAcao(resposta: unknown, acao: AcaoDaMensagem): RegraDeAfirmacao | null {
  const t = stripAccents(String(resposta ?? "").toLowerCase());
  if (!t) return null;
  for (const regra of REGRAS_DE_AFIRMACAO) if (!regra.sustenta(acao) && regra.re.test(t)) return regra;
  return null;
}

/** Aplica a regra: tira a frase que afirma, ou troca a resposta pela passagem para a equipe. */
export function semAfirmacaoDeAcaoNaoFeita(resposta: string, acao: AcaoDaMensagem): string {
  let texto = resposta;
  for (let volta = 0; volta < 4; volta++) {
    const regra = afirmacaoSemAcao(texto, acao);
    if (!regra) return texto;
    if (regra.troca === "tudo") return TEXTO_ACAO_NAO_FEITA;
    const partes = texto.split(/(?<=[.!?✅])(\s+)/);
    const fica = partes.filter((p) => /^\s+$/.test(p) || !regra.re.test(stripAccents(p.toLowerCase())));
    texto = fica.join("").replace(/\s{2,}/g, " ").trim();
    if (texto.replace(/[^\p{L}]/gu, "").length < 12) return "Como posso te ajudar? 😊";
  }
  return texto;
}

/** Aviso ao modelo quando a mensagem não executou nada: a origem da afirmação falsa. */
export const AVISO_NENHUMA_ACAO =
  "- ⚠️ NESTA MENSAGEM O SISTEMA NÃO EXECUTOU NENHUMA AÇÃO: nada foi marcado, remarcado, cancelado nem confirmado; ninguém entrou ou saiu de lista de espera; nenhum cadastro foi localizado, verificado ou alterado; nenhum documento foi enviado e a equipe NÃO foi avisada. É PROIBIDO dizer que fez qualquer uma dessas coisas, e também prometer que vai fazer e voltar (\"já te confirmo\", \"vou verificar e te aviso\"). Se o paciente pediu algo assim, diga que vai passar para a nossa equipe.";

/** A ação desta mensagem não fez nada no sistema? (dúvida respondida pelo modelo, ou só o nome recebido) */
export function nenhumaAcaoFoiFeita(acao: AcaoDaMensagem): boolean {
  return acao.status === "unknown_intent" || acao.intent === "unknown" || acao.intent === "identificar_por_nome";
}

// ─────────────────────────────────────────────────────────────────────────────
// SAUDAÇÃO PARAFRASEADA APAGAVA A RESPOSTA (09/12/2026, relatório de 08/12 item 5: Marina 15h00,
// "Meu pai queria saber se ele pode tomar alguma medicação pada dor", recebeu só "Oi! 👋 Eu sou a
// Julia… Como posso te ajudar?" e teve de pedir atendente). A troca da saudação parafraseada pelo
// greeting_template (P1 de 15–19/06) trocava a resposta INTEIRA sempre que ela tinha "eu sou" +
// "Julia/assistente" + "ajuda/agendamento/dúvida" — com o conteúdo junto. O marcador que devia
// poupar a resposta certa ficava vazio na CBT (nenhuma palavra do modelo tem duas maiúsculas e 5
// letras), então a troca valia para tudo. Em 60 dias, 66 respostas viraram a saudação; em 10 o
// paciente tinha perguntado algo (convênio SulAmérica ×2, OMINT, Porto, "ainda não fiz os exames,
// qual sua recomendação", a medicação da Marina). Agora saem só as frases de saudação; se sobra
// conteúdo, ele vai (a apresentação oficial é posta depois pela saudação de primeiro contato,
// `buildColdOpenGreeting`, quando a conversa está fria); se não sobra, vai o modelo, como antes.
// ─────────────────────────────────────────────────────────────────────────────
const _APRESENTACAO_RE = /\b(eu\s+sou|sou\s+a|me\s+chamo)\b/i;
const _NOME_DA_JULIA_RE = /\b(julia|assistente|virtual)\b/i;
const _OFERTA_DE_AJUDA_RE = /\b(ajud[aá]|agendamento|d[uú]vida)\b/i;
const _FRASE_DE_OFERTA_RE =
  /^(?:(?:como|em\s+que)\s+posso\s+(?:te\s+|lhe\s+)?ajudar|posso\s+(?:te\s+|lhe\s+)?ajudar\s+com\s+agendamentos?|se\s+preferir\s+falar\s+com\s+(?:um|uma)\s+atendente)/iu;
const _SO_CUMPRIMENTO_RE =
  /^(?:oi+|ol[aá]|bom\s+dia|boa\s+tarde|boa\s+noite|tudo\s+bem)(?:[\s,]+[\p{Lu}][\p{L}]*){0,3}$/u;

function _fraseDeSaudacao(frase: string): boolean {
  const s = frase.replace(/^[^\p{L}]+/u, "").replace(/[^\p{L}]+$/u, "");
  if (_APRESENTACAO_RE.test(s) && _NOME_DA_JULIA_RE.test(s)) return true;
  if (_FRASE_DE_OFERTA_RE.test(s)) return true;
  return _SO_CUMPRIMENTO_RE.test(s.replace(/^(\p{L})/u, (c) => c.toLowerCase()));
}

export function semSaudacaoParafraseada(resposta: string, modelo: string | null | undefined): string {
  const r = String(resposta ?? "");
  const tpl = String(modelo ?? "").trim();
  if (tpl.length <= 10) return r;
  if (!(_APRESENTACAO_RE.test(r) && _NOME_DA_JULIA_RE.test(r) && _OFERTA_DE_AJUDA_RE.test(r))) return r;
  const resto = r
    .split("\n")
    .map((linha) => linha.split(/(?<=[.!?])\s+/).filter((f) => !_fraseDeSaudacao(f)).join(" ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (resto.replace(/[^\p{L}]/gu, "").length < 15) return tpl;
  return resto;
}
