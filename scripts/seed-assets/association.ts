import { slugFromTitle } from '../../src/lib/slug';
import { apports, gouvernance } from './association/constitution';
import { creation } from './association/creation';
import { financement } from './association/financement';
import { closingSlide } from './klarc-closing';
import type { Page } from './association/layout';
import { propriete } from './association/propriete';

export const TITLE = 'S’associer dans un projet innovant';
export const slideId = (title: string) => 'association-' + slugFromTitle(title);

/** One entry per training module. `target` is resolved to a native agenda link at seed time. */
const modules = [
  {
    label: 'Choix de la structure',
    objective:
      'Engagements avant l’immatriculation, critères de choix entre SAS et SARL, effets entre associés.',
    takeaway:
      'La SAS laisse aux associés la liberté d’organiser pouvoir, entrée et sortie. Avant le Kbis, les signataires s’engagent personnellement, sauf reprise par la société.',
    target: creation[0]!,
  },
  {
    label: 'Statuts et pacte d’associés',
    objective:
      'Comparaison des statuts et du pacte, pouvoirs dans la SAS, prévention des blocages.',
    takeaway:
      'Les statuts s’imposent à tous. Le pacte n’oblige que ses signataires : faites-le signer à chaque nouvel associé.',
    target: gouvernance[0]!,
  },
  {
    label: 'Apports au capital',
    objective: 'Qualification des apports, dispense de commissaire aux apports.',
    takeaway:
      'Le capital n’est pas la trésorerie. Un apport en nature se justifie par une valeur documentée.',
    target: apports[0]!,
  },
  {
    label: 'Propriété intellectuelle entre associés',
    objective: 'Code écrit à plusieurs, mode d’apport, créations des associés, chaîne des droits.',
    takeaway:
      'La qualité d’associé ne transfère aucun droit. Faites apporter ou céder la propriété intellectuelle à la SAS par chaque associé.',
    target: propriete[0]!,
  },
  {
    label: 'Levée de fonds, JEI et aides',
    objective: 'Chronologie, émission ou cession, seuil de détention JEI, fonds publics.',
    takeaway:
      'Négociez le prix par action, pas le nombre d’actions : c’est ce qui préserve le seuil de détention JEI.',
    target: financement[0]!,
  },
];

const agenda = (
  eyebrow: string,
  title: string,
  lead: string,
  description: (module: (typeof modules)[number]) => string,
): Page => ({
  blockType: 'agenda',
  eyebrow,
  title,
  lead,
  items: modules.map((module) => ({
    label: module.label,
    description: description(module),
    target: module.target,
  })),
});

export const pages: Page[] = [
  {
    blockType: 'cover',
    title: TITLE,
    pills: [
      { text: 'Formation : cycle Klarc 11/11' },
      { text: '1er décembre 2026' },
      { text: '11 h à 12 h, Paris' },
    ],
    subtitle:
      'Encadrer les relations entre associés pour assurer l’équilibre, de la création à la sortie.',
  },
  {
    blockType: 'cardGrid',
    eyebrow: 'Cas fictif',
    title: 'Cas d’illustration',
    sidebarText:
      'Chiffres fictifs, repris ponctuellement pour illustrer une règle. Capital de départ : 50 000 €, en 100 actions.',
    columns: '2',
    cards: [
      {
        title: 'Porteur de projet : 30 000 €',
        description: 'Il apporte l’argent du lancement et devient président : 60 % du capital.',
      },
      {
        title: 'Développeur : le code',
        description:
          'Il apporte le prototype qu’il a développé, estimé à 20 000 € : 40 % du capital.',
      },
      {
        title: 'Laboratoire : le moteur',
        description:
          'Il fournit le moteur de calcul intégré au logiciel, sous licence de recherche.',
      },
      {
        title: 'L’industriel : 100 000 €',
        description: 'Il propose plus tard d’investir dans la SAS.',
      },
    ],
  },
  agenda(
    'Programme',
    'Sommaire',
    'De la constitution à la levée de fonds, avec un cas fictif en appui des points techniques.',
    (module) => module.objective,
  ),
  ...creation,
  ...gouvernance,
  ...apports,
  ...propriete,
  ...financement,
  agenda(
    'À retenir',
    'Synthèse',
    'Cliquez sur un module pour y revenir. Place à vos questions.',
    (module) => module.takeaway,
  ),
  closingSlide,
];
