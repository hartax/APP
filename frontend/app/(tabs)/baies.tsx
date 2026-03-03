import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sitesApi, Site } from '../../src/api/sites';
import { useLanguage } from '../../src/contexts/LanguageContext';

const BAY_STATUS_OPTIONS = ['OK', 'Bon', 'Inconnu', 'Mauvais état', 'À refaire'];

const BAY_STATUS_COLORS: { [key: string]: string } = {
  'OK': '#22c55e',
  'Bon': '#3b82f6',
  'Inconnu': '#6b7280',
  'Mauvais état': '#f59e0b',
  'À refaire': '#ef4444',
};

const BAY_STATUS_ICONS: { [key: string]: string } = {
  'OK': 'checkmark-circle',
  'Bon': 'thumbs-up',
  'Inconnu': 'help-circle',
  'Mauvais état': 'warning',
  'À refaire': 'alert-circle',
};

export default function BaiesScreen() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const fetchSites = async () => {
    try {
      const data = await sitesApi.getAll();
      setSites(data);
    } catch (error) {
      console.error('Error fetching sites:', error);
      Alert.alert(t('error'), 'Failed to load sites');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSites();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchSites();
  };

  const filteredSites = filterStatus
    ? sites.filter(site => site.etat_baie === filterStatus)
    : sites;

  // Calculate status counts
  const statusCounts = sites.reduce((acc, site) => {
    acc[site.etat_baie] = (acc[site.etat_baie] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const renderStatusFilter = (status: string) => {
    const count = statusCounts[status] || 0;
    const isSelected = filterStatus === status;
    
    return (
      <TouchableOpacity
        key={status}
        style={[
          styles.filterChip,
          isSelected && { backgroundColor: BAY_STATUS_COLORS[status] },
        ]}
        onPress={() => setFilterStatus(isSelected ? null : status)}
      >
        <Ionicons 
          name={BAY_STATUS_ICONS[status] as any} 
          size={16} 
          color={isSelected ? '#fff' : BAY_STATUS_COLORS[status]} 
        />
        <Text style={[
          styles.filterChipText,
          isSelected && { color: '#fff' },
          !isSelected && { color: BAY_STATUS_COLORS[status] },
        ]}>
          {status} ({count})
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSiteItem = ({ item }: { item: Site }) => (
    <TouchableOpacity
      style={styles.siteCard}
      onPress={() => router.push(`/baie/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.cardLeft}>
        <View style={[
          styles.statusIndicator,
          { backgroundColor: BAY_STATUS_COLORS[item.etat_baie] || '#6b7280' }
        ]}>
          <Ionicons 
            name={BAY_STATUS_ICONS[item.etat_baie] as any || 'help-circle'} 
            size={24} 
            color="#fff" 
          />
        </View>
      </View>
      
      <View style={styles.cardContent}>
        <Text style={styles.enseigneText}>{item.enseigne}</Text>
        <Text style={styles.codeText}>{item.code_etablissement}</Text>
        
        <View style={[
          styles.statusBadge,
          { backgroundColor: `${BAY_STATUS_COLORS[item.etat_baie]}20` }
        ]}>
          <Text style={[
            styles.statusText,
            { color: BAY_STATUS_COLORS[item.etat_baie] }
          ]}>
            {item.etat_baie}
          </Text>
        </View>

        {item.derniere_visite && (
          <View style={styles.visitInfo}>
            <Ionicons name="calendar-outline" size={12} color="#6b7280" />
            <Text style={styles.visitText}>
              {language === 'fr' ? 'Dernière visite: ' : 'Last visit: '}
              {new Date(item.derniere_visite).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.cardRight}>
        <Ionicons name="chevron-forward" size={24} color="#6b7280" />
      </View>
    </TouchableOpacity>
  );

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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="server" size={24} color="#8b5cf6" />
          <Text style={styles.title}>{t('bayStatus')}</Text>
        </View>
      </View>

      {/* Status Filters */}
      <View style={styles.filtersContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={BAY_STATUS_OPTIONS}
          renderItem={({ item }) => renderStatusFilter(item)}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filtersList}
        />
      </View>

      {filterStatus && (
        <TouchableOpacity 
          style={styles.clearFilter}
          onPress={() => setFilterStatus(null)}
        >
          <Ionicons name="close-circle" size={16} color="#8b5cf6" />
          <Text style={styles.clearFilterText}>
            {language === 'fr' ? 'Effacer le filtre' : 'Clear filter'}
          </Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={filteredSites}
        renderItem={renderSiteItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#8b5cf6']}
            tintColor="#8b5cf6"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="server-outline" size={64} color="#4b5563" />
            <Text style={styles.emptyText}>
              {filterStatus 
                ? (language === 'fr' ? `Aucun site avec l'état "${filterStatus}"` : `No sites with status "${filterStatus}"`)
                : t('noSites')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  filtersContainer: {
    marginBottom: 8,
  },
  filtersList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1f1f3a',
    borderWidth: 1,
    borderColor: '#2d2d4a',
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  clearFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearFilterText: {
    color: '#8b5cf6',
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  siteCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d4a',
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardLeft: {
    marginRight: 16,
  },
  statusIndicator: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  enseigneText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  codeText: {
    color: '#8b5cf6',
    fontSize: 12,
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  visitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  visitText: {
    color: '#6b7280',
    fontSize: 11,
  },
  cardRight: {
    marginLeft: 8,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
});
