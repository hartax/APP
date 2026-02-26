import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { sitesApi, Site, Photo, CustomField } from '../../src/api/sites';
import { useLanguage } from '../../src/contexts/LanguageContext';

const BAY_STATUS_COLORS: { [key: string]: string } = {
  'OK': '#22c55e',
  'Bon': '#3b82f6',
  'Inconnu': '#6b7280',
  'Mauvais état': '#f59e0b',
  'À refaire': '#ef4444',
};

export default function SiteDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useLanguage();
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [captionInput, setCaptionInput] = useState('');
  const [showCaptionModal, setShowCaptionModal] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  
  // Custom field modals
  const [showAddFieldModal, setShowAddFieldModal] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [editingField, setEditingField] = useState<CustomField | null>(null);
  const [showEditFieldModal, setShowEditFieldModal] = useState(false);

  const fetchSite = async () => {
    if (!id) return;
    try {
      const data = await sitesApi.getById(id);
      setSite(data);
    } catch (error) {
      console.error('Error fetching site:', error);
      Alert.alert(t('error'), 'Failed to load site');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSite();
    }, [id])
  );

  const handleNavigate = () => {
    if (!site) return;
    
    const fullAddress = `${site.adresse}${site.ville ? ', ' + site.ville : ''}${site.code_postal ? ' ' + site.code_postal : ''}, ${site.pays}`;
    const encodedAddress = encodeURIComponent(fullAddress);
    
    let url: string;
    if (Platform.OS === 'ios') {
      url = `maps://maps.apple.com/?daddr=${encodedAddress}`;
    } else {
      url = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
    }
    
    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`);
      }
    });
  };

  const handleMarkVisited = async () => {
    if (!site) return;
    setActionLoading(true);
    try {
      const updated = await sitesApi.markVisited(site.id);
      setSite(updated);
      Alert.alert(t('success'), t('siteUpdated'));
    } catch (error) {
      console.error('Error marking site as visited:', error);
      Alert.alert(t('error'), 'Failed to mark site as visited');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      t('delete'),
      t('confirmDelete'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            if (!site) return;
            setActionLoading(true);
            try {
              await sitesApi.delete(site.id);
              Alert.alert(t('success'), t('siteDeleted'), [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } catch (error) {
              console.error('Error deleting site:', error);
              Alert.alert(t('error'), 'Failed to delete site');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Photo handling
  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('error'), 'Permission to access gallery is required');
      return false;
    }
    return true;
  };

  const requestCameraPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('error'), 'Permission to access camera is required');
      return false;
    }
    return true;
  };

  const processImage = async (imageUri: string) => {
    setPendingImage(imageUri);
    setShowCaptionModal(true);
  };

  const handleSavePhoto = async () => {
    if (!site || !pendingImage) return;
    
    setShowCaptionModal(false);
    setActionLoading(true);
    
    try {
      const updated = await sitesApi.addPhoto(site.id, pendingImage, captionInput || undefined);
      setSite(updated);
      setCaptionInput('');
      setPendingImage(null);
    } catch (error) {
      console.error('Error adding photo:', error);
      Alert.alert(t('error'), 'Failed to add photo');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePickImage = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      processImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      processImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!site) return;
    
    Alert.alert(
      t('delete'),
      t('confirmDelete'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await sitesApi.deletePhoto(site.id, photoId);
              fetchSite();
              setPhotoModalVisible(false);
            } catch (error) {
              console.error('Error deleting photo:', error);
              Alert.alert(t('error'), 'Failed to delete photo');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Custom field handling
  const handleAddCustomField = async () => {
    if (!site || !newFieldName.trim() || !newFieldValue.trim()) {
      Alert.alert(t('error'), t('requiredField'));
      return;
    }

    setShowAddFieldModal(false);
    setActionLoading(true);

    try {
      const updated = await sitesApi.addCustomField(site.id, newFieldName.trim(), newFieldValue.trim());
      setSite(updated);
      setNewFieldName('');
      setNewFieldValue('');
      Alert.alert(t('success'), t('fieldAdded'));
    } catch (error) {
      console.error('Error adding custom field:', error);
      Alert.alert(t('error'), 'Failed to add custom field');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditCustomField = (field: CustomField) => {
    setEditingField(field);
    setNewFieldName(field.name);
    setNewFieldValue(field.value);
    setShowEditFieldModal(true);
  };

  const handleUpdateCustomField = async () => {
    if (!site || !editingField || !newFieldName.trim() || !newFieldValue.trim()) {
      Alert.alert(t('error'), t('requiredField'));
      return;
    }

    setShowEditFieldModal(false);
    setActionLoading(true);

    try {
      const updated = await sitesApi.updateCustomField(
        site.id, 
        editingField.id, 
        newFieldName.trim(), 
        newFieldValue.trim()
      );
      setSite(updated);
      setNewFieldName('');
      setNewFieldValue('');
      setEditingField(null);
      Alert.alert(t('success'), t('siteUpdated'));
    } catch (error) {
      console.error('Error updating custom field:', error);
      Alert.alert(t('error'), 'Failed to update custom field');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCustomField = (fieldId: string) => {
    if (!site) return;

    Alert.alert(
      t('delete'),
      t('confirmDelete'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await sitesApi.deleteCustomField(site.id, fieldId);
              fetchSite();
              Alert.alert(t('success'), t('fieldDeleted'));
            } catch (error) {
              console.error('Error deleting custom field:', error);
              Alert.alert(t('error'), 'Failed to delete custom field');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8b5cf6" />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!site) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>Site not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.header}>
          <View
            style={[
              styles.statusBadgeLarge,
              { backgroundColor: BAY_STATUS_COLORS[site.etat_baie] || '#6b7280' },
            ]}
          >
            <Text style={styles.statusTextLarge}>{site.etat_baie}</Text>
          </View>
          <Text style={styles.enseigne}>{site.enseigne}</Text>
          <View style={styles.codeRow}>
            <Ionicons name="business-outline" size={16} color="#8b5cf6" />
            <Text style={styles.code}>{site.code_etablissement}</Text>
          </View>
        </View>

        {/* Address Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('address')}</Text>
          </View>
          <Text style={styles.addressText}>{site.adresse}</Text>
          {(site.ville || site.code_postal) && (
            <Text style={styles.addressSecondary}>
              {site.code_postal} {site.ville}
            </Text>
          )}
          <Text style={styles.addressSecondary}>{site.pays}</Text>
          
          <TouchableOpacity style={styles.navigateButton} onPress={handleNavigate}>
            <Ionicons name="navigate" size={20} color="#fff" />
            <Text style={styles.navigateButtonText}>{t('navigate')}</Text>
          </TouchableOpacity>
        </View>

        {/* Additional Info Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('additionalInfo')}</Text>
          </View>
          
          {site.code_correspondant && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('correspondentCode')}:</Text>
              <Text style={styles.infoValue}>{site.code_correspondant}</Text>
            </View>
          )}
          
          {site.donnees_telephonie && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('telephonyData')}:</Text>
              <Text style={styles.infoValue}>{site.donnees_telephonie}</Text>
            </View>
          )}
          
          {site.centre_cout && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t('costCenter')}:</Text>
              <Text style={styles.infoValue}>{site.centre_cout}</Text>
            </View>
          )}

          {!site.code_correspondant && !site.donnees_telephonie && !site.centre_cout && (
            <Text style={styles.emptyText}>-</Text>
          )}
        </View>

        {/* Custom Fields Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="list-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('customFields')}</Text>
            <TouchableOpacity 
              style={styles.addFieldButton}
              onPress={() => setShowAddFieldModal(true)}
            >
              <Ionicons name="add" size={20} color="#8b5cf6" />
            </TouchableOpacity>
          </View>

          {site.custom_fields && site.custom_fields.length > 0 ? (
            site.custom_fields.map((field) => (
              <View key={field.id} style={styles.customFieldItem}>
                <View style={styles.customFieldContent}>
                  <Text style={styles.customFieldName}>{field.name}</Text>
                  <Text style={styles.customFieldValue}>{field.value}</Text>
                </View>
                <View style={styles.customFieldActions}>
                  <TouchableOpacity 
                    style={styles.fieldActionButton}
                    onPress={() => handleEditCustomField(field)}
                  >
                    <Ionicons name="pencil" size={16} color="#8b5cf6" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.fieldActionButton}
                    onPress={() => handleDeleteCustomField(field.id)}
                  >
                    <Ionicons name="trash" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>{t('noCustomFields')}</Text>
          )}
        </View>

        {/* Visit Info Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="calendar-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('lastVisit')}</Text>
          </View>
          <Text style={styles.visitValue}>
            {site.derniere_visite
              ? new Date(site.derniere_visite).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : t('neverVisited')}
          </Text>
          
          <TouchableOpacity
            style={styles.markVisitedButton}
            onPress={handleMarkVisited}
            disabled={actionLoading}
          >
            <Ionicons name="checkmark-circle" size={20} color="#8b5cf6" />
            <Text style={styles.markVisitedText}>{t('markVisited')}</Text>
          </TouchableOpacity>
        </View>

        {/* Notes Section */}
        {site.notes && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={20} color="#8b5cf6" />
              <Text style={styles.sectionTitle}>{t('notes')}</Text>
            </View>
            <Text style={styles.notesText}>{site.notes}</Text>
          </View>
        )}

        {/* Photos Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="camera-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('photos')} ({site.photos.length})</Text>
          </View>
          
          <View style={styles.photoActions}>
            <TouchableOpacity style={styles.photoActionButton} onPress={handleTakePhoto}>
              <Ionicons name="camera" size={24} color="#8b5cf6" />
              <Text style={styles.photoActionText}>{t('takePhoto')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoActionButton} onPress={handlePickImage}>
              <Ionicons name="images" size={24} color="#8b5cf6" />
              <Text style={styles.photoActionText}>{t('chooseFromGallery')}</Text>
            </TouchableOpacity>
          </View>

          {site.photos.length === 0 ? (
            <View style={styles.noPhotos}>
              <Ionicons name="image-outline" size={48} color="#4b5563" />
              <Text style={styles.noPhotosText}>{t('noPhotos')}</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScroll}>
              {site.photos.map((photo) => (
                <TouchableOpacity
                  key={photo.id}
                  onPress={() => {
                    setSelectedPhoto(photo);
                    setPhotoModalVisible(true);
                  }}
                >
                  <Image source={{ uri: photo.base64 }} style={styles.photoThumbnail} />
                  {photo.caption && (
                    <Text style={styles.photoCaption} numberOfLines={1}>
                      {photo.caption}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push(`/site/edit/${site.id}`)}
        >
          <Ionicons name="create-outline" size={20} color="#8b5cf6" />
          <Text style={styles.editButtonText}>{t('edit')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          disabled={actionLoading}
        >
          <Ionicons name="trash-outline" size={20} color="#ef4444" />
          <Text style={styles.deleteButtonText}>{t('delete')}</Text>
        </TouchableOpacity>
      </View>

      {/* Photo Viewer Modal */}
      <Modal visible={photoModalVisible} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalClose}
            onPress={() => setPhotoModalVisible(false)}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          {selectedPhoto && (
            <View style={styles.modalContent}>
              <Image source={{ uri: selectedPhoto.base64 }} style={styles.modalImage} resizeMode="contain" />
              {selectedPhoto.caption && (
                <Text style={styles.modalCaption}>{selectedPhoto.caption}</Text>
              )}
              <TouchableOpacity
                style={styles.modalDeleteButton}
                onPress={() => handleDeletePhoto(selectedPhoto.id)}
              >
                <Ionicons name="trash" size={24} color="#fff" />
                <Text style={styles.modalDeleteText}>{t('delete')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* Caption Input Modal */}
      <Modal visible={showCaptionModal} transparent animationType="fade">
        <View style={styles.captionModalContainer}>
          <View style={styles.captionModalContent}>
            <Text style={styles.captionModalTitle}>{t('photoCaption')}</Text>
            <TextInput
              style={styles.captionInput}
              value={captionInput}
              onChangeText={setCaptionInput}
              placeholder={t('photoCaption')}
              placeholderTextColor="#6b7280"
            />
            <View style={styles.captionModalButtons}>
              <TouchableOpacity
                style={styles.captionCancelButton}
                onPress={() => {
                  setShowCaptionModal(false);
                  setPendingImage(null);
                  setCaptionInput('');
                }}
              >
                <Text style={styles.captionCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.captionSaveButton} onPress={handleSavePhoto}>
                <Text style={styles.captionSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Custom Field Modal */}
      <Modal visible={showAddFieldModal} transparent animationType="fade">
        <View style={styles.captionModalContainer}>
          <View style={styles.captionModalContent}>
            <Text style={styles.captionModalTitle}>{t('addCustomField')}</Text>
            <TextInput
              style={[styles.captionInput, { marginBottom: 12 }]}
              value={newFieldName}
              onChangeText={setNewFieldName}
              placeholder={t('enterFieldName')}
              placeholderTextColor="#6b7280"
            />
            <TextInput
              style={styles.captionInput}
              value={newFieldValue}
              onChangeText={setNewFieldValue}
              placeholder={t('enterFieldValue')}
              placeholderTextColor="#6b7280"
            />
            <View style={styles.captionModalButtons}>
              <TouchableOpacity
                style={styles.captionCancelButton}
                onPress={() => {
                  setShowAddFieldModal(false);
                  setNewFieldName('');
                  setNewFieldValue('');
                }}
              >
                <Text style={styles.captionCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.captionSaveButton} onPress={handleAddCustomField}>
                <Text style={styles.captionSaveText}>{t('add')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Custom Field Modal */}
      <Modal visible={showEditFieldModal} transparent animationType="fade">
        <View style={styles.captionModalContainer}>
          <View style={styles.captionModalContent}>
            <Text style={styles.captionModalTitle}>{t('edit')}</Text>
            <TextInput
              style={[styles.captionInput, { marginBottom: 12 }]}
              value={newFieldName}
              onChangeText={setNewFieldName}
              placeholder={t('enterFieldName')}
              placeholderTextColor="#6b7280"
            />
            <TextInput
              style={styles.captionInput}
              value={newFieldValue}
              onChangeText={setNewFieldValue}
              placeholder={t('enterFieldValue')}
              placeholderTextColor="#6b7280"
            />
            <View style={styles.captionModalButtons}>
              <TouchableOpacity
                style={styles.captionCancelButton}
                onPress={() => {
                  setShowEditFieldModal(false);
                  setNewFieldName('');
                  setNewFieldValue('');
                  setEditingField(null);
                }}
              >
                <Text style={styles.captionCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.captionSaveButton} onPress={handleUpdateCustomField}>
                <Text style={styles.captionSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {actionLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#8b5cf6" />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9ca3af',
    marginTop: 12,
    fontSize: 16,
  },
  errorText: {
    color: '#ef4444',
    marginTop: 12,
    fontSize: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4a',
  },
  statusBadgeLarge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
  },
  statusTextLarge: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  enseigne: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  code: {
    color: '#8b5cf6',
    fontSize: 16,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4a',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  addressText: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 4,
  },
  addressSecondary: {
    color: '#9ca3af',
    fontSize: 14,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#22c55e',
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  navigateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4a',
  },
  infoLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  infoValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  visitValue: {
    color: '#fff',
    fontSize: 16,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 14,
    fontStyle: 'italic',
  },
  addFieldButton: {
    backgroundColor: '#1f1f3a',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  customFieldItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  customFieldContent: {
    flex: 1,
  },
  customFieldName: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 2,
  },
  customFieldValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  customFieldActions: {
    flexDirection: 'row',
    gap: 8,
  },
  fieldActionButton: {
    padding: 8,
    backgroundColor: '#2d2d4a',
    borderRadius: 8,
  },
  markVisitedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1f1f3a',
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  markVisitedText: {
    color: '#8b5cf6',
    fontSize: 16,
    fontWeight: '600',
  },
  notesText: {
    color: '#d1d5db',
    fontSize: 15,
    lineHeight: 22,
  },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  photoActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1f1f3a',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  photoActionText: {
    color: '#8b5cf6',
    fontSize: 14,
    fontWeight: '500',
  },
  noPhotos: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noPhotosText: {
    color: '#6b7280',
    marginTop: 8,
  },
  photosScroll: {
    marginTop: 8,
  },
  photoThumbnail: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginRight: 12,
  },
  photoCaption: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 4,
    maxWidth: 120,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#0f0f1a',
    borderTopWidth: 1,
    borderTopColor: '#2d2d4a',
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1f1f3a',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  editButtonText: {
    color: '#8b5cf6',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1f1f3a',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
  },
  modalContent: {
    width: '100%',
    alignItems: 'center',
  },
  modalImage: {
    width: '90%',
    height: '70%',
  },
  modalCaption: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  modalDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ef4444',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  modalDeleteText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  captionModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  captionModalContent: {
    backgroundColor: '#1f1f3a',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  captionModalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  captionInput: {
    backgroundColor: '#0f0f1a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  captionModalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  captionCancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#2d2d4a',
    alignItems: 'center',
  },
  captionCancelText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
  captionSaveButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#8b5cf6',
    alignItems: 'center',
  },
  captionSaveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
