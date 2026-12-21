/**
 * Textes éditoriaux de RÉFÉRENCE du site (V18).
 *
 * Règles de fiabilité : seules les informations du projet (profil, biographie validée, quatrièmes de couverture
 * des deux ouvrages) et celles communiquées par le commanditaire sont utilisées. Rien n'est inventé : pas de
 * diplôme daté, pas de distinction, pas de statistique, pas de citation. Les ambitions de l'établissement sont
 * présentées comme des ORIENTATIONS, jamais comme des réalisations.
 *
 * Chaque chapitre peut être remplacé depuis l'administration (module « Chapitres du site ») : une ligne PUBLIÉE
 * remplace le texte de référence ci-dessous. `needsValidation` liste ce que le secrétariat doit encore confirmer.
 */
import { getSections, type SiteSection } from './content';

import { SECTION_KEYS, SECTION_LABELS, type SectionKey } from './section-keys';
export { SECTION_KEYS, SECTION_LABELS };
export type { SectionKey };

export type EditorialSection = {
  key: SectionKey;
  /** Libellé court (menu, ancres, administration). */
  nav: string;
  kicker: string;
  title: string;
  lead?: string;
  /** Balisage éditorial (voir lib/rich-text.ts). */
  body: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  /** Points à faire confirmer avant de considérer le chapitre comme définitif. */
  needsValidation: string[];
  /** true si le texte vient de l'administration (publié) ; false si c'est le texte de référence. */
  fromAdmin: boolean;
};

