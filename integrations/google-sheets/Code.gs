const TAB_NAME = "Leads Recap 2026";
const CAMPAIGN = "snugg-wrapped-2026";
const CONSENT_VERSION = "snugg-recap-2026-sheets-v1";
const QUESTIONS = [
  {"id":1,"question":"Qual sua distância favorita nas provas?","max":2,"options":["5K","10K","21K, a meia","42K, a maratona","Ainda não corri nenhuma prova"]},
  {"id":3,"question":"Quantos dias por semana você corre?","max":1,"options":["1 dia","2 dias","3 dias","4 dias","5 ou mais"]},
  {"id":2,"question":"Qual sua quilometragem semanal?","max":1,"options":["Até 15 km","De 15 km até 30 km","De 30 km até 50 km","De 50 km até 70 km","Mais de 70 km"]},
  {"id":4,"question":"Há quanto tempo você corre?","max":1,"options":["Menos de 1 ano","1 a 2 anos","3 a 5 anos","6 a 10 anos","Mais de 10 anos"]},
  {"id":5,"question":"Qual seu pace em treino?","max":1,"options":["7:00/km ou mais","De 6:00 a 6:59/km","De 5:00 a 5:59/km","De 4:00 a 4:59/km","Abaixo de 4:00/km"]},
  {"id":6,"question":"Qual seu pace em prova?","max":1,"options":["6:00/km ou mais","De 5:00 a 5:59/km","De 4:00 a 4:59/km","Abaixo de 4:00/km","Ainda não corri prova"]},
  {"id":7,"question":"Por que você corre?","max":3,"options":["Pra bater meu RP","Pela cabeça e pela saúde","Pela corrida e pela resenha depois","Pela banana e pela medalha no fim","Pelo desafio de ir cada vez mais longe"]},
  {"id":8,"question":"Que horas você sai pra treinar?","max":2,"options":["Antes das 6h","No início da manhã (6h–9h)","No fim da manhã (9h–12h)","À tarde (12h–18h)","À noite (a partir das 18h)"]},
  {"id":9,"question":"De qual treino você mais gosta?","max":2,"options":["Longão","Intervalado","Fartlek","Rodagem","Regenerativo"]},
  {"id":10,"question":"Qual seu clima ideal pra correr?","max":1,"options":["Calor de verdade","Sol, sem exagero","Fresquinho","Frio de verdade","Chuva"]},
  {"id":11,"question":"Como prefere correr?","max":5,"options":["Sozinho, com fone","Sozinho, sem fone","Com assessoria ou grupo","Com um amigo ou parceiro","Alterno entre correr só e acompanhado"]},
  {"id":12,"question":"O que você ouve no treino?","max":5,"options":["Música","Podcast","Audiolivro","Alterno entre música e podcast","Corro sem ouvir nada"]},
  {"id":13,"question":"Quantas provas você correu em 2026?","max":1,"options":["Nenhuma","1 ou 2","3 a 5","6 a 9","10 ou mais"]},
  {"id":14,"question":"Sua maior conquista de 2026?","max":1,"options":["Corri minha primeira prova","Bati meu RP","Fiz minha primeira meia ou maratona","Fiz amigos novos na corrida","Voltei de lesão"]},
  {"id":15,"question":"Na parte de baixo, você prefere...","max":2,"options":["Bermuda de compressão","Shorts 2 em 1","Shorts solto e leve","Shorts com vários bolsos","Depende do treino"]},
  {"id":16,"question":"E na parte de cima?","max":2,"options":["Top","Regata","Camiseta","Manga longa","Depende do clima"]},
  {"id":17,"question":"O que você leva pra correr?","max":1,"options":["Relógio ou nada","Celular","Celular e chave","Celular, chave e gel","Celular, chave, gel e fone"]},
  {"id":18,"question":"O que mais importa numa prova?","max":2,"options":["Multidão e torcida na rua","Chance de bater RP","Paisagem bonita","Viajar e curtir com os amigos","Percurso desafiador"]},
  {"id":19,"question":"Como está seu calendário de 2027?","max":1,"options":["Já me inscrevi nas provas","Já escolhi minha prova-alvo","Tenho algumas provas em vista","Vou decidindo no caminho","Corro sem calendário"]}
];

const HEADERS = [
  "ID do envio", "Recebido em (São Paulo)", "Nome", "WhatsApp", "Gênero", "Cidade", "UF",
  "Prova-alvo 2027",
  ...QUESTIONS.map(({ question }, index) => (index + 1) + ". " + question),
  "Perfil Recap", "Atleta mais compatível", "Afinidade (%)",
  "Consentimento", "Aceite em (UTC)", "Versão do aceite"
];

