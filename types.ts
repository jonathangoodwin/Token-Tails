export interface CountryData {
  id: string; // ISO numeric code or Name
  name: string;
}

export interface PartnershipData {
  countryName: string;
  status: 'active' | 'pending';
  description: string;
  since?: string;
  generatedInsight?: string;
}

export interface GeoJsonFeature {
  type: string;
  id: string;
  properties: {
    name: string;
  };
  geometry: {
    type: string;
    coordinates: any[];
  };
}

export enum ModalType {
  NONE,
  COUNTRY_DETAIL,
  ADD_PARTNERSHIP
}