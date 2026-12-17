# Руководство по управлению состоянием (State Management Guide)

> **Для кого это руководство:** Данный материал предназначен для разработчиков, которые уже знакомы с базовыми концепциями React (`useState`, `useEffect`, пропсы), но хотели бы изучить профессиональное управление состоянием с помощью **Redux Toolkit (RTK)** и **RTK Query**.

---

## Оглавление
1. [Введение: Зачем нужно глобальное состояние?](#1-введение-зачем-нужно-глобальное-состояние)
2. [Общий цикл данных: Unidirectional Data Flow](#2-общий-цикл-данных-unidirectional-data-flow)
3. [Архитектура Хранилища: configureStore, combineSlices и RootState](#3-архитектура-хранилища-configurestore-combineslices-и-rootstate)
4. [Типизированные хуки: useAppDispatch и useAppSelector](#4-типизированные-хуки-useappdispatch-и-useappselector)
5. [Синхронный стейт: Slices, Reducers, Actions и Immer](#5-синхронный-стейт-slices-reducers-actions-и-immer)
6. [Чтение и мемоизация: Селекторы и createSelector](#6-чтение-и-мемоизация-селекторы-и-createselector)
7. [Серверный стейт: RTK Query, createApi и BaseQuery](#7-серверный-стейт-rtk-query-createapi-и-basequery)
8. [Связывание RTK Query и Redux Slices: extraReducers и addMatcher](#8-связывание-rtk-query-и-redux-slices-extrareducers-и-addmatcher)
9. [Сложные асинхронные цепочки: createAsyncThunk](#9-сложные-асинхронные-цепочки-createasyncthunk)
10. [Сводная шпаргалка разработчика](#10-сводная-шпаргалка-разработчика)

---

## 1. Введение: Зачем нужно глобальное состояние?

В стандартном React состояние хранится внутри компонентов с помощью хука `useState`. Если одно и то же состояние (например, выбранные ингредиенты бургера или профиль авторизованного пользователя) нужно использовать в нескольких не связанных между собой ветках дерева компонентов, разработчикам приходится:
1. Поднимать состояние в самый верхний родительский компонент.
2. Пробрасывать его через десятки промежуточных компонентов («Prop Drilling»).
3. Сталкиваться с лишними перерисовками компонентов, которым эти данные не нужны.

**Redux Toolkit (RTK)** решает эту проблему: он создает **единое глобальное хранилище данных (Store)** вне дерева React. Любой компонент может подписаться на нужный кусочек данных или отправить команду на его обновление.

---

## 2. Общий цикл данных: Unidirectional Data Flow

Основополагающий принцип Redux — **однонаправленный поток данных (Unidirectional Data Flow)**. Данные в приложении движутся строго по кругу в одном направлении.

![Redux Data Flow](./diagrams/redux-data-flow.png)

### Пошаговый сценарий потока данных:
1. **Пользователь совершает действие (UI View):** например, перетаскивает ингредиент в конструктор бургера.
2. **Отправка события (Dispatch):** компонент вызывает `const dispatch = useAppDispatch()` и передает объект действия (Action) `dispatch(addIngrediednt(item))`.
3. **Обработка редюсером (Reducer):** чистая функция-редьюсер слайса перехватывает экшен и обновляет состояние внутри Redux Store.
4. **Оповещение подписчиков (Store):** хранилище уведомляет компоненты о том, что состояние изменилось.
5. **Выборка данных (Selectors):** хук `useAppSelector(selectTotalPrice)` достает актуальные данные. Если значение изменилось, компонент безопасно перерисовывается.

---

## 3. Архитектура Хранилища: configureStore, combineSlices и RootState

### Что это такое?
* **`configureStore`** — официальная функция RTK, которая инициализирует Redux-хранилище с оптимальными настройками по умолчанию (включая Redux DevTools и защиту от случайных мутаций).
* **`combineSlices`** — современный метод RTK (пришедший на смену `combineReducers`), объединяющий обычные редьюсеры и RTK Query сервисы в единую древовидную структуру состояния.

![Store Structure](./diagrams/store-structure.png)

### Что это даёт проекту (в порядке важности):
1. **Единый источник правды (Single Source of Truth):** состояние всего приложения находится в одном предсказуемом месте.
2. **Строгая типобезопасность (Type Safety):** типы `RootState` и `AppDispatch` автоматически выводятся из конфигурации и защищают от ошибок обращения к несуществующим полям.
3. **Прозрачность отладки:** возможность в Redux DevTools в любой момент времени увидеть состояние всех веток (`burgerConstructorSlice`, `user`, `authApi` и т.д.).

### Ссылки на код в проекте:
* Конфигурация стора и объединение слайсов: [`src/services/store.ts:9-27`](../src/services/store.ts#L9)
* Определение типов `RootState` и `AppDispatch`: [`src/services/store.ts:29-30`](../src/services/store.ts#L29)

### Пример из проекта (`src/services/store.ts`):
```typescript
import { combineSlices, configureStore } from '@reduxjs/toolkit';

import { authApi, nonAuthApi } from './api';
import burgerConstructorSlice from './burgerConstructorSlice';
import ingredientsSlice from './ingredientsSlice';
import { userSlice } from './user/userSlice';
import { wsApi } from './ws-api';

// 1. Объединяем клиентские слайсы и RTK Query API сервисы
const rootReducer = combineSlices(
  authApi,
  nonAuthApi,
  wsApi,
  burgerConstructorSlice,
  ingredientsSlice,
  userSlice
);

// 2. Инициализируем хранилище и подключаем middleware
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .concat(authApi.middleware)
      .concat(nonAuthApi.middleware)
      .concat(wsApi.middleware),
  devTools: process.env.NODE_ENV !== 'production',
});

// 3. Выводим типы RootState и AppDispatch
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

---

## 4. Типизированные хуки: useAppDispatch и useAppSelector

### Что это такое?
В стандартной библиотеке `react-redux` хуки `useDispatch` и `useSelector` ничего не знают о структуре вашего конкретного хранилища. Чтобы не типизировать `(state: RootState)` при каждом обращении, создаются типизированные обертки с использованием метода `.withTypes<T>()`.

### Что это даёт проекту (в порядке важности):
1. **Автодополнение типов в IDE:** при вызове `useAppSelector(state => state.)` редактор предлагает актуальные поля слайсов.
2. **Исключение дублирования кода:** отсутствие необходимости вручную импортировать `RootState` в десятки UI-компонентов.
3. **Безопасность асинхронных действий:** `useAppDispatch` точно знает типы Thunk-функций и возвращаемых результатов.

### Ссылки на код в проекте:
* Объявление типизированных хуков: [`src/hooks/hooks.ts:5-6`](../src/hooks/hooks.ts#L5)
* Использование в конструкторе: [`src/components/burger-constructor/burger-constructor.tsx:34`](../src/components/burger-constructor/burger-constructor.tsx#L34)

### Пример из проекта (`src/hooks/hooks.ts`):
```typescript
import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from '@services/store';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```


---

## 5. Синхронный стейт: Slices, Reducers, Actions и Immer

### Что это такое?
* **`createSlice`** — фабрика RTK, объединяющая начальное состояние (`initialState`), функции-редьюсеры (`reducers`) и автоматически генерирующая создатели действий (action creators).
* **Immer** — библиотека, встроенная в RTK. Внутри редьюсеров вы можете писать код так, будто вы прямо мутируете состояние (`state.bunFillings.push(action.payload)`), а Immer под капотом создает новую иммутабельную копию состояния.
* **`prepare` callback** — специальный колбэк в `createSlice`, позволяющий подготовить payload до того, как экшен попадет в редьюсер (например, сгенерировать уникальный идентификатор `nanoid()`).

### Что это даёт проекту (в порядке важности):
1. **Чистота и лаконичность кода:** исчезает необходимость писать громоздкие `switch/case` и вручную копировать вложенные объекты с помощью спред-оператора `{ ...state, items: [...state.items] }`.
2. **Изоляция бизнес-логики:** расчет стоимости заказа и перестановка ингредиентов производятся строго в редьюсере, а не размазаны по UI-компонентам.
3. **Удобство тестирования:** редьюсеры представляют собой чистые функции, которые легко покрываются Unit-тестами (см. [`src/services/burgerConstructorSlice.test.ts`](../src/services/burgerConstructorSlice.test.ts)).

### Ссылки на код в проекте:
* Определение слайса конструктора: [`src/services/burgerConstructorSlice.ts:28`](../src/services/burgerConstructorSlice.ts#L28)
* Редьюсер с функцией `prepare` (`addIngrediednt`): [`src/services/burgerConstructorSlice.ts:32-45`](../src/services/burgerConstructorSlice.ts#L32)
* Логика Drag-and-Drop пересортировки (`moveBunFilling`): [`src/services/burgerConstructorSlice.ts:58-71`](../src/services/burgerConstructorSlice.ts#L58)

### Пример из проекта (`src/services/burgerConstructorSlice.ts`):
```typescript
const burgerConstructorSlice = createSlice({
  name: 'burgerConstructorSlice',
  initialState,
  reducers: {
    // Редьюсер с подготовкой полезной нагрузки (prepare callback)
    addIngrediednt: {
      reducer: (state, action: PayloadAction<IIngredient>) => {
        if (action.payload.type === 'bun') {
          state.bun = action.payload;
          state.bunsPrice = action.payload.price * 2;
        } else {
          state.bunFillings.push(action.payload);
          state.fillingsTotalPrice += action.payload.price;
        }
      },
      // Генерируем уникальный ключ nanoid для каждого добавленного элемента
      prepare: (item: IIngredient) => {
        return { payload: { ...item, key: nanoid() } };
      },
    },
    // Удаление ингредиента
    removeBunFilling: (state, action: PayloadAction<IIngredient>) => {
      state.bunFillings = state.bunFillings.filter((item) => item.key !== action.payload.key);
      state.fillingsTotalPrice -= action.payload.price;
    },
  },
});

export const { addIngrediednt, removeBunFilling, clearAll, moveBunFilling } =
  burgerConstructorSlice.actions;
```

---

## 6. Чтение и мемоизация: Селекторы и createSelector

### Что это такое?
* **Селектор** — функция, принимающая глобальный стейт `RootState` и возвращающая нужный кусочек данных.
* **`createSelector` (Reselect)** — утилита для создания **мемоизированных селекторов**. Она вычисляет результат только тогда, когда изменились входные параметры. Если стейт обновился, но данные для селектора остались прежними, возвращается закэшированный результат без повторных ресурсоемких расчетов.

### Что это даёт проекту (в порядке важности):
1. **Высокая производительность UI:** предотвращаются лишние перерисовки компонентов при неизменных вычисляемых данных.
2. **Инкапсуляция структуры хранилища:** компоненты не знают, как именно данные лежат в слайсе; если структура стейта изменится, достаточно поправить только селектор.
3. **Параметризация:** возможность подсчитать количество конкретного ингредиента в бургере на лету.

### Ссылки на код в проекте:
* Мемоизированный селектор общей цены `selectTotalPrice`: [`src/services/burgerConstructorSlice.ts:79-83`](../src/services/burgerConstructorSlice.ts#L79)
* Параметризованный селектор счетчика ингредиента `selectIngredientCount`: [`src/services/burgerConstructorSlice.ts:89-103`](../src/services/burgerConstructorSlice.ts#L89)
* Встроенные селекторы слайса пользователя: [`src/services/user/userSlice.ts:35-40`](../src/services/user/userSlice.ts#L35)

### Пример из проекта (`src/services/burgerConstructorSlice.ts`):
```typescript
import { createSelector } from 'reselect';

// 1. Мемоизированный расчет общей стоимости: пересчитывается только при изменении цен
export const selectTotalPrice = createSelector(
  (state) => state.burgerConstructorSlice.fillingsTotalPrice,
  (state) => state.burgerConstructorSlice.bunsPrice,
  (fillingsTotalPrice, bunsPrice) => fillingsTotalPrice + bunsPrice
);

// 2. Селектор с параметром: сколько раз выбранный ингредиент встречается в заказе
export const selectIngredientCount = createSelector(
  [
    (state): IIngredient[] => state.burgerConstructorSlice.bunFillings,
    (state): IIngredient => state.burgerConstructorSlice.bun,
    (state, ingredient: IIngredient): IIngredient => ingredient,
  ],
  (bunFillings, bun, ingredient) => {
    switch (ingredient.type) {
      case 'bun':
        return bun?._id === ingredient._id ? 2 : 0;
      default:
        return bunFillings.filter((item) => item._id === ingredient._id).length;
    }
  }
);
```


---

## 7. Серверный стейт: RTK Query, createApi и BaseQuery

### Что это такое?
**RTK Query** — инструмент для управления серверным состоянием (Server State Caching). Он избавляет от необходимости вручную писать флаги `isLoading`, `isError`, сохранять сетевые ответы в стейт и следить за дублированием запросов.

В проекте API логически разделено на две части:
1. **`nonAuthApi`**: публичные операции (логин, регистрация, восстановление пароля, просмотр заказа).
2. **`authApi`**: операции, требующие JWT-авторизации, с автоматическим фоновым обновлением токенов (`fetchWithRefresh`).

![RTK Query Refresh Sequence](./diagrams/rtk-query-refresh.png)

### Что это даёт проекту (в порядке важности):
1. **Автоматическое кэширование и дедупликация:** если два компонента одновременно запрашивают список ингредиентов через `useGetIngredientsQuery()`, RTK Query выполнит ровно один сетевой запрос.
2. **Декларативность:** автогенерация хуков (`useGetUserQuery`, `useLoginMutation`) с готовыми полями `{ data, isLoading, isError, error }`.
3. **Бесшовное обновление токенов (Token Rotation):** пользователь не замечает истечения короткоживущего `accessToken`, так как перехватчик `fetchWithRefresh` прозрачно обновляет его через `refreshToken` и повторяет запрос.

### Ссылки на код в проекте:
* Функция перехвата 401 ошибки и обновления токена `fetchWithRefresh`: [`src/services/api.ts:20-47`](../src/services/api.ts#L20)
* Реализация `baseQueryWithTokenRefresh`: [`src/services/api.ts:104-144`](../src/services/api.ts#L104)
* Сервис публичного API `nonAuthApi`: [`src/services/api.ts:149-238`](../src/services/api.ts#L149)
* Сервис защищенного API `authApi`: [`src/services/api.ts:243-302`](../src/services/api.ts#L243)
* Автогенерируемые хуки: [`src/services/api.ts:304-319`](../src/services/api.ts#L304)

### Пример из проекта (`src/services/api.ts`):
```typescript
export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: baseQueryWithTokenRefresh,
  endpoints: (builder) => ({
    // Запрос ингредиентов (Query)
    getIngredients: builder.query<{ data: IIngredient[] }, void>({
      query: () => ({ url: 'ingredients' }),
    }),

    // Создание заказа (Mutation)
    createOrder: builder.mutation<string, string[]>({
      query: (orderIngredientsIds) => ({
        url: 'orders',
        method: 'POST',
        body: JSON.stringify({ ingredients: orderIngredientsIds }),
      }),
      transformResponse(response: IResponseWithTokens) {
        const result = response as unknown as { order: { number: number } };
        return result.order.number.toString();
      },
    }),
  }),
});

// RTK Query автоматически генерирует типизированные хуки на основе имен эндпоинтов!
export const { useGetIngredientsQuery, useCreateOrderMutation } = authApi;
```

---

## 8. Связывание RTK Query и Redux Slices: extraReducers и addMatcher

### Что это такое?
Обычные редьюсеры слайса (`reducers`) реагируют только на действия, созданные этим же слайсом. Однако пользовательские сценарии часто требуют, чтобы клиентский стейт реагировал на результат сетевого запроса API.

Свойство **`extraReducers`** с функцией **`addMatcher`** позволяет слайсу перехватывать действия других слайсов или RTK Query эндпоинтов (например, `authApi.endpoints.getUser.matchFulfilled`).

### Что это даёт проекту (в порядке важности):
1. **Слабая связанность модулей (Decoupling):** API-клиент отвечает только за сеть, а слайс пользователя — за хранение данных учетной записи.
2. **Мгновенная реактивность:** сразу после успешного логина или регистрации стейт пользователя в `userSlice` обновляется автоматически.
3. **Единая точка управления состоянием сессии:** очистка профиля пользователя при логауте выполняется прямо в редьюсере при получении подтверждения от сервера.

### Ссылки на код в проекте:
* Настройка `extraReducers` в слайсе пользователя: [`src/services/user/userSlice.ts:41-66`](../src/services/user/userSlice.ts#L41)

### Пример из проекта (`src/services/user/userSlice.ts`):
```typescript
export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<IUser>) => {
      state.user = action.payload;
      state.isAuthChecked = true;
    },
    setIsAuthChecked: (state, action: PayloadAction<boolean>) => {
      state.isAuthChecked = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // При успешном логине сохраняем пользователя в стейт
      .addMatcher(
        nonAuthApi.endpoints.login.matchFulfilled,
        (state, action: PayloadAction<IUser>) => {
          state.user = action.payload;
          state.isAuthChecked = true;
        }
      )
      // При успешном запросе данных профиля
      .addMatcher(
        authApi.endpoints.getUser.matchFulfilled,
        (state, action: PayloadAction<IUser>) => {
          state.user = action.payload;
        }
      )
      // При выходе из аккаунта очищаем стейт пользователя
      .addMatcher(authApi.endpoints.logout.matchFulfilled, (state) => {
        state.user = undefined;
      });
  },
});
```


---

## 9. Сложные асинхронные цепочки: createAsyncThunk

### Что это такое?
**`createAsyncThunk`** — утилита RTK для выполнения асинхронных операций, которые требуют вызова нескольких действий подряд или доступа к `dispatch` и `getState` внутри одной функции.

В нашем проекте thunk используется для инициализации авторизации пользователя при старте приложения: **`checkUserAuth`**.

![User Auth Thunk Flow](./diagrams/user-auth-thunk.png)

### Что это даёт проекту (в порядке важности):
1. **Оркестрация сложных сценариев:** объединение чтения токенов, диспатча сетевого запроса и обязательного переключения флага `isAuthChecked`.
2. **Защита маршрутизации (`ProtectedRoute`):** приложение не перенаправляет пользователя на страницу логина до тех пор, пока `isAuthChecked` не станет равен `true`.

### Ссылки на код в проекте:
* Реализация thunk-экшена `checkUserAuth`: [`src/services/user/actions.ts:8-28`](../src/services/user/actions.ts#L8)
* Вызов при инициализации приложения: [`src/components/app/app.tsx:32-36`](../src/components/app/app.tsx#L32)
* Проверка флага в защищенных маршрутах: [`src/components/protected-route/protected-route.tsx:18-20`](../src/components/protected-route/protected-route.tsx#L18)

### Пример из проекта (`src/services/user/actions.ts`):
```typescript
export const checkUserAuth = createAsyncThunk(
  'user/checkUserAuth',
  async (_, { dispatch }) => {
    try {
      // 1. Проверяем наличие токена в localStorage
      if (tokenExists()) {
        // 2. Инициируем запрос профиля через authApi
        await dispatch(
          authApi.endpoints.getUser.initiate(undefined, { forceRefetch: true })
        );
      }
    } finally {
      // 3. В любом случае гарантированно снимаем флаг проверки авторизации
      dispatch(setIsAuthChecked(true));
    }
  }
);
```

---

## 10. Сводная шпаргалка разработчика

| Задача / Вопрос | Рекомендуемый инструмент в проекте | Пример в кодовой базе |
| :--- | :--- | :--- |
| Нужно сохранить чисто клиентские данные UI (состав собираемого бургера) | **Redux Slice (`createSlice`)** | [`src/services/burgerConstructorSlice.ts`](../src/services/burgerConstructorSlice.ts) |
| Нужно получить данные с сервера (GET) с кэшированием | **RTK Query Endpoint (`builder.query`)** | [`authApi.endpoints.getIngredients`](../src/services/api.ts#L281) |
| Нужно отправить данные на сервер (POST/PATCH/DELETE) | **RTK Query Mutation (`builder.mutation`)** | [`authApi.endpoints.createOrder`](../src/services/api.ts#L288) |
| Нужно подписаться на данные из хранилища в компоненте | **`useAppSelector(selector)`** | [`src/components/burger-constructor/burger-constructor.tsx:34`](../src/components/burger-constructor/burger-constructor.tsx#L34) |
| Нужно отправить действие на изменение стейта из компонента | **`const dispatch = useAppDispatch()`** | [`src/components/app/app.tsx:32`](../src/components/app/app.tsx#L32) |
| Нужно выполнить тяжелый расчет на основе данных стейта | **Мемоизированный селектор (`createSelector`)** | [`selectTotalPrice`](../src/services/burgerConstructorSlice.ts#L79) |
| Слайс должен обновиться в ответ на ответ от сервера | **`extraReducers` + `addMatcher`** | [`userSlice.extraReducers`](../src/services/user/userSlice.ts#L41) |
| Нужно выполнить сложную многошаговую цепочку действий | **`createAsyncThunk`** | [`checkUserAuth`](../src/services/user/actions.ts#L8) |

### 3 главных правила работы с состоянием в Stellar Burgers:
1. **Никогда не мутируйте стейт вне редьюсеров RTK:** внутри `createSlice` Immer защищает вас от мутаций, но в селекторах и компонентах данные должны оставаться строго неизменяемыми.
2. **Всегда используйте `useAppDispatch` и `useAppSelector`:** забудьте про нетипизированные хуки из `react-redux`.
3. **Не дублируйте серверные данные в клиентские слайсы:** если данные приходят по API, пусть ими управляет RTK Query — используйте готовые сгенерированные хуки запросов!

