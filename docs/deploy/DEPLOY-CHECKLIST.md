# Planify | Deploy checklist

## Antes do GitHub

1. Rodar `npm run verify:go-live` (suite completa de smoke + checks estáticos).
2. Rodar `npm run build` local.
2. Rodar auditoria anti-vazamento.
3. Confirmar que .env.local nao aparece no git status.
4. Confirmar que os modelos DOCX oficiais estao presentes.
5. Confirmar que upload/download de Biblioteca e Marketplace funcionam.

## GitHub

1. Criar repositorio privado no GitHub.
2. Adicionar remote.
3. Fazer push da branch principal.
4. Nunca subir .env.local.

## Deploy

1. Configurar variaveis de ambiente no painel do provedor.
2. Configurar Supabase URLs, service role e anon key.
3. Configurar Stripe keys, prices e webhook.
4. Configurar admin email.
5. Rodar build no deploy.
6. Testar login, planos, premium gate, planejamentos, biblioteca, marketplace e editor.

## Google Docs

Validar a integração ativa:
1. OAuth do Docs solicita `drive.file` somente quando a pessoa escolhe Google Docs.
2. O documento é criado na conta Google autorizada.
3. Downloads DOCX e PDF continuam disponíveis.
4. Importação e salvamento direto no Drive permanecem desativados.