function response_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function authorized_(secret) {
  const expected = PropertiesService.getScriptProperties().getProperty("RECAP_SHEETS_SECRET");
  if (!expected || !/^[a-f0-9]{64}$/.test(expected) ||
      typeof secret !== "string" || secret.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index++) {
    difference |= secret.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function text_(value, max, optional) {
  if (optional && (value === null || value === "")) return "";
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\x00-\x1f\x7f]/.test(value)) {
    throw new Error("invalid_text");
  }
  return value.trim();
}

function answerCells_(answers) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) throw new Error("invalid_answers");
  return QUESTIONS.map(({ id, options, max }, index) => {
    const answer = answers[index];
    const choices = answer?.choices;
    if (answer?.id !== id || !Array.isArray(choices) || !choices.length || choices.length > max ||
        new Set(choices).size !== choices.length || !choices.every(choice => options.includes(choice))) {
      throw new Error("invalid_answers");
    }
    return choices.join(" | ");
  });
}

function buildRow_(data) {
  if (!data || data.campaign !== CAMPAIGN || data.consent !== true ||
      data.consentVersion !== CONSENT_VERSION ||
      typeof data.submissionId !== "string" || !/^[a-f0-9]{32}$/.test(data.submissionId) ||
      typeof data.whatsapp !== "string" || !/^\d{10,11}$/.test(data.whatsapp) ||
      !["feminino", "masculino", "prefiro_nao_dizer"].includes(data.gender) ||
      typeof data.consentedAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(data.consentedAt) ||
      !Number.isFinite(Date.parse(data.consentedAt)) ||
      !Number.isInteger(data.affinity) || data.affinity < 0 || data.affinity > 100) {
    throw new Error("invalid_submission");
  }
  const city = text_(data.city, 100, true);
  const uf = text_(data.uf, 2, true);
  if (Boolean(city) !== Boolean(uf) || (uf && !/^[A-Z]{2}$/.test(uf))) throw new Error("invalid_city");
  return [
    data.submissionId, Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy-MM-dd HH:mm:ss"),
    text_(data.name, 120, false), data.whatsapp, data.gender, city, uf,
    text_(data.targetRace, 150, true), ...answerCells_(data.answers),
    text_(data.club, 120, false), text_(data.athlete, 120, false), data.affinity,
    "Sim", data.consentedAt, data.consentVersion
  ];
}

function leadSheet_() {
  const sheetId = PropertiesService.getScriptProperties().getProperty("RECAP_SPREADSHEET_ID");
  if (!sheetId) throw new Error("missing_spreadsheet");
  const book = SpreadsheetApp.openById(sheetId);
  const sheet = book.getSheetByName(TAB_NAME) || book.insertSheet(TAB_NAME);
  if (sheet.getMaxColumns() < HEADERS.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
  }
  const headers = sheet.getRange(1, 1, 1, HEADERS.length);
  if (sheet.getLastRow() === 0) {
    headers.setValues([HEADERS]).setFontWeight("bold").setFontColor("#ffffff")
      .setBackground("#167986").setWrap(true).setVerticalAlignment("middle");
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 52);
    sheet.setColumnWidths(1, HEADERS.length, 180);
    sheet.setColumnWidth(1, 255);
    sheet.setColumnWidth(3, 220);
  } else if (headers.getValues()[0].some((header, index) => header !== HEADERS[index])) {
    throw new Error("invalid_headers");
  }
  return sheet;
}

function safeCell_(value) {
  return typeof value === "string" && /^[=+\-@']/.test(value) ? "'" + value : value;
}

function doPost(e) {
  let data;
  let row;
  try {
    const text = e?.postData?.contents;
    if (!text || text.length > 12500) return response_({ ok: false, code: "invalid_submission" });
    const envelope = JSON.parse(text);
    if (!authorized_(envelope?.secret)) return response_({ ok: false, code: "unauthorized" });
    data = envelope.submission;
    row = buildRow_(data);
  } catch {
    return response_({ ok: false, code: "invalid_submission" });
  }

  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(5000)) return response_({ ok: false, code: "busy" });
    const sheet = leadSheet_();
    const lastRow = sheet.getLastRow();
    const exists = lastRow > 1 && sheet.getRange(2, 1, lastRow - 1, 1)
      .createTextFinder(data.submissionId).matchEntireCell(true).findNext();
    if (!exists) {
      const nextRow = lastRow + 1;
      if (nextRow > sheet.getMaxRows()) sheet.insertRowsAfter(lastRow, 1000);
      sheet.getRange(nextRow, 1, 1, HEADERS.length).setNumberFormat("@");
      sheet.getRange(nextRow, 30).setNumberFormat("0");
      sheet.getRange(nextRow, 1, 1, HEADERS.length).setValues([row.map(safeCell_)]);
      SpreadsheetApp.flush();
    }
    return response_({ ok: true, submissionId: data.submissionId });
  } catch {
    return response_({ ok: false, code: "storage_unavailable" });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
