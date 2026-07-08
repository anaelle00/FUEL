import { supabase } from '@/lib/supabase';
import { theme } from '@/constants/theme';
import DishCard from '@/components/DishCard';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';
import { DishCardData } from '@/types/dish';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { user }  = useAuth();
  const { isFav } = useFavorites();

  const [dishes, setDishes]   = useState<DishCardData[]>([]);
  const [loading, setLoading] = useState(false);

  // Recharge à chaque fois que l'onglet devient actif
  useFocusEffect(
    useCallback(() => {
      if (!user) { setDishes([]); return; }
      setLoading(true);
      supabase
        .from('favorites')
        .select('created_at, dishes(id, name, calories, protein, sugar, image_url, brands(name), categories(name), dish_tags(tags(name)))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          const favDishes = (data ?? [])
            .map((row: any) => row.dishes as DishCardData | null)
            .filter((d): d is DishCardData => d !== null);
          setDishes(favDishes);
          setLoading(false);
        });
    }, [user])
  );

  // Filtre optimiste : si un bookmark vient d'être retiré, la carte disparaît immédiatement
  const displayed = dishes.filter((d) => isFav(d.id));

  // ── Non connecté ──────────────────────────────────────────────────────────
  if (!user) {
    return (
      <View style={[s.screen, { paddingTop: insets.top }]}>
        <View style={s.empty}>
          <FontAwesome name="bookmark-o" size={40} color={theme.colors.border} />
          <Text style={s.emptyTitle}>Sign in to save favorites</Text>
          <Text style={s.emptySub}>Your bookmarked dishes will appear here.</Text>
          <Pressable style={s.loginBtn} onPress={() => router.push('/(tabs)/profile')}>
            <Text style={s.loginBtnText}>Sign in</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── Chargement ────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[s.screen, s.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  // ── Liste vide ────────────────────────────────────────────────────────────
  if (displayed.length === 0) {
    return (
      <View style={[s.screen, { paddingTop: insets.top }]}>
        <Text style={s.header}>Favorites</Text>
        <View style={s.empty}>
          <FontAwesome name="bookmark-o" size={40} color={theme.colors.border} />
          <Text style={s.emptyTitle}>No favorites yet</Text>
          <Text style={s.emptySub}>
            Tap the bookmark on any dish to save it here.
          </Text>
        </View>
      </View>
    );
  }

  // ── Liste ─────────────────────────────────────────────────────────────────
  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Text style={s.header}>Favorites</Text>
      <FlatList
        data={displayed}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <DishCard dish={item} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    paddingHorizontal: theme.space.lg,
    paddingTop: theme.space.lg,
    paddingBottom: theme.space.md,
  },
  list: { padding: theme.space.lg, gap: theme.space.md, paddingBottom: 24 },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.xxl,
    gap: theme.space.md,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  loginBtn: {
    marginTop: theme.space.sm,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.card,
    paddingVertical: 14,
    paddingHorizontal: theme.space.xxl,
  },
  loginBtnText: { fontSize: 15, fontWeight: '800', color: theme.colors.bg },
});
