import Image from "next/image";
import Link from "next/link";
import styles from "./landing-create-block.module.css";

const showcaseItems = [
  {
    title: "Planejamentos oficiais",
    href: "/planejamento-escolar-com-ia",
    image: "/marketing/create-showcase/planejamento-anual.png",
    alt: "Prévia de um planejamento anual com tabela trimestral",
  },
  {
    title: "Provas criadas com IA",
    href: "/gerador-de-provas-com-ia",
    image: "/marketing/create-showcase/prova-ia.svg",
    alt: "Prévia ilustrativa de uma avaliação de Ciências com questões e alternativas",
  },
  {
    title: "Atividades para a turma",
    href: "/gerador-de-atividades-com-ia",
    image: "/marketing/create-showcase/atividade-ia.svg",
    alt: "Prévia ilustrativa de uma atividade de Ciências sobre o ciclo da água",
  },
  {
    title: "Inclusão e adaptação curricular",
    href: "/dashboard?tipo=inclusao",
    image: "/marketing/create-showcase/pei-plano-individualizado.png",
    alt: "Prévia de material adaptado para inclusão",
  },
] as const;

export function LandingCreateBlock() {
  function renderShowcaseCards(duplicate = false) {
    return showcaseItems.map((item) => (
      <Link
        key={item.title}
        href={item.href}
        className={styles.card}
        tabIndex={duplicate ? -1 : undefined}
      >
        <span className={styles.media}>
          <Image
            src={item.image}
            alt={item.alt}
            width={552}
            height={404}
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 22vw, 82vw"
            className={styles.image}
          />
        </span>
        <span className={styles.caption}>
          <span className={styles.accent} aria-hidden="true" />
          <span>{item.title}</span>
        </span>
      </Link>
    ));
  }

  return (
    <section
      className={styles.section}
      aria-label="Modelos de materiais Planify"
      data-landing-showcase
    >
      <div className={styles.header}>
        <p className={styles.eyebrow}>Feito para a rotina docente</p>
        <h2 className={styles.title}>
          Do planejamento à atividade: tudo começa com a sua ideia
        </h2>
        <p className={styles.lead}>
          Explore exemplos das quatro ferramentas principais do Planify e imagine
          o que sua turma pode criar.
        </p>
      </div>
      <div
        className={styles.viewport}
        role="region"
        aria-roledescription="carrossel"
        aria-label="Vitrine de exemplos do Planify"
        aria-live="off"
        data-testid="landing-showcase"
      >
        <div className={styles.track}>
          <div className={styles.group}>{renderShowcaseCards()}</div>
          <div
            className={`${styles.group} ${styles.groupDuplicate}`}
            aria-hidden="true"
          >
            {renderShowcaseCards(true)}
          </div>
        </div>
      </div>
    </section>
  );
}
