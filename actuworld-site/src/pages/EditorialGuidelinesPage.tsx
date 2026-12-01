import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { useLanguage } from "../i18n/LanguageContext";
import { LegalLayout } from "../components/legal/LegalLayout";

// Principes de rédaction d'ActuWorld. L'URL de cette page est déclarée dans la
// Play Console (déclaration « Applis Actualités et magazines ») : elle doit
// rester stable. Les règles décrites ici sont celles que la rédaction applique
// (actuworld-seed-content/CONSIGNES-REDACTION.md) : les garder alignées.
export default function EditorialGuidelinesPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);

  const sections = [
    {
      id: "qui-publie",
      title: t("1. Qui publie sur ActuWorld", "1. Who publishes on ActuWorld"),
      body: (
        <>
          <p>
            {t(
              "Deux types de contenus cohabitent dans l'application :",
              "Two kinds of content live side by side in the app:"
            )}
          </p>
          <ul>
            <li>
              {t(
                "Les contenus de la rédaction ActuWorld, publiés par les comptes officiels (ActuWorld, NewsWorld, ScienceWorld, SocioWorld, CultureWorld, SportWorld), identifiés comme tels sur leur profil. Ils suivent les principes décrits sur cette page.",
                "Content from the ActuWorld newsroom, published by the official accounts (ActuWorld, NewsWorld, ScienceWorld, SocioWorld, CultureWorld, SportWorld), identified as such on their profile. It follows the principles on this page."
              )}
            </li>
            <li>
              {t(
                "Les publications des utilisateurs, signées par leur auteur. Elles doivent respecter les règles de publication des conditions d'utilisation, à commencer par la source obligatoire.",
                "Posts from users, signed by their author. They must follow the posting rules in the terms of use, starting with the mandatory source."
              )}
            </li>
          </ul>
          <p>
            {t("ActuWorld est édité par Maxence Allier, entrepreneur individuel (voir les ", "ActuWorld is published by Maxence Allier, sole trader (see the ")}
            <Link to="/mentions-legales">{t("mentions légales", "legal notice")}</Link>
            {t(").", ").")}
          </p>
        </>
      ),
    },
    {
      id: "sources",
      title: t("2. La source d'abord", "2. Source first"),
      body: (
        <>
          <p>
            {t(
              "Chaque fait publié par la rédaction s'appuie sur une source visible, que le lecteur peut ouvrir lui-même.",
              "Every fact the newsroom publishes rests on a visible source that readers can open themselves."
            )}
          </p>
          <ul>
            <li>
              {t(
                "Une source par carte de dépêche, et une source différente, d'un site différent, pour chaque carte. Un article cite au plus deux sources, datées quand la date est connue.",
                "One source per dispatch card, and a different source, from a different site, for each card. An article cites at most two sources, dated when the date is known."
              )}
            </li>
            <li>
              {t(
                "Nous remontons à l'origine du fait : l'étude, l'organisme qui a mesuré, l'archive, le texte de loi, le chercheur. Une encyclopédie générale ou un média de vulgarisation n'est qu'un dernier recours.",
                "We go back to where the fact comes from: the study, the body that measured it, the archive, the legal text, the researcher. A general encyclopedia or a popular-science outlet is only a last resort."
              )}
            </li>
            <li>
              {t(
                "La page citée porte sur le sujet précis de la carte, pas sur un sujet voisin qui le mentionne en passant.",
                "The cited page is about the exact subject of the card, not a nearby topic that mentions it in passing."
              )}
            </li>
            <li>
              {t(
                "Les sources sont en français, pour que chacun puisse les lire. Chaque lien est ouvert et vérifié avant publication : pas de lien mort.",
                "Sources are in French, so that everyone can read them. Every link is opened and checked before publication: no dead links."
              )}
            </li>
            <li>
              {t(
                "Nous ne faisons pas dire à une source ce qu'elle ne dit pas : chiffres, dates et nuances (« très probablement », « confiance moyenne ») restent ceux de la source, et nous indiquons qui dit quoi.",
                "We never make a source say what it does not say: figures, dates and caveats (“very likely”, “medium confidence”) stay those of the source, and we state who says what."
              )}
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "faits-opinion",
      title: t("3. Faits, analyse et opinion", "3. Facts, analysis and opinion"),
      body: (
        <>
          <p>
            {t(
              "La source prouve les faits ; notre texte les explique, avec nos mots, sans recopier la source. Nous citons court, et seulement quand la formule le mérite.",
              "The source proves the facts; our text explains them, in our own words, without copying the source. We quote briefly, and only when the wording is worth it."
            )}
          </p>
          <p>
            {t(
              "Chaque article affiche son format : Info (faits rapportés), Enquête, Analyse (décryptage) ou Opinion (point de vue de l'auteur). Une opinion est toujours présentée comme telle et n'est jamais affichée comme « vérifiée ».",
              "Every article shows its format: News (reported facts), Investigation, Analysis (explainer) or Opinion (the author's point of view). An opinion is always presented as such and is never displayed as “verified”."
            )}
          </p>
        </>
      ),
    },
    {
      id: "relecture",
      title: t("4. Préparation et relecture", "4. Preparation and review"),
      body: (
        <p>
          {t(
            "Des outils, dont l'intelligence artificielle, peuvent aider à chercher des sources ou à préparer un texte. Aucun contenu de la rédaction n'est publié sans avoir été relu par l'équipe, qui ouvre chaque source et vérifie que le texte dit la même chose qu'elle.",
            "Tools, including artificial intelligence, may help find sources or draft a text. No newsroom content is published without being reviewed by the team, who open every source and check that the text says the same thing."
          )}
        </p>
      ),
    },
    {
      id: "images",
      title: t("5. Images et crédits", "5. Images and credits"),
      body: (
        <ul>
          <li>
            {t(
              "Une image montre le sujet exact dont parle le texte (la personne, l'œuvre, l'objet, le lieu), pas une illustration d'ambiance quand le sujet existe en image.",
              "An image shows the exact subject the text is about (the person, the work, the object, the place), not a mood picture when the subject itself is available."
            )}
          </li>
          <li>
            {t(
              "Nous n'utilisons que des images libres de droits ou dont nous détenons les droits, licence vérifiée.",
              "We only use freely licensed images or images we hold the rights to, with the licence checked."
            )}
          </li>
          <li>
            {t(
              "Chaque image porte son crédit (auteur et licence), avec un lien vers l'original.",
              "Every image carries its credit (author and licence), with a link to the original."
            )}
          </li>
        </ul>
      ),
    },
    {
      id: "independance",
      title: t("6. Indépendance", "6. Independence"),
      body: (
        <p>
          {t(
            "La rédaction choisit ses sujets librement. Elle ne publie pas de contenu payé ou commandé par un tiers. Si un contenu sponsorisé devait un jour exister sur ActuWorld, il serait clairement signalé comme tel et séparé des contenus de la rédaction.",
            "The newsroom chooses its topics freely. It does not publish content paid for or commissioned by a third party. Should sponsored content ever exist on ActuWorld, it would be clearly labelled as such and kept apart from newsroom content."
          )}
        </p>
      ),
    },
    {
      id: "corrections",
      title: t("7. Erreurs et corrections", "7. Errors and corrections"),
      body: (
        <>
          <p>
            {t(
              "Si tu repères une erreur dans un contenu de la rédaction, signale-la depuis l'application ou écris à ",
              "If you spot an error in newsroom content, report it from the app or write to "
            )}
            <a href="mailto:contact@actuworld.fr">contact@actuworld.fr</a>
            {t(
              ". Nous vérifions auprès de la source et corrigeons le contenu. Quand la correction change le sens d'une information, nous l'indiquons dans le texte.",
              ". We check against the source and correct the content. When the correction changes the meaning of the information, we say so in the text."
            )}
          </p>
          <p>
            {t(
              "Un contenu modifié perd son résultat d'analyse ASV jusqu'à une nouvelle analyse.",
              "Edited content loses its ASV result until it is analysed again."
            )}
          </p>
        </>
      ),
    },
    {
      id: "asv",
      title: t("8. ASV et score de confiance", "8. ASV and trust score"),
      body: (
        <>
          <p>
            {t(
              "Les contenus de la rédaction passent par les mêmes outils que ceux des utilisateurs : l'",
              "Newsroom content goes through the same tools as user posts: "
            )}
            <Link to="/reco-src">ASV</Link>
            {t(
              " (ActuWorld Source Verification) analyse les sources citées, et les lecteurs votent pour le score de confiance. La rédaction ne bénéficie d'aucun traitement de faveur.",
              " (ActuWorld Source Verification) analyses the cited sources, and readers vote on the trust score. The newsroom gets no special treatment."
            )}
          </p>
          <p>
            {t(
              "L'ASV est une aide à la lecture, faillible, qui ne dit pas si une information est vraie ou fausse. Le jugement final reste celui du lecteur.",
              "ASV is a reading aid. It can be wrong, and it does not say whether information is true or false. The final judgement remains the reader's."
            )}
          </p>
        </>
      ),
    },
    {
      id: "contact",
      title: t("9. Contact", "9. Contact"),
      body: (
        <p>
          {t("Pour toute question sur ces principes : ", "For any question about these principles: ")}
          <a href="mailto:contact@actuworld.fr">contact@actuworld.fr</a>
          {t(", ou la page ", ", or the ")}
          <Link to="/contact">{t("Contact", "Contact page")}</Link>
          {t(". Les règles qui s'appliquent aux publications des utilisateurs sont dans les ", ". The rules for user posts are in the ")}
          <Link to="/terms">{t("conditions d'utilisation", "terms of use")}</Link>
          {t(".", ".")}
        </p>
      ),
    },
  ];

  return (
    <LegalLayout
      head={
        <PageMeta
          title={t("Charte éditoriale", "Editorial guidelines")}
          description={t(
            "Les principes de rédaction d'ActuWorld : sources vérifiables, faits et opinion séparés, relecture, crédits des images, indépendance et corrections.",
            "ActuWorld's editorial guidelines: verifiable sources, facts kept apart from opinion, review, image credits, independence and corrections."
          )}
          path="/charte-editoriale"
        />
      }
      title={t("Charte éditoriale", "Editorial guidelines")}
      meta={t(
        "Les principes que suit la rédaction ActuWorld pour ses dépêches et ses articles. Dernière mise à jour : décembre 2026.",
        "The principles the ActuWorld newsroom follows for its dispatches and articles. Last updated: December 2026."
      )}
      sections={sections}
    />
  );
}
