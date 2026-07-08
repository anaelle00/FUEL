import { supabase } from '@/lib/supabase';
import { theme } from '@/constants/theme';
import DishImage from '@/components/DishImage';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type DishDetail = {
  id: number;
  name: string;
  calories: number;
  protein: number;
  sugar: number;
  image_url: string | null;
  brands: { name: string } | null;
  categories: { name: string } | null;
  dish_tags: { tags: { name: string } | null }[];
};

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

export default function DishDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user }          = useAuth();
  const { isFav, toggle } = useFavorites();

  const [dish, setDish]       = useState<DishDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('dishes')
      .select('id, name, calories, protein, sugar, image_url, brands(name), categories(name), dish_tags(tags(name))')
      .eq('id', Number(id))
      .single()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setDish(data);
        setLoading(false);
      });
  }, [id]);

  const openUberEats = () => {
    const query = encodeURIComponent(dish?.brands?.name ?? '');
    Linking.openURL(`https://www.ubereats.com/search?q=${query}`);
  };

  const openMaps = () => {
    const query = encodeURIComponent(dish?.brands?.name ?? '');
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[s.center, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
        </View>
      </>
    );
  }

  if (error || !dish) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[s.center, { paddingTop: insets.top }]}>
          <Text style={s.errorText}>Error: {error ?? 'Dish not found'}</Text>
        </View>
      </>
    );
  }

  const highProtein = dish.protein >= 20;
  const tagNames    = dish.dish_tags.map((dt) => dt.tags?.name).filter(Boolean) as string[];
  const favd        = isFav(dish.id);

  const handleBookmark = () => {
    if (!user) { router.push('/(tabs)/profile'); return; }
    toggle(dish.id);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[s.screen, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

          {/* ── Header retour / bookmark ── */}
          <View style={s.header}>
            <Pressable style={s.roundBtn} onPress={() => router.back()}>
              <FontAwesome name="arrow-left" size={16} color={theme.colors.textPrimary} />
            </Pressable>
            <Pressable style={s.roundBtn} onPress={handleBookmark}>
              <FontAwesome
                name={favd ? 'bookmark' : 'bookmark-o'}
                size={16}
                color={favd ? theme.colors.accent : theme.colors.textPrimary}
              />
            </Pressable>
          </View>

          {/* ── Nom + enseigne ── */}
          <View style={s.titleSection}>
            <Text style={s.dishName}>{dish.name.toUpperCase()}</Text>
            {dish.brands?.name ? (
              <Text style={s.brandName}>{dish.brands.name}</Text>
            ) : null}
          </View>

          {/* ── Image ── */}
          <DishImage uri={dish.image_url} style={s.imagePlaceholder} categoryName={dish.categories?.name} />

          {/* ── Macros ── */}
          <View style={s.macrosRow}>
            <View style={s.macroItem}>
              <Text style={s.macroValue}>{dish.calories}</Text>
              <Text style={s.macroLabel}>CALORIES</Text>
            </View>
            <View style={s.macroDivider} />
            <View style={s.macroItem}>
              <Text style={[s.macroValue, highProtein && s.macroLime]}>
                {dish.protein}g
              </Text>
              <Text style={[s.macroLabel, highProtein && s.macroLabelLime]}>
                PROTEIN
              </Text>
            </View>
            <View style={s.macroDivider} />
            <View style={s.macroItem}>
              <Text style={s.macroValue}>{dish.sugar}g</Text>
              <Text style={s.macroLabel}>SUGAR</Text>
            </View>
          </View>

          {/* ── Tags ── */}
          {tagNames.length > 0 && (
            <View style={s.tagsRow}>
              {tagNames.map((tag) => (
                <View key={tag} style={s.tag}>
                  <Text style={s.tagText}>{TAG_LABELS[tag] ?? tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* ── Boutons ── */}
          <View style={s.buttons}>
            <Pressable style={s.btnPrimary} onPress={openUberEats}>
              <Text style={s.btnPrimaryText}>Order on Uber Eats</Text>
              <FontAwesome name="external-link" size={14} color={theme.colors.bg} />
            </Pressable>
            <Pressable style={s.btnSecondary} onPress={openMaps}>
              <Text style={s.btnSecondaryText}>View on Maps</Text>
              <FontAwesome name="map-marker" size={14} color={theme.colors.accent} />
            </Pressable>
          </View>

        </ScrollView>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  screen:    { flex: 1, backgroundColor: theme.colors.bg },
  center:    { flex: 1, backgroundColor: theme.colors.bg, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#FF4444', textAlign: 'center', padding: theme.space.lg },
  scroll:    { padding: theme.space.lg, paddingBottom: 48 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.space.xl,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Titre
  titleSection: { marginBottom: theme.space.xl },
  dishName: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    letterSpacing: 0.5,
    lineHeight: 38,
  },
  brandName: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    marginTop: theme.space.sm,
  },

  // Image
  imagePlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: theme.radius.card,
    marginBottom: theme.space.xl,
  },

  // Macros
  macrosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    paddingVertical: theme.space.lg,
    marginBottom: theme.space.lg,
  },
  macroItem:  { flex: 1, alignItems: 'center' },
  macroDivider: { width: 1, height: 52, backgroundColor: theme.colors.border },
  macroValue: {
    fontSize: 36,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    lineHeight: 42,
  },
  macroLime: {
    color: theme.colors.positive,
    textShadowColor:  theme.colors.positive,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  macroLabel: {
    fontSize: theme.font.caption,
    color: theme.colors.textSecondary,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: theme.space.xs,
  },
  macroLabelLime: { color: theme.colors.positive },

  // Tags
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.sm,
    marginBottom: theme.space.xl,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.chip,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tagText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: '600' },

  // Boutons
  buttons: { gap: theme.space.md },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.card,
    paddingVertical: 18,
  },
  btnPrimaryText:  { fontSize: 16, fontWeight: '800', color: theme.colors.bg },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    borderRadius: theme.radius.card,
    paddingVertical: 16,
  },
  btnSecondaryText: { fontSize: 15, fontWeight: '700', color: theme.colors.accent },
});
