import { compare, section, table } from './layout';

export const gouvernance = [
  section(
    '02',
    'Statuts et pacte d’associés',
    'Répartir les règles entre statuts et pacte selon leur opposabilité, leur publicité et leur sanction, et mesurer la portée réelle d’une limitation de pouvoirs.',
  ),
  {
    blockType: 'cardGrid',
    eyebrow: '02 : Statuts et pacte',
    title: 'Notions clés',
    columns: '4',
    cards: [
      {
        title: 'Agrément',
        description:
          'Accord préalable de la société ou des associés à une cession de titres, notamment à un tiers.',
      },
      {
        title: 'Préemption',
        description: 'Priorité d’achat des associés sur les titres mis en vente.',
      },
      {
        title: 'Inaliénabilité',
        description: 'Interdiction temporaire de céder ses titres, dix ans au plus en SAS.',
      },
      {
        title: 'Exclusion',
        description: 'Cession forcée des titres d’un associé, prévue par les statuts.',
      },
      {
        title: 'Vesting',
        description:
          'Acquisition progressive des titres d’un fondateur selon sa durée de présence.',
      },
      {
        title: 'Leaver',
        description:
          'Prix de rachat des titres d’un associé sortant, selon le motif de son départ.',
      },
      {
        title: 'Tag along',
        description: 'Droit du minoritaire de vendre avec le majoritaire, aux mêmes conditions.',
      },
      {
        title: 'Drag along',
        description: 'Obligation du minoritaire de céder si une majorité accepte une offre.',
      },
    ],
  },
  table(
    '02 : Statuts et pacte',
    'Comparaison des statuts et du pacte',
    'Le choix du support décide de l’opposabilité aux nouveaux entrants et de la sanction d’une violation.',
    ['Critère', 'Statuts', 'Pacte d’associés'],
    [
      [
        '**Qui est lié ?**',
        'La société et tous les associés, présents et futurs.',
        'Ses seuls signataires[^3]. Un entrant n’est tenu qu’après adhésion écrite.',
      ],
      [
        '**Publicité**',
        'Déposés au greffe, consultables par les tiers.',
        'Confidentiel : adapté à la valorisation, aux sorties, à la non-concurrence.',
      ],
      [
        '**Modification**',
        'SAS : majorité fixée par les statuts, sauf unanimité légale. SARL : majorité légale[^1].',
        'Unanimité des signataires, sauf clause de modification prévue.',
      ],
      [
        '**Violation**',
        'Cession sans agrément : nullité[^2].',
        'Entre signataires : exécution forcée ou dommages et intérêts. Contre l’acquéreur : nullité ou substitution s’il connaissait le pacte[^3].',
      ],
    ],
    [
      'C. com., art. L. 227-9, L. 227-19 et L. 223-30',
      'C. com., art. L. 227-14 et L. 227-15',
      'C. civ., art. 1123, 1124, 1199 et 1221',
    ],
  ),
  table(
    '02 : Statuts et pacte',
    'Répartition des pouvoirs dans la SAS',
    'Les statuts répartissent le pouvoir. Une limite aux pouvoirs du président n’engage que les associés, pas les tiers[^1].',
    ['Organe', 'Pouvoir', 'Ce que prévoient les statuts'],
    [
      [
        '**Président**',
        'Représente la SAS et l’engage envers les tiers[^1].',
        'Actes soumis à autorisation des associés ; révocation libre ou pour juste motif.',
      ],
      [
        '**Directeur général** ou directeur général délégué',
        'Engage la SAS pour tout acte, comme le président[^1].',
        'Titre et pouvoirs prévus par les statuts ; nomination soumise à publicité. Par exemple, le second fondateur.',
      ],
      [
        '**Directeur général adjoint** ou autre délégataire',
        'Mandat spécial : n’engage la SAS que pour les actes déterminés qu’on lui délègue[^2].',
        'Titre d’usage : délégation du président ou d’un DG, même tacite ; l’écrit sert de preuve.',
      ],
      [
        '**Associés**',
        'Capital, fusion, dissolution, comptes annuels : décision collective obligatoire[^3].',
        'Majorités, quorum, forme : assemblée, écrit, visioconférence.',
      ],
    ],
    [
      'C. com., art. L. 227-5 et L. 227-6',
      'Cass. ch. mixte, 19 nov. 2010, n° 10-10.095',
      'C. com., art. L. 227-9',
    ],
  ),
  table(
    '02 : Statuts et pacte',
    'Prévention des blocages entre associés',
    'Sans clause, un désaccord durable peut mener à la dissolution judiciaire de la société[^1].',
    ['À prévoir', 'Où l’écrire', 'Ce que cela évite'],
    [
      [
        '**Capital** : éviter le 50/50, ou désigner qui tranche',
        'Statuts',
        'Une décision impossible, faute de majorité.',
      ],
      [
        '**Décisions réservées** : liste courte, à prendre à deux',
        'Statuts',
        'Un fondateur qui décide seul de l’essentiel[^2].',
      ],
      [
        '**Médiation préalable** : médiateur, délai et frais fixés',
        'Pacte',
        'Un procès immédiat : action irrecevable avant la médiation[^3].',
      ],
      [
        '**Sortie de blocage** : l’un fixe un prix, l’autre achète ou vend',
        'Pacte',
        'Une cohabitation forcée, ou la dissolution.',
      ],
    ],
    [
      'C. civ., art. 1844-7, 5°',
      'C. com., art. L. 227-6 : limite sans effet envers les tiers',
      'Cass. ch. mixte, 14 févr. 2003, n° 00-19.423 : si l’autre partie l’invoque',
    ],
  ),
];

export const apports = [
  section(
    '03',
    'Apports au capital',
    'Qualifier chaque apport et sécuriser la dispense de commissaire aux apports.',
  ),
  compare(
    '03 : Apports',
    'Types d’apports',
    [
      ['Apport en numéraire', 'Somme d’argent versée à la société, en échange d’actions[^1].'],
      [
        'Apport en nature',
        'Bien autre que de l’argent, transféré à la société en échange d’actions : logiciel, brevet, matériel.',
      ],
      [
        'Apport en industrie',
        'Travail, savoir-faire ou connaissances mis au service de la société, en échange d’actions inaliénables[^2].',
      ],
      [
        'Compte courant d’associé',
        'Prêt d’un associé à la société : ce n’est pas un apport, il ne donne aucune action.',
      ],
    ],
    ['C. civ., art. 1843-2 et 1843-3', 'C. com., art. L. 227-1'],
    'Seuls le numéraire et la nature forment le capital. Le compte courant reste une dette, sans droit de vote.',
  ),
  table(
    '03 : Apports',
    'Dispense de commissaire aux apports',
    'À la constitution, dispense unanime si aucun apport en nature n’excède 30 000 € et si leur total n’excède pas la moitié du capital[^1].',
    ['Test', 'Apport de 20 000 €', 'Variante à 28 000 €'],
    [
      ['**Plafond individuel** : 30 000 €', 'Respecté', 'Respecté'],
      ['**Plafond global** : 25 000 € sur 50 000 €', 'Respecté', '**Dépassé**'],
      ['**Conséquence**', 'Dispense possible, à l’unanimité', '**Commissaire obligatoire**'],
      [
        '**Responsabilité**',
        'Solidaire, pendant cinq ans, envers les tiers, sur la valeur attribuée aux apports[^1]',
        'Identique si la valeur retenue diffère de celle du commissaire',
      ],
    ],
    ['C. com., art. L. 227-1 et D. 227-3. Variante : 28 000 € en nature, 22 000 € en numéraire'],
  ),
];
