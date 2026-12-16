# Google OAuth — escopos por funcionalidade

Escopos base solicitados em toda conexão:

- `openid`
- `email`
- `https://www.googleapis.com/auth/userinfo.email`

Escopos adicionais:

- Drive: `https://www.googleapis.com/auth/drive.file`

O parâmetro `scopePreset` pode ser `base` ou `drive`. A autorização `drive.file`
é solicitada somente quando a pessoa escolhe exportar para Google Docs. O callback
preserva os escopos efetivamente concedidos e verifica a autorização antes da
exportação.

Rotação/alteração de escopos exige homologação manual com conta Google de teste.
