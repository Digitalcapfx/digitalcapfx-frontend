import { IntakeFieldSpec, DocumentSpec } from '@/services/kyc.service'

/**
 * The backend (Go, kyc_service.go) sends the KYC checklist — field labels,
 * help texts, select options, document specs and compliance notes — in English.
 * This module translates those texts on the client, keyed by the exact English
 * source string. Unknown strings (e.g. a backend wording change) fall back to
 * the original English text, so nothing ever disappears.
 *
 * Select option VALUES are never translated (the backend validates/stores the
 * English value); only their displayed label is.
 */

const FR: Record<string, string> = {
  // ── Field labels ────────────────────────────────────────────────────────
  'Date of Birth': 'Date de naissance',
  'Nationality': 'Nationalité',
  'BVN (Bank Verification Number)': 'BVN (numéro de vérification bancaire)',
  'Occupation': 'Profession',
  'Address Line 1': 'Adresse (ligne 1)',
  'Address Line 2': 'Adresse (ligne 2)',
  'City': 'Ville',
  'State / Province': 'Région / Province',
  'Postal Code': 'Code postal',
  'Source of Funds': 'Origine des fonds',
  'Purpose of Account': 'Objet du compte',
  'Registered Business Address Line 1': 'Adresse du siège social (ligne 1)',
  'Role / Position': 'Fonction / Poste',
  'Is your business an importer?': 'Votre entreprise est-elle importatrice ?',
  'Top 3 Counterparties (inbound/outbound)': 'Top 3 des contreparties (entrantes/sortantes)',
  'Contact Email (UBO/Director)': 'E-mail de contact (bénéficiaire effectif/dirigeant)',
  'Contact Phone (UBO/Director)': 'Téléphone de contact (bénéficiaire effectif/dirigeant)',

  // ── Field help ──────────────────────────────────────────────────────────
  'YYYY-MM-DD': 'AAAA-MM-JJ',
  '11 digits. Optional - provide to activate your Nigerian (NGN) account.':
    '11 chiffres. Facultatif – à renseigner pour activer votre compte nigérian (NGN).',
  'Importers must additionally provide proof of imports':
    'Les importateurs doivent également fournir des justificatifs d\'importation',
  'For each: country, business relationship, and purpose of payments (required for EUR/GBP accounts)':
    'Pour chacune : pays, relation commerciale et objet des paiements (obligatoire pour les comptes EUR/GBP)',

  // ── Select options (labels only) ────────────────────────────────────────
  'Salary': 'Salaire',
  'Business Income': 'Revenus d\'entreprise',
  'Savings': 'Épargne',
  'Investment': 'Investissement',
  'Inheritance': 'Héritage',
  'Gift': 'Don',
  'Other': 'Autre',
  'Personal Use': 'Usage personnel',
  'Business Payments': 'Paiements professionnels',
  'Remittance': 'Transferts de fonds',
  'Trading': 'Négoce',

  // ── Document labels ─────────────────────────────────────────────────────
  'Proof of Address': 'Justificatif de domicile',
  'Government-issued ID (front)': 'Pièce d\'identité officielle (recto)',
  'Government-issued ID (back)': 'Pièce d\'identité officielle (verso)',
  'Selfie holding your ID': 'Selfie avec votre pièce d\'identité',
  'Certificate of Incorporation': 'Certificat d\'immatriculation (RCCM)',
  'Director Register': 'Registre des dirigeants',
  'Shareholder Register': 'Registre des actionnaires',
  'Articles of Association (MEMART)': 'Statuts de la société',
  'Proof of Company Address': 'Justificatif d\'adresse de la société',
  'Proof of Company Activity': 'Justificatif d\'activité de la société',
  'Business Bank Statement (past 90 days)': 'Relevé bancaire de l\'entreprise (90 derniers jours)',
  'Proof of Imports': 'Justificatifs d\'importation',
  'Director/UBO ID Document': 'Pièce d\'identité du dirigeant/bénéficiaire effectif',
  'Director/UBO Proof of Address': 'Justificatif de domicile du dirigeant/bénéficiaire effectif',
  'Proof of Wealth (UBO/Director)': 'Justificatif de patrimoine (bénéficiaire effectif/dirigeant)',
  'Director Liveness Check (IDV)': 'Vérification biométrique du dirigeant (IDV)',

  // ── Document help ───────────────────────────────────────────────────────
  'Utility bill or bank statement, issued within the last 3 months':
    'Facture (eau, électricité…) ou relevé bancaire, émis au cours des 3 derniers mois',
  'National ID card, passport, driving licence or residence permit — valid (not expired), all four corners visible, text readable, no flash glare.':
    'Carte nationale d\'identité, passeport, permis de conduire ou titre de séjour — en cours de validité, les quatre coins visibles, texte lisible, sans reflet de flash.',
  'Required for a national ID card, driving licence or residence permit. Not needed for a passport.':
    'Obligatoire pour une carte nationale d\'identité, un permis de conduire ou un titre de séjour. Inutile pour un passeport.',
  'A clear photo of your face holding the same ID next to it. Face and ID must both be readable; no filters, sunglasses or hat.':
    'Une photo nette de votre visage en tenant la même pièce d\'identité à côté. Le visage et la pièce doivent être lisibles ; sans filtre, lunettes de soleil ni chapeau.',
  'Dated within 3 months, signed by a director': 'Daté de moins de 3 mois, signé par un dirigeant',
  'Utility bill or bank statement within the last 3 months. No mobile bills, personal utilities, or virtual-office statements. For USD accounts, the office IP address can be sufficient.':
    'Facture ou relevé bancaire de moins de 3 mois. Pas de factures de téléphone mobile, de factures personnelles ni de relevés de bureau virtuel. Pour les comptes USD, l\'adresse IP du bureau peut suffire.',
  'Recent invoices issued to clients. If no activity yet, a contract with future clients is accepted.':
    'Factures récentes émises à des clients. En l\'absence d\'activité, un contrat avec de futurs clients est accepté.',
  'Air Waybill / Bill of Lading / CMR + Proof of Delivery, Customs Declaration, Freight/Courier Invoice. Related supplier invoices may also be accepted.':
    'Lettre de transport aérien / connaissement / CMR + preuve de livraison, déclaration en douane, facture de fret/transporteur. Les factures fournisseurs correspondantes peuvent aussi être acceptées.',
  'Passport, National ID, Residence permit, or Driver\'s license (for each natural-person shareholder)':
    'Passeport, carte nationale d\'identité, titre de séjour ou permis de conduire (pour chaque actionnaire personne physique)',
  'Sale of asset, pay-slips, bank statements, or investment-account statements (required for EUR/GBP accounts)':
    'Cession d\'actifs, bulletins de salaire, relevés bancaires ou relevés de compte-titres (obligatoire pour les comptes EUR/GBP)',
  'Required for one director. Completed via the identity-verification dialog after this form.':
    'Obligatoire pour un dirigeant. Réalisée via la fenêtre de vérification d\'identité après ce formulaire.',

  // ── Compliance notes ────────────────────────────────────────────────────
  'Your name and country come from signup and are not re-collected here.':
    'Vos nom et pays proviennent de votre inscription et ne sont pas redemandés ici.',
  'Your ID document and liveness check are completed via the identity-verification dialog after this form.':
    'Votre pièce d\'identité et la vérification biométrique sont réalisées via la fenêtre de vérification d\'identité après ce formulaire.',
  'Upload your ID and a selfie holding it, then submit your file: our compliance team reviews it manually (usually within 1 business day).':
    'Téléversez votre pièce d\'identité et un selfie en la tenant, puis soumettez votre dossier : notre équipe conformité l\'examine manuellement (généralement sous 1 jour ouvré).',
  'BVN is optional. Provide it here to activate your Nigerian (NGN) account; without it, no NGN account is created.':
    'Le BVN est facultatif. Renseignez-le ici pour activer votre compte nigérian (NGN) ; sans lui, aucun compte NGN n\'est créé.',
  'All documents must be dated within the specified timeframes (registers & proofs of address within the last 3 months; bank statement within the last 90 days). Alternatives are accepted where noted.':
    'Tous les documents doivent respecter les délais indiqués (registres et justificatifs d\'adresse de moins de 3 mois ; relevé bancaire des 90 derniers jours). Des alternatives sont acceptées lorsque c\'est précisé.',
  'Where a shareholder is itself a company, also provide that company\'s Shareholder Register and Articles of Association.':
    'Si un actionnaire est lui-même une société, fournissez également le registre des actionnaires et les statuts de cette société.',
  'Company identity fields (legal name, registration number, industry, country of incorporation) and the representative\'s name and country were captured at signup and are reused — not re-collected here. BVN is optional in this form and activates the Nigerian (NGN) account.':
    'Les informations d\'identité de la société (raison sociale, numéro d\'immatriculation, secteur, pays d\'immatriculation) ainsi que le nom et le pays du représentant ont été saisis à l\'inscription et sont réutilisés — ils ne sont pas redemandés ici. Le BVN est facultatif dans ce formulaire et active le compte nigérian (NGN).',
  'As an importer, Proof of Imports documentation is required.':
    'En tant qu\'importateur, des justificatifs d\'importation sont exigés.',
  'EUR/GBP accounts (non-resident entity) require the top-3 counterparties, proof of wealth, and contact information.':
    'Les comptes EUR/GBP (entité non résidente) exigent le top 3 des contreparties, un justificatif de patrimoine et des coordonnées de contact.',
  'Once every required document is uploaded, submit your file: our compliance team reviews it manually.':
    'Une fois tous les documents obligatoires téléversés, soumettez votre dossier : notre équipe conformité l\'examine manuellement.',
}

