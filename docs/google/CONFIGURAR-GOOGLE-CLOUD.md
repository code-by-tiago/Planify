# Configurar Google Docs no Planify

A integração Google disponível no Planify cria um documento no Google Docs quando
a pessoa escolhe essa exportação. A autorização OAuth `drive.file` é solicitada
somente nesse momento. O login com Google do Planify é um fluxo separado, gerido
pelo provedor de autenticação.

O Planify mantém somente a criação de documentos no Google Docs. Os antigos
endpoints de publicação em turmas foram removidos.

## 1. API e escopos

Ative a **Google Drive API** no projeto Google Cloud. A criação do Docs usa a API
do Drive com escopo limitado aos arquivos criados pelo Planify:

| Escopo | Quando é solicitado |
|--------|---------------------|
| `https://www.googleapis.com/auth/drive.file` | Somente ao exportar para Google Docs |
| `https://www.googleapis.com/auth/userinfo.email` | Identificar a conta Google conectada |

O fluxo solicita somente `drive.file` para criar Google Docs durante a exportação.

## 2. Credenciais OAuth

Crie um ID do cliente OAuth do tipo **Aplicativo da Web**. Cadastre a origem do
site e as URIs de redirecionamento correspondentes aos ambientes:

```text
http://localhost:3000/api/google/oauth/callback
https://SEU-DOMINIO-VERCEL/api/google/oauth/callback
```

O domínio usado no deploy precisa corresponder exatamente ao cadastrado no
Google Cloud Console.

## 3. Variáveis de ambiente

Configure no ambiente local e na Vercel:

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/google/oauth/callback
GOOGLE_OAUTH_STATE_SECRET=
```

Em produção, defina `GOOGLE_REDIRECT_URI` com o domínio ativo da Vercel e use
um segredo forte em `GOOGLE_OAUTH_STATE_SECRET`.

## 4. Tokens

Os tokens OAuth são armazenados no servidor na tabela criada pela migration:

```text
supabase/migrations/20260604_google_integrations.sql
```

Não exponha tokens no frontend nem em logs.

## 5. Verificação

1. Confirme que a Google Drive API está ativa e que as URIs OAuth correspondem
   ao domínio atual.
2. Entre no Planify e abra um material no editor.
3. Escolha **Google Docs** na exportação e conceda a autorização solicitada.
4. Confirme que o documento foi criado na conta Google escolhida.
5. Teste também os downloads locais DOCX e PDF.

Importação e salvamento direto no Google Drive não fazem parte do fluxo de
exportação disponível.
