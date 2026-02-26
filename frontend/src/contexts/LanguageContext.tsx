import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Language = 'fr' | 'en';

interface Translations {
  [key: string]: {
    fr: string;
    en: string;
  };
}

const translations: Translations = {
  // App title
  appTitle: {
    fr: 'Gestion des Sites',
    en: 'Site Management',
  },
  // Navigation
  home: {
    fr: 'Accueil',
    en: 'Home',
  },
  addSite: {
    fr: 'Ajouter un site',
    en: 'Add Site',
  },
  editSite: {
    fr: 'Modifier le site',
    en: 'Edit Site',
  },
  siteDetails: {
    fr: 'Détails du site',
    en: 'Site Details',
  },
  // Form labels
  establishmentCode: {
    fr: 'Code établissement',
    en: 'Establishment Code',
  },
  brand: {
    fr: 'Enseigne',
    en: 'Brand/Sign',
  },
  address: {
    fr: 'Adresse',
    en: 'Address',
  },
  city: {
    fr: 'Ville',
    en: 'City',
  },
  postalCode: {
    fr: 'Code postal',
    en: 'Postal Code',
  },
  country: {
    fr: 'Pays',
    en: 'Country',
  },
  bayStatus: {
    fr: 'État de la baie',
    en: 'Bay Status',
  },
  notes: {
    fr: 'Notes contextuelles',
    en: 'Contextual Notes',
  },
  photos: {
    fr: 'Photos',
    en: 'Photos',
  },
  lastVisit: {
    fr: 'Dernière visite',
    en: 'Last Visit',
  },
  // New contextual fields
  correspondentCode: {
    fr: 'Code correspondant info',
    en: 'Correspondent Code',
  },
  telephonyData: {
    fr: 'Données téléphonie',
    en: 'Telephony Data',
  },
  costCenter: {
    fr: 'Centre de coût',
    en: 'Cost Center',
  },
  customFields: {
    fr: 'Champs personnalisés',
    en: 'Custom Fields',
  },
  addCustomField: {
    fr: 'Ajouter un champ',
    en: 'Add Field',
  },
  fieldName: {
    fr: 'Nom du champ',
    en: 'Field Name',
  },
  fieldValue: {
    fr: 'Valeur',
    en: 'Value',
  },
  noCustomFields: {
    fr: 'Aucun champ personnalisé',
    en: 'No custom fields',
  },
  additionalInfo: {
    fr: 'Informations complémentaires',
    en: 'Additional Information',
  },
  // Bay status options
  statusOK: {
    fr: 'OK',
    en: 'OK',
  },
  statusGood: {
    fr: 'Bon',
    en: 'Good',
  },
  statusUnknown: {
    fr: 'Inconnu',
    en: 'Unknown',
  },
  statusBad: {
    fr: 'Mauvais état',
    en: 'Bad Condition',
  },
  statusRedo: {
    fr: 'À refaire',
    en: 'Needs Redo',
  },
  // Actions
  save: {
    fr: 'Enregistrer',
    en: 'Save',
  },
  cancel: {
    fr: 'Annuler',
    en: 'Cancel',
  },
  delete: {
    fr: 'Supprimer',
    en: 'Delete',
  },
  edit: {
    fr: 'Modifier',
    en: 'Edit',
  },
  navigate: {
    fr: 'Itinéraire',
    en: 'Navigate',
  },
  markVisited: {
    fr: 'Marquer comme visité',
    en: 'Mark as Visited',
  },
  addPhoto: {
    fr: 'Ajouter une photo',
    en: 'Add Photo',
  },
  takePhoto: {
    fr: 'Prendre une photo',
    en: 'Take Photo',
  },
  chooseFromGallery: {
    fr: 'Choisir dans la galerie',
    en: 'Choose from Gallery',
  },
  add: {
    fr: 'Ajouter',
    en: 'Add',
  },
  // Messages
  noSites: {
    fr: 'Aucun site enregistré',
    en: 'No sites registered',
  },
  loading: {
    fr: 'Chargement...',
    en: 'Loading...',
  },
  error: {
    fr: 'Erreur',
    en: 'Error',
  },
  success: {
    fr: 'Succès',
    en: 'Success',
  },
  confirmDelete: {
    fr: 'Êtes-vous sûr de vouloir supprimer ?',
    en: 'Are you sure you want to delete?',
  },
  siteCreated: {
    fr: 'Site créé avec succès',
    en: 'Site created successfully',
  },
  siteUpdated: {
    fr: 'Site mis à jour avec succès',
    en: 'Site updated successfully',
  },
  siteDeleted: {
    fr: 'Site supprimé avec succès',
    en: 'Site deleted successfully',
  },
  searchPlaceholder: {
    fr: 'Rechercher un site...',
    en: 'Search for a site...',
  },
  neverVisited: {
    fr: 'Jamais visité',
    en: 'Never visited',
  },
  requiredField: {
    fr: 'Champ obligatoire',
    en: 'Required field',
  },
  photoCaption: {
    fr: 'Légende (optionnel)',
    en: 'Caption (optional)',
  },
  noPhotos: {
    fr: 'Aucune photo',
    en: 'No photos',
  },
  language: {
    fr: 'Langue',
    en: 'Language',
  },
  french: {
    fr: 'Français',
    en: 'French',
  },
  english: {
    fr: 'Anglais',
    en: 'English',
  },
  fieldAdded: {
    fr: 'Champ ajouté avec succès',
    en: 'Field added successfully',
  },
  fieldDeleted: {
    fr: 'Champ supprimé avec succès',
    en: 'Field deleted successfully',
  },
  enterFieldName: {
    fr: 'Entrez le nom du champ',
    en: 'Enter field name',
  },
  enterFieldValue: {
    fr: 'Entrez la valeur',
    en: 'Enter value',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('fr');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('app_language');
      if (savedLanguage === 'fr' || savedLanguage === 'en') {
        setLanguageState(savedLanguage);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const setLanguage = async (lang: Language) => {
    try {
      await AsyncStorage.setItem('app_language', lang);
      setLanguageState(lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    if (translations[key]) {
      return translations[key][language];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