/** Static UI strings of the intake form that are not in the backend payload. */
const UI = {
  en: {
    complianceGuidance: 'Compliance Guidance',
    editAnytime: 'You can edit and update your answers anytime before completing liveness verification.',
    selectCountry: 'Select country',
    bvnPlaceholder: '11-digit BVN',
    bvnHelp: 'Needed to activate your Naira (NGN) account',
    counterpartiesOnlyImporter: 'Counterparties are only required if your business is an importer. Check "Is your business an importer?" above if applicable to provide counterparties.',
    upTo3: 'Up to 3 Items',
    item: 'Item',
    remove: 'Remove',
    relationshipPh: 'Relationship (e.g. Supplier)',
    purposePh: 'Payment Purpose',
    addItem: 'Add Another Item',
    enter: (label: string) => `Enter ${label.toLowerCase()}...`,
    previous: 'Previous Section',
  },
  fr: {
    complianceGuidance: 'Consignes de conformité',
    editAnytime: 'Vous pouvez modifier vos réponses à tout moment avant la vérification biométrique.',
    selectCountry: 'Sélectionnez un pays',
    bvnPlaceholder: 'BVN à 11 chiffres',
    bvnHelp: 'Nécessaire pour activer votre compte en naira (NGN)',
    counterpartiesOnlyImporter: 'Les contreparties ne sont requises que si votre entreprise est importatrice. Cochez « Votre entreprise est-elle importatrice ? » ci-dessus le cas échéant pour les renseigner.',
    upTo3: '3 éléments maximum',
    item: 'Élément',
    remove: 'Supprimer',
    relationshipPh: 'Relation (ex. fournisseur)',
    purposePh: 'Objet du paiement',
    addItem: 'Ajouter un élément',
    enter: (label: string) => `Saisissez ${label.toLowerCase()}...`,
    previous: 'Section précédente',
  },
}

const DICTS: Record<string, Record<string, string>> = { fr: FR }

export const trKyc = (text: string | undefined, lang: string): string => {
  if (!text) return text ?? ''
  return DICTS[lang]?.[text] ?? text
}

export const kycUi = (lang: string) => (lang === 'fr' ? UI.fr : UI.en)

export const localizeFields = (fields: IntakeFieldSpec[], lang: string): IntakeFieldSpec[] =>
  fields.map((f) => ({
    ...f,
    label: trKyc(f.label, lang),
    help: f.help ? trKyc(f.help, lang) : f.help,
    options: f.options
      ? (f.options as any[]).map((o) =>
          typeof o === 'string' ? { value: o, label: trKyc(o, lang) } : { ...o, label: trKyc(o.label, lang) }
        ) as any
      : f.options,
  }))

export const localizeDocuments = (docs: DocumentSpec[], lang: string): DocumentSpec[] =>
  docs.map((d) => ({ ...d, label: trKyc(d.label, lang), help: d.help ? trKyc(d.help, lang) : d.help }))

export const localizeNotes = (notes: string[], lang: string): string[] => notes.map((n) => trKyc(n, lang))
