import { compare, section, table } from './layout';

export const propriete = [
  section(
    '04',
    'Propriété intellectuelle entre associés',
    'Décider ce que chaque associé met dans la société, ce que la société détient sur leurs créations, et ce qui reste quand l’un d’eux part.',
  ),
  compare(
    '04 : Propriété intellectuelle',
    'Avant la société : un code écrit à plusieurs',
    [
      [
        'Œuvre de collaboration',
        'Un logiciel écrit ensemble par les fondateurs appartient en commun à ses coauteurs. Ils exercent leurs droits d’un commun accord[^1].',
      ],
      [
        'Invention à plusieurs',
        'Brevet déposé ensemble : copropriété. Chacun exploite en indemnisant ceux qui n’exploitent pas ; seul, il ne concède qu’une licence non exclusive, après notification aux autres[^2].',
      ],
      [
        'Risque entre associés',
        'Sans accord, un cofondateur qui part conserve sa part et peut bloquer l’apport de l’ensemble : il faut alors saisir le juge (logiciel) ou racheter sa quote-part (brevet).',
      ],
    ],
    ['CPI, art. L. 113-2 et L. 113-3', 'CPI, art. L. 613-29 et L. 613-32'],
    '**À faire dès la constitution :** apporter ou céder à la SAS la totalité des droits, signée par chaque coauteur.',
  ),
  table(
    '04 : Propriété intellectuelle',
    'Propriété intellectuelle antérieure à la constitution',
    'Le mode retenu fixe la part de capital de l’associé et le sort des droits s’il quitte la société.',
    ['Mode', 'Capital', 'Si l’associé part'],
    [
      [
        '**Apport en propriété**',
        'Actions, à la valeur retenue[^1]',
        'Les droits restent à la SAS.',
      ],
      [
        '**Apport en jouissance**',
        'Actions, pour un droit d’usage[^1]',
        'Les droits reviennent à l’associé au terme prévu ou à la dissolution, pas du seul fait de son départ.',
      ],
      ['**Cession**', 'Aucune action : la SAS paie un prix', 'Les droits restent à la SAS.'],
      [
        '**Licence**',
        'Aucune action : redevance ou gratuité',
        'Résiliation possible selon le contrat : la SAS perd l’usage.',
      ],
    ],
    ['C. civ., art. 1843-3 ; CPI, art. L. 131-3'],
  ),
  table(
    '04 : Propriété intellectuelle',
    'Propriété intellectuelle postérieure à la constitution',
    'La qualité d’associé ne transfère aucun droit : tout dépend du lien entre l’associé et la société.',
    ['Statut de l’associé', 'Titulaire des droits', 'À prévoir'],
    [
      [
        '**Salarié**',
        'Logiciel : la SAS[^1]. Invention de mission : la SAS[^2].',
        'Contrat de travail, mission inventive, rémunération supplémentaire',
      ],
      [
        '**Président ou DG** sans contrat de travail',
        'L’associé, auteur ou inventeur',
        'Cession écrite des créations réalisées dans l’exercice des fonctions, dans le périmètre de l’activité de la société[^3]',
      ],
      [
        '**Prestataire** de la société',
        'L’associé : la facture ne cède rien',
        'Cession écrite conforme au CPI[^3]',
      ],
      [
        '**Apporteur en industrie**',
        'L’associé, sauf cession écrite ; il doit compte à la SAS des gains tirés de l’activité apportée[^3]',
        'Statuts : sort des résultats de son travail',
      ],
    ],
    [
      'CPI, art. L. 113-9',
      'CPI, art. L. 611-7',
      'CPI, art. L. 131-1 et L. 131-3 ; C. civ., art. 1843-3',
    ],
  ),
  {
    blockType: 'mermaid',
    eyebrow: '04 : Propriété intellectuelle',
    title: 'Chaîne des droits',
    lead: 'Chaque flèche correspond à un acte écrit ; le logiciel des salariés revient à la SAS par la loi. Un maillon manquant fragilise toute la chaîne.',
    source:
      'flowchart LR\n  A["Auteurs<br/>freelances"] -->|cèdent à| N["Fondateur<br/>apporteur"]\n  N -->|apporte à| S["SAS"]\n  L["Laboratoire<br/>titulaire du moteur"] -->|concède une licence à| S\n  O["Composants<br/>open source"] -->|imposent leurs licences à| S\n  S -->|livre et concède l’usage au| C["Client"]\n  I["Investisseur"] -.->|audite la chaîne avant d’entrer dans| S\n  classDef step fill:#ffffff,stroke:#02585c,stroke-width:2px,color:#0f2425\n  classDef third fill:#fff7f8,stroke:#d99aa6,stroke-width:2px,color:#0f2425\n  class A,N,S,C step\n  class L,O,I third',
    caption:
      'En dataroom, l’investisseur demande l’inventaire du code, les actes de cession et chaque licence entrante.',
  },
];
