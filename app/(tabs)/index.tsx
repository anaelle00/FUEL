import { supabase } from '@/lib/supabase';
import Slider from '@react-native-community/slider';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Dish = {
  id: number;
  name: string;
  calories: number;
  protein: number;
  sugar: number;
  brands: { name: string } | null;
  categories: { name: string } | null;
};

// Toutes les options de tri décrites au même endroit.
// field = sur quelle donnée trier ; dir = sens ('asc' croissant / 'desc' décroissant)
// short = texte du bouton ; label = texte dans le menu
const SORT_OPTIONS = [
  { key: 'none',          field: null,       dir: null,   short: 'Trier',        label: 'Aucun tri' },
  { key: 'protein-desc',  field: 'protein',  dir: 'desc', short: 'Protéines ↓',  label: 'Protéines (plus → moins)' },
  { key: 'protein-asc',   field: 'protein',  dir: 'asc',  short: 'Protéines ↑',  label: 'Protéines (moins → plus)' },
  { key: 'calories-asc',  field: 'calories', dir: 'asc',  short: 'Calories ↑',   label: 'Calories (moins → plus)' },
  { key: 'calories-desc', field: 'calories', dir: 'desc', short: 'Calories ↓',   label: 'Calories (plus → moins)' },
  { key: 'sugar-asc',     field: 'sugar',    dir: 'asc',  short: 'Sucre ↑',      label: 'Sucre (moins → plus)' },
  { key: 'sugar-desc',    field: 'sugar',    dir: 'desc', short: 'Sucre ↓',      label: 'Sucre (plus → moins)' },
] as const;

