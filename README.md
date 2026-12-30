# Planify

Plataforma pedagógica brasileira para criar, organizar e compartilhar materiais
didáticos alinhados à BNCC. O projeto combina geração assistida, edição visual,
Comunidade Docente e exportação para DOCX, PDF, Google e Classroom.

![CI](https://github.com/code-by-tiago/Planify/actions/workflows/ci.yml/badge.svg)

> **Estado:** Repositório público para avaliação técnica e portfólio. O deploy
> público está pausado por opção de custos (sem cobrança ativa na Vercel). Para
> avaliar o projeto, consulte as capturas de ecrã, o status do CI ou execute
> localmente.
> **Código-fonte:** [github.com/code-by-tiago/Planify](https://github.com/code-by-tiago/Planify)

## Capturas de ecrã

| Planejamento anual | Workspace de Planejamento | Gerador de Provas | Exportação Google Docs |
| --- | --- | --- | --- |
| ![Planejamento anual](docs/screenshots/config-planejamento.png) | ![Workspace de Planejamento](docs/screenshots/workspace-planejamento.png) | ![Gerador de Provas](docs/screenshots/provas.png) | ![Exportação Google Docs](docs/screenshots/exportacao-docs.png) |

## Principais recursos

- Planejamentos, provas, listas, slides, jogos e materiais visuais.
- Sugestões de habilidades BNCC por etapa, componente e conteúdo.
- Exportações com preservação de tabelas, listas, gabaritos e layouts.
- Comunidade Docente com posts, participantes, anexos e moderação.
- Fluxos de marketplace, histórico e integrações opcionais.

## Como avaliar e testar

- **Avaliação rápida (sem serviços externos):** veja as capturas de ecrã, a
  organização em `src/` e o histórico do workflow `CI / verify`.
- **Execução local:**
  1. `npm ci`
  2. Copie `.env.example` para `.env.local` (apenas variáveis necessárias; nunca
     publique segredos).
  3. `npm run dev`
- **Recursos autenticados e integrações:** exigem uma instância Supabase e
  credenciais próprias configuradas em `.env.local`.

## Desenvolvimento

Requisitos: Node.js 22+ e, para fluxos autenticados, uma instância Supabase.

```bash
npm ci
npm run verify:material-quality
npm run typecheck
npm run build
