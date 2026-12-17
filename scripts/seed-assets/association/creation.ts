import { compare, section, table } from './layout';

/** Module d’ouverture : choix de la structure et immatriculation, avant toute question entre associés. */
export const creation = [
  section(
    '01',
    'Choix de la structure',
    'Encadrer les engagements pris ensemble avant l’immatriculation, puis choisir la forme sociale qui organise le mieux les relations entre associés.',
  ),
  compare(
    '01 : Structure',
    'Société en formation',
    [
      [
        'Dès le premier acte',
        'Avant son immatriculation au RCS, la société n’a pas de personnalité morale. Ceux qui signent pour elle s’engagent personnellement, solidairement et indéfiniment[^1].',
      ],
      [
        'Reprise des actes',
        'Par l’état annexé aux statuts, par un mandat portant sur des engagements déterminés, ou par une décision des associés après l’immatriculation[^2]. La reprise vaut depuis l’origine.',
      ],
      [
        'Actes concernés',
        'Accord de confidentialité, licence du laboratoire, premier client : souvent signés avant même le choix de la forme. Convenir entre associés de qui signe quoi.',
      ],
    ],
    ['C. com., art. L. 210-6', 'C. com., art. L. 210-6, R. 210-5 et R. 210-6'],
    '**Entre futurs associés :** celui qui signe reste tenu personnellement tant que la société n’a pas repris l’acte. Lister ensemble les actes à reprendre dans l’état annexé aux statuts.',
  ),
  compare(
    '01 : Structure',
    'SAS ou SARL : critères de choix',
    [
      [
        'SAS : un investisseur est attendu',
        'Actions de préférence, majorités, clauses de sortie : rédaction libre[^1]. En SARL : une voix par part, agrément légal des tiers[^2].',
      ],
      [
        'SAS : deux fondateurs dirigent, rôles distincts',
        'Président et directeur général : les statuts fixent les rôles et les décisions conjointes[^1]. En SARL, chaque cogérant engage seul la société[^2].',
      ],
      [
        'SARL : cercle fermé, sans levée de fonds',
        'La loi fixe l’essentiel : agrément des tiers, majorités, pouvoirs du gérant[^2]. Peu de rédaction, mais peu de marge pour organiser la sortie d’un associé.',
      ],
      [
        'Statut social du dirigeant : à arbitrer',
        'Gérant majoritaire de SARL : régime des indépendants. Président de SAS : assimilé salarié, cotisant sur sa seule rémunération[^3]. À chiffrer avant de choisir.',
      ],
    ],
    [
      'C. com., art. L. 227-5, L. 227-6, L. 227-9 et L. 228-11',
      'C. com., art. L. 223-14, L. 223-18 et L. 223-28',
      'CSS, art. L. 311-3',
    ],
    '**Dans le cas :** l’entrée prévue d’un industriel suffit à retenir la SAS.',
  ),
  table(
    '01 : Structure',
    'SAS ou SARL : effets entre associés',
    'Quatre situations où la forme change concrètement la relation entre associés.',
    ['Situation', 'SARL', 'SAS'],
    [
      [
        '**Engager la société**',
        'Chaque gérant seul ; la répartition des rôles reste interne[^1].',
        'Le président, et le directeur général si les statuts le prévoient[^2].',
      ],
      [
        '**Un minoritaire s’oppose**',
        'Au-delà d’un tiers des parts présentes ou représentées, il bloque la modification des statuts (SARL créée après 2005)[^1].',
        'Selon les majorités et les vetos écrits dans les statuts[^2].',
      ],
      [
        '**Un tiers veut entrer**',
        'Agrément légal : majorité des associés et moitié des parts[^1].',
        'Entrée libre, sauf agrément ou inaliénabilité statutaires[^2].',
      ],
      [
        '**Un associé doit partir**',
        'Aucun mécanisme légal de sortie forcée.',
        'Exclusion, si les statuts la prévoient[^3].',
      ],
    ],
    [
      'C. com., art. L. 223-14, L. 223-18 et L. 223-30',
      'C. com., art. L. 227-6, L. 227-9, L. 227-13 et L. 227-14',
      'C. com., art. L. 227-16',
    ],
  ),
];
