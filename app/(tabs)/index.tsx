import { supabase } from '@/lib/supabase';
import { theme } from '@/constants/theme';
import AgentBubble, { AgentFilters } from '@/components/AgentBubble';
import DishCard from '@/components/DishCard';
import FuelLogo from '@/assets/fuel-foreground.svg';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Slider from '@react-native-community/slider';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DishCardData } from '@/types/dish';

type Dish = DishCardData;

const TAG_LABELS: Record<string, string> = {
  vegetarian:   'Vegetarian',
  vegan:        'Vegan',
  halal:        'Halal',
  gluten_free:  'Gluten free',
  high_protein: 'High protein',
  low_sugar:    'Low sugar',
  spicy:        'Spicy',
  chicken:      'Chicken',
  beef:         'Beef',
  fish:         'Fish',
};

const SORT_OPTIONS = [
  { key: 'none',          field: null,       dir: null,   short: 'Sort',        label: 'No sort' },
  { key: 'protein-desc',  field: 'protein',  dir: 'desc', short: 'Protein ↓',   label: 'Protein (high → low)' },
  { key: 'protein-asc',   field: 'protein',  dir: 'asc',  short: 'Protein ↑',   label: 'Protein (low → high)' },
  { key: 'calories-asc',  field: 'calories', dir: 'asc',  short: 'Calories ↑',  label: 'Calories (low → high)' },
  { key: 'calories-desc', field: 'calories', dir: 'desc', short: 'Calories ↓',  label: 'Calories (high → low)' },
  { key: 'sugar-asc',     field: 'sugar',    dir: 'asc',  short: 'Sugar ↑',     label: 'Sugar (low → high)' },
  { key: 'sugar-desc',    field: 'sugar',    dir: 'desc', short: 'Sugar ↓',     label: 'Sugar (high → low)' },
] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [maxCalories, setMaxCalories] = useState(2000);
  const [minProtein, setMinProtein]   = useState(0);
  const [maxSugar, setMaxSugar]       = useState(100);

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands]         = useState<string[]>([]);
  const [selectedTags, setSelectedTags]             = useState<string[]>([]);

  const [sortBy, setSortBy]         = useState<string>('none');
  const [sortOpen, setSortOpen]     = useState(false);
  const [slidersOpen, setSlidersOpen] = useState(false);

  useEffect(() => {
    supabase
      .from('dishes')
      .select('id, name, calories, protein, sugar, image_url, brands(name), categories(name), dish_tags(tags(name))')
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setDishes(data ?? []);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={s.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        <Text style={s.errorText}>Error: {error}</Text>
      </View>
    );
  }

  // ── Valeurs dérivées des données chargées ──────────────────────────────────
  const categories = [
    ...new Set(dishes.map((d) => d.categories?.name).filter(Boolean)),
  ] as string[];

  const brands = [
    ...new Set(dishes.map((d) => d.brands?.name).filter(Boolean)),
  ] as string[];

  const allTags = [
    ...new Set(
      dishes.flatMap((d) => d.dish_tags.map((dt) => dt.tags?.name).filter(Boolean))
    ),
  ] as string[];

  // ── Agent : fusion additive des filtres ───────────────────────────────────
  const handleAgentFilters = (filters: AgentFilters) => {
    if (filters.categories?.length) {
      const valid = filters.categories.filter((c) => categories.includes(c));
      if (valid.length) setSelectedCategories((prev) => [...new Set([...prev, ...valid])]);
    }
    if (filters.brands?.length) {
      const valid = filters.brands
        .map((b) => brands.find((kb) => kb.toLowerCase() === b.toLowerCase()))
        .filter((b): b is string => Boolean(b));
      if (valid.length) setSelectedBrands((prev) => [...new Set([...prev, ...valid])]);
    }
    if (filters.tags?.length) {
      const valid = filters.tags.filter((t) => allTags.includes(t));
      if (valid.length) setSelectedTags((prev) => [...new Set([...prev, ...valid])]);
    }
    if (typeof filters.calories_max === 'number') setMaxCalories(filters.calories_max);
    if (typeof filters.protein_min  === 'number') setMinProtein(filters.protein_min);
    if (typeof filters.sugar_max    === 'number') setMaxSugar(filters.sugar_max);
  };

  // ── Fonctions toggle ───────────────────────────────────────────────────────
  const toggleCategory = (cat: string) =>
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );

  const toggleBrand = (brand: string) =>
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );

  // ── Pipeline filtre → tri ──────────────────────────────────────────────────
  const filteredDishes = dishes.filter(
    (dish) =>
      dish.calories <= maxCalories &&
      dish.protein  >= minProtein &&
      dish.sugar    <= maxSugar &&
      // Catégories : OU (un plat n'a qu'une catégorie, exiger ET ne retournerait rien)
      (selectedCategories.length === 0 || selectedCategories.includes(dish.categories?.name ?? '')) &&
      // Enseignes : OU (même logique d'union)
      (selectedBrands.length === 0     || selectedBrands.includes(dish.brands?.name ?? '')) &&
      // Tags : ET (filtres cumulatifs — "végétarien ET sans gluten")
      (selectedTags.length === 0       ||
        selectedTags.every((t) => dish.dish_tags.some((dt) => dt.tags?.name === t)))
  );

  const currentSort = SORT_OPTIONS.find((o) => o.key === sortBy)!;
  const sortedDishes = [...filteredDishes];
  if (currentSort.field) {
    sortedDishes.sort((a, b) => {
      const diff = a[currentSort.field] - b[currentSort.field];
      return currentSort.dir === 'asc' ? diff : -diff;
    });
  }

  return (
    <View style={s.screen}>

      {/* ── En-tête ── */}
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <FuelLogo
          width={108}
          height={44}
          viewBox="220 270 620 430"
        />
        <View>
          <View style={s.settingsBtn}>
            <FontAwesome name="sliders" size={18} color={theme.colors.textPrimary} />
          </View>
          <View style={s.notifDot} />
        </View>
      </View>

      {/* ── Chips catégorie (multi-sélection, OU) ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chipsRow}
        style={s.chipsScroll}
      >
        <Pressable
          onPress={() => setSelectedCategories([])}
          style={[s.chip, selectedCategories.length === 0 && s.chipActive]}
        >
          <FontAwesome
            name="th-large"
            size={11}
            color={selectedCategories.length === 0 ? theme.colors.bg : theme.colors.textSecondary}
            style={{ marginRight: 5 }}
          />
          <Text style={[s.chipText, selectedCategories.length === 0 && s.chipTextActive]}>All</Text>
        </Pressable>

        {categories.map((cat) => {
          const active = selectedCategories.includes(cat);
          return (
            <Pressable
              key={cat}
              onPress={() => toggleCategory(cat)}
              style={[s.chip, active && s.chipActive]}
            >
              <FontAwesome
                name="tag"
                size={11}
                color={active ? theme.colors.bg : theme.colors.textSecondary}
                style={{ marginRight: 5 }}
              />
              <Text style={[s.chipText, active && s.chipTextActive]}>{cat}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ── Chips enseignes (multi-sélection, OU) ── */}
      {brands.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
          style={s.chipsScroll}
        >
          <Pressable
            onPress={() => setSelectedBrands([])}
            style={[s.chip, selectedBrands.length === 0 && s.chipActive]}
          >
            <FontAwesome
              name="building-o"
              size={11}
              color={selectedBrands.length === 0 ? theme.colors.bg : theme.colors.textSecondary}
              style={{ marginRight: 5 }}
            />
            <Text style={[s.chipText, selectedBrands.length === 0 && s.chipTextActive]}>All</Text>
          </Pressable>

          {brands.map((brand) => {
            const active = selectedBrands.includes(brand);
            return (
              <Pressable
                key={brand}
                onPress={() => toggleBrand(brand)}
                style={[s.chip, active && s.chipActive]}
              >
                <Text style={[s.chipText, active && s.chipTextActive]}>{brand}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* ── Chips tags (multi-sélection, ET) ── */}
      {allTags.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
          style={s.chipsScroll}
        >
          {allTags.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[s.chip, active && s.chipActive]}
              >
                <Text style={[s.chipText, active && s.chipTextActive]}>
                  {TAG_LABELS[tag] ?? tag}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* ── Curseurs : barre résumé + panneau rétractable ── */}
      <Pressable style={s.slidersToggle} onPress={() => setSlidersOpen(!slidersOpen)}>
        <View style={s.slidersToggleLeft}>
          <FontAwesome name="sliders" size={12} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
          <Text style={[s.summaryVal, maxCalories < 2000 && s.summaryAccent]}>≤ {maxCalories} kcal</Text>
          <Text style={s.summaryDot}> · </Text>
          <Text style={[s.summaryVal, minProtein > 0 && s.summaryPositive]}>≥ {minProtein}g prot</Text>
          <Text style={s.summaryDot}> · </Text>
          <Text style={[s.summaryVal, maxSugar < 100 && s.summaryAccent]}>≤ {maxSugar}g sugar</Text>
        </View>
        <FontAwesome
          name={slidersOpen ? 'chevron-up' : 'chevron-down'}
          size={11}
          color={theme.colors.textSecondary}
        />
      </Pressable>

      {slidersOpen && (
        <View style={s.slidersCard}>
          {/* Sucre + Protéines côte à côte */}
          <View style={s.slidersRow}>
            <View style={s.sliderHalf}>
              <Text style={s.sliderLabel}>MAX SUGAR</Text>
              <View style={s.sliderValueRow}>
                <Text style={s.sliderValue}>{maxSugar}</Text>
                <Text style={s.sliderUnit}> g</Text>
              </View>
              <Slider
                minimumValue={0}
                maximumValue={100}
                step={1}
                value={maxSugar}
                onValueChange={setMaxSugar}
                minimumTrackTintColor={theme.colors.accent}
                maximumTrackTintColor={theme.colors.border}
                thumbTintColor={theme.colors.accent}
              />
              <View style={s.sliderEnds}>
                <Text style={s.sliderEnd}>0</Text>
                <Text style={s.sliderEnd}>100g</Text>
              </View>
            </View>

            <View style={s.sliderVDivider} />

            <View style={s.sliderHalf}>
              <Text style={s.sliderLabel}>MIN PROTEIN</Text>
              <View style={s.sliderValueRow}>
                <Text style={[s.sliderValue, s.positiveValue]}>{minProtein}</Text>
                <Text style={s.sliderUnit}> g</Text>
              </View>
              <Slider
                minimumValue={0}
                maximumValue={80}
                step={1}
                value={minProtein}
                onValueChange={setMinProtein}
                minimumTrackTintColor={theme.colors.positive}
                maximumTrackTintColor={theme.colors.border}
                thumbTintColor={theme.colors.positive}
              />
              <View style={s.sliderEnds}>
                <Text style={s.sliderEnd}>0</Text>
                <Text style={s.sliderEnd}>80g</Text>
              </View>
            </View>
          </View>

          {/* Calories — pleine largeur */}
          <View style={s.sliderFull}>
            <View style={s.sliderFullHeader}>
              <Text style={s.sliderLabel}>MAX CALORIES</Text>
              <View style={s.sliderValueRow}>
                <Text style={s.sliderValue}>{maxCalories}</Text>
                <Text style={s.sliderUnit}> kcal</Text>
              </View>
            </View>
            <Slider
              minimumValue={0}
              maximumValue={2000}
              step={50}
              value={maxCalories}
              onValueChange={setMaxCalories}
              minimumTrackTintColor={theme.colors.accent}
              maximumTrackTintColor={theme.colors.border}
              thumbTintColor={theme.colors.accent}
            />
            <View style={s.sliderEnds}>
              <Text style={s.sliderEnd}>0</Text>
              <Text style={s.sliderEnd}>2000</Text>
            </View>
          </View>
        </View>
      )}

      {/* ── Tri + compteur ── */}
      <View style={s.sortRow}>
        <Pressable style={s.sortBtn} onPress={() => setSortOpen(!sortOpen)}>
          <Text style={s.sortBtnText}>{currentSort.short}</Text>
          <FontAwesome
            name={sortOpen ? 'chevron-up' : 'chevron-down'}
            size={11}
            color={theme.colors.accent}
          />
        </Pressable>
        <Text style={s.count}>{filteredDishes.length} dishes</Text>
      </View>

      {sortOpen && (
        <View style={s.dropdown}>
          {SORT_OPTIONS.map((option) => (
            <Pressable
              key={option.key}
              style={s.dropdownItem}
              onPress={() => { setSortBy(option.key); setSortOpen(false); }}
            >
              <Text style={[s.dropdownText, sortBy === option.key && s.dropdownTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* ── Liste des plats ── */}
      <FlatList
        data={sortedDishes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={s.list}
        renderItem={({ item }) => <DishCard dish={item} />}
      />

      {/* ── Bulle agent ── */}
      <AgentBubble onApply={handleAgentFilters} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, backgroundColor: theme.colors.bg, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: theme.colors.textSecondary, fontSize: 14 },
  errorText:   { color: '#FF4444', textAlign: 'center', padding: 16 },

  // En-tête
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space.lg,
    paddingBottom: theme.space.md,
  },
  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: theme.colors.accent,
    borderWidth: 2,
    borderColor: theme.colors.bg,
  },

  // Chips — flexShrink: 0 empêche l'écrasement par la FlatList
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chipsRow: {
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.xs,
    gap: theme.space.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive:     { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  chipText:       { fontSize: 13, color: theme.colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: theme.colors.bg },

  // Barre résumé curseurs (toujours visible)
  slidersToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: theme.space.lg,
    marginTop: theme.space.sm,
    marginBottom: theme.space.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.btn,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.space.md,
    paddingVertical: 10,
  },
  slidersToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  summaryVal:      { fontSize: 12, color: theme.colors.textSecondary, fontWeight: '600' },
  summaryDot:      { fontSize: 12, color: theme.colors.border },
  summaryAccent:   { color: theme.colors.accent },
  summaryPositive: { color: theme.colors.positive },

  // Panneau curseurs (affiché seulement quand ouvert)
  slidersCard: {
    marginHorizontal: theme.space.lg,
    marginBottom: theme.space.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    padding: theme.space.lg,
  },
  slidersRow:   { flexDirection: 'row', alignItems: 'center' },
  sliderHalf:   { flex: 1 },
  sliderVDivider: {
    width: 1,
    height: 90,
    backgroundColor: theme.colors.border,
    marginHorizontal: theme.space.md,
  },
  sliderFull:       { marginTop: theme.space.md },
  sliderFullHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sliderLabel: {
    fontSize: theme.font.label,
    color: theme.colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  sliderValueRow: { flexDirection: 'row', alignItems: 'baseline' },
  sliderValue: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    lineHeight: 30,
  },
  sliderUnit:   { fontSize: 12, color: theme.colors.textSecondary, fontWeight: '600' },
  positiveValue: { color: theme.colors.positive },
  sliderEnds:   { flexDirection: 'row', justifyContent: 'space-between' },
  sliderEnd:    { fontSize: 10, color: theme.colors.textSecondary },

  // Tri
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    borderRadius: theme.radius.btn,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sortBtnText: { fontSize: 13, color: theme.colors.accent, fontWeight: '600' },
  count:       { fontSize: 13, color: theme.colors.textSecondary },

  // Dropdown
  dropdown: {
    marginHorizontal: theme.space.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.btn,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.space.sm,
  },
  dropdownItem: {
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  dropdownText:       { fontSize: 14, color: theme.colors.textSecondary },
  dropdownTextActive: { color: theme.colors.accent, fontWeight: '700' },

  // Liste
  list: { padding: theme.space.lg, gap: theme.space.md, paddingBottom: 24 },
});
