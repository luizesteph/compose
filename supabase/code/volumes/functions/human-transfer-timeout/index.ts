// Cron function: checks pending_human_transfers and reassigns or expires
// transfers where the human didn't respond within the configured timeout.
//
// Triggered by pg_cron every 1-2 minutes. Idempotent (safe to run twice).
//
// Logic:
// 1. Fetch all pending_human_transfers with expected_response_by <= now()
// 2. For each row:
//    a. Re-fetch online attendants for the clinic
//    b. Run selectAttendant() excluding previous_attendants + current
//    c. If new candidate available AND attempts_count < max_reassignment_attempts:
//       - Call transferTicketToHuman to AvanceAI with new attendantId
//       - Update row with new attendant, status stays 'pending', expected_response_by extended
//       - Insert routing_log entry with reason "timeout_reassignment"
//    d. If no candidates left OR reached max attempts:
//       - Mark status='expired', resolved_reason='no_more_candidates' or 'max_attempts_reached'
//       - Insert routing_log entry for audit

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  exigeRespostaDaAtendente,
  prazoDeRespostaEmMinutos,
  prazoDaDevolucao,
  menorPrazoDaDevolucao,
  instanteEmQuePegouAFicha,
  inicioDoPrazoDaDevolucao,
  JANELA_CONVERSA_ATIVA_MIN,
  decideLiberarFicha,
  quemFalouPorUltimo,
  expedienteAberto,
  minutosParado,
  telefoneDasMensagens,
  pertoDoEncerramento,
  FRASE_ENCERRAMENTO,
  LIMITES_PADRAO_DA_FICHA,
  type LimitesDaFicha,
  atendenteDeCasoLongo,
  atendentesForaHoje,
  decideNovaIdaAFila,
  desdeJanelaCasoLongo,
  FILTRO_GATILHOS_SEM_MOVIMENTO,
  decidirResgate,
  MARCA_RESGATADA,
} from "../_shared/atendimento.ts";
import { classificarUrgencia, dorDoPaciente } from "../whatsapp-webhook/helpers.ts";
import { atendenteDesativada } from "../whatsapp-webhook/avanceai.ts";

import { chamadaDeCronAutorizada } from "../_shared/cron.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

type AttendantUser = { id: any; name: string; online?: boolean; status?: string; profile?: string; role?: string };

async function fetchOnlineAttendants(baseUrl: string, apiId: string, bearerToken: string, excludeNames: string[] = []): Promise<{ all: AttendantUser[]; online: AttendantUser[] }> {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${baseUrl}/v2/api/external/${apiId}/listUsers`, {
      method: "GET",
      headers: { Authorization: `Bearer ${bearerToken}` },
      signal: ctrl.signal,
    }).finally(() => clearTimeout(tid));
    if (!res.ok) return { all: [], online: [] };
    const data: any = await res.json();
    let users: AttendantUser[] = [];
    if (Array.isArray(data)) users = data;
    else if (Array.isArray(data?.users)) users = data.users;
    else if (Array.isArray(data?.data)) users = data.data;
    let nonAdmin = users.filter((u) => String((u as any).profile || (u as any).role || "").toLowerCase() !== "admin");
    // Drop users disabled/inactive in AvanceAI
    nonAdmin = nonAdmin.filter((u: any) => !atendenteDesativada(u));
    // Drop vacationing attendants
    if (excludeNames.length > 0) {
      nonAdmin = nonAdmin.filter((u) => {
        const n = stripAccents(String(u.name || "").toLowerCase().trim());
        return !excludeNames.some((v) => n === v || n.includes(v) || v.includes(n));
      });
    }
    const online = nonAdmin.filter((u) => {
      if ((u as any).online === false) return false;
      if (typeof (u as any).status === "string" && String((u as any).status).toLowerCase() === "offline") return false;
      return true;
    });
    return { all: nonAdmin, online };
  } catch {
    return { all: [], online: [] };
  }
}

function parseVacationNames(customNotes?: string | null): string[] {
  if (!customNotes) return [];
  const match = customNotes.match(/Atendentes\s+de\s+F[eé]rias\s*:\s*([^\n]+)/i);
  if (!match) return [];
  return match[1]
    .split(",")
    .map((n) => stripAccents(n.trim().replace(/[*_`.;]/g, "").trim().toLowerCase()))
    .filter(Boolean);
}


async function transferTicket(baseUrl: string, apiId: string, bearerToken: string, phone: string, userId: any): Promise<boolean> {
  try {
    const cleanPhone = phone.replace(/\D/g, "");
    const fullPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${baseUrl}/v2/api/external/${apiId}/transferTicket`, {
      method: "POST",
      headers: { Authorization: `Bearer ${bearerToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ number: fullPhone, userId }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(tid));
    return res.ok;
  } catch {
    return false;
  }
}

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}


// ─────────────────────────────────────────────────────────────────────────────
// FASE 2 — DEVOLUÇÃO À FILA POR INATIVIDADE (pedido do dono, 25/08)
// ─────────────────────────────────────────────────────────────────────────────
// Diferente da Fase 1 (que reatribui uma transferência que a Julia iniciou),
// esta olha o atendimento JÁ EM CURSO: a atendente pegou o ticket, o paciente
// perguntou, e ninguém respondeu.
//
// Regra do dono: 10 min para a equipe, 60 para Vânia e Lidiane. Só conta se a
// última mensagem do paciente EXIGE resposta — "obrigada" e documento sem texto
// não devolvem nada.
//
// Desligada por padrão (DEVOLVER_FILA_ENABLED). Ligar é uma variável de
// ambiente, não um deploy — e desligar no meio de um expediente ruim também.
//
// FAIL-CLOSED de propósito: qualquer erro (showticket fora do ar, ticket sem id,
// credencial faltando) PULA aquele ticket em vez de devolver. Devolver por
// engano tira o paciente de quem está resolvendo o caso dele.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUE ISTO NUNCA DEVOLVEU NADA — medido em 30/08
// ─────────────────────────────────────────────────────────────────────────────
// Entre 25/08 (quando esta fase nasceu) e 30/08 o `transfer_audit` tinha ZERO
// linhas com trigger='inatividade'. Não era falta de caso: na sexta 28/08 dois
// tickets ficaram abertos, com dona, sem uma única resposta — um desde as 14h13,
// outro desde as 16h44 — e ainda estavam assim no domingo de manhã. O cron rodava
// de 2 em 2 minutos, a env estava ligada, e mesmo assim: zero.
//
// Eram DOIS erros somados, os dois calados:
//
//   1. O showticket devolve `{"success":true,"data":{...}}`. O código lia
//      `d.status` e `d.id` — a raiz, não o `data`. Sempre undefined, então o
//      `!== "open"` era sempre verdadeiro e o `continue` levava embora TODA
//      conversa. O caminho da transferência não caiu nessa porque usa o
//      extractTicketIdForTransfer, que procura o ticket dentro de `data`.
//
//   2. A Fase 1 escolhe o canal certo lendo `avanceai_active_channel` (lição
//      19/07, ERR_API_REQUIRES_SESSION). A Fase 2 recebia as credenciais PLANAS
//      da clinic_tokens — que hoje apontam para o canal 143, DESLIGADO. Mesmo
//      com o parse consertado, a chamada iria para a sessão errada.
//
// Um erro escondia o outro, e o silêncio escondia os dois: a função só logava
// quando devolvia alguma coisa. Agora ela loga o resultado SEMPRE, com o motivo
// de cada pulo — zero devoluções passa a ser uma frase no log, não um vazio.
// Marca gravada no action_error da mensagem do paciente quando a Fase 2 decide
// que o caso é da Vânia/Lidiane e fica com ela (15/09). Mesmo esquema das marcas
// da Fase 3: sem coluna nova, e a próxima mensagem do paciente chega sem marca,
// então é avaliada de novo (inclusive se for urgência).
const MARCA_CASO_LONGO = "| caso longo: fica com a dona";

