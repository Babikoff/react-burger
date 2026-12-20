import { createSlice, nanoid } from '@reduxjs/toolkit';
import { createSelector } from 'reselect';

import type { PayloadAction } from '@reduxjs/toolkit';

import type { IIngredient } from './api-types';

// Интерфейс для начального состояния слайса
export interface IBurgerConstructor {
  bun?: IIngredient;
  bunFillings: IIngredient[];
  fillingsTotalPrice: number;
  bunsPrice: number;
}

interface IMovingBunFilling {
  fromIndex: number;
  toIndex: number;
}

export const initialState: IBurgerConstructor = {
  bun: undefined,
  bunFillings: [],
  fillingsTotalPrice: 0,
  bunsPrice: 0,
};

const burgerConstructorSlice = createSlice({
  name: 'burgerConstructorSlice',
  initialState,
  reducers: {
    addIngredient: {
      reducer: (state, action: PayloadAction<IIngredient>) => {
        if (action.payload.type === 'bun') {
          state.bun = action.payload;
          state.bunsPrice = action.payload.price * 2;
        } else {
          state.bunFillings.push(action.payload);
          state.fillingsTotalPrice += action.payload.price;
        }
      },
      prepare: (item: IIngredient) => {
        return { payload: { ...item, key: nanoid() } };
      },
    },
    removeBunFilling: (state, action: PayloadAction<IIngredient>) => {
      state.bunFillings = state.bunFillings.filter(
        (item) => item.key !== action.payload.key
      );
      state.fillingsTotalPrice -= action.payload.price;
    },
    clearAll: (state) => {
      state.bun = undefined;
      state.bunFillings = [];
      state.fillingsTotalPrice = 0;
      state.bunsPrice = 0;
    },
    moveBunFilling: (state, action: PayloadAction<IMovingBunFilling>) => {
      const { fromIndex, toIndex } = action.payload;

      if (fromIndex < 0 || fromIndex >= state.bunFillings.length) {
        throw new Error(`Index [${fromIndex}"] is out of array bounds`);
      }
      if (toIndex < 0 || toIndex >= state.bunFillings.length) {
        throw new Error(`Index [${toIndex}] is out of array bounds`);
      }

      const movingItem = state.bunFillings[fromIndex];
      state.bunFillings.splice(fromIndex, 1);
      state.bunFillings.splice(toIndex, 0, movingItem);
    },
  },
});

export const { addIngredient, removeBunFilling, clearAll, moveBunFilling } =
  burgerConstructorSlice.actions;

// Мемоизированный селектор для TotalPrice
export const selectTotalPrice = createSelector(
  (state) => state.burgerConstructorSlice.fillingsTotalPrice,
  (state) => state.burgerConstructorSlice.bunsPrice,
  (fillingsTotalPrice, bunsPrice) => fillingsTotalPrice + bunsPrice
);

/**
 * Мемоизированный селектор для IngredientCount.
 * Возвращает для заданного ингредиента то, сколько раз он задействован в бургере.
 * */
export const selectIngredientCount = createSelector(
  [
    (state): IIngredient[] => state.burgerConstructorSlice.bunFillings,
    (state): IIngredient => state.burgerConstructorSlice.bun,
    (state, ingredient: IIngredient): IIngredient => ingredient,
  ],
  (bunFillings, bun, ingredient) => {
    switch (ingredient.type) {
      case 'bun': // Если это булка, то проверяем она ли задейстована и если да, то возвращаем 2.
        return bun?._id === ingredient._id ? 2 : 0;
      default: // Если внутренний ингредиент, то считаем количество его вхождений в список.
        return bunFillings.filter((item) => item._id === ingredient._id).length;
    }
  }
);

export const { reducer: burgerConstructorReducer } = burgerConstructorSlice;
export default burgerConstructorSlice;
