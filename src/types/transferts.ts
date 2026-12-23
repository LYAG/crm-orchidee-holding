// Transfert du portefeuille d'un délégué sortant vers son remplaçant.

export interface VolumesTransfert {
  professionnels: number;
  rdvAVenir: number;
  rdvPasses: number;
  qualifications: number;
  actionsMarketing: number;
  opportunitesEnCours: number;
  opportunitesCloturees: number;
  demandesValidation: number;
  joursTournee: number;
  zonesAjoutees: number;
}

/** RDV à venir du sortant qui chevauche un RDV déjà planifié chez le destinataire. */
export interface ConflitRdv {
  rdvId: string;
  dateHeure: string;
  professionnelNom: string;
  dateHeureExistant: string;
  professionnelExistantNom: string;
}

export interface ApercuTransfert {
  volumes: VolumesTransfert;
  conflits: ConflitRdv[];
  /** Ordres de mission encore ouverts du sortant : nominatifs, ils ne sont pas transférés. */
  missionsNonCloturees: number;
}

export interface TransfertPortefeuille {
  id: string;
  dateTransfert: string;
  auteurNom: string;
  sourceId: string;
  sourceNom: string;
  destinataireId: string;
  destinataireNom: string;
  volumes: VolumesTransfert;
  nbConflitsRdv: number;
  compteSourceDesactive: boolean;
}

export interface ResultatTransfert {
  transfert: TransfertPortefeuille;
  conflits: ConflitRdv[];
}