async function devolverInativosAFila(
  supabase: any,
  clinicTokenId: string,
  creds: { baseUrl: string; apiId: string; bearerToken: string; channelId?: string | null },
  prazoPadrao: number,
  prazoEstendido: number,
): Promise<{ avaliados: number; devolvidos: number; detalhes: string[]; pulos: Record<string, number> }> {
  const out = {
    avaliados: 0,
    devolvidos: 0,
    detalhes: [] as string[],
    // Por que cada conversa não virou devolução. Sem isto, "0 devolvidos" não
    // distingue "ninguém estava esperando" de "o parse está quebrado".
    pulos: {} as Record<string, number>,
  };
  const pulou = (motivo: string) => { out.pulos[motivo] = (out.pulos[motivo] || 0) + 1; };

  // Teto por execução: esta fase ficou 5 dias sem rodar de verdade, então a
  // primeira rodada boa encontra atraso acumulado. Devolver 60 tickets de uma
  // vez encheria a fila de casos velhos e esconderia os de hoje. O cron roda de
  // 2 em 2 min: o resto sai na próxima, e o log diz quantos ficaram.
  const TETO_POR_RODADA = 5;

  // ── FREIO DO PINGUE-PONGUE (pedido do dono, 31/08) ──────────────────────────
  // No primeiro dia inteiro com a devolução funcionando, ela devolveu 91 tickets
  // — e 23 dos 36 telefones voltaram MAIS DE UMA VEZ. Um deles oito:
  //
  //   07:58 Vânia   sem responder há 3711min → fila
  //   08:52 Glaucia sem responder há 3765min → fila
  //   09:12 Glaucia ... 10:12 Vânia ... 12:32 ... 16:00 ... 16:02 ... 18:54
  //
  // A atendente pega da fila, não responde, o ticket volta, outra pega, não
  // responde, volta. O dia inteiro, em silêncio, com a paciente esperando desde
  // sexta. Devolver pela nona vez não ia resolver o que oito não resolveram.
  //
  // A partir da 3ª volta o caso PARA de circular e vira uma linha na aba
  // Transferências, para alguém olhar. O ticket fica onde está — com dona — em
  // vez de voltar para uma fila que já provou não resolver este caso.
  //
  // O paciente NÃO recebe mais nada: ele já recebeu o aviso de 15 min, e mandar
  // outra mensagem automática é o caminho do spam de 28/07 (o Mássimo recebeu o
  // mesmo aviso ~50 vezes em 1h43).
  //
  // Medido com os dados de 31/08: 15 das 36 conversas teriam travado, evitando
  // 17 devoluções inúteis. As 21 que rodaram uma ou duas voltas seguem intactas.
  const TETO_DEVOLUCOES = 3;
  const JANELA_FREIO_HORAS = 24;
  const desdeFreio = new Date(Date.now() - JANELA_FREIO_HORAS * 60 * 60 * 1000).toISOString();

  // QUEM ENTRA NA VARREDURA — conversa recente, e SÓ ISSO (30/08).
  //
  // Até agora o filtro era `ticket_status='open' AND assigned_agent_name IS NOT
  // NULL` na chat_conversations. Mas essa tabela é um ESPELHO, e quem a atualiza
  // é o refresh-ticket-status — que não está no pg_cron. Conferido em 30/08 nos
  // dois tickets de sexta que passaram o fim de semana sem resposta: no Z-PRO um
  // estava "open com a Laiz" e o outro "open com a Lidiane"; no espelho, um sem
  // dona e o outro como "pending". Os dois casos que mais precisavam de devolução
  // eram justamente os que o filtro jogava fora.
  //
  // Agora o espelho só serve para ACHAR candidato barato (conversa com mensagem
  // nos últimos dias). Quem diz o status e quem é a dona é o showticket, ao vivo.
  const desde = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const { data: convs } = await supabase
    .from("chat_conversations")
    .select("id, phone, assigned_agent_name, ticket_status, last_message_at")
    .eq("clinic_token_id", clinicTokenId)
    .gte("last_message_at", desde)
    .order("last_message_at", { ascending: false })
    .limit(200);

  for (const c of (convs || [])) {
    // Só para a linha do freio: quem o espelho ACHA que é a dona. A dona de
    // verdade vem do showticket, mais abaixo — mas o freio dispara antes disso,
    // de propósito, para não gastar chamada de API num caso que não vai devolver.
    const nomeEspelho = String(c.assigned_agent_name || "").trim();

    // Última mensagem DO PACIENTE nesta conversa.
    const { data: ultimas } = await supabase
      .from("webhook_messages")
      .select("id, direction, ai_intent, message_text, created_at, raw_payload, action_error")
      .eq("conversation_id", c.id)
      .order("created_at", { ascending: false })
      .limit(15);

    const msgs = (ultimas || []);
    const ultimaDoPaciente = msgs.find((m: any) => m.direction === "incoming");
    if (!ultimaDoPaciente) { pulou("sem_mensagem_do_paciente"); continue; }

    // Alguém respondeu DEPOIS dela? Conta tanto a atendente (manual_reply)
    // quanto a própria Julia — se a IA respondeu, o paciente não está no vácuo.
    //
    // MENOS O PRÓPRIO AVISO DE TIMEOUT (30/08). "A Fulana está finalizando outro
    // atendimento e já já te responde" não é resposta: é a Julia falando da
    // espera. Contando como resposta, o aviso IMUNIZAVA o caso — mandava a
    // mensagem e, no mesmo movimento, desligava o mecanismo que devolveria o
    // ticket se a resposta não viesse. Medido em 30/08: em 10 conversas dos
    // últimos 7 dias a última mensagem do histórico era esse aviso. Fim de linha.
    const respondeuDepois = msgs.some((m: any) =>
      m.direction === "outgoing" &&
      m.ai_intent !== "human_transfer_warning" &&
      new Date(m.created_at) > new Date(ultimaDoPaciente.created_at)
    );
    if (respondeuDepois) { pulou("ja_respondida"); continue; }

    out.avaliados++;

    // A mensagem pede resposta? "obrigada" e mídia sem texto não pedem.
    const temMidia = !!(ultimaDoPaciente.raw_payload?.mediaUrl || ultimaDoPaciente.raw_payload?.mediaType);
    if (!exigeRespostaDaAtendente(ultimaDoPaciente.message_text, temMidia)) { pulou("nao_exige_resposta"); continue; }

    // PRÉ-FILTRO com o prazo MAIS CURTO dos dois. O prazo de verdade depende de
    // QUEM é a dona (Vânia e Lidiane têm 1h, o resto 10min) e a dona só se sabe
    // depois do showticket. Cortar aqui pelo menor prazo evita bater na API de
    // 2 em 2 minutos para conversa que ainda nem venceu o prazo mais curto.
    const esperandoMin = (Date.now() - new Date(ultimaDoPaciente.created_at).getTime()) / 60000;
    if (esperandoMin < menorPrazoDaDevolucao(prazoPadrao)) { pulou("dentro_do_prazo"); continue; }

    // CASO LONGO já decidido para ESTA mensagem (15/09): fica com a Vânia/Lidiane
    // até o paciente escrever de novo. Sem a marca, cada rodada gastaria um
    // showticket para chegar à mesma resposta — de 2 em 2 minutos, por dias.
    if (String(ultimaDoPaciente.action_error || "").includes(MARCA_CASO_LONGO)) { pulou("caso_longo_ja_decidido"); continue; }

    if (out.devolvidos >= TETO_POR_RODADA) { pulou("teto_da_rodada"); continue; }

    // Quantas vezes ESTA conversa já rodou a volta nas últimas 24h? A contagem sai
    // do próprio transfer_audit — sem coluna nova, sem migration. Custa uma query
    // por conversa, e só chega aqui quem já passou por todos os filtros: no dia
    // 31/08 isso seria no máximo 5 por rodada, o teto acima.
    const { count: _voltas } = await supabase
      .from("transfer_audit")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", c.id)
      .eq("trigger", "inatividade")
      .gte("created_at", desdeFreio);
    if ((_voltas || 0) >= TETO_DEVOLUCOES) {
      // Avisa UMA vez e cala. Sem esta checagem o cron gravaria a mesma linha de
      // 2 em 2 minutos e a aba Transferências viraria um muro de repetição — o
      // mesmo erro do spam de 28/07, só que na tela em vez de no WhatsApp.
      const { count: _jaAvisado } = await supabase
        .from("transfer_audit")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .eq("trigger", "inatividade_travada")
        .gte("created_at", desdeFreio);
      if (!_jaAvisado) {
        // Quem estava com o caso na ULTIMA volta. O espelho quase sempre esta
        // vazio aqui (a propria devolucao limpa o assigned_agent_name), e uma
        // linha de alerta sem nome nao ajuda quem vai olhar a aba. O nome bom
        // esta na ultima devolucao desta conversa.
        const { data: _ultimaVolta } = await supabase
          .from("transfer_audit")
          .select("from_attendant")
          .eq("conversation_id", c.id)
          .eq("trigger", "inatividade")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        const _quemSegurava = String((_ultimaVolta as { from_attendant?: string } | null)?.from_attendant || "").trim();
        await supabase.from("transfer_audit").insert({
          clinic_token_id: clinicTokenId,
          conversation_id: c.id,
          phone: c.phone,
          from_attendant: _quemSegurava || nomeEspelho || null,
          to_attendant: null,
          initiated_by: "sistema",
          trigger: "inatividade_travada",
          reason: "limite_de_devolucoes",
          detail: `${_voltas} devoluções em 24h sem ninguém responder${_quemSegurava ? ` (última: ${_quemSegurava})` : ""} — parei de devolver, precisa de gente`,
        } as any).then(() => {}, () => {});
        console.log(`[devolver-fila] 🛑 FREIO: conversa ${c.id} já rodou ${_voltas} voltas em 24h — parei de devolver`);
        out.detalhes.push(`conversa ${String(c.id).slice(0, 8)}: ${_voltas} voltas — TRAVADA, precisa de gente`);
      }
      pulou("freio_de_devolucoes");
      continue;
    }

    // Confere no Z-PRO antes de mexer: o espelho local pode estar defasado, e a
    // atendente pode ter respondido por um caminho que não gerou webhook.
    let ticketId: number | null = null;
    let nome = "";
    let pegouMs: number | null = null;
    try {
      const tel = String(c.phone || "").replace(/\D/g, "");
      const full = tel.length <= 11 ? `55${tel}` : tel;
      const r = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/showticket`, {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.bearerToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          number: full,
          ...(creds.channelId ? { channelId: Number(creds.channelId), whatsappId: Number(creds.channelId) } : {}),
        }),
      });
      // 404 aqui é ERR_TICKET_NOT_FOUND: o showticket só devolve ticket ABERTO.
      // Ticket que já foi fechado ou já está pendente cai aqui — e não é caso de
      // devolução, é caso que saiu do atendimento sozinho.
      if (!r.ok) { pulou(`showticket_${r.status}`); continue; } // fail-closed
      const d = await r.json();
      // O ticket vem em `data`, NÃO na raiz. Ler d.status/d.id (como estava até
      // 30/08) dava undefined e matava a fase inteira — ver o bloco no topo.
      const tk = d?.data ?? d?.ticket ?? d;
      if (String(tk?.status || "") !== "open") { pulou("nao_esta_open"); continue; } // já saiu do atendimento
      // A DONA VEM DAQUI, não do espelho: é este nome que decide o prazo e é este
      // que vai para a auditoria. Ticket aberto SEM dona já está disponível para
      // quem quiser pegar — não há de quem tirar.
      nome = String(tk?.user?.name || "").trim();
      if (!nome) { pulou("open_sem_dona"); continue; }
      ticketId = Number(tk?.id ?? tk?.ticketId ?? 0) || null;
      // quando ela pegou a ficha (17/11): é daí que o prazo dela conta, se foi depois da mensagem
      pegouMs = instanteEmQuePegouAFicha(tk);
    } catch { pulou("showticket_erro"); continue; }
    if (!ticketId) { pulou("sem_ticket_id"); continue; }

    // Agora sim o prazo da dona de verdade. CONVERSA ATIVA (20/10, Mardila e Laiz: "a
    // gente está digitando e o ticket some"): a atendente falou com o paciente nos 30
    // min antes da mensagem dele — ela está no meio do atendimento, o prazo é maior.
    const _tPac = new Date(ultimaDoPaciente.created_at).getTime();
    const conversaAtiva = msgs.some((m: any) =>
      m.direction === "outgoing" && m.ai_intent === "manual_reply" &&
      new Date(m.created_at).getTime() <= _tPac &&
      _tPac - new Date(m.created_at).getTime() <= JANELA_CONVERSA_ATIVA_MIN * 60000
    );
    // quem está de férias ou ausente hoje não segura o paciente (15/11)
    const _fora = await atendentesForaHoje(supabase, clinicTokenId);
    const prazoMin = prazoDaDevolucao({ nomeAtendente: nome, conversaAtiva, prazoPadrao, prazoEstendido, foraDaClinica: _fora });
    // DE QUANDO CONTA (17/11): do que aconteceu por último, o paciente escrever ou ela pegar a
    // ficha. Contando só da mensagem, quem pegava de manhã uma ficha da véspera perdia a ficha
    // na rodada seguinte, com menos de 2 min na mão (218 das 529 devoluções de 30 dias).
    const _agoraMs = Date.now();
    const _inicio = inicioDoPrazoDaDevolucao({ mensagemDoPacienteMs: _tPac, pegouAFichaMs: pegouMs, agoraMs: _agoraMs });
    const contandoMin = (_agoraMs - _inicio.inicioMs) / 60000;
    if (contandoMin < prazoMin) { pulou(_inicio.pegouDepois ? "dentro_do_prazo_de_quem_pegou" : "dentro_do_prazo_da_dona"); continue; }

    // CASO LONGO (pedido do dono, 15/09): a Vânia e a Lidiane perdem o paciente
    // para a fila UMA vez por caso. Se esta conversa já passou pela fila nos
    // últimos 7 dias — por esta devolução, pela Julia ou pela varredura —, o
    // ticket fica com ela; só urgência clínica devolve de novo. De 08 a 15/09,
    // 64 das 86 devoluções delas foram de conversa que já tinha ido para a fila.
    if (atendenteDeCasoLongo(nome, _fora)) {
      const { count: _idas, error: _erroIdas } = await supabase
        .from("transfer_audit")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .not("trigger", "in", FILTRO_GATILHOS_SEM_MOVIMENTO)
        .gte("created_at", desdeJanelaCasoLongo());
      if (_erroIdas) { pulou("caso_longo_erro"); continue; } // fail-closed: na dúvida não devolve
      const _dLonga = decideNovaIdaAFila({
        casoLongo: true,
        jaPassouPelaFila: (_idas || 0) > 0,
        urgenciaClinica: classificarUrgencia(String(ultimaDoPaciente.message_text || "")) === "clinica",
      });
      if (!_dLonga.mover) {
        await supabase.from("webhook_messages")
          .update({ action_error: `${String(ultimaDoPaciente.action_error || "")} ${MARCA_CASO_LONGO}`.trim().slice(0, 480) })
          .eq("id", ultimaDoPaciente.id)
          .then(() => {}, () => {});
        pulou(_dLonga.motivo);
        continue;
      }
    }

    // Devolve para a fila: status pending, sem dono.
    try {
      const r = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/updateticketinfo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.bearerToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId,
          status: "pending",
          userId: null,
          ...(creds.channelId ? { channelId: Number(creds.channelId), whatsappId: Number(creds.channelId) } : {}),
        }),
      });
      if (!r.ok) {
        out.detalhes.push(`ticket ${ticketId}: updateticketinfo ${r.status}`);
        pulou(`updateticketinfo_${r.status}`);
        continue;
      }
      out.devolvidos++;
      out.detalhes.push(`ticket ${ticketId} (${nome}, ${Math.round(esperandoMin)}min) → fila`);

      await supabase.from("chat_conversations")
        .update({ assigned_agent_name: null, ticket_status: "pending" })
        .eq("id", c.id);

      // Trilha de auditoria: sem isto ninguém entende por que o ticket voltou.
      await supabase.from("transfer_audit").insert({
        clinic_token_id: clinicTokenId,
        conversation_id: c.id,
        phone: c.phone,
        from_attendant: nome,
        to_attendant: null,              // volta para a fila, sem dono
        initiated_by: "sistema",
        trigger: "inatividade",
        reason: "devolvido_a_fila",
        detail: `ticket #${ticketId}: ${nome} sem responder ha ${Math.round(esperandoMin)}min (prazo ${prazoMin}min)${_inicio.pegouDepois ? ` — pegou a ficha ha ${Math.round(contandoMin)}min` : ""}`,
      } as any).then(() => {}, () => {});   // auditoria nunca derruba a ação
    } catch (e) {
      out.detalhes.push(`ticket ${ticketId}: ${(e as Error).message.slice(0, 80)}`);
    }
  }

  return out;
}

