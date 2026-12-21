// Source : biographie du projet (quatrièmes de couverture, profil validé) et informations communiquées pour la V18.
// Aucun élément n'est inventé : ce qui n'est pas confirmé porte `toConfirm`.
export type TimelineKind = 'academique' | 'professionnel' | 'public';
export type TimelineItem = {
  /** Période ou date telle que documentée ; vide si inconnue. */
  period: string;
  title: string;
  organization?: string;
  description?: string;
  kind: TimelineKind;
  /** true : la date ou l'intitulé doit encore être confirmé (affiché comme tel sur le site). */
  toConfirm?: boolean;
};

export const KIND_LABEL: Record<TimelineKind, string> = {
  academique: 'Formation et enseignement',
  professionnel: 'Parcours professionnel',
  public: 'Responsabilité publique',
};

export const TIMELINE: TimelineItem[] = [
  { period: '1990 – 2000', title: 'Enseignant', organization: 'École nationale de Finances', kind: 'academique' },
  { period: '', title: 'Professeur, puis doyen de la faculté d’informatique de gestion', organization: 'Institut supérieur de commerce', kind: 'academique', toConfirm: true },
  { period: '', title: 'Enseignant de logique et d’expression orale et écrite', organization: 'Ancien Institut supérieur de commerce de Gombe', kind: 'academique', toConfirm: true },
  { period: '', title: 'Enseignant', organization: 'ISP de la Gombe, Grand Séminaire de Lodja, Institut facultaire Song-Hwa', kind: 'academique', toConfirm: true },
  { period: '1993', title: 'Conseiller', organization: 'Ministère des Affaires foncières', kind: 'public' },
  { period: '1998 – 1999', title: 'Conseiller', organization: 'Ministère de l’Économie nationale', kind: 'public' },
  { period: '1999', title: 'Membre de la commission de répression des crimes économiques', kind: 'public' },
  { period: '2005', title: 'Membre de la commission de recensement des agents et fonctionnaires de l’État', kind: 'public' },
  { period: '2005 – 2006', title: 'Directeur général', organization: 'Centre culturel congolais « Le Zoo »', description: 'Selon la biographie publiée.', kind: 'professionnel' },
  { period: '2008 – 2012', title: 'Conseiller, chef de la section sociale et culturelle', organization: 'Ministère des Relations avec le Parlement', kind: 'public' },
  { period: '', title: 'Député provincial du territoire de Lubao', organization: 'Assemblée provinciale de Lomami', kind: 'public', toConfirm: true },
  { period: 'Février 2024', title: 'Président du bureau provisoire', organization: 'Assemblée provinciale de Lomami', kind: 'public' },
  { period: 'Décembre 2025', title: 'Nommé Directeur général', organization: 'Haute École de Commerce de Kinshasa', description: 'Par arrêté du ministère compétent (MINESURSI, selon les informations communiquées) ; il succède au professeur Edinson Sebigunda.', kind: 'professionnel' },
  { period: 'Février 2026', title: 'Mise en disponibilité de l’Assemblée provinciale de Lomami', description: 'Déposée afin de se consacrer à ses responsabilités à Kinshasa.', kind: 'public' },
];

export const STUDIES = [
  'Études philo-latines au Petit Séminaire de Kabinda.',
  'Licence en philosophie à l’Université de Lubumbashi.',
  'Diplôme d’études supérieures en philosophie aux Facultés catholiques de Kinshasa.',
  'Doctorat en philosophie à l’Institut pontifical Saint-Anselme de Rome.',
];

/** Fiche d'un ouvrage. Les références non confirmées sont listées dans `toConfirm`, jamais présentées comme certaines. */
export type BookFile = {
  slug: string;
  title: string;
  subtitle?: string;
  isbn: string;
  year?: string;
  publisher?: string;
  cover?: string | null;
  coverAlt?: string;
  summary: string;
  themes: string[];
  presentation: string;
  source: string;
  toConfirm: string[];
};