export default function HomeScreen() {
  // La liste complète des 171 plats (ne change jamais après le chargement)
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Les valeurs des curseurs
  const [maxCalories, setMaxCalories] = useState(2000); // calories : au PLUS
  const [minProtein, setMinProtein] = useState(0);      // protéines : au MOINS
  const [maxSugar, setMaxSugar] = useState(100);         // sucre : au PLUS

  // La catégorie choisie. null = "toutes les catégories"
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Le tri choisi (la "key" d'une option), et si le menu déroulant est ouvert
  const [sortBy, setSortBy] = useState<string>('none');
  const [sortOpen, setSortOpen] = useState(false);

  useEffect(() => {
    supabase
      .from('dishes')
      .select('id, name, calories, protein, sugar, brands(name), categories(name)')
      .then(({ data, error }) => {
        if (error) {
          setError(error.message);
        } else {
          setDishes(data ?? []);
        }
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Chargement...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Erreur : {error}</Text>
      </View>
    );
  }

  // On déduit la liste des catégories existantes À PARTIR des plats chargés.
  // new Set(...) supprime les doublons, [...] le retransforme en tableau.
  const categories = [
    ...new Set(dishes.map((dish) => dish.categories?.name).filter(Boolean)),
  ] as string[];

  // On filtre la liste complète selon les 4 critères en même temps.
  // Un plat est gardé seulement s'il respecte TOUTES les conditions (&&).
  const filteredDishes = dishes.filter(
    (dish) =>
      dish.calories <= maxCalories &&
      dish.protein >= minProtein &&
      dish.sugar <= maxSugar &&
      // Si aucune catégorie n'est choisie (null), on accepte tout le monde.
      // Sinon, on garde seulement les plats de la catégorie choisie.
      (selectedCategory === null || dish.categories?.name === selectedCategory)
  );

  // On retrouve l'option de tri choisie dans notre tableau de config.
  const currentSort = SORT_OPTIONS.find((option) => option.key === sortBy)!;

  // On trie la liste DÉJÀ filtrée. On part d'une COPIE [...] car .sort() modifie
  // le tableau d'origine, et on ne veut jamais abîmer la liste maître.
  const sortedDishes = [...filteredDishes];
  if (currentSort.field) {
    sortedDishes.sort((a, b) => {
      const diff = a[currentSort.field] - b[currentSort.field]; // écart croissant (a - b)
      return currentSort.dir === 'asc' ? diff : -diff;          // on inverse le signe si décroissant
    });
  }

  // Le texte à afficher sur le bouton = le "short" de l'option active
  const sortLabel = currentSort.short;

  return (
    <View style={styles.screen}>
      {/* Zone des filtres */}
      <View style={styles.filters}>
        <Text style={styles.filterLabel}>Calories max : {maxCalories} kcal</Text>
        <Slider
          minimumValue={0}
          maximumValue={2000}
          step={50}
          value={maxCalories}
          onValueChange={setMaxCalories}
          minimumTrackTintColor="#ff7a00"
          maximumTrackTintColor="#ccc"
        />

        <Text style={styles.filterLabel}>Protéines min : {minProtein} g</Text>
        <Slider
          minimumValue={0}
          maximumValue={80}
          step={1}
          value={minProtein}
          onValueChange={setMinProtein}
          minimumTrackTintColor="#ff7a00"
          maximumTrackTintColor="#ccc"
        />

        <Text style={styles.filterLabel}>Sucre max : {maxSugar} g</Text>
        <Slider
          minimumValue={0}
          maximumValue={100}
          step={1}
          value={maxSugar}
          onValueChange={setMaxSugar}
          minimumTrackTintColor="#ff7a00"
          maximumTrackTintColor="#ccc"
        />

        <Text style={styles.filterLabel}>Catégorie</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {/* Le bouton "Toutes" remet selectedCategory à null */}
          <Pressable
            onPress={() => setSelectedCategory(null)}
            style={[styles.chip, selectedCategory === null && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCategory === null && styles.chipTextActive]}>
              Toutes
            </Text>
          </Pressable>

          {/* Un bouton par catégorie existante */}
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.chip, isActive && styles.chipActive]}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Bouton de tri : au tap, on ouvre/ferme le menu (on inverse sortOpen) */}
        <Pressable style={styles.sortButton} onPress={() => setSortOpen(!sortOpen)}>
          <Text style={styles.sortButtonText}>{sortLabel}</Text>
          <Text style={styles.sortButtonText}>{sortOpen ? '▲' : '▼'}</Text>
        </Pressable>

        {/* Le menu n'apparaît QUE si sortOpen est vrai */}
        {sortOpen && (
          <View style={styles.dropdown}>
            {SORT_OPTIONS.map((option) => (
              <Pressable
                key={option.key}
                style={styles.dropdownItem}
                onPress={() => {
                  setSortBy(option.key);  // on applique le tri
                  setSortOpen(false);     // et on referme le menu
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    sortBy === option.key && styles.dropdownItemTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={styles.count}>{filteredDishes.length} plats trouvés</Text>
      </View>

      {/* La liste filtrée */}
      <FlatList
        data={sortedDishes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.dishName}>{item.name}</Text>
            <Text style={styles.brand}>
              {item.brands?.name ?? '?'} · {item.categories?.name ?? '?'}
            </Text>
            <Text style={styles.macros}>
              {item.calories} kcal · {item.protein}g protéines · {item.sugar}g sucres
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 },
  filters: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    gap: 4,
  },
  filterLabel: { fontSize: 15, fontWeight: '600' },
  count: { fontSize: 13, color: '#888' },
  chipsRow: { gap: 8, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#eee',
  },
  chipActive: { backgroundColor: '#ff7a00' },
  chipText: { fontSize: 13, color: '#444' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  sortButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ff7a00',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
  },
  sortButtonText: { fontSize: 14, color: '#ff7a00', fontWeight: '600' },
  dropdown: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dropdownItemText: { fontSize: 14, color: '#444' },
  dropdownItemTextActive: { color: '#ff7a00', fontWeight: '700' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: '#f5f5f5', borderRadius: 8, padding: 12 },
  dishName: { fontSize: 16, fontWeight: '600' },
  brand: { fontSize: 13, color: '#666', marginTop: 2 },
  macros: { fontSize: 13, color: '#444', marginTop: 4 },
  error: { color: 'red', textAlign: 'center', padding: 16 },
});
