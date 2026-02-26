const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface CustomField {
  id: string;
  name: string;
  value: string;
}

export interface Photo {
  id: string;
  base64: string;
  caption?: string;
  created_at: string;
}

export interface Site {
  id: string;
  code_etablissement: string;
  enseigne: string;
  adresse: string;
  ville?: string;
  code_postal?: string;
  pays: string;
  etat_baie: string;
  // New contextual fields
  code_correspondant?: string;
  donnees_telephonie?: string;
  centre_cout?: string;
  // Dynamic custom fields
  custom_fields: CustomField[];
  notes?: string;
  photos: Photo[];
  derniere_visite?: string;
  created_at: string;
  updated_at: string;
}

export interface SiteCreate {
  code_etablissement: string;
  enseigne: string;
  adresse: string;
  ville?: string;
  code_postal?: string;
  pays?: string;
  etat_baie?: string;
  code_correspondant?: string;
  donnees_telephonie?: string;
  centre_cout?: string;
  notes?: string;
}

export interface SiteUpdate {
  code_etablissement?: string;
  enseigne?: string;
  adresse?: string;
  ville?: string;
  code_postal?: string;
  pays?: string;
  etat_baie?: string;
  code_correspondant?: string;
  donnees_telephonie?: string;
  centre_cout?: string;
  notes?: string;
}

export const sitesApi = {
  async getAll(): Promise<Site[]> {
    const response = await fetch(`${API_URL}/api/sites`);
    if (!response.ok) throw new Error('Failed to fetch sites');
    return response.json();
  },

  async getById(id: string): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${id}`);
    if (!response.ok) throw new Error('Failed to fetch site');
    return response.json();
  },

  async create(site: SiteCreate): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(site),
    });
    if (!response.ok) throw new Error('Failed to create site');
    return response.json();
  },

  async update(id: string, site: SiteUpdate): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(site),
    });
    if (!response.ok) throw new Error('Failed to update site');
    return response.json();
  },

  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/api/sites/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete site');
  },

  async search(query: string): Promise<Site[]> {
    const response = await fetch(`${API_URL}/api/sites/search/${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error('Failed to search sites');
    return response.json();
  },

  async markVisited(id: string): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${id}/visit`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to mark site as visited');
    return response.json();
  },

  async addPhoto(id: string, base64: string, caption?: string): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${id}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64, caption }),
    });
    if (!response.ok) throw new Error('Failed to add photo');
    return response.json();
  },

  async deletePhoto(siteId: string, photoId: string): Promise<void> {
    const response = await fetch(`${API_URL}/api/sites/${siteId}/photos/${photoId}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete photo');
  },

  // Custom Fields
  async addCustomField(siteId: string, name: string, value: string): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${siteId}/custom-fields`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, value }),
    });
    if (!response.ok) throw new Error('Failed to add custom field');
    return response.json();
  },

  async updateCustomField(siteId: string, fieldId: string, name?: string, value?: string): Promise<Site> {
    const response = await fetch(`${API_URL}/api/sites/${siteId}/custom-fields/${fieldId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, value }),
    });
    if (!response.ok) throw new Error('Failed to update custom field');
    return response.json();
  },

  async deleteCustomField(siteId: string, fieldId: string): Promise<void> {
    const response = await fetch(`${API_URL}/api/sites/${siteId}/custom-fields/${fieldId}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete custom field');
  },
};