export const BOOKS: BookFile[] = [
  {
    slug: 'identite-africaine-et-occidentalite',
    title: 'Identité africaine et occidentalité',
    subtitle: 'Une rencontre dialectique',
    isbn: '2-296-00285-4',
    year: '2006',
    publisher: 'L’Harmattan',
    cover: null,
    summary: 'Comment sortir d’un rapport de domination entre l’Europe et l’Afrique ? En redonnant sa valeur à l’identité africaine, pour bâtir un partenariat d’égal à égal.',
    themes: [
      'La rencontre entre l’Europe et l’Afrique',
      'Les relations culturelles entre les peuples',
      'L’identité africaine',
      'L’héritage de l’humanité',
      'L’enrichissement mutuel entre les peuples',
    ],
    presentation: `Le livre part d’une question qui a longtemps pesé sur les relations entre le continent africain et l’Europe : comment passer d’un rapport de domination à un rapport d’égal à égal ? La réponse que l’ouvrage propose passe par l’identité. Redonner sa valeur à l’identité africaine n’est pas, dans cette perspective, une manière de se replier, mais la condition pour entrer en relation sans effacement.

Le texte évoque la rencontre entre l’Europe et l’Afrique, la nature des relations culturelles qui se sont nouées et l’idée d’un héritage de l’humanité auquel chaque peuple contribue. L’horizon n’est pas la séparation mais l’enrichissement mutuel : chaque culture a quelque chose à recevoir et à donner.

Le sous-titre, « Une rencontre dialectique », invite à lire cette relation comme un échange fait de tensions et de dépassements plutôt que comme une opposition figée.

:: Présentation éditoriale originale, établie à partir de la quatrième de couverture. Elle ne reproduit pas le texte de l’ouvrage.`,
    source: 'Quatrième de couverture de l’ouvrage (document fourni par le commanditaire).',
    toConfirm: [
      'Éditeur (L’Harmattan) et année de publication (2006) : repris du dossier du projet, à confirmer sur l’exemplaire.',
      'Nombre de pages et prix : non renseignés (jamais inventés).',
    ],
  },
  {
    slug: 'revolution-culturelle-et-developpement-en-afrique',
    title: 'Révolution culturelle et développement en Afrique',
    isbn: '978-2-336-00929-2',
    publisher: 'L’Harmattan',
    cover: null,
    summary: 'On ne se développe pas avec une culture empruntée : un développement pensé par les Africains, pour les Africains, avec les populations.',
    themes: [
      'Le développement africain',
      'L’autonomie culturelle',
      'La lutte contre le néocolonialisme',
      'La place des populations dans les programmes de développement',
      'Le développement par les Africains et pour les Africains',
      'La dimension collective et communautaire du progrès',
    ],
    presentation: `Ce second ouvrage prolonge la réflexion du premier sur le terrain du développement. Sa thèse centrale tient en une idée : on ne se développe pas avec une culture empruntée. Le développement qui dure est celui qui s’appuie sur les ressources culturelles du peuple qui le conduit.

L’ouvrage défend un développement par les Africains et pour les Africains, et s’inscrit dans la lutte contre le néocolonialisme. Il accorde une place centrale aux populations dans les programmes de développement, les paysans en particulier : ce sont elles qui doivent en être les premières actrices, et non de simples bénéficiaires.

Il souligne enfin la dimension collective et communautaire du progrès : le développement n’est pas la somme de réussites individuelles, mais une entreprise que les peuples mènent ensemble.

:: Présentation éditoriale originale, établie à partir de la page de présentation de l’ouvrage. Elle ne reproduit pas le texte du livre.`,
    source: 'Page de présentation de l’ouvrage (document fourni par le commanditaire).',
    toConfirm: [
      'Éditeur (L’Harmattan) : repris du dossier du projet, à confirmer sur l’exemplaire.',
      'Année de publication, nombre de pages et prix : non renseignés (jamais inventés).',
      'Couverture : non fournie. Le document reçu est une page de présentation, il n’est pas présenté comme une couverture.',
    ],
  },
];
