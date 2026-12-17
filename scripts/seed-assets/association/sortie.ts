import { compare, section, table } from './layout';

const promesse =
  '[C. civ., art. 1124](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040818)';
const preference =
  '[C. civ., art. 1123](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040825)';
const exclusion =
  '[C. com., art. L. 227-16](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006227180)';

const exclusionPrix =
  '[C. com., art. L. 227-18](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006227187) ; C. civ., art. 1843-4';

export const sortie = [
  section(
    '06',
    'Départ et sortie',
    'Organiser dès le pacte le départ d’un fondateur et l’arrivée d’un acquéreur : fondement de la cession forcée, prix et liquidité.',
  ),
  table(
    '06 : Départ et sortie',
    'Départ d’un associé fondateur',
    'Sans clause, un associé qui quitte le projet garde ses actions. Trois mécanismes permettent de les lui racheter.',
    ['Mécanisme', 'En clair', 'Où l’écrire', 'Prix de rachat'],
    [
      [
        '**Promesse de vente**',
        'L’associé s’engage à l’avance à vendre ses actions s’il part, sans pouvoir se rétracter[^1].',
        'Pacte',
        'Fixé par la clause ou par sa formule',
      ],
      [
        '**Exclusion**',
        'Les statuts l’obligent à céder ses actions, pour un motif prévu. Il vote sur cette décision[^2].',
        'Statuts',
        'Statuts ; à défaut, accord ou expert[^3]',
      ],
      [
        '**Reverse vesting**',
        'Plus l’associé reste, moins ses actions sont rachetables.',
        'Pacte',
        'À fixer à part : le vesting ne règle que le nombre d’actions',
      ],
    ],
    [promesse, `${exclusion} ; Cass. com., 23 oct. 2007, n° 06-16.537`, exclusionPrix],
  ),
  compare(
    '06 : Départ et sortie',
    'Clauses de good et bad leaver',
    [
      [
        'Définir le motif',
        'Démission, révocation, faute grave, incapacité : définition contractuelle précise et justificatif convenu. Prévoir la contestation et son effet sur les délais.',
      ],
      [
        'Fixer la valeur',
        'Date et méthode d’évaluation, données utilisées, procédure en cas de désaccord. La décote du bad leaver doit rester proportionnée.',
      ],
      [
        'Organiser la liquidité',
        'Délai d’exercice, preuve du financement de l’acquéreur, date de paiement et pièces de réalisation. Le rachat par la SAS obéit à un autre régime.',
      ],
    ],
    [promesse],
    '**Illustration :** 20 actions sous option après deux ans ; 20 000 € en good leaver, 12 000 € avec une décote de 40 %.',
  ),
  compare(
    '06 : Départ et sortie',
    'Clauses de cession',
    [
      [
        'Préemption',
        'Priorité d’achat aux conditions notifiées. Clause du pacte violée : nullité ou substitution si l’acquéreur la connaissait[^1]. Clause statutaire : cession nulle[^2].',
      ],
      [
        'Sortie conjointe (tag along)',
        'Le minoritaire peut céder aux mêmes conditions. L’acquéreur, tiers au pacte, n’est pas tenu : le cédant rachète ou renonce, selon la clause.',
      ],
      [
        'Sortie forcée (drag along)',
        'Seuil de déclenchement, prix plancher, égalité de traitement. Articulation avec la préemption à prévoir expressément.',
      ],
    ],
    [preference, 'C. com., art. L. 227-15'],
    '**Illustration :** avec un drag à 75 %, le porteur de projet (60 %) ne peut pas forcer le développeur à céder.',
  ),
];
