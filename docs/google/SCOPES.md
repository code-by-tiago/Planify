# Google OAuth — escopos por funcionalidade

Escopos base solicitados em toda conexão:

- `openid`
- `email`
- `https://www.googleapis.com/auth/userinfo.email`

Escopos adicionais:

- Drive: `https://www.googleapis.com/auth/drive.file`
- Forms: `drive.file` e `https://www.googleapis.com/auth/forms.body`
- Classroom: `drive.file`, `classroom.courses.readonly`,
  `classroom.courseworkmaterials` e `classroom.coursework.students`

O parâmetro `scopePreset` pode ser `base`, `drive`, `forms` ou `classroom`.
Funcionalidades existentes devem solicitar somente o conjunto correspondente.
O callback deve preservar os escopos efetivamente concedidos e continuar
verificando-os antes de cada exportação.

Rotação/alteração de escopos exige homologação manual com conta Google de teste.
