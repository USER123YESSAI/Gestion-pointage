export type Role = 'ADMIN' | 'SCOLARITE' | 'PROFESSEUR';
export type Niveau = 'L1' | 'L2' | 'L3' | 'M1' | 'M2';
export type Sexe = 'M' | 'F';
export type StatutProfesseur = 'PERMANENT' | 'VACATAIRE';
export type Periodicite = 'HEBDOMADAIRE' | 'BI_MENSUEL' | 'MENSUEL' | 'PONCTUEL';
export type StatutPointage = 'PRESENT' | 'RETARD' | 'ABSENT' | 'REFUSE';
export type TypeAlerte = 'RETARD' | 'ABSENCE' | 'HORS_PLAGE';
export type StatutFacture = 'BROUILLON' | 'VALIDEE' | 'PAYEE';
export type EtatFenetre = 'A_VENIR' | 'OUVERT' | 'POINTE' | 'EXPIRE';

export interface Professeur {
  id: string;
  matricule: string;
  prenom: string;
  nom: string;
  email: string;
  telephone?: string | null;
  specialite?: string | null;
  statut: StatutProfesseur;
  grade?: string | null;
  taux_horaire?: number | null;
  actif: boolean;
  deleted_at?: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  professeur_id?: string | null;
  professeur?: Professeur | null;
}

export interface Parametre {
  id: string;
  nom_etablissement: string;
  tolerance_avant_minutes: number;
  tolerance_apres_minutes: number;
  taux_horaire_defaut: number;
  annee_academique_active: string;
  devise: string;
  alertes_actives: boolean;
}

export interface Etudiant {
  id: string;
  matricule: string;
  prenom: string;
  nom: string;
  email: string;
  telephone?: string | null;
  date_naissance?: string | null;
  sexe?: Sexe | null;
  classe?: { id: string; nom: string } | null;
  deleted_at?: string | null;
}

export interface Classe {
  id: string;
  nom: string;
  niveau: Niveau;
  filiere: string;
  annee_academique: string;
  capacite: number;
  nombre_etudiants: number;
  etudiants?: Etudiant[];
  deleted_at?: string | null;
}

export interface Cours {
  id: string;
  code: string;
  intitule: string;
  module: string;
  filiere: string;
  niveau: Niveau;
  periodicite: Periodicite;
  volume_horaire: number;
  taux_horaire_specifique?: number | null;
  description?: string | null;
  deleted_at?: string | null;
}

export interface Affectation {
  id: string;
  professeur_id: string;
  cours_id: string;
  classe_id: string;
  professeur: Professeur;
  cours: Cours;
  classe: Classe;
  jour_semaine?: number | null;
  date_seance?: string | null;
  heure_debut: string;
  heure_fin: string;
  salle?: string | null;
  annee_academique: string;
  actif: boolean;
  deleted_at?: string | null;
}

export interface Pointage {
  id: string;
  affectation_id: string;
  professeur_id: string;
  affectation: Affectation;
  professeur: Professeur;
  date_seance: string;
  heure_debut_prevue: string;
  heure_pointage: string;
  statut: StatutPointage;
  ecart_minutes: number;
  duree_minutes: number;
  commentaire?: string | null;
  deleted_at?: string | null;
}

export interface SeanceDuJour {
  affectation: Affectation;
  date_seance: string;
  pointage?: Pointage | null;
  etat_fenetre: EtatFenetre;
  peut_pointer: boolean;
  ouverture_pointage: string;
  fermeture_pointage: string;
}

export interface Alerte {
  id: string;
  type: TypeAlerte;
  affectation_id?: string | null;
  professeur_id: string;
  affectation?: Affectation | null;
  professeur: Professeur;
  date_seance: string;
  message: string;
  lue: boolean;
  resolue: boolean;
  created_at: string;
  deleted_at?: string | null;
}

export interface Facture {
  id: string;
  reference: string;
  professeur_id: string;
  professeur: Professeur;
  mois: number;
  annee: number;
  nombre_seances: number;
  total_heures: number;
  taux_horaire: number;
  montant_total: number;
  statut: StatutFacture;
  date_generation: string;
  notes?: string | null;
  deleted_at?: string | null;
}

export interface DashboardStats {
  total_professeurs: number;
  total_cours: number;
  total_classes: number;
  seances_aujourdhui: number;
  pointages_aujourdhui: number;
  retards_aujourdhui: number;
  alertes_non_lues: number;
  heures_mois_courant: number;
  montant_estime_mois: number;
  factures_en_attente: number;
  heure_serveur: string;
}
