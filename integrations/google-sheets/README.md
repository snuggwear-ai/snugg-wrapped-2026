# Captação do Snugg Recap 2026

Cada envio completo cria uma linha na aba **Leads Recap 2026**. A aba registra contato, as 19 respostas, prova-alvo, perfil, atleta, afinidade e aceite. Reenvios com o mesmo ID retornam sucesso sem duplicar a linha. O Apps Script cria a aba na primeira gravação.

## Configuração

1. Na conta com acesso de edição à planilha, crie um projeto do Apps Script e adicione o conteúdo de `Code.gs`.
2. Nas propriedades do script, configure `RECAP_SPREADSHEET_ID` com o ID da planilha e `RECAP_SHEETS_SECRET` com 32 bytes aleatórios em hexadecimal.
3. Implante o script como aplicativo da Web, executando como a conta responsável. O servidor do Recap chama o endpoint sem sessão Google e o script autentica cada gravação pelo segredo.
4. Na hospedagem do Recap, configure `RECAP_SHEETS_URL` com a URL `/exec` e `RECAP_SHEETS_SECRET` com o mesmo segredo nas variáveis do servidor. O Netlify expõe `/api/recap-lead` pela função deste repositório.
5. Valide com um envio fictício. Confira as 19 respostas, o aceite e o WhatsApp na planilha. Repita o mesmo ID para verificar que há uma única linha.

Guarde o segredo nas propriedades do Apps Script e nas variáveis privadas do servidor. Sem as duas variáveis, o Recap identifica a integração como inativa e exibe o aviso de modo de teste.