// Envio ao paciente, no MESMO contrato que a Fase 1 usa e que funciona:
// externalKey (dedup do lado do Z-PRO) + isClosed + o canal certo. Omitir
// qualquer um deles deixa o comportamento do ticket indefinido.
async function sendWhats(
  creds: { baseUrl: string; apiId: string; bearerToken: string; channelId?: string | null },
  phone: string,
  msg: string,
): Promise<{ ok: boolean; detail: string }> {
  try {
    const limpo = String(phone || "").replace(/\D/g, "");
    if (!limpo) return { ok: false, detail: "telefone vazio" };
    const full = limpo.length <= 11 ? `55${limpo}` : limpo;
    const payload: Record<string, unknown> = {
      number: full, body: msg, externalKey: crypto.randomUUID(), isClosed: false,
    };
    if (creds.channelId) {
      payload.channelId = Number(creds.channelId);
      payload.whatsappId = Number(creds.channelId);
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${creds.bearerToken}` },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(t));
    return { ok: res.ok, detail: res.ok ? "" : `HTTP ${res.status}: ${(await res.text()).slice(0, 120)}` };
  } catch (e) {
    return { ok: false, detail: `exceção: ${(e as Error).message.slice(0, 120)}` };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FASE 3 — A MENSAGEM ENGOLIDA NÃO MORRE MAIS EM SILÊNCIO (auditoria 01/09)
// ─────────────────────────────────────────────────────────────────────────────
// O guard "Humano ativo" existe por um bom motivo: enquanto uma atendente está no
// ticket, a Julia cala a boca e não responde por cima dela. O problema nunca foi
// calar — foi que ninguém NUNCA reprocessa o que ficou calado. Se a atendente não
// vir o card, aquela mensagem morre ali, para sempre.
//
// Medido em 7 dias no banco de produção:
//   1191 mensagens engolidas pelo guard, em 278 conversas
//    178 nunca receberam NENHUMA resposta
//     68 dessas eram substantivas — ~10 por dia que somem
//
// E entre elas, o que mais dói:
//   26/08 17:17  Rapha    "Desculpe, vou ter que cancelar a consulta"   sem resposta
//   28/08 07:39  Andreia  "imprevisto e não poderei fazer a infiltração" (era às 8h20
//                          do MESMO dia) — sem resposta, no-show certo
//   28/08 11:22  Juliana  "Não poderei ir obrigada"                     sem resposta
// A consulta segue de pé no Amigo, o horário não volta para a lista de espera, e
// o paciente fica achando que avisou.
//
// O QUE ESTA FASE FAZ — E O QUE ELA NÃO FAZ.
// Ela NÃO reinjeta a mensagem na IA. A auditoria estudou isso e o risco é real: o
// ticket está genuinamente aberto com dona no Z-PRO, e responder por cima seria
// desfazer a única regra que nunca falhou aqui (zero casos de IA atropelando
// humano em 7 dias). Ela apenas TORNA VISÍVEL: grava a linha na aba Transferências
// para a recepção enxergar. Quem responde continua sendo gente.
//
// A exceção é o pedido de cancelar/remarcar, e só ele: aí o paciente recebe UMA
// confirmação de recebimento, com texto neutro que não afirma cancelamento (metade
// dos casos é remarcação, e "não poderei chegar antes das 15h" também casa a
// palavra). A Julia NUNCA cancela sozinha no Amigo — quem efetiva é a equipe,
// lendo o texto original.
const JANELA_ENGOLIDAS_DIAS = 3;
const IDADE_MINIMA_MIN = 45;      // menos que isso, a atendente ainda pode estar digitando
const TETO_SINALIZAR = 10;        // por rodada; o cron roda de 2 em 2 min
const TETO_AVISAR = 3;            // mensagens ao paciente por rodada — teto apertado de propósito
const SILENCIO_INICIO = 20;       // 20h–7h (SP): sem mensagem ao paciente. A sinalização
const SILENCIO_FIM = 7;           // interna roda sempre — a equipe vê de manhã.

// Pedido de desmarcar/remarcar. Deliberadamente largo: falso positivo aqui custa uma
// linha a mais na aba e uma mensagem neutra; falso negativo custa um no-show.
const PEDIDO_DE_DESMARCAR_RE =
  /\b(cancelar|cancelamento|desmarcar|remarcar|reagendar|n[ãa]o\s+(vou\s+)?poder|n[ãa]o\s+consigo\s+ir|n[ãa]o\s+poderei|imprevisto)\b/i;

// Marcas idempotentes gravadas no proprio action_error. Sem coluna nova, e a
// consulta que busca engolidas ja filtra por elas — rodar duas vezes nao duplica.
const MARCA_SINALIZADA = "| sinalizada";
const MARCA_AVISADA = "| paciente avisado";
// Terceira marca: alguém respondeu ao paciente, o caso morreu sozinho e não
// precisa mais ser olhado. É ela que impede a fila de trabalho de crescer sem fim.
const MARCA_RESOLVIDA = "| resolvida";

async function varrerEngolidas(
  supabase: any,
  clinicTokenId: string,
  creds: { baseUrl: string; apiId: string; bearerToken: string; channelId?: string | null },
): Promise<{ achadas: number; sinalizadas: number; avisadas: number; pulos: Record<string, number> }> {
  const out = { achadas: 0, sinalizadas: 0, avisadas: 0, pulos: {} as Record<string, number> };
  const pulou = (m: string) => { out.pulos[m] = (out.pulos[m] || 0) + 1; };

  const desde = new Date(Date.now() - JANELA_ENGOLIDAS_DIAS * 24 * 60 * 60 * 1000).toISOString();
  const ate = new Date(Date.now() - IDADE_MINIMA_MIN * 60 * 1000).toISOString();

  // As já tratadas saem do bolo NA CONSULTA, não no laço. Na primeira rodada em
  // produção, 114 das 120 buscadas eram mensagens que JÁ tinham sido respondidas
  // pela atendente — e, sem essa marca, elas voltariam a consumir o orçamento de
  // 120 em toda rodada, para sempre, empurrando as recentes (que são as que
  // importam) para fora da janela.
  const { data: engolidas } = await supabase
    .from("webhook_messages")
    .select("id, conversation_id, sender_phone, sender_name, message_text, created_at, action_error, raw_payload")
    .eq("clinic_token_id", clinicTokenId)
    .eq("direction", "incoming")
    .ilike("action_error", "Humano ativo%")
    .not("action_error", "ilike", `%${MARCA_RESOLVIDA}%`)
    .gte("created_at", desde)
    .lte("created_at", ate)
    .order("created_at", { ascending: true })
    .limit(120);

  const horaSP = Number(
    new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false })
      .format(new Date()),
  );
  const emSilencio = horaSP >= SILENCIO_INICIO || horaSP < SILENCIO_FIM;

  for (const m of (engolidas || []) as any[]) {
    const jaSinalizada = String(m.action_error || "").includes(MARCA_SINALIZADA);
    const jaAvisada = String(m.action_error || "").includes(MARCA_AVISADA);
    const ehDesmarcar = PEDIDO_DE_DESMARCAR_RE.test(String(m.message_text || ""));
    // Já fiz tudo o que havia para fazer com esta: sai do caminho sem gastar query.
    if (jaSinalizada && (!ehDesmarcar || jaAvisada)) continue;

    // AS MARCAS SE ACUMULAM NUMA VARIÁVEL, NÃO NO CAMPO LIDO (01/09, à noite).
    // A primeira versão montava cada update a partir de `m.action_error`, que é o
    // valor de quando a linha foi BUSCADA. Quando a mesma passagem gravava as duas
    // marcas — sinalizar e avisar o paciente —, a segunda escrita apagava a
    // primeira. Efeito medido no mesmo dia: o telefone …0239 pediu remarcação uma
    // vez e a aba Transferências ganhou DOIS alertas, 19:46 e 19:48, porque a marca
    // "sinalizada" tinha sumido e a rodada seguinte não sabia que já havia avisado.
    // O paciente recebeu só uma mensagem — o estrago foi ruído na tela da equipe.
    let _marcas = String(m.action_error || "");
    const marcar = async (marca: string) => {
      _marcas = `${_marcas} ${marca}`.slice(0, 480);
      await supabase.from("webhook_messages")
        .update({ action_error: _marcas })
        .eq("id", m.id);
    };

    // Alguém falou com o paciente DEPOIS? Então não morreu — a atendente viu o card.
    // Marca como resolvida para não reavaliar este caso em toda rodada.
    const { count: _respostas } = await supabase
      .from("webhook_messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", m.conversation_id)
      .eq("direction", "outgoing")
      .gt("created_at", m.created_at);
    if ((_respostas || 0) > 0) { await marcar(MARCA_RESOLVIDA); pulou("respondida_depois"); continue; }

    // "ok", "obrigada", documento sem texto: não é pergunta, não vira alerta. É o
    // mesmo helper que a Fase 2 usa — uma regra só para as duas. Também sai do bolo:
    // "obrigada" não vira pergunta com o tempo.
    const temMidia = !!(m.raw_payload?.mediaUrl || m.raw_payload?.mediaType);
    if (!exigeRespostaDaAtendente(m.message_text, temMidia)) { await marcar(MARCA_RESOLVIDA); pulou("nao_exige_resposta"); continue; }

    out.achadas++;
    const esperaMin = Math.round((Date.now() - new Date(m.created_at).getTime()) / 60000);

    // ── 1. Sinalizar (sempre; roda inclusive de madrugada) ────────────────────
    if (!jaSinalizada) {
      if (out.sinalizadas >= TETO_SINALIZAR) { pulou("teto_sinalizar"); continue; }
      await supabase.from("transfer_audit").insert({
        clinic_token_id: clinicTokenId,
        conversation_id: m.conversation_id,
        phone: m.sender_phone,
        patient_name: m.sender_name || null,
        from_attendant: null,
        to_attendant: null,
        initiated_by: "sistema",
        trigger: ehDesmarcar ? "cancelamento_engolido" : "mensagem_engolida",
        reason: "guard_humano_ativo",
        detail:
          (ehDesmarcar ? "PEDIDO DE DESMARCAR/REMARCAR " : "Mensagem ") +
          `sem resposta há ${esperaMin}min: "${String(m.message_text || "").replace(/\s+/g, " ").slice(0, 90)}"`,
      } as any).then(() => {}, () => {});
      await marcar(MARCA_SINALIZADA);
      out.sinalizadas++;
      console.log(`[engolidas] ${ehDesmarcar ? "🔴 DESMARCAR" : "⚠️"} ${String(m.sender_phone).slice(-4)} há ${esperaMin}min — sinalizado na aba`);
    }

    // ── 2. Avisar o paciente — SÓ pedido de desmarcar, e só fora do silêncio ──
    // O resto não recebe nada: seria a Julia falando por cima de uma atendente que
    // está no ticket, e mensagem automática a mais foi o incidente de 28/07.
    if (ehDesmarcar && !jaAvisada) {
      if (emSilencio) { pulou("silencio_noturno"); continue; }
      if (out.avisadas >= TETO_AVISAR) { pulou("teto_avisar"); continue; }
      const primeiro = String(m.sender_name || "").trim().split(/\s+/)[0];
      // Texto NEUTRO de propósito: metade dos casos é remarcação, não cancelamento,
      // e "não poderei chegar antes das 15h" também casa a palavra. Confirmar
      // recebimento sem afirmar o que vai acontecer é o único texto sempre verdadeiro.
      const msg =
        `${primeiro ? `${primeiro}, ` : ""}recebi a sua mensagem sobre a consulta e já passei para a nossa equipe. 🙏 ` +
        `Alguém te responde para confirmar — se for urgente, é só chamar por aqui.`;
      const env = await sendWhats(creds, String(m.sender_phone || ""), msg);
      if (env.ok) {
        await marcar(MARCA_AVISADA);
        out.avisadas++;
        console.log(`[engolidas] ✉️ confirmação de recebimento enviada para ...${String(m.sender_phone).slice(-4)}`);
      } else {
        console.log(`[engolidas] envio falhou (${env.detail}) — fica para a próxima rodada`);
        pulou("envio_falhou");
      }
    }
  }
  return out;
}

/**
 * Credenciais do canal VIVO de uma clínica (lição 19/07, ERR_API_REQUIRES_SESSION).
 *
 * As colunas planas da clinic_tokens hoje apontam para o canal 143, DESLIGADO.
 * Quem fala com o paciente é o canal de dentro do `avanceai_active_channel`.
 * Devolve `null` quando há mais de um canal ligado: com dois não dá para
 * adivinhar por qual o paciente falou, e agir no canal errado é pior que parar.
 */
function canalVivo(cl: any): { baseUrl: string; apiId: string; bearerToken: string; channelId: string | null } | null {
  if (!cl?.avanceai_base_url || !cl?.avanceai_api_id || !cl?.avanceai_bearer_token) return null;
  try {
    const parsed = typeof cl.avanceai_active_channel === "string"
      ? JSON.parse(cl.avanceai_active_channel) : cl.avanceai_active_channel;
    const habilitados = Array.isArray(parsed)
      ? parsed.filter((ch: any) => ch && ch.apiId && ch.baseUrl && ch.enabled !== false) : [];
    if (habilitados.length > 1) return null;
    if (habilitados.length === 1) {
      return {
        baseUrl: String(habilitados[0].baseUrl),
        apiId: String(habilitados[0].apiId),
        bearerToken: String(habilitados[0].bearerToken || cl.avanceai_bearer_token || ""),
        channelId: habilitados[0].id != null ? String(habilitados[0].id) : null,
      };
    }
  } catch { /* cai nas colunas planas */ }
  return {
    baseUrl: String(cl.avanceai_base_url),
    apiId: String(cl.avanceai_api_id),
    bearerToken: String(cl.avanceai_bearer_token),
    channelId: null,
  };
}

// A varredura só conhece o número do ticket; a conversa sai da mensagem que o
// Z-PRO mandou para o webhook (raw_payload.ticket.id). Usada só no CASO LONGO,
// e só para ticket que já ia ser liberado: no máximo algumas consultas ao banco
// por rodada, nenhuma chamada ao Z-PRO.
//   true  = a conversa já passou pela fila nos últimos 7 dias
//   false = não passou (ou não há mensagem deste ticket na janela: primeira ida)
//   null  = não deu para saber — quem chama NÃO libera
// Quem falou por último na conversa deste ticket (17/11, opção A da varredura). A conversa é
// achada pelo número do ticket gravado nas mensagens (como em conversaDoTicketJaPassouPelaFila).
// Erro ou conversa não achada → null, e a ficha segue a regra antiga.
async function quemFalouPorUltimoNoTicket(
  supabase: any,
  clinicTokenId: string,
  ticketId: number,
): Promise<"equipe" | "julia" | "paciente" | null> {
  try {
    const { data: msg, error } = await supabase
      .from("webhook_messages")
      .select("conversation_id")
      .eq("clinic_token_id", clinicTokenId)
      .eq("raw_payload->ticket->>id", String(ticketId))
      .not("conversation_id", "is", null)
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    const conversa = (msg as { conversation_id?: string } | null)?.conversation_id;
    if (!conversa) return null;
    const { data: ultima, error: erro2 } = await supabase
      .from("webhook_messages")
      .select("direction, ai_intent")
      .eq("conversation_id", conversa)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (erro2) return null;
    return quemFalouPorUltimo(ultima as { direction?: string; ai_intent?: string } | null);
  } catch {
    return null;
  }
}

async function conversaDoTicketJaPassouPelaFila(
  supabase: any,
  clinicTokenId: string,
  ticketId: number,
): Promise<boolean | null> {
  try {
    const desde = desdeJanelaCasoLongo();
    const { data: msg, error } = await supabase
      .from("webhook_messages")
      .select("conversation_id")
      .eq("clinic_token_id", clinicTokenId)
      .eq("raw_payload->ticket->>id", String(ticketId))
      .not("conversation_id", "is", null)
      .gte("created_at", desde)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    const conversa = (msg as { conversation_id?: string } | null)?.conversation_id;
    if (!conversa) return false;
    const { count, error: erro2 } = await supabase
      .from("transfer_audit")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversa)
      .not("trigger", "in", FILTRO_GATILHOS_SEM_MOVIMENTO)
      .gte("created_at", desde);
    if (erro2) return null;
    return (count || 0) > 0;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FASE 4 — VARREDURA DA FICHA (pedido do dono, 12/09)
// ─────────────────────────────────────────────────────────────────────────────
// "Mesmo que a pessoa deixou alguns lá na própria fila, tudo isso fosse para
//  pendentes."
//
// A Fase 2 devolve quando o PACIENTE está esperando resposta. Esta devolve
// quando NINGUÉM está trabalhando o ticket — que é outro problema, e é o que
// sobra no fim do dia. As duas terminam no mesmo estado (pending, sem dono), e
// por isso não brigam: quem a Fase 2 já devolveu não tem mais dono e sai daqui
// pelo motivo "sem_dona".
//
// POR QUE NÃO REUSAR A FASE 2: ela parte da chat_conversations (espelho, janela
// de 3 dias, 200 linhas) e exige showticket status="open". Os cinco tickets que
// no sábado 12/09 estavam em "pending" AINDA com o nome da Lidiane — pendente e
// com dona ao mesmo tempo, o caso exato que o dono descreveu — são jogados fora
// por ela no `nao_esta_open`. Esta fase lê o listTickets direto: é a lista de
// verdade, inclui pending, e não depende do espelho estar em dia.
//
// PINGUE-PONGUE — eu tinha escrito aqui que ele era impossível "por construção".
// Estava errado, e o primeiro dia inteiro (14/09) provou: a atendente pega o
// ticket da fila, o ticket ganha dona de novo, continua "parado há horas" pela
// última mensagem, e dois minutos depois volta para a fila. 43 das 74 liberações
// foram repetição. O relógio agora sai de `minutosParado` (ver _shared).
async function varrerFichasParadas(
  supabase: any,
  clinicTokenId: string,
  creds: { baseUrl: string; apiId: string; bearerToken: string; channelId?: string | null },
  limites: LimitesDaFicha,
  agoraSP: { diaDaSemana: number; hora: number; minuto: number },
): Promise<{ avaliados: number; liberados: number; pulos: Record<string, number>; detalhes: string[] }> {
  const out = {
    avaliados: 0,
    liberados: 0,
    pulos: {} as Record<string, number>,
    detalhes: [] as string[],
  };
  const pulou = (m: string) => { out.pulos[m] = (out.pulos[m] || 0) + 1; };

  // Teto por rodada. O cron roda de 2 em 2 min: a primeira varredura de uma
  // segunda-feira encontra o acúmulo do fim de semana e não precisa despejar
  // tudo de uma vez na cara de quem acabou de chegar.
  const TETO_POR_RODADA = 10;

  const auth = { Authorization: `Bearer ${creds.bearerToken}`, "Content-Type": "application/json" };
  const canal = creds.channelId ? Number(creds.channelId) : null;

  // Só serve para saber quem é ADMIN. O status online/offline não entra mais na
  // decisão — ver "OFFLINE NÃO PROVA QUE SAIU" em _shared/atendimento.ts.
  //
  // Quem é admin fica FORA da varredura. O dono e a conta "CBT" não estão no
  // rodízio de plantão: o pedido era sobre atendente que vai embora às 16h e
  // deixa a ficha suja, não sobre o médico que guardou uma conversa no nome
  // dele de propósito. Para passar a varrer admin também, apagar este Set.
  const admins = new Set<number>();
  try {
    const r = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/listUsers?pageNumber=1`, { headers: auth });
    if (r.ok) {
      const d = await r.json();
      for (const u of (d?.data || [])) {
        if (!u || u.id == null) continue;
        if (String(u.profile || "").toLowerCase() === "admin") admins.add(Number(u.id));
      }
    }
  } catch { /* sem a lista, admin não é reconhecido — admin quase nunca tem ticket parado */ }

  // Quando esta varredura liberou cada ticket pela última vez. Sai do próprio
  // transfer_audit (o número do ticket está no `detail`), sem coluna nova. É o
  // cinto de segurança do pingue-pongue: liberou às 7h42, a Glaucia pegou às
  // 7h43 — o ticket só pode voltar para a fila depois de um prazo inteiro.
  //
  // Desde 15/09 o mesmo mapa também diz se o ticket da Vânia/Lidiane já foi
  // liberado por aqui (CASO LONGO, no laço abaixo), então olha a janela do caso
  // longo — mas NUNCA menos de 24h: zerar JANELA_CASO_LONGO_DIAS para desligar
  // o caso longo não pode desligar junto este cinto do pingue-pongue.
  const ultimaLiberacao = new Map<number, number>();
  try {
    const desde = new Date(Math.min(Date.parse(desdeJanelaCasoLongo()), Date.now() - 24 * 60 * 60 * 1000)).toISOString();
    const { data: libs } = await supabase
      .from("transfer_audit")
      .select("detail, created_at")
      .eq("clinic_token_id", clinicTokenId)
      .eq("trigger", "ficha_parada")
      .gte("created_at", desde)
      .order("created_at", { ascending: false })
      .limit(1000);
    for (const l of (libs || [])) {
      const n = Number(String(l?.detail || "").match(/#(\d+)/)?.[1] || 0);
      const quando = Date.parse(String(l?.created_at || ""));
      if (n && quando && !ultimaLiberacao.has(n)) ultimaLiberacao.set(n, quando);
    }
  } catch { /* sem o histórico vale só a atualização do ticket */ }

  const aberto = expedienteAberto(agoraSP);

  // open E pending: o ticket "pending com dona" é o caso do dono.
  const tickets: any[] = [];
  for (const status of ["open", "pending"]) {
    try {
      const r = await fetch(
        `${creds.baseUrl}/v2/api/external/${creds.apiId}/listTickets?pageNumber=1&status=${status}`,
        { headers: { Authorization: `Bearer ${creds.bearerToken}` } },
      );
      if (!r.ok) { pulou(`listTickets_${status}_${r.status}`); continue; }
      const d = await r.json();
      for (const t of (d?.data || [])) tickets.push(t);
    } catch { pulou(`listTickets_${status}_erro`); }
  }

  const agoraMs = Date.now();
  for (const t of tickets) {
    // CANAL: a clínica tem outras linhas (143 desligada, 164 do marketing) e o
    // dono foi explícito que não quer o robô mexendo nelas.
    if (canal != null && Number(t?.whatsappId) !== canal) { pulou("outro_canal"); continue; }

    const donaId = t?.userId != null ? Number(t.userId) : null;
    const donaNome = String(t?.username || "").trim();
    if (!donaId) { pulou("sem_dona"); continue; }
    if (admins.has(donaId)) { pulou("dona_admin"); continue; }

    const ticketId = Number(t?.id || 0);
    if (!ticketId) { pulou("sem_ticket_id"); continue; }

    // lastMessageAt vem como epoch em MILISSEGUNDOS, string. Ticket antigo às
    // vezes vem sem ele — aí o updatedAt é o melhor que existe.
    const atualizadoMs = Date.parse(String(t?.updatedAt || "")) || 0;
    let ultimaMsgMs = Number(t?.lastMessageAt || 0);
    if (!Number.isFinite(ultimaMsgMs) || ultimaMsgMs <= 0) ultimaMsgMs = atualizadoMs;
    if (!ultimaMsgMs) { pulou("sem_data"); continue; }

    const ociosoMin = minutosParado({
      agoraMs,
      ultimaMensagemMs: ultimaMsgMs,
      atualizadoMs,
      ultimaLiberacaoMs: ultimaLiberacao.get(ticketId) ?? null,
    });
    const idadeDias = (agoraMs - ultimaMsgMs) / 86400000;
    out.avaliados++;

    const _foraV = await atendentesForaHoje(supabase, clinicTokenId);
    const d = decideLiberarFicha({ temDona: true, ociosoMin, idadeDias, expedienteAberto: aberto, casoLongo: !!atendenteDeCasoLongo(donaNome, _foraV) }, limites);
    if (!d.liberar) { pulou(d.motivo); continue; }

    // OPÇÃO A (17/11, decisão do dono): no expediente, ficha em que a atendente falou por último
    // fica com ela — ver atendenteFalouPorUltimo em decideLiberarFicha. Só consulta o banco
    // para quem ia sair por ociosidade.
    if (d.motivo === "ocioso") {
      const _quem = await quemFalouPorUltimoNoTicket(supabase, clinicTokenId, ticketId);
      const _d2 = decideLiberarFicha({ temDona: true, ociosoMin, idadeDias, expedienteAberto: aberto, casoLongo: !!atendenteDeCasoLongo(donaNome, _foraV), atendenteFalouPorUltimo: _quem === "equipe" }, limites);
      if (!_d2.liberar) { pulou(_d2.motivo); continue; }
    }

    // CASO LONGO (pedido do dono, 15/09): ticket da Vânia ou da Lidiane sai da
    // ficha dela UMA vez por caso. Já liberado por esta varredura, ou a conversa
    // já passou pela fila por outro caminho (a Julia, a inatividade) nos últimos
    // 7 dias — fica com ela. Caso de 15/09: a Julia mandou para a fila às 10h, a
    // Lidiane pegou de volta, e às 12h18 a varredura tirou de novo.
    if (atendenteDeCasoLongo(donaNome, _foraV)) {
      const _liberadoEm = ultimaLiberacao.get(ticketId);
      if (_liberadoEm && _liberadoEm >= Date.parse(desdeJanelaCasoLongo())) { pulou("caso_longo_ja_liberado"); continue; }
      const jaPassou = await conversaDoTicketJaPassouPelaFila(supabase, clinicTokenId, ticketId);
      if (jaPassou !== false) { pulou(jaPassou ? "caso_longo_ja_passou_pela_fila" : "caso_longo_erro"); continue; }
    }

    if (out.liberados >= TETO_POR_RODADA) { pulou("teto_da_rodada"); continue; }

    try {
      const r = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/updateticketinfo`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          ticketId,
          status: "pending",
          userId: null,
          ...(canal != null ? { channelId: canal, whatsappId: canal } : {}),
        }),
      });
      if (!r.ok) { pulou(`updateticketinfo_${r.status}`); continue; }
      out.liberados++;
      out.detalhes.push(`#${ticketId} (${donaNome || donaId}, ${Math.round(ociosoMin)}min, ${d.motivo}) → pendentes`);

      // O telefone não vem no listTickets: sai das mensagens do ticket, e só para
      // os tickets que REALMENTE vão ser liberados (no máximo dez por rodada).
      // Sem telefone a linha de auditoria fica órfã na aba Transferências.
      let phone: string | null = null;
      try {
        const rm = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/showAllMessages`, {
          method: "POST", headers: auth, body: JSON.stringify({ ticket: String(ticketId) }),
        });
        if (rm.ok) phone = telefoneDasMensagens((await rm.json())?.data);
      } catch { /* auditoria sem telefone ainda é melhor que nenhuma */ }

      let conversationId: string | null = null;
      if (phone) {
        const curto = phone.slice(-8);
        const { data: conv } = await supabase
          .from("chat_conversations")
          .select("id")
          .eq("clinic_token_id", clinicTokenId)
          .like("phone", `%${curto}`)
          .order("last_message_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        conversationId = (conv as { id?: string } | null)?.id || null;
        if (conversationId) {
          await supabase.from("chat_conversations")
            .update({ assigned_agent_name: null, ticket_status: "pending" })
            .eq("id", conversationId);
        }
      }

      await supabase.from("transfer_audit").insert({
        clinic_token_id: clinicTokenId,
        conversation_id: conversationId,
        phone,
        from_attendant: donaNome || String(donaId),
        to_attendant: null,
        initiated_by: "sistema",
        trigger: "ficha_parada",
        reason: d.motivo,
        detail: `ticket #${ticketId} parado ha ${Math.round(ociosoMin)}min com ${donaNome || donaId} — tirei o nome para todos verem`,
      } as any).then(() => {}, () => {});
    } catch (e) {
      out.detalhes.push(`#${ticketId}: ${(e as Error).message.slice(0, 80)}`);
      pulou("erro_ao_liberar");
    }
  }

  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// FASE 5 — RESGATE DA MENSAGEM PARADA (23/09, pedido do dono)
// ─────────────────────────────────────────────────────────────────────────────
// 23/09 12h14, Fernanda: "Consigo algum ortopedista de pé para ver minha
// ressonância hoje". O ticket era da Glaucia, no almoço. A guarda calou a Julia,
// a Fase 2 devolveu o ticket para a fila às 12h26 — e ninguém respondeu mais.
// O Felipe (16h38) foi igual. A guarda com prazo (08/09) só soltava a PRÓXIMA
// mensagem do paciente; a que já estava esperando nunca era reprocessada.
// Medido de 08 a 23/09: 221 conversas com paciente esperando mais de 30 min com
// a dona do ticket calada, 94 mensagens nunca respondidas.
//
// Esta fase acha essas mensagens e reenvia ao webhook com a marca `__resgate`:
// a Julia responde a mensagem parada, pedindo desculpa pela demora. A regra de
// QUAIS mensagens é a decidirResgate (_shared/atendimento.ts): todas as
// mensagens depois da última fala foram puladas por causa da dona do ticket, a
// primeira é de hoje e passou do prazo da guarda, juntas exigem resposta, o
// ticket não é de admin. Das 7h às 20h (SP), no máximo 2 por rodada.
//
// Roda logo depois da Fase 4 — barata e com teto — e antes das fases caras.
// Marca "| resgatada" ANTES de disparar: se o disparo falhar, não repete (melhor
// perder um resgate do que responder duas vezes). O webhook roda em outro
// worker; o `EdgeRuntime.waitUntil` só garante que a requisição sai.
//
// DESFAZER — o mesmo botão da guarda, um comando, sem deploy:
//     update clinic_tokens set human_guard_timeout_min = 0;
// (desliga também o prazo da guarda: volta a bloquear enquanto houver dona).
const TETO_RESGATES_POR_RODADA = 2;
const RESGATE_HORA_INICIO = 7;
const RESGATE_HORA_FIM = 20;

async function carregarAdmins(creds: { baseUrl: string; apiId: string; bearerToken: string }): Promise<Set<number>> {
  const admins = new Set<number>();
  try {
    const r = await fetch(`${creds.baseUrl}/v2/api/external/${creds.apiId}/listUsers?pageNumber=1`, {
      headers: { Authorization: `Bearer ${creds.bearerToken}`, "Content-Type": "application/json" },
    });
    if (r.ok) {
      const d = await r.json();
      for (const u of (d?.data || [])) {
        if (u && u.id != null && String(u.profile || "").toLowerCase() === "admin") admins.add(Number(u.id));
      }
    }
  } catch { /* sem a lista, admin não é reconhecido */ }
  return admins;
}

async function resgatarMensagensParadas(
  supabase: any,
  cl: { id: string; human_guard_timeout_min?: number | null },
  creds: { baseUrl: string; apiId: string; bearerToken: string; channelId?: string | null },
): Promise<{ avaliadas: number; resgatadas: number; pulos: Record<string, number> }> {
  const out = { avaliadas: 0, resgatadas: 0, pulos: {} as Record<string, number> };
  const pulou = (m: string) => { out.pulos[m] = (out.pulos[m] || 0) + 1; };

  const prazo = Number(cl.human_guard_timeout_min ?? 0) || 0;
  if (prazo <= 0) { pulou("desligado"); return out; }
  const horaSP = Number(
    new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }).format(new Date()),
  );
  if (horaSP < RESGATE_HORA_INICIO || horaSP >= RESGATE_HORA_FIM) { pulou("fora_do_horario"); return out; }

  const agora = Date.now();
  const desde = new Date(agora - 13 * 60 * 60 * 1000).toISOString();
  const ate = new Date(agora - prazo * 60 * 1000).toISOString();
  const { data: puladas } = await supabase
    .from("webhook_messages")
    .select("conversation_id, action_error, message_text")
    .eq("clinic_token_id", cl.id)
    .eq("direction", "incoming")
    .eq("action_status", "skipped")
    .gte("created_at", desde)
    .lte("created_at", ate)
    .order("created_at", { ascending: true })
    .limit(300);

  // candidatas: pulada por causa da dona do ticket, ainda não resgatada nem resolvida
  const conversas: string[] = [];
  for (const p of (puladas || []) as any[]) {
    const erro = String(p.action_error || "");
    if (!/^(?:Humano ativo: (?:raw_payload\(status=open|recent_manual_reply)|Última mensagem foi de atendente humano)/.test(erro)) continue;
    if (erro.includes(MARCA_RESGATADA) || erro.includes("| resolvida")) continue;
    if (p.conversation_id && !conversas.includes(p.conversation_id)) conversas.push(p.conversation_id);
  }
  if (!conversas.length) return out;

  const { data: wh } = await supabase
    .from("user_webhooks")
    .select("webhook_key")
    .eq("clinic_token_id", cl.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  if (!wh?.webhook_key) { pulou("sem_webhook"); return out; }

  let admins: Set<number> | null = null;
  for (const conversa of conversas) {
    if (out.resgatadas >= TETO_RESGATES_POR_RODADA) { pulou("teto_da_rodada"); break; }
    out.avaliadas++;
    const { data: msgs } = await supabase
      .from("webhook_messages")
      .select("id, created_at, direction, ai_intent, action_status, action_error, message_text, sender_phone, raw_payload")
      .eq("conversation_id", conversa)
      .order("created_at", { ascending: false })
      .limit(25);
    const lista = (msgs || []) as any[];
    const ultimaDoPaciente = lista.find((m) => m.direction === "incoming");
    // áudio/arquivo: o webhook transcreveria de novo e duplicaria o cartão — fica para a equipe
    if (/^\[(?:🎤|📎)/.test(String(ultimaDoPaciente?.message_text || ""))) { pulou("audio_ou_arquivo"); continue; }
    const donoId = Number(ultimaDoPaciente?.raw_payload?.ticket?.userId || 0);
    if (donoId && admins === null) admins = await carregarAdmins(creds);
    const decisao = decidirResgate({
      agoraMs: agora,
      prazoMin: prazo,
      donoEhAdmin: !!(donoId && admins?.has(donoId)),
      donoNome: String(ultimaDoPaciente?.raw_payload?.ticket?.user?.name || ""),
      foraDaClinica: await atendentesForaHoje(supabase, cl.id),
      ehDor: dorDoPaciente,
      mensagens: lista.map((m) => ({
        id: m.id,
        created_at: m.created_at,
        direction: m.direction,
        ai_intent: m.ai_intent,
        action_status: m.action_status,
        action_error: m.action_error,
        message_text: m.message_text,
        temMidia: !!(m.raw_payload?.mediaUrl || m.raw_payload?.mediaType),
      })),
    });
    if (!decisao.resgatar) { pulou(decisao.motivo); continue; }

    // marca ANTES de disparar — a rodada seguinte não repete
    for (const m of lista.filter((x) => decisao.ids.includes(x.id))) {
      await supabase
        .from("webhook_messages")
        .update({ action_error: `${String(m.action_error || "")} ${MARCA_RESGATADA}`.slice(0, 480) })
        .eq("id", m.id);
    }
    const base = lista.find((m) => m.id === decisao.ids[decisao.ids.length - 1])?.raw_payload || ultimaDoPaciente?.raw_payload;
    if (!base || typeof base !== "object") { pulou("sem_payload"); continue; }
    // sem o `ticket` da hora da mensagem: dono e status dele estão velhos (o telefone
    // vem de msg.chatid/from, não do ticket), e o webhook gravaria isso no espelho
    const { ticket: _ticketDaHoraDaMensagem, ...semTicket } = base as Record<string, unknown>;
    const corpo = { ...semTicket, __resgate: { ids: decisao.ids, desde: decisao.desde, texto: decisao.texto } };
    const params = new URLSearchParams({ key: String(wh.webhook_key) });
    if (creds.channelId) params.set("channelId", String(creds.channelId));
    params.set("chBaseUrl", creds.baseUrl);
    params.set("chApiId", creds.apiId);
    params.set("chBearerToken", creds.bearerToken);
    const urlWebhook = `${Deno.env.get("SUPABASE_URL")}/functions/v1/whatsapp-webhook?${params.toString()}`;
    const envio = fetch(urlWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cron-secret": Deno.env.get("CRON_SECRET") || "" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(90_000),
    })
      .then((r) => console.log(`[resgate] webhook respondeu ${r.status}`))
      .catch((e) => console.error(`[resgate] webhook falhou: ${(e as Error).message}`));
    try { (globalThis as any).EdgeRuntime?.waitUntil?.(envio); } catch { /* sem waitUntil a promessa segue */ }
    out.resgatadas++;
    const esperaMin = Math.round((agora - Date.parse(decisao.desde)) / 60000);
    console.log(
      `[resgate] ...${String(ultimaDoPaciente?.sender_phone || "").slice(-4)} esperando há ${esperaMin}min (${decisao.ids.length} msg) — a Julia vai responder`,
    );
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // GUARD DE CRON — sem ele esta função executava com um POST vazio de qualquer
  // origem. Em 25/08 um teste assim disparou 7 avisos de WhatsApp para pacientes
  // reais, sobre transferências de 4 a 8 dias antes. O header x-cron-secret já
  // estava declarado no CORS, o que dava aparência de proteção; ninguém o lia.
  //
  // Mesmo formato das outras seis funções de cron: aceita o segredo compartilhado
  // OU uma chamada que já passou pelo gateway com apikey/Authorization (o Kong
  // valida a chave antes de chegar aqui).
  // Só o pg_cron (x-cron-secret) ou a chave de SERVIÇO entram — ver _shared/cron.ts.
  if (!chamadaDeCronAutorizada(req, Deno.env.get("CRON_SECRET"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"))) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  const summary = { checked: 0, reassigned: 0, expired: 0, errors: 0 };

  try {
    // ── FASE 4: varredura da ficha — RODA PRIMEIRO ──────────────────────────
    // Ela nasceu no fim do arquivo e ficou 1 rodada em 10. Medido em 12/09, dez
    // minutos depois de subir: 10 linhas de `[devolver-fila]` no log para UMA de
    // `[ficha]`, e no meio delas "wall clock duration warning / early termination
    // has been triggered". As Fases 1-3 gastam o orçamento do isolate — a 2
    // sozinha avalia ~96 conversas e faz ~50 showticket por rodada — e o worker
    // era morto antes de chegar aqui. Quem vem por último nunca roda.
    //
    // A ordem é a correção: esta fase é barata e TEM TETO (3 chamadas quando não
    // há nada a liberar, no máximo ~33 quando há dez). As outras são as caras, e
    // são justamente as que aguentam ser cortadas no meio: o que sobrou sai na
    // rodada seguinte, e elas já logam quanto ficou para trás.
    // FORA do `if (DEVOLVER_FILA_ENABLED)` de propósito. A chave da Fase 2 é uma
    // variável de ambiente que o dono desliga pelo Easypanel num expediente
    // ruim; se a Fase 4 morasse dentro dela, esse gesto apagaria junto uma coisa
    // que ele nunca pediu para apagar. Esta tem o próprio botão, no banco:
    //     update clinic_tokens set varredura_ficha_min = 0;
    try {
      const agoraSP = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      const agora = { diaDaSemana: agoraSP.getDay(), hora: agoraSP.getHours(), minuto: agoraSP.getMinutes() };
      // FALHA FECHADA: enquanto as colunas de 20260912120000_varredura_da_ficha.sql
      // não existirem, este select devolve erro, a lista vem vazia e a varredura
      // não roda. É de propósito — sem a coluna não existe o botão de desligar,
      // e ligar uma varredura que mexe em ticket de paciente sem ter como desligá-la
      // é exatamente o tipo de coisa que não se faz. O log diz isso em voz alta
      // em vez de deixar "0 avaliados" parecendo "não havia caso nenhum".
      const { data: clinicasF4, error: erroF4 } = await supabase
        .from("clinic_tokens")
        .select("id, avanceai_base_url, avanceai_api_id, avanceai_bearer_token, avanceai_active_channel, varredura_ficha_min, varredura_ficha_fora_min");
      if (erroF4) {
        console.log(`[ficha] DESLIGADA — falta a migration 20260912120000_varredura_da_ficha.sql (${erroF4.message})`);
      }
      for (const cl of (clinicasF4 || [])) {
        const creds = canalVivo(cl);
        if (!creds) { console.log(`[ficha] clinica ${cl.id}: sem canal unico — pulando`); continue; }
        const limites: LimitesDaFicha = {
          // varredura_ficha_offline_min continua no banco e NÃO é mais lida: a regra
          // do offline saiu em 14/09 (a Lidiane marcada offline trabalhou o dia todo).
          ocioso: Number(cl.varredura_ficha_min ?? LIMITES_PADRAO_DA_FICHA.ocioso) || 0,
          foraDeExpediente: Number(cl.varredura_ficha_fora_min ?? LIMITES_PADRAO_DA_FICHA.foraDeExpediente) || 0,
          idadeMaximaDias: LIMITES_PADRAO_DA_FICHA.idadeMaximaDias,
        };
        if (limites.ocioso <= 0) continue;   // desligada nesta clínica
        const r4 = await varrerFichasParadas(supabase, cl.id, creds, limites, agora);
        (summary as any).ficha_avaliados = ((summary as any).ficha_avaliados || 0) + r4.avaliados;
        (summary as any).ficha_liberados = ((summary as any).ficha_liberados || 0) + r4.liberados;
        const p4 = Object.entries(r4.pulos).map(([k, v]) => `${k}=${v}`).join(",") || "nenhum";
        console.log(`[ficha] clinica=${cl.id} canal=${creds.channelId || "plano"} avaliados=${r4.avaliados} liberados=${r4.liberados} pulos: ${p4}`);
        if (r4.detalhes.length) console.log(`[ficha] ${r4.detalhes.join(" | ")}`);
      }
    } catch (e) {
      console.error(`[ficha] fatal: ${(e as Error).message}`);
    }

    // ── FASE 5: resgate da mensagem parada — logo depois da Fase 4 ─────────────
    // Barata quando não há caso (1 select) e com teto de 2 por rodada. Antes das
    // Fases 1-3, que são as caras e aguentam ser cortadas no meio.
    try {
      const { data: clinicasF5 } = await supabase
        .from("clinic_tokens")
        .select("id, ai_enabled, avanceai_base_url, avanceai_api_id, avanceai_bearer_token, avanceai_active_channel, human_guard_timeout_min");
      for (const cl of (clinicasF5 || [])) {
        if (cl.ai_enabled === false) continue;
        const creds = canalVivo(cl);
        if (!creds) continue;
        const r5 = await resgatarMensagensParadas(supabase, cl, creds);
        (summary as any).resgate_avaliadas = ((summary as any).resgate_avaliadas || 0) + r5.avaliadas;
        (summary as any).resgatadas = ((summary as any).resgatadas || 0) + r5.resgatadas;
        const p5 = Object.entries(r5.pulos).map(([k, v]) => `${k}=${v}`).join(",") || "nenhum";
        if (r5.avaliadas || r5.resgatadas) {
          console.log(`[resgate] clinica=${cl.id} avaliadas=${r5.avaliadas} resgatadas=${r5.resgatadas} pulos: ${p5}`);
        }
      }
    } catch (e) {
      console.error(`[resgate] fatal: ${(e as Error).message}`);
    }


    const nowIso = new Date().toISOString();
    const { data: rows, error } = await supabase
      .from("pending_human_transfers")
      .select("id, clinic_token_id, conversation_id, phone, intent, assigned_attendant_name, assigned_attendant_id, attempts_count, previous_attendants, expected_response_by")
      .eq("status", "pending")
      .lte("expected_response_by", nowIso)
      .limit(50);

    if (error) throw error;
    summary.checked = (rows || []).length;

    for (const row of rows || []) {
      try {
        const [{ data: token }, { data: config }, { data: clinicInfo }] = await Promise.all([
          supabase
            .from("clinic_tokens")
            .select("avanceai_base_url, avanceai_api_id, avanceai_bearer_token, avanceai_active_channel, user_id")
            .eq("id", row.clinic_token_id)
            .single(),
          supabase
            .from("clinic_routing_config")
            .select("human_response_timeout_minutes, max_reassignment_attempts, timeout_enabled")
            .eq("clinic_token_id", row.clinic_token_id)
            .maybeSingle(),
          supabase
            .from("clinic_info")
            .select("custom_notes")
            .eq("clinic_token_id", row.clinic_token_id)
            .maybeSingle(),
        ]);

        // POLÍTICA 21/07 ("versão honesta"): NUNCA mais troca de mão silenciosa.
        // No timeout (15min), a Julia manda UM aviso ao paciente — "a {atendente}
        // está finalizando outro atendimento e já te responde" — e encerra o
        // acompanhamento (status 'warned'). A reatribuição automática foi REMOVIDA.
        // (config.timeout_enabled deixou de ser gate: o aviso é sempre ativo.)
        void config; void clinicInfo; void parseVacationNames; void fetchOnlineAttendants; void transferTicket; void stripAccents;

        if (!token?.avanceai_base_url || !token?.avanceai_api_id || !token?.avanceai_bearer_token) {
          await supabase
            .from("pending_human_transfers")
            .update({ status: "expired", resolved_at: nowIso, resolved_reason: "clinic_missing_avanceai_config" })
            .eq("id", row.id);
          summary.expired++;
          continue;
        }

        // Um aviso só, nunca dois: se já avisamos antes, expira em silêncio.
        if ((row.attempts_count || 1) >= 2) {
          await supabase
            .from("pending_human_transfers")
            .update({ status: "expired", resolved_at: nowIso, resolved_reason: "aviso_ja_enviado" })
            .eq("id", row.id);
          summary.expired++;
          continue;
        }

        // Canal certo (lição 19/07 ERR_API_REQUIRES_SESSION): avanceai_active_channel
        // é ARRAY JSON de canais com credenciais PRÓPRIAS; usa o único habilitado.
        let sendBase = token.avanceai_base_url, sendApi = token.avanceai_api_id, sendBearer = token.avanceai_bearer_token;
        let sendChannel: string | null = null;
        try {
          const parsed = typeof token.avanceai_active_channel === "string"
            ? JSON.parse(token.avanceai_active_channel) : token.avanceai_active_channel;
          const enabled = Array.isArray(parsed)
            ? parsed.filter((c: any) => c && c.apiId && c.baseUrl && c.enabled !== false) : [];
          if (enabled.length === 1) {
            sendBase = String(enabled[0].baseUrl);
            sendApi = String(enabled[0].apiId);
            sendBearer = String(enabled[0].bearerToken || token.avanceai_bearer_token || "");
            sendChannel = enabled[0].id != null ? String(enabled[0].id) : null;
          }
        } catch { /* fica nas credenciais planas */ }

        // SEM DONA (semana 10-14/08): 10 das 23 conversas de urgencia nunca
        // entraram nesta fila porque ninguem estava online para receber. Agora o
        // webhook registra a urgencia mesmo assim, com o marcador "(sem dono)" —
        // e aqui o aviso NAO pode dizer "a Fulana esta finalizando outro
        // atendimento", porque nao existe Fulana nenhuma. Texto neutro e' o unico
        // honesto: diz que o caso continua na fila, sem prometer prazo.
        const _semDona = !row.assigned_attendant_name || String(row.assigned_attendant_name).trim().startsWith("(");
        const attName = String(row.assigned_attendant_name || "nossa atendente").split(/\s+/)[0];
        // PRONTO-SOCORRO SÓ PARA QUEM FOI TRANSFERIDO POR URGÊNCIA (07/10, pedido do
        // dono): quem pediu laudo, nota fiscal ou valor (Wilson, Juliana, Heloisa…) lia
        // "procure um pronto-socorro". 18 de 249 linhas em 14 dias eram urgência.
        const _ehUrgencia = String(row.intent || "") === "urgencia";
        const _fraseDoPS = _ehUrgencia ? ` Se for uma emergência, por favor não espere por aqui: procure um pronto-socorro.` : "";
        const warnMsgDoDia = _semDona
          ? (_ehUrgencia
              ? `Oi! 👋 Só passando pra avisar que seu caso continua na fila da nossa equipe e ainda não foi respondido.${_fraseDoPS} 🙏`
              : `Oi! 👋 Só passando pra avisar: seu pedido está com a nossa equipe e elas te respondem por aqui em breve. Obrigado pela paciência! 🙏`)
          : `Oi! 👋 Só passando pra avisar: a ${attName} está finalizando outro atendimento e já já te responde. ` +
            `Obrigado pela paciência! 🙏`;
        // FIM DO EXPEDIENTE (pedido do dono, 15/09): das 17h30 às 18h15 este aviso
        // saía às 17h54, 18h06, 18h28 prometendo "já já te responde" para uma equipe
        // que estava indo embora. Na janela, a frase do dono — quem lê entende que,
        // se não der tempo, fica para amanhã de manhã. Ver FRASE_ENCERRAMENTO.
        const _spAviso = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
        const warnMsg = pertoDoEncerramento({ diaDaSemana: _spAviso.getDay(), hora: _spAviso.getHours(), minuto: _spAviso.getMinutes() })
          ? (_semDona
              ? `Oi! 👋 Só passando pra avisar que seu caso continua na fila da nossa equipe. ${FRASE_ENCERRAMENTO}${_fraseDoPS} 🙏`
              : `Oi! 👋 Só passando pra avisar: ${FRASE_ENCERRAMENTO.replace("Vou tentar passar para um atendente", `vou tentar passar para a ${attName}`)} ` +
                `Obrigado pela paciência! 🙏`)
          : warnMsgDoDia;

        // FORA DO EXPEDIENTE, NENHUM AVISO (caso Cristiano, 14/09). Às 22h42 este
        // aviso disse "seu caso continua na fila da nossa equipe e ainda não foi
        // respondido" para quem a Julia tinha passado às 22h24 — a equipe tinha ido
        // embora havia quatro horas. Ele respondeu "Não quero mais". À noite a
        // própria mensagem da transferência já diz quando a equipe responde
        // (fraseForaDoExpediente); um segundo aviso só lembra que ninguém veio.
        // A linha expira ANTES do claim, e expira de vez: não sobra aviso velho
        // para disparar às 7h30.
        if (!expedienteAberto({ diaDaSemana: _spAviso.getDay(), hora: _spAviso.getHours(), minuto: _spAviso.getMinutes() })) {
          await supabase
            .from("pending_human_transfers")
            .update({ status: "expired", resolved_at: nowIso, resolved_reason: "fora_do_expediente_sem_aviso" })
            .eq("id", row.id)
            .eq("status", "pending");
          console.log(`[human-transfer-timeout] fora do expediente — aviso de espera NÃO enviado (row ${row.id})`);
          summary.expired++;
          continue;
        }

        // ── COMPARE-AND-SWAP ANTES DO ENVIO (spam 28/07) ────────────────────────
        // Até hoje a linha só saía de 'pending' DEPOIS do envio, e o erro do UPDATE
        // não era checado. Como o CHECK da tabela não aceitava 'warned', a gravação
        // falhava calada, a linha continuava 'pending' com o prazo vencido e o cron
        // (*/2min) reenviava o aviso PARA SEMPRE: o Mássimo recebeu ~50 vezes em 1h43,
        // e um segundo paciente da mesma atendente entrou no mesmo ciclo.
        // Agora a linha sai de 'pending' PRIMEIRO e só então enviamos. Se o claim
        // pegar 0 linhas (outra execução já tratou) ou falhar, NÃO enviamos — o pior
        // caso vira "o paciente não recebe o aviso", que é infinitamente melhor que
        // recebê-lo 50 vezes. Silêncio > spam.
        const { data: _claim, error: _claimErr } = await supabase
          .from("pending_human_transfers")
          .update({
            status: "warned",
            attempts_count: (row.attempts_count || 1) + 1,
            resolved_at: nowIso,
            resolved_reason: "aviso_timeout_enviado",
          })
          .eq("id", row.id)
          .eq("status", "pending")
          .select("id");
        if (_claimErr) {
          // Rede de segurança: se nem 'warned' grava (constraint/coluna), força a saída
          // de 'pending' com um status garantidamente válido — nunca deixa em loop.
          console.error(`[human-transfer-timeout] claim falhou (${_claimErr.message}) — expirando p/ não repetir`);
          await supabase
            .from("pending_human_transfers")
            .update({ status: "expired", resolved_at: nowIso, resolved_reason: `claim_falhou: ${_claimErr.message}`.slice(0, 120) })
            .eq("id", row.id);
          summary.errors++;
          continue;
        }
        if (!_claim || _claim.length === 0) { continue; } // outra execução já avisou

        // CARIMBA A HORA DO AVISO EM COLUNA PRÓPRIA (16/08).
        // A partir de agora a linha 'warned' continua viva: quando a atendente
        // responder, o whatsapp-webhook a vira 'responded' e SOBRESCREVE resolved_at
        // com a hora da resposta. Sem warned_at, a hora do aviso sumiria e o painel
        // perderia exatamente a métrica que estamos consertando — o atraso entre
        // aviso e resposta, cuja mediana medida na semana foi 58,5 min.
        //
        // Escrita SEPARADA e best-effort de propósito. O UPDATE do claim acima é o que
        // segura o spam do Mássimo (28/07) e não pode ganhar coluna nova: se a
        // migration ainda não tiver rodado, o claim falharia, cairia na rede de
        // segurança do _claimErr e NENHUM paciente receberia o aviso — o desastre do
        // 28/07 ao contrário. Aqui, se a coluna não existir, só perdemos o carimbo:
        // o aviso sai igual e a resposta humana continua sendo registrada.
        const { error: _warnedAtErr } = await supabase
          .from("pending_human_transfers")
          .update({ warned_at: nowIso })
          .eq("id", row.id);
        if (_warnedAtErr) {
          console.log(`[human-transfer-timeout] warned_at não gravado (non-blocking, migration pendente?): ${_warnedAtErr.message}`);
        }

        const payload: Record<string, unknown> = {
          number: String(row.phone || "").replace(/\D/g, "").replace(/^(?!55)/, "55"),
          body: warnMsg,
          externalKey: crypto.randomUUID(),
          isClosed: false,
        };
        if (sendChannel) { payload.channelId = Number(sendChannel); payload.whatsappId = Number(sendChannel); }
        const res = await fetch(`${sendBase}/v2/api/external/${sendApi}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${sendBearer}` },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          // A linha JÁ saiu de 'pending' (claim acima). Não reenfileira: o aviso é
          // uma cortesia, não vale arriscar o loop que causou o spam de 28/07.
          console.log(`[human-transfer-timeout] aviso falhou HTTP ${res.status} — NÃO reenvia (linha já marcada)`);
          summary.errors++;
          continue;
        }

        // OBSERVABILIDADE (28/07): esta função nunca registrava seus envios em
        // webhook_messages — por isso o spam ficou INVISÍVEL a qualquer consulta ao
        // banco e só apareceu quando a atendente reclamou olhando o painel do Z-PRO.
        // Toda mensagem que sai para o paciente tem que estar no histórico dele.
        try {
          await supabase.from("webhook_messages").insert({
            clinic_token_id: row.clinic_token_id,
            user_id: token.user_id || null,
            sender_phone: String(row.phone || "").replace(/\D/g, ""),
            message_text: warnMsg,
            direction: "outgoing",
            ai_intent: "human_transfer_warning",
            action_status: "success",
            conversation_id: row.conversation_id,
          });
        } catch (e) {
          console.log(`[human-transfer-timeout] log do aviso falhou (non-blocking): ${(e as Error).message}`);
        }
        // Auditoria: aviso registrado (sem troca de mão — from = to = mesma atendente)
        await supabase.from("transfer_audit").insert({
          clinic_token_id: row.clinic_token_id,
          conversation_id: row.conversation_id,
          phone: String(row.phone || "").replace(/\D/g, "") || null,
          from_attendant: row.assigned_attendant_name || null,
          to_attendant: row.assigned_attendant_name || null,
          initiated_by: "julia",
          trigger: "aviso_timeout",
          reason: "sem_resposta_humana_no_prazo",
          detail: warnMsg.slice(0, 120),
        });
        summary.reassigned++; // métrica reaproveitada: agora conta AVISOS enviados
      } catch (e) {
        console.error(`[human-transfer-timeout] row ${row.id} error: ${(e as Error).message}`);
        summary.errors++;
      }
    }

      // ── FASE 2: devolução à fila por inatividade ────────────────────────────
      // Roda independente da Fase 1: aquela percorre pending_human_transfers
      // (transferências que a Julia iniciou) e pode não ter linha nenhuma; esta
      // olha o atendimento EM CURSO, que existe mesmo sem transferência pendente.
      if ((Deno.env.get("DEVOLVER_FILA_ENABLED") || "").toLowerCase() === "true") {
        const prazoPadrao = Number(Deno.env.get("DEVOLVER_FILA_MINUTOS") || "10") || 10;
        const prazoEstendido = Number(Deno.env.get("DEVOLVER_FILA_MINUTOS_ESTENDIDO") || "60") || 60;
        const { data: clinicas } = await supabase
          .from("clinic_tokens")
          .select("id, avanceai_base_url, avanceai_api_id, avanceai_bearer_token, avanceai_active_channel");
        for (const cl of (clinicas || [])) {
          if (!cl.avanceai_base_url || !cl.avanceai_api_id || !cl.avanceai_bearer_token) continue;

          // CANAL CERTO — mesma lição 19/07 (ERR_API_REQUIRES_SESSION) que a Fase 1
          // já aplicava e esta não. As colunas planas da clinic_tokens hoje apontam
          // para o canal 143, que está DESLIGADO: chamar showticket com elas procura
          // o ticket numa sessão que não tem ticket nenhum, e devolve 404 sempre.
          // O canal vivo mora dentro de avanceai_active_channel, com credencial
          // própria — é dele que a Julia fala com o paciente.
          let cBase = cl.avanceai_base_url, cApi = cl.avanceai_api_id, cBearer = cl.avanceai_bearer_token;
          let cChannel: string | null = null;
          try {
            const parsed = typeof cl.avanceai_active_channel === "string"
              ? JSON.parse(cl.avanceai_active_channel) : cl.avanceai_active_channel;
            const habilitados = Array.isArray(parsed)
              ? parsed.filter((ch: any) => ch && ch.apiId && ch.baseUrl && ch.enabled !== false) : [];
            if (habilitados.length === 1) {
              cBase = String(habilitados[0].baseUrl);
              cApi = String(habilitados[0].apiId);
              cBearer = String(habilitados[0].bearerToken || cl.avanceai_bearer_token || "");
              cChannel = habilitados[0].id != null ? String(habilitados[0].id) : null;
            } else if (habilitados.length > 1) {
              // Com dois canais ligados não dá para adivinhar por qual o paciente
              // falou. Pular é melhor que devolver o ticket no canal errado.
              console.log(`[devolver-fila] clinica ${cl.id}: ${habilitados.length} canais ligados — pulando (ambíguo)`);
              continue;
            }
          } catch { /* fica nas credenciais planas */ }

          try {
            const r = await devolverInativosAFila(
              supabase,
              cl.id,
              { baseUrl: cBase, apiId: cApi, bearerToken: cBearer, channelId: cChannel },
              prazoPadrao,
              prazoEstendido,
            );
            (summary as any).fila_avaliados = ((summary as any).fila_avaliados || 0) + r.avaliados;
            (summary as any).fila_devolvidos = ((summary as any).fila_devolvidos || 0) + r.devolvidos;
            // SEMPRE loga (30/08). Antes só falava quando devolvia algo, e por isso
            // cinco dias devolvendo zero pareceram cinco dias sem caso nenhum.
            const pulos = Object.entries(r.pulos).map(([k, v]) => `${k}=${v}`).join(",") || "nenhum";
            console.log(
              `[devolver-fila] clinica=${cl.id} canal=${cChannel || "plano"} avaliados=${r.avaliados} devolvidos=${r.devolvidos} pulos: ${pulos}`,
            );
            if (r.detalhes.length) console.log(`[devolver-fila] ${r.detalhes.join(" | ")}`);
          } catch (e) {
            console.error(`[devolver-fila] clinica ${cl.id}: ${(e as Error).message}`);
          }

          // ── FASE 3: mensagem engolida pelo guard não morre em silêncio ────────
          // Mesmo canal já resolvido acima. Roda depois da devolução de propósito:
          // se a Fase 2 acabou de devolver o ticket, a conversa volta a ser da fila
          // e a mensagem engolida deixa de precisar de alerta na próxima rodada.
          try {
            const e3 = await varrerEngolidas(
              supabase, cl.id,
              { baseUrl: cBase, apiId: cApi, bearerToken: cBearer, channelId: cChannel },
            );
            (summary as any).engolidas_achadas = ((summary as any).engolidas_achadas || 0) + e3.achadas;
            (summary as any).engolidas_sinalizadas = ((summary as any).engolidas_sinalizadas || 0) + e3.sinalizadas;
            (summary as any).engolidas_avisadas = ((summary as any).engolidas_avisadas || 0) + e3.avisadas;
            const p3 = Object.entries(e3.pulos).map(([k, v]) => `${k}=${v}`).join(",") || "nenhum";
            console.log(
              `[engolidas] clinica=${cl.id} achadas=${e3.achadas} sinalizadas=${e3.sinalizadas} avisadas=${e3.avisadas} pulos: ${p3}`,
            );
          } catch (e) {
            console.error(`[engolidas] clinica ${cl.id}: ${(e as Error).message}`);
          }
        }
      }

    return new Response(JSON.stringify({ ok: true, summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(`[human-transfer-timeout] fatal: ${(e as Error).message}`);
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message, summary }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