export const DEFAULT_SECTIONS: Record<SectionKey, Omit<EditorialSection, 'fromAdmin'>> = {
  portrait: {
    key: 'portrait',
    nav: 'Portrait',
    kicker: 'Portrait et biographie',
    title: 'Comprendre l’homme derrière la fonction.',
    lead: 'Philosophe de formation, professeur de vocation, auteur et responsable public : un itinéraire qui se lit mieux dans la durée que dans une fiche de poste.',
    image: '/images/dg/suit.webp',
    imageAlt: 'Portrait de José Kaputa Lota en costume',
    body: `José Kaputa Lota est né le 14 décembre 1959 à Lubao, dans l’actuelle province de Lomami, en République démocratique du Congo. C’est de ce territoire que part un itinéraire qui le mène des études au séminaire à Kabinda jusqu’aux facultés de Lubumbashi, de Kinshasa et de Rome, puis des salles de cours aux responsabilités publiques et à la direction d’un établissement d’enseignement supérieur.

Docteur en philosophie de l’Institut pontifical Saint-Anselme de Rome, il appartient à cette lignée d’universitaires pour qui la réflexion n’est pas un exercice séparé de l’action, mais la manière même de l’aborder. Il a notamment enseigné la logique ainsi que l’expression orale et écrite au sein de l’ancien Institut supérieur de commerce de Gombe : deux disciplines qui apprennent à raisonner avec rigueur et à dire clairement ce que l’on pense, et qui ont toute leur place dans une école formant des gestionnaires.

Son parcours ne se limite pas à l’amphithéâtre. Il a été conseiller au ministère des Affaires foncières, puis au ministère de l’Économie nationale, membre de commissions publiques, directeur général du Centre culturel congolais « Le Zoo » et conseiller au ministère des Relations avec le Parlement. Cette familiarité avec l’administration de l’État, dans des secteurs aussi différents que le foncier, l’économie, la culture et les relations institutionnelles, donne à son regard sur la gouvernance une épaisseur que l’on ne trouve pas dans les seuls cursus académiques.

Il est aussi l’auteur de deux ouvrages consacrés à l’identité africaine, à la rencontre entre l’Afrique et l’Occident et au développement : *Identité africaine et occidentalité* et *Révolution culturelle et développement en Afrique*. Élu député provincial du territoire de Lubao, il a présidé le bureau provisoire de l’Assemblée provinciale de Lomami en février 2024, avant d’être nommé, en décembre 2025, Directeur général de la Haute École de Commerce de Kinshasa.

:: Les pages suivantes reprennent chacune de ces étapes. Lorsqu’une date ou un intitulé n’est pas encore confirmé, il est signalé comme tel.`,
    needsValidation: [
      'Lieu et date de naissance : confirmés par le dossier du projet (14 décembre 1959, Lubao) — à rapprocher d’une pièce officielle.',
      'Désignation exacte de l’établissement d’enseignement de la logique et de l’expression orale et écrite (« ancien ISC-Gombe »).',
    ],
  },

  formation: {
    key: 'formation',
    nav: 'Formation',
    kicker: 'Formation et parcours académique',
    title: 'La pensée comme fondement de l’action.',
    lead: 'Du petit séminaire à Rome : une formation philosophique longue, suivie de plusieurs décennies d’enseignement.',
    image: '/images/dg/tribune.webp',
    imageAlt: 'Autorités académiques en tenue de cérémonie',
    body: `La formation de José Kaputa Lota est d’abord une formation de l’esprit. Elle commence par des études philo-latines au Petit Séminaire de Kabinda, où l’on apprend, par les langues anciennes et les humanités, à lire lentement, à argumenter et à écrire. Elle se poursuit par une licence en philosophie à l’Université de Lubumbashi, puis par un diplôme d’études supérieures en philosophie aux Facultés catholiques de Kinshasa.

Le doctorat en philosophie, obtenu à l’Institut pontifical Saint-Anselme de Rome, achève ce cursus. Il inscrit sa réflexion dans une tradition universitaire exigeante et dans un dialogue entre la pensée africaine et la philosophie occidentale, qui est précisément le sujet de ses livres.

## Enseigner la logique, enseigner à dire

L’enseignement occupe ensuite une place centrale. Il enseigne à l’École nationale de Finances de 1990 à 2000, puis comme professeur et doyen de la faculté d’informatique de gestion à l’Institut supérieur de commerce. Il a aussi enseigné à l’Institut supérieur pédagogique de la Gombe, au Grand Séminaire de Lodja et à l’Institut facultaire Song-Hwa. Au sein de l’ancien Institut supérieur de commerce de Gombe, il a donné des cours de logique ainsi que d’expression orale et écrite.

Ce choix de disciplines n’a rien d’anodin pour un philosophe devenu professeur dans le monde de la gestion. La logique forme à distinguer un raisonnement valide d’un raisonnement séduisant ; l’expression orale et écrite forme à rendre ce raisonnement intelligible et persuasif. Ensemble, elles composent un socle commun à tous les métiers de décision.

## La transmission comme fil conducteur

De la salle de séminaire à la faculté de gestion, l’enseignement apparaît comme le fil le plus constant de son parcours. Il traverse des établissements très différents : écoles de finances, instituts de commerce, séminaires, institut pédagogique. Cette diversité compte : elle témoigne d’une pratique de la transmission adaptée à des publics variés, des futurs enseignants aux futurs gestionnaires.

:: Les années d’obtention des diplômes et les dates précises de chaque poste d’enseignement ne figurent pas dans les sources disponibles : elles ne sont donc pas indiquées ici.`,
    needsValidation: [
      'Années d’obtention de chaque diplôme (licence, diplôme d’études supérieures, doctorat) : non précisées dans les sources.',
      'Intitulé du doctorat (sujet, année, jury) : non précisé.',
      'Périodes d’enseignement à l’ISC (professeur, puis doyen de la faculté d’informatique de gestion), à l’ISP de la Gombe, au Grand Séminaire de Lodja et à l’Institut facultaire Song-Hwa.',
      'Identité entre « l’Institut supérieur de commerce » (doyen) et « l’ancien ISC de Gombe » (logique, expression orale et écrite).',
    ],
  },

  parcours: {
    key: 'parcours',
    nav: 'Parcours',
    kicker: 'Parcours professionnel et responsabilités publiques',
    title: 'Une expérience construite au fil des responsabilités.',
    lead: 'Enseignant, conseiller de ministères, directeur d’un centre culturel, élu provincial : la chronologie des fonctions connues.',
    body: `Le parcours de José Kaputa Lota ne suit pas une ligne unique. Il alterne l’enseignement et le service de l’État, la culture et l’économie, les cabinets ministériels et l’assemblée délibérante. Cette alternance est au cœur de son profil : celui d’un universitaire qui a travaillé de l’intérieur des institutions publiques.

La chronologie ci-dessous distingue les fonctions **documentées**, dont l’intitulé et la période figurent dans la biographie du projet, de celles dont la date ou l’intitulé doivent encore être **confirmés**. Ces dernières sont marquées comme telles : le site préfère l’exactitude à l’exhaustivité.`,
    needsValidation: [
      'Expériences de conseil auprès des institutions publiques : liste et dates à compléter.',
      'Participation à des commissions publiques : seules deux commissions (1999 et 2005) sont documentées.',
      'Début du mandat de député provincial (année de l’élection).',
    ],
  },

  engagement: {
    key: 'engagement',
    nav: 'Engagement',
    kicker: 'Engagement politique et expérience institutionnelle',
    title: 'De l’engagement public à la responsabilité institutionnelle.',
    lead: 'Une expérience du service public et de l’assemblée délibérante, présentée dans un cadre strictement institutionnel.',
    image: '/images/dg/stage.webp',
    imageAlt: 'Cérémonie académique à la HEC-Kin',
    body: `L’engagement public de José Kaputa Lota s’est exprimé sur deux terrains. Le premier est celui de l’administration : conseiller au ministère des Affaires foncières en 1993, puis au ministère de l’Économie nationale de 1998 à 1999, membre de la commission de répression des crimes économiques en 1999 et de la commission de recensement des agents et fonctionnaires de l’État en 2005, et chef de la section sociale et culturelle au ministère des Relations avec le Parlement de 2008 à 2012.

Le second terrain est celui de la représentation. Il a été élu député provincial du territoire de Lubao, dans la province de Lomami. En février 2024, il a présidé le bureau provisoire de l’Assemblée provinciale de Lomami.

## Une pratique des institutions

Ces fonctions ont un point commun : elles s’exercent à l’intérieur d’institutions dont il faut comprendre les règles, les équilibres et les calendriers. Le conseiller ministériel prépare des décisions qu’il ne prend pas ; le président d’un bureau d’assemblée garantit un cadre dans lequel d’autres s’expriment. Cette expérience est utile à la tête d’un établissement universitaire, où il faut concilier des corps différents, des règlements, des tutelles et des attentes d’étudiants.

:: Ce site présente les fonctions documentées. Il ne prête à José Kaputa Lota aucune position partisane qui ne serait pas établie par des sources, et n’a pas vocation à devenir une plateforme politique.`,
    needsValidation: [
      'Année et circonscription exactes de l’élection comme député provincial.',
      'Date précise et intitulé exact de la présidence du bureau provisoire (février 2024).',
    ],
  },

  hec: {
    key: 'hec',
    nav: 'HEC-Kinshasa',
    kicker: 'À la tête de la HEC-Kinshasa',
    title: 'Une nouvelle responsabilité au service de l’enseignement supérieur.',
    lead: 'Nommé en décembre 2025, José Kaputa Lota dirige la Haute École de Commerce de Kinshasa.',
    image: '/images/dg/podium.webp',
    imageAlt: 'À la tribune de la Haute École de Commerce de Kinshasa',
    body: `En décembre 2025, José Kaputa Lota est nommé Directeur général de la Haute École de Commerce de Kinshasa par arrêté du ministère compétent, désigné sous l’appellation MINESURSI dans les informations communiquées. Il succède au professeur Edinson Sebigunda.

En février 2026, il dépose sa mise en disponibilité auprès de l’Assemblée provinciale de Lomami, afin de se consacrer pleinement à ses responsabilités à Kinshasa. Ce choix marque le passage d’un engagement dans la vie publique provinciale à la conduite quotidienne d’un établissement d’enseignement supérieur.

## Ce que recouvre la fonction

Un Directeur général d’établissement d’enseignement supérieur répond de plusieurs dimensions à la fois. La **gouvernance universitaire** d’abord : faire fonctionner les organes de décision, les règlements et les relations avec la tutelle. La **qualité de l’enseignement** ensuite : programmes, évaluation, encadrement des étudiants et suivi du corps académique. La **modernisation de l’établissement**, qui touche aux infrastructures, aux outils et aux procédures. Enfin la **valorisation de la recherche**, par laquelle une école ne se contente pas de transmettre des connaissances, mais contribue à en produire.

Pour un philosophe et professeur, ces dimensions ne s’opposent pas : elles relèvent d’une même idée de l’université, comme lieu où la connaissance se transmet, se discute et s’applique.

:: Ces éléments décrivent le champ de responsabilité du Directeur général et ses orientations. Ils ne constituent pas un bilan de réalisations : celles-ci sont publiées dans la rubrique dédiée, au fur et à mesure qu’elles sont documentées.`,
    needsValidation: [
      'Référence, numéro et date exacts de l’arrêté de nomination ; dénomination officielle du ministère (MINESURSI, communiquée en l’état).',
      'Date de prise de fonctions (nomination en décembre 2025 ; une autre source du projet mentionne janvier 2026).',
      'Date exacte du dépôt de la mise en disponibilité (février 2026).',
    ],
  },

  pensee: {
    key: 'pensee',
    nav: 'Pensée',
    kicker: 'Pensée et philosophie',
    title: 'Penser l’Afrique, comprendre le monde.',
    lead: 'Deux ouvrages, une même question : comment un peuple peut-il se développer sans renoncer à ce qu’il est ?',
    body: `Les deux livres de José Kaputa Lota se répondent. Le premier, *Identité africaine et occidentalité*, interroge la rencontre entre l’Europe et l’Afrique. Le second, *Révolution culturelle et développement en Afrique*, en tire une conséquence pour l’action : le développement ne peut pas être importé tout fait ; il doit être pensé et conduit par ceux qui le vivent.

## Identité africaine

Le premier ouvrage place l’identité au centre. Sa quatrième de couverture pose la question de la sortie d’un rapport de domination entre l’Europe et l’Afrique et y répond par la valeur rendue à l’identité africaine, condition d’un partenariat d’égal à égal. L’identité n’y est pas une nostalgie : elle est le point d’appui à partir duquel on peut entrer en relation sans se dissoudre dans l’autre.

## Occidentalité

Le mot figure dans le titre même du livre, couplé à « identité africaine ». Ce couple indique que les deux notions sont pensées ensemble, et non l’une contre l’autre : l’ouvrage évoque la nécessité d’un enrichissement mutuel entre les peuples plutôt qu’un simple rejet.

## Héritage culturel

L’ouvrage parle de l’héritage de l’humanité. L’idée est que les cultures ne sont pas des propriétés closes : chacune apporte à un patrimoine commun et en reçoit. Reconnaître cet héritage partagé permet de refuser aussi bien l’imitation servile que le repli.

## Autonomie intellectuelle et culturelle

Le second livre met en avant l’autonomie culturelle. Dit simplement, on ne se développe pas avec une culture empruntée : penser ses problèmes avec ses propres catégories est une condition de l’action durable. C’est en ce sens que le titre parle de « révolution culturelle ».

## Développement endogène

Le livre plaide pour un développement par les Africains et pour les Africains, et pour la lutte contre le néocolonialisme. Il accorde une place centrale aux populations dans les programmes de développement, les paysans en particulier : un projet décidé sans eux a peu de chances de leur profiter.

## Responsabilité collective

Le progrès, dans cette perspective, a une dimension collective et communautaire. Il n’est pas la somme d’initiatives isolées, mais une responsabilité que les peuples africains assument ensemble.

## Transmission des savoirs

Cette question rejoint l’activité d’enseignant de l’auteur : une culture se développe d’abord en se transmettant. L’école, l’université et le livre en sont les instruments, et c’est la raison pour laquelle un tel propos trouve naturellement sa place dans la vie d’un établissement d’enseignement supérieur.

:: Cette présentation est une synthèse éditoriale des thèmes annoncés par les quatrièmes de couverture. Elle n’attribue aucune déclaration au Directeur général au-delà de ce qui est vérifié sur les textes eux-mêmes.`,
    needsValidation: [
      'Relecture avec le texte intégral des deux ouvrages avant toute attribution d’une idée à l’auteur.',
      'Précision de ce que l’auteur entend par « occidentalité » (définition à reprendre du texte).',
    ],
  },

  vision: {
    key: 'vision',
    nav: 'Vision',
    kicker: 'Vision et responsabilité à la HEC',
    title: 'L’avenir de l’institution se construit par la connaissance.',
    lead: 'Huit axes de réflexion pour une école supérieure de commerce, présentés comme des enjeux et des orientations.',
    image: '/images/dg/campus-nuit.webp',
    imageAlt: 'Le campus de la HEC-Kin de nuit',
    body: `Diriger une école de commerce, c’est répondre à une double exigence : former des personnes capables d’exercer un métier, et former des citoyens capables de juger de ce qu’ils font. Les axes qui suivent décrivent les grands enjeux d’un établissement d’enseignement supérieur de gestion. Ils sont présentés comme des orientations de travail.

## Excellence académique

Elle se mesure à la solidité des programmes, à la qualité des enseignements et à la rigueur de l’évaluation. Pour un établissement qui forme des gestionnaires, elle suppose aussi de veiller à la compétence du corps enseignant et à l’accompagnement des étudiants dans leur parcours.

## Gouvernance responsable

Un établissement qui forme à la gestion doit être lui-même bien géré : règles claires, décisions motivées, transparence envers la tutelle, les enseignants et les étudiants. La gouvernance est la première leçon que l’institution donne par son exemple.

## Innovation pédagogique

Les méthodes d’enseignement évoluent : études de cas, travaux en équipe, mises en situation, évaluation continue. L’enjeu est d’intégrer ce qui améliore réellement l’apprentissage, sans céder à la nouveauté pour elle-même.

## Transformation numérique

Elle concerne à la fois l’administration de l’établissement (inscriptions, dossiers, communication) et la pédagogie (ressources en ligne, outils de suivi). Elle suppose des équipements, mais surtout des compétences et des usages partagés.

## Recherche scientifique

Une haute école ne vit pas seulement de la transmission : elle produit des connaissances, en particulier sur l’économie, la gestion et les sociétés d’Afrique centrale. Valoriser la recherche, c’est la rendre visible, l’encadrer et la relier à l’enseignement.

## Professionnalisation des étudiants

Les stages, les projets encadrés et l’accompagnement vers l’emploi sont l’une des clefs de la réussite d’une école de commerce. L’enjeu est que le diplôme ouvre réellement sur un métier.

## Relations avec les entreprises

Les entreprises sont à la fois des débouchés, des sources de cas concrets et des partenaires de formation. Construire des relations durables avec elles permet d’ajuster les enseignements aux besoins de l’économie réelle.

## Rayonnement national et international

La réputation d’un établissement se construit par ses diplômés, ses publications et ses partenariats. Elle suppose des échanges avec d’autres universités, en RDC et à l’étranger.

:: Axes de réflexion et orientations institutionnelles : ils ne présentent pas des réalisations accomplies. Les décisions et réalisations concrètes sont publiées dans la rubrique « Réalisations » dès qu’elles sont documentées.`,
    needsValidation: [
      'Faire valider par le Directeur général la formulation des huit axes, puis y ajouter les décisions et réalisations effectivement documentées.',
    ],
  },
};

function fromRow(row: SiteSection, base: Omit<EditorialSection, 'fromAdmin'>): EditorialSection {
  return {
    key: base.key,
    nav: base.nav,
    kicker: row.kicker || base.kicker,
    title: row.title || base.title,
    lead: row.lead ?? base.lead,
    body: row.body ?? base.body,
    image: row.image_url || base.image,
    imageAlt: row.image_url ? row.image_alt ?? undefined : base.imageAlt,
    imageCaption: row.image_caption ?? undefined,
    needsValidation: row.needs_validation && row.validation_note ? [row.validation_note] : [],
    fromAdmin: true,
  };
}

/** Chapitres du site : texte de référence, remplacé par la version PUBLIÉE dans l'administration lorsqu'elle existe. */
export async function loadSections(): Promise<Record<SectionKey, EditorialSection>> {
  const rows = await getSections();
  const out = {} as Record<SectionKey, EditorialSection>;
  for (const key of SECTION_KEYS) {
    const base = DEFAULT_SECTIONS[key];
    const row = rows.find((r) => r.section_key === key);
    out[key] = row ? fromRow(row, base) : { ...base, fromAdmin: false };
  }
  return out;
}
