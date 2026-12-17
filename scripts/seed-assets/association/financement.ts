import { compare, section, table } from './layout';

const jei =
  '[CGI, art. 44 sexies-0 A](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053543750/2026-12-01/)';
const pret =
  '[Bpifrance : Prêt Innovation R&D classique](https://www.bpifrance.fr/catalogue-offres/pret-innovation-rd-classique-0)';

export const financement = [
  section(
    '05',
    'Levée de fonds, JEI et aides',
    'Faire entrer un investisseur, c’est accueillir un nouvel associé : ce que l’opération change pour les fondateurs, puis l’effet de sa présence sur le statut JEI et l’accès aux aides.',
  ),
  {
    blockType: 'timeline',
    eyebrow: '05 : Levée de fonds',
    title: 'Chronologie d’une levée de fonds',
    lead: 'L’équilibre entre fondateurs et investisseur se fixe à la lettre d’intention : les étapes suivantes le vérifient, puis le rédigent.',
    steps: [
      {
        label: 'Préparation',
        description:
          'Montant recherché, valorisation, dataroom : statuts, pacte, contrats, chaîne des droits.',
      },
      {
        label: 'Lettre d’intention',
        description:
          'Prix par action et clauses clés. Exclusivité et confidentialité engagent dès la signature.',
      },
      {
        label: 'Audit',
        description:
          'L’investisseur vérifie la dataroom. Un défaut découvert rouvre la discussion sur le prix.',
      },
      {
        label: 'Documentation',
        description: 'Pacte, statuts modifiés et garanties : rédaction de ce que la lettre a fixé.',
      },
      {
        label: 'Réalisation',
        description:
          'Décision des associés, souscription, versement des fonds, émission des actions.',
      },
    ],
  },
  table(
    '05 : Levée de fonds',
    'Augmentation de capital et cession de titres',
    'Deux voies d’entrée pour un investisseur, deux effets sur l’équilibre entre associés.',
    ['Entre associés', 'Augmentation de capital', 'Cession de titres'],
    [
      [
        '**Qui reçoit le prix ?**',
        'La SAS : nominal et prime entrent dans ses fonds propres[^1].',
        'L’associé cédant, imposé sur sa plus-value. La SAS ne reçoit rien.',
      ],
      [
        '**Qui voit sa part baisser ?**',
        'Ceux qui ne souscrivent pas. Dans le cas : 100 actions nouvelles, les fondateurs passent de 60 et 40 % à 30 et 20 %.',
        'Le seul cédant : la part des autres associés est inchangée.',
      ],
      [
        '**Avant l’entrée**',
        'Adhésion au pacte ; licences entrantes à relire : changement de contrôle.',
        'Mêmes vérifications ; agrément et préemption à purger.',
      ],
    ],
    ['C. com., art. L. 225-128'],
  ),
  {
    blockType: 'stats',
    eyebrow: '05 : Levée de fonds',
    title: 'Cas pratique : seuil de détention JEI',
    lead: 'Règle : 50 % au moins du capital détenu en continu par des personnes physiques ou détenteurs admis[^1]. Ici : fondateurs 100 actions, industriel non admis.',
    stats: [
      {
        value: '50 %',
        label: '100 actions nouvelles à 1 000 € : 100 000 € levés, seuil tenu sans marge.',
      },
      { value: '49,75 %', label: '101 actions au même prix : 101 000 € levés, statut JEI perdu.' },
      { value: '50 %', label: '100 actions à 1 010 € : même montant levé, seuil préservé.' },
    ],
    footnotes: [
      { text: jei },
      {
        text: 'Le seuil vaut pour les droits de vote comme pour les droits aux bénéfices : des actions de préférence à dividende majoré peuvent le faire franchir.',
      },
    ],
  },
  compare(
    '05 : Levée de fonds',
    'Fonds publics et fonds propres',
    [
      [
        'Fonds propres',
        '**Définition :** capital, primes d’émission, réserves et résultats accumulés : l’argent des associés, que la société n’a pas à rembourser.\n\n**Attention :** les pertes les réduisent.',
      ],
      [
        'Quasi-fonds propres',
        '**Définition :** financements durables mais remboursables : comptes courants d’associés bloqués, obligations convertibles, prêts participatifs.\n\n**Règle :** ils ne sont plus pris en compte pour dimensionner les aides[^1].',
      ],
      [
        'Conséquences entre associés',
        'Financer en capital plutôt qu’en compte courant avant de déposer un dossier ; convertir les comptes courants existants.\n\n**Exception :** le Prêt Innovation R&D retient encore les deux, 3 M€ au plus[^2].',
      ],
    ],
    ['À confirmer auprès du financeur avant tout dépôt de dossier', pret],
    'Un financeur public dimensionne son aide sur les fonds propres : la façon dont les associés financent la société compte autant que le montant.',
  ),
];
