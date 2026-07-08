import { supabase } from '@/lib/supabase';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

type FavCtx = {
  isFav:  (dishId: number) => boolean;
  toggle: (dishId: number) => Promise<void>;
};

const FavoritesContext = createContext<FavCtx>({
  isFav:  () => false,
  toggle: async () => {},
});

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [favIds, setFavIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!user) {
      setFavIds(new Set());
      return;
    }
    supabase
      .from('favorites')
      .select('dish_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data) setFavIds(new Set(data.map((r) => r.dish_id as number)));
      });
  }, [user]);

  const isFav = (dishId: number) => favIds.has(dishId);

  const toggle = async (dishId: number) => {
    if (!user) return;
    const wasFav = favIds.has(dishId);

    // Mise à jour optimiste
    setFavIds((prev) => {
      const next = new Set(prev);
      wasFav ? next.delete(dishId) : next.add(dishId);
      return next;
    });

    const { error } = wasFav
      ? await supabase.from('favorites').delete().eq('user_id', user.id).eq('dish_id', dishId)
      : await supabase.from('favorites').insert({ user_id: user.id, dish_id: dishId });

    // Retour arrière si la requête échoue
    if (error) {
      setFavIds((prev) => {
        const next = new Set(prev);
        wasFav ? next.add(dishId) : next.delete(dishId);
        return next;
      });
    }
  };

  return (
    <FavoritesContext.Provider value={{ isFav, toggle }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export const useFavorites = () => useContext(FavoritesContext);
