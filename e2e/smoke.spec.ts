import { expect, test } from "@playwright/test";

test.describe("Planify smoke", () => {
  test("landing page loads", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Plataforma educacional|Planify/i);
    await expect(
      page.getByRole("heading", { name: /mais clareza para planejar/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /da intenção à aula, em três passos/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /um espaço para cada parte do trabalho/i }),
    ).toBeVisible();
    await expect(page.getByText("Prova real em sala")).toHaveCount(0);
    await expect(page.getByTestId("hero-planning-demo")).toBeVisible();
    await expect(page.getByLabel("Escolha uma demonstração")).toBeVisible();
    await expect(page.locator("#professores video")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /entrar com google/i }),
    ).toHaveCount(0);
    const demoLink = page.getByRole("link", { name: /começar demonstração/i });
    await expect(demoLink).toHaveAttribute(
      "href",
      "/testar-planejamento?exemplo=leitura-6ano",
    );
    await page.getByLabel("Escolha uma demonstração").selectOption("ciencias-7ano");
    await expect(demoLink).toHaveAttribute(
      "href",
      "/testar-planejamento?exemplo=ciencias-7ano",
    );
    await expect(page.getByRole("link", { name: /entrar/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^contato$/i }).first()).toBeVisible();
  });

  test("planning demo opens without login and starts with an editable example", async ({ page }) => {
    await page.goto("/testar-planejamento?exemplo=leitura-6ano");
    await expect(page).toHaveURL(/\/testar-planejamento\?exemplo=leitura-6ano/);
    await expect(
      page.getByText("Demonstração grátis, sem cadastro", { exact: false }),
    ).toBeVisible();
    await expect(page.getByText(/Exemplo pronto para explorar/i)).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: /conteúdos/i }),
    ).toHaveValue(/Leitura e interpretação de crônicas/);
    await expect(
      page.getByRole("heading", { name: /bem-vindo de volta/i }),
    ).toHaveCount(0);
  });

  test("hero demo presets populate the matching planning context", async ({ page }) => {
    const presets = [
      { id: "ciencias-7ano", component: "Ciências", topic: "Ecossistemas brasileiros" },
      {
        id: "matematica-6ano",
        component: "Matemática",
        topic: "Frações e números racionais",
      },
    ] as const;

    for (const preset of presets) {
      await page.goto(`/testar-planejamento?exemplo=${preset.id}`);
      await expect(
        page.getByRole("combobox", { name: "Componente curricular" }),
      ).toHaveValue(preset.component);
      await expect(
        page.getByRole("textbox", { name: /conteúdos/i }),
      ).toHaveValue(new RegExp(preset.topic));
    }
  });

  test("BNCC suggestions stay compact and reveal the full catalog on demand", async ({ page }) => {
    const skills = Array.from({ length: 5 }, (_, index) => ({
      id: `skill-${index + 1}`,
      codigo: `TEST-SKILL-0${index + 1}`,
      descricao: `Habilidade oficial de Língua Portuguesa para leitura e produção textual ${index + 1}.`,
      conteudo: "Leitura e interpretação de crônicas",
      score: 20 - index,
      relevanceScore: 20 - index,
      compatibilidade: "alta",
    }));

    await page.route("**/api/public/planning-trial/sugerir-bncc", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          conteudos: [
            {
              conteudo: "Leitura e interpretação de crônicas",
              catalogo: skills,
              recomendadas: skills,
              habilidades: skills,
              meta: { catalogTotal: 5, recommendedTotal: 5 },
            },
          ],
        }),
      });
    });

    await page.goto("/testar-planejamento?exemplo=leitura-6ano");
    await expect(
      page.getByRole("textbox", { name: /conteúdos/i }),
    ).toHaveValue(/Leitura e interpretação de crônicas/);
    await page.getByRole("button", { name: "Continuar para BNCC" }).click();
    await page.getByRole("button", { name: /Carregar habilidades BNCC/i }).click();

    await expect(page.locator('input[id^="bncc-skill-"]')).toHaveCount(3);
    await page.getByRole("button", { name: "Ver mais 2 recomendações" }).click();
    await expect(page.locator('input[id^="bncc-skill-"]')).toHaveCount(5);
    await expect(page.getByText("Selecionar as 3 principais")).toBeVisible();
  });

  test("login page renders form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /bem-vindo de volta/i })).toBeVisible();
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible();
    await expect(page.getByRole("button", { name: /entrar como/i }).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: /entrar com google/i }),
    ).toHaveCount(0);
  });

  test("activation without checkout session offers existing-account login", async ({ page }) => {
    await page.goto("/planos/ativar");
    await expect(
      page.getByRole("heading", { name: "Ative sua conta com o e-mail do pagamento." }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Entre na sua conta" })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(1);
    await expect(page.getByText("Código da sessão")).toHaveCount(0);
    await expect(page.getByText("session_id=")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Entrar e abrir o painel" })).toBeVisible();
    await page.getByRole("button", { name: "Criar senha" }).click();
    await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sessão da compra necessária" }),
    ).toBeDisabled();
  });

  test("protected route redirects unauthenticated users", async ({ page }) => {
    const response = await page.goto("/dashboard");
    expect(response?.status()).toBeLessThan(500);
    await expect(page).toHaveURL(/login/);
  });

  test("premium routes redirect or challenge unauthenticated users", async ({ page }) => {
    const premiumPaths = [
      "/planejamentos",
      "/biblioteca",
      "/marketplace",
      "/comunidade",
      "/editor",
      "/historico",
      "/banco-questoes",
    ];

    for (const path of premiumPaths) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should not 500`).toBeLessThan(500);
      await expect(page).toHaveURL(/login|planos/);
    }
  });

  test("public SEO and tool routes respond without server error", async ({ page }) => {
    const paths = [
      "/planos",
      "/robots.txt",
      "/sitemap.xml",
      "/materiais",
      "/planejamentos",
      "/inclusao",
      "/aula-completa",
      "/correcao",
      "/termos",
      "/privacidade",
    ];

    for (const path of paths) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should not 500`).toBeLessThan(500);
    }
  });

  test("contact page sends support message by email flow", async ({ page }) => {
    let contactRequested = false;
    await page.route("**/api/contact", async (route) => {
      contactRequested = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          message:
            "Sua mensagem foi enviada à equipe do Planify. Em breve entraremos em contato.",
        }),
      });
    });

    await page.goto("/contato");
    await expect(page.getByRole("heading", { name: /atendimento para professores/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /envie sua mensagem/i })).toBeVisible();
    await page.getByLabel("Nome").fill("Professora Teste");
    await page.getByLabel("E-mail").fill("professora@example.com");
    await page.getByLabel("Assunto").fill("Duvida sobre suporte");
    await page
      .getByLabel("Mensagem")
      .fill("Mensagem de teste com detalhes suficientes para validar o envio.");
    await expect(page.getByRole("button", { name: /enviar mensagem/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /enviar pelo whatsapp/i })).toHaveCount(0);
    await page.getByRole("button", { name: /enviar mensagem/i }).click();
    await expect(
      page.getByText(/sua mensagem foi enviada (?:a|à) equipe do planify/i),
    ).toBeVisible();
    expect(contactRequested).toBe(true);
  });

  test("plans page presents the complete Professor offer", async ({ page }) => {
    await page.goto("/planos");
    await expect(
      page.getByRole("heading", { name: "Menos tempo elaborando. Mais tempo ensinando." }),
    ).toBeVisible();
    await expect(page.getByText("Planify Professor", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Assinar agora" })).toBeVisible();
  });

  test("auth-only routes redirect unauthenticated users", async ({ page }) => {
    for (const path of ["/progresso-bncc", "/bncc", "/gestor"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/login/);
    }
  });

  test("legacy tool links forward unauthenticated users to login", async ({ page }) => {
    for (const path of ["/aula-completa", "/correcao"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/login/);
    }
  });
});
