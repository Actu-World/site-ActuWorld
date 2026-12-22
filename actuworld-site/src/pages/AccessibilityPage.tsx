import { PageMeta } from "../components/PageMeta";
import { useLanguage } from "../i18n/LanguageContext";
import { LegalLayout } from "../components/legal/LegalLayout";

// Accessibilité de l'application mobile. L'URL de cette page est déclarée dans
// App Store Connect (rubrique Accessibilité) et doit rester stable. Ne décrire
// que ce que l'app fait vraiment : Apple demande que chaque fonction déclarée
// marche sur toutes les tâches courantes.
export default function AccessibilityPage() {
  const { isEnglish } = useLanguage();
  const t = (fr: string, en: string) => (isEnglish ? en : fr);

  const sections = [
    {
      id: "prise-en-charge",
      title: t("1. Ce que l'application prend en charge", "1. What the app supports"),
      body: (
        <>
          <p>
            {t(
              "L'application ActuWorld suit les réglages d'accessibilité de ton téléphone, sur iPhone, iPad et Android.",
              "The ActuWorld app follows your phone's accessibility settings, on iPhone, iPad and Android."
            )}
          </p>
          <ul>
            <li>
              <strong>{t("Lecteur d'écran (VoiceOver, TalkBack).", "Screen reader (VoiceOver, TalkBack).")}</strong>{" "}
              {t(
                "Chaque bouton a un nom, un rôle et un état (sélectionné, activé, déplié). Les gestes ont un équivalent dans le menu Actions : voter Fiable ou Douteuse, retourner une dépêche, passer à la suivante, fermer une feuille. Les fenêtres ouvertes gardent le lecteur à l'intérieur, et les votes, confirmations et erreurs sont annoncés.",
                "Every button has a name, a role and a state (selected, on, expanded). Gestures have an equivalent in the Actions menu: vote Reliable or Doubtful, flip a dispatch, move to the next one, close a sheet. Open windows keep the reader inside, and votes, confirmations and errors are announced."
              )}
            </li>
            <li>
              <strong>{t("Contrôle vocal (iPhone, iPad).", "Voice Control (iPhone, iPad).")}</strong>{" "}
              {t(
                "Le nom de chaque bouton commence par le mot affiché à l'écran : dire « Touche Fiable » ou « Touche Commentaires » suffit.",
                "Each button's name starts with the word shown on screen: saying “Tap Reliable” or “Tap Comments” is enough."
              )}
            </li>
            <li>
              <strong>{t("Texte plus grand.", "Larger text.")}</strong>{" "}
              {t(
                "Les textes suivent la taille choisie dans les réglages du téléphone, tailles d'accessibilité comprises. La mise en page s'adapte pour que les textes ne soient pas coupés.",
                "Text follows the size chosen in your phone's settings, including accessibility sizes. The layout adapts so that text is not cut off."
              )}
            </li>
            <li>
              <strong>{t("Mode sombre.", "Dark mode.")}</strong>{" "}
              {t(
                "Dans Réglages > Apparence : Système, Clair ou Sombre.",
                "In Settings > Appearance: System, Light or Dark."
              )}
            </li>
            <li>
              <strong>{t("Contraste suffisant.", "Sufficient contrast.")}</strong>{" "}
              {t(
                "Les couleurs de texte ont un contraste d'au moins 4,5 pour 1 avec leur fond, en clair comme en sombre.",
                "Text colours have a contrast ratio of at least 4.5 to 1 with their background, in both light and dark mode."
              )}
            </li>
            <li>
              <strong>{t("Sans dépendre de la couleur.", "Not relying on colour.")}</strong>{" "}
              {t(
                "La fiabilité d'une source se lit aussi à la forme de son repère (plein, demi, anneau) et à un mot. Les votes ont une icône et un mot, les erreurs une icône et un message.",
                "A source's reliability can also be read from the shape of its marker (full, half, ring) and a word. Votes have an icon and a word, errors an icon and a message."
              )}
            </li>
            <li>
              <strong>{t("Réduire les animations.", "Reduce motion.")}</strong>{" "}
              {t(
                "L'app suit le réglage du téléphone. Tu peux aussi l'activer pour l'app seule, dans Réglages > Accessibilité > Réduire les animations. Les animations décoratives sont alors coupées et les changements d'écran se font sans glissement.",
                "The app follows your phone's setting. You can also turn it on for the app only, in Settings > Accessibility > Reduce motion. Decorative animations are then turned off and screens change without sliding."
              )}
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "non-concerne",
      title: t("2. Ce qui ne s'applique pas", "2. What does not apply"),
      body: (
        <p>
          {t(
            "L'application ne contient ni vidéo ni contenu audio : les sous-titres et l'audiodescription ne sont donc pas concernés.",
            "The app contains no video or audio content, so captions and audio descriptions do not apply."
          )}
        </p>
      ),
    },
    {
      id: "limites",
      title: t("3. Limites connues", "3. Known limitations"),
      body: (
        <ul>
          <li>
            {t(
              "Les photos publiées n'ont pas encore de description écrite par leur auteur. Le lecteur d'écran lit le titre et le texte de la dépêche ou de l'article.",
              "Published photos do not yet have a description written by their author. The screen reader reads the title and text of the dispatch or article."
            )}
          </li>
          <li>
            {t(
              "Cette page concerne l'application mobile. Le Studio web et ASV Pro ne sont pas couverts ici.",
              "This page covers the mobile app. The web Studio and ASV Pro are not covered here."
            )}
          </li>
        </ul>
      ),
    },
    {
      id: "signaler",
      title: t("4. Nous signaler un problème", "4. Report a problem"),
      body: (
        <>
          <p>
            {t(
              "Si une partie de l'application ne marche pas avec ton réglage d'accessibilité, dis-le-nous. Indique l'écran concerné, ton téléphone et le réglage utilisé.",
              "If part of the app does not work with your accessibility setting, let us know. Tell us which screen, your phone and the setting you use."
            )}
          </p>
          <ul>
            <li>
              {t("Par e-mail : ", "By email: ")}
              <a href="mailto:contact@actuworld.fr?subject=Accessibilit%C3%A9">contact@actuworld.fr</a>
              {t(" (objet : « Accessibilité »).", " (subject: “Accessibility”).")}
            </li>
            <li>
              {t(
                "Dans l'application : Réglages > Aide > Signaler un problème.",
                "In the app: Settings > Help > Report a problem."
              )}
            </li>
          </ul>
        </>
      ),
    },
  ];

  return (
    <LegalLayout
      head={
        <PageMeta
          title={t("Accessibilité", "Accessibility")}
          description={t(
            "Ce que l'application ActuWorld prend en charge : VoiceOver et TalkBack, Contrôle vocal, texte plus grand, mode sombre, contraste, réduction des animations.",
            "What the ActuWorld app supports: VoiceOver and TalkBack, Voice Control, larger text, dark mode, contrast, reduced motion."
          )}
          path="/accessibilite"
        />
      }
      title={t("Accessibilité", "Accessibility")}
      meta={t(
        "Cette page concerne l'application mobile ActuWorld (iPhone, iPad et Android). Dernière mise à jour : décembre 2026.",
        "This page covers the ActuWorld mobile app (iPhone, iPad and Android). Last updated: December 2026."
      )}
      sections={sections}
    />
  );
}
