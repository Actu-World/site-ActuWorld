import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Zap, Newspaper, Unlock, Heart, ChevronRight, ChevronDown } from "lucide-react";
import { Section } from "../components/Section";
import { PhoneShowcase } from "../components/app/phone/PhoneShowcase";
import { HowItWorks } from "../components/home/HowItWorks";
import { TrustScoreSection } from "../components/app/TrustScoreSection";
import { H2 } from "../components/H2";
import { PageMeta } from "../components/PageMeta";
import { JsonLd } from "../components/JsonLd";
import { MOBILE_APP_SCHEMA } from "../lib/stores";
import { useLanguage } from "../i18n/LanguageContext";
import {
  PageWrapper,
  AnimatedSection,
  staggerContainer,
  fadeInUp
} from "../components/animations";

export default function AppPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);

  const formats = [
    {
      icon: Zap,
      title: t("La dépêche", "The dispatch"),
      tab: t("Onglet La Une", "Front page tab"),
      desc: t(
        "Une info courte et visuelle, en quelques cartes à faire défiler. Chaque carte s'appuie sur sa propre source.",
        "A short, visual piece of news in a few swipeable cards. Each card relies on its own source."
      ),
    },
    {
      icon: Newspaper,
      title: t("L'article", "The article"),
      tab: t("Onglet Articles", "Articles tab"),
      desc: t(
        "Le format long pour aller au fond d'un sujet : info, enquête, analyse ou opinion, toujours avec ses sources. Tu peux aussi l'écrire et le publier depuis ton ordinateur avec le Studio.",
        "The long format to dig into a topic: news, investigation, analysis or opinion, always with its sources. You can also write and publish it from your computer with the Studio."
      ),
    },
  ];

  // Les 17 thèmes de l'app (lib/explore/themes.ts), dans le même ordre
  const topics = [
    t("Histoire", "History"), t("Sciences", "Science"), t("Technologie & Innovation", "Technology & Innovation"),
    t("Politique", "Politics"), t("International & Conflits", "World & Conflicts"), t("Économie & Finance", "Economy & Finance"),
    t("Justice & Faits divers", "Justice & Crime"), t("Musique & Arts", "Music & Arts"), t("Littérature & Philosophie", "Literature & Philosophy"),
    t("Cinéma & Séries", "Film & TV"), t("Gaming & Esport", "Gaming & Esports"), t("Gastronomie & Cuisine", "Food & Cooking"),
    t("Voyages & Territoires", "Travel & Places"), t("Environnement & Climat", "Environment & Climate"), t("Vie quotidienne & Social", "Everyday Life & Social"),
    t("Santé & Médecine", "Health & Medicine"), t("Sport", "Sport"),
  ];
  const TOPICS_PREVIEW = 8;
  const [showAllTopics, setShowAllTopics] = useState(false);
  const shownTopics = showAllTopics ? topics : topics.slice(0, TOPICS_PREVIEW);

  return (
    <PageWrapper className="min-h-screen bg-aw-bg text-aw-text">
      <PageMeta
        title={t("L'app : le réseau de l'information fiable", "The app: the network for reliable information")}
        description={t("ActuWorld, le réseau de l'info où chaque publication cite sa source, relue par ASV. Lecture 100 % gratuite, sur l'App Store et Google Play.", "ActuWorld, the news network where every post cites its source, reread by ASV. 100% free to read, on the App Store and Google Play.")}
        path="/app"
      />
      <JsonLd data={MOBILE_APP_SCHEMA} />

      {/* HERO : texte à gauche, aperçu de l'app à droite */}
      <Section className="pt-10 md:pt-20 pb-12 md:pb-20">
        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-10 items-center">
          <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="max-w-xl mx-auto lg:mx-0 text-center lg:text-left">
            <motion.p variants={fadeInUp} className="eyebrow mb-5">
              {t("Disponible sur l'App Store et Google Play", "Available on the App Store and Google Play")}
            </motion.p>
            <motion.h1 variants={fadeInUp} className="display">
              {t("ActuWorld, le réseau de l'information", "ActuWorld, the information network")}
            </motion.h1>
            <motion.p variants={fadeInUp} className="lead mt-5 lg:mt-6 mx-auto lg:mx-0">
              {t("Publie, explore et partage sur tous les sujets, avec des sources visibles et un score de confiance clair.", "Publish, explore and share on any topic, with visible sources and a clear trust score.")}
            </motion.p>
            <motion.div variants={fadeInUp} className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3">
              <Link to="/telecharger" className="btn-primary w-full sm:w-auto justify-center">
                {t("Télécharger l'app", "Download the app")}
              </Link>
              <Link to="/reco-src" className="btn-link py-2">
                {t("Découvrir ASV", "Discover ASV")} <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>

          <AnimatedSection>
            <PhoneShowcase />
          </AnimatedSection>
        </div>
      </Section>

      {/* COMMENT ÇA MARCHE : les trois gestes, visuel collant */}
      <HowItWorks />

      {/* VOTE ET BARRE DE CONFIANCE */}
      <TrustScoreSection />

      {/* FORMATS : dépêche et article, tous les sujets */}
      <Section id="formats">
        <AnimatedSection className="max-w-2xl">
          <H2>{t("Deux formats, tous les sujets", "Two formats, every topic")}</H2>
          <p className="lead mt-5">
            {t("De l'info rapide à l'enquête de fond, sur ce qui te passionne.", "From quick news to in-depth investigation, on what you care about.")}
          </p>
        </AnimatedSection>
        <div className="mt-8 md:mt-12 grid md:grid-cols-2 gap-3 md:gap-6">
          {formats.map((f) => (
            <AnimatedSection key={f.title} className="card p-6 md:p-7">
              <div className="flex items-center justify-between gap-4">
                <span className="w-10 h-10 rounded-[10px] bg-aw-success flex items-center justify-center" aria-hidden="true">
                  <f.icon className="w-5 h-5 text-aw-primary" />
                </span>
                <span className="caption text-aw-muted">{f.tab}</span>
              </div>
              <h3 className="text-2xl mt-5">{f.title}</h3>
              <p className="text-aw-muted mt-2 max-w-prose">{f.desc}</p>
            </AnimatedSection>
          ))}
        </div>
        <AnimatedSection className="mt-8 md:mt-10">
          <ul id="app-topics" className="flex flex-wrap gap-2" aria-label={t("Les thèmes de l'app", "The app's topics")}>
            {shownTopics.map((tp) => (
              <li key={tp} className="rounded-lg border border-aw bg-aw-bg px-3 py-1.5 text-sm font-semibold text-aw-text">{tp}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setShowAllTopics((v) => !v)}
            className="btn-link mt-4 py-2"
            aria-expanded={showAllTopics}
            aria-controls="app-topics"
          >
            {showAllTopics
              ? t("Voir moins", "Show less")
              : t(`Voir les ${topics.length} thèmes`, `See all ${topics.length} topics`)}
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showAllTopics ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </AnimatedSection>
      </Section>

      {/* DIFFÉRENCE : affirmation à gauche, deux engagements à droite */}
      <Section id="why" className="bg-aw-surface">
        <div className="grid md:grid-cols-2 gap-8 md:gap-16 items-center">
          <AnimatedSection>
            <H2>{t("Ce qui nous distingue", "What sets us apart")}</H2>
            <p className="lead mt-4">
              {t("Source obligatoire, vérification ASV et jugement communautaire, réunis dans une seule app.", "Mandatory sources, ASV verification and community judgment, together in one app.")}
            </p>
          </AnimatedSection>

          <div className="space-y-3 md:space-y-5">
            <AnimatedSection className="card p-6">
              <div className="flex items-center gap-3 mb-2">
                <Unlock className="w-5 h-5 text-aw-primary" aria-hidden="true" />
                <h3 className="text-xl">{t("Lecture 100 % gratuite", "100% free to read")}</h3>
              </div>
              <p className="text-aw-muted">
                {t("Lire, explorer et consulter les sources sans jamais payer. Aucun abonnement requis.", "Read, explore and check sources without ever paying. No subscription required.")}
              </p>
            </AnimatedSection>
            <AnimatedSection delay={0.1} className="card p-6">
              <div className="flex items-center gap-3 mb-2">
                <Heart className="w-5 h-5 text-aw-primary" aria-hidden="true" />
                <h3 className="text-xl">{t("Ni publicité, ni vente de données", "No ads, no data sales")}</h3>
              </div>
              <p className="text-aw-muted">
                {t("Pas de publicité, pas de vente de données, pas d'algorithme à buzz. ActuWorld se financera par des outils pour les professionnels de l'information, jamais sur ta lecture.", "No ads, no data sales, no hype-driven algorithm. ActuWorld will be funded by tools for information professionals, never by your reading.")}
              </p>
            </AnimatedSection>
          </div>
        </div>
      </Section>

      {/* CTA ASV */}
      <Section>
        <AnimatedSection className="max-w-2xl">
          <H2>{t("Notre analyse de sources", "Our source analysis")}</H2>
          <p className="lead mt-4">
            {t("ASV compare tes publications aux sources citées, signale ce qui en sort et donne des repères sur la fiabilité des sites. Elle éclaire tes lecteurs, elle ne tranche pas à leur place.", "ASV compares your posts with the cited sources, flags what strays from them and gives cues about site reliability. It informs your readers; it does not decide for them.")}
          </p>
          <div className="mt-8">
            <Link to="/reco-src" className="btn-primary w-full sm:w-auto justify-center">
              {t("Découvrir ASV", "Discover ASV")}
            </Link>
          </div>
        </AnimatedSection>
      </Section>
    </PageWrapper>
  );
}
