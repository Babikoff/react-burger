# Руководство по валидации форм (Form Validation Guide)

> **Для кого это руководство:** Данный материал предназначен для разработчиков, которые уже знакомы с базовыми концепциями React (`useState`, `onChange`, управляемые компоненты), но хотят детально разобраться, как в данном проекте организована надежная клиентская валидация форм с помощью регулярных выражений, кастомного хука `useFormWithValidation` и модуля `getValidators`.

---

## Оглавление
1. [Введение: Зачем нужна клиентская валидация?](#1-введение-зачем-нужна-клиентская-валидация)
2. [Архитектура и связи модулей валидации](#2-архитектура-и-связи-модулей-валидации)
3. [Модуль правил: getValidators и регулярные выражения](#3-модуль-правил-getvalidators-и-регулярные-выражения)
4. [Кастомный хук: useFormWithValidation](#4-кастомный-хук-useformwithvalidation)
5. [Цикл обработки ввода (Data Flow)](#5-цикл-обработки-ввода-data-flow)
6. [Практические примеры в кодовой базе](#6-практические-примеры-в-кодовой-базе)
7. [Шпаргалка и руководство по расширению](#7-шпаргалка-и-руководство-по-расширению)

---

## 1. Введение: Зачем нужна клиентская валидация?

Когда пользователь вводит данные в форму (вход, регистрация, восстановление пароля или редактирование профиля), отправлять некорректные или пустые значения на сервер неэффективно.

Клиентская валидация решает три ключевые задачи:
1. **Мгновенная обратная связь (UX):** пользователь сразу видит подсказку, если допустил опечатку в email или ввел слишком короткий пароль, не дожидаясь ответа от бэкенда.
2. **Разгрузка сервера:** отсекаются заведомо некорректные HTTP-запросы.
3. **Защита целостности данных:** интерфейс гарантирует, что кнопка отправки формы активна только тогда, когда все обязательные поля заполнены правильно.

В нашем проекте валидация построена на базе паттерна **Controlled Components (управляемые компоненты)** с выносом бизнес-логики в переиспользуемый хук.

---

## 2. Архитектура и связи модулей валидации

Вся логика валидации форм в проекте разделена на четыре слоя с четким распределением ответственности:

![Validation Architecture](./diagrams/validation-architecture.png)

1. **Слой правил проверки ([`src/utils/validators.ts`](../src/utils/validators.ts)):**
   * Содержит строгие регулярные выражения (`NAME_REGEX`, `EMAIL_REGEX`, `PWD_REGEX`).
   * Предоставляет фабричную функцию `getValidators`, возвращающую объект с функциями валидации и текстами сообщений об ошибках.
2. **Слой логики состояния формы ([`src/hooks/use-form-with-validation.ts`](../src/hooks/use-form-with-validation.ts)):**
   * Кастомный хук `useFormWithValidation`, инкапсулирующий локальные стейты: значения полей (`values`), валидность полей (`errors`) и флаг валидности всей формы (`isValid`).
3. **Слой страниц и сценариев ([`src/pages/auth-pages/`](../src/pages/auth-pages/)):**
   * Страницы (`LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `Profile`) подключают хук и связывают его с UI.
4. **Слой UI-компонентов:**
   * Компоненты ввода (`EmailInput`, `PasswordInput`, `Input`) и кнопка отправки (`Button`), отображающие ошибки и реагирующие на `isValid`.


---

## 3. Модуль правил: getValidators и регулярные выражения

### Что это такое?
Модуль `validators.ts` — это чистый JavaScript/TypeScript модуль без каких-либо зависимостей от React или DOM. Он содержит регулярные выражения и функцию `getValidators`, возвращающую объект с правилами.

### Регулярные выражения проекта:
* **Имя (`NAME_REGEX`):** `/^[A-Za-zА-Яа-яЁё0-9\s-]{2,}$/` — буквы (латиница и кириллица), цифры, пробелы и дефисы, длина не менее 2 символов.
* **Email (`EMAIL_REGEX`):** `/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/` — стандартный формат email-адреса.
* **Пароль (`PWD_REGEX`):** `/^[a-zA-Z0-9!@#$%^&*()_+{}[\]:;<>,.?~\\/-]{6,}$/` — надежный пароль от 6 символов, содержащий буквы, цифры и спецсимволы.
* **Пароль с поддержкой пустого значения (`PWD_REGEX_WITH_EMPTY_VALUES`):** `/^(?:$|[a-zA-Z0-9!@#$%^&*()_+{}[\]:;<>,.?~\\/-]{6,})$/` — допускает как пустую строку, так и пароль от 6 символов.

### Параметр `allowEmptyPassword`:
Зачем нужна параметризация через `allowEmptyPassword`?
* В формах **регистрации, входа и сброса пароля** пароль обязателен (`allowEmptyPassword: false`).
* В форме **редактирования профиля** (`ProfilePage`) пользователь может захотеть изменить только имя или email, оставив пароль прежним. В этом случае пустое поле пароля считается валидным (`allowEmptyPassword: true`).

### Что это даёт проекту (в порядке убывания важности):
1. **Переиспользуемость (DRY - Don't Repeat Yourself):** единый источник правил и текстов ошибок для всех экранов приложения.
2. **Легкость тестирования (Testability):** чистые функции легко тестировать изолированно без необходимости рендерить React-компоненты.
3. **Разделение ответственности (Separation of Concerns):** логика проверки данных отделена от логики отображения компонентов.
4. **Гибкость настройки:** параметр `allowEmptyPassword` позволяет адаптировать валидацию под разные бизнес-сценарии.

### Ссылки на код в проекте:
* Регулярные выражения: [`src/utils/validators.ts:1-5`](../src/utils/validators.ts#L1)
* Интерфейсы `IValidator` и `IValidators`: [`src/utils/validators.ts:7-16`](../src/utils/validators.ts#L7)
* Функция `getValidators`: [`src/utils/validators.ts:18-32`](../src/utils/validators.ts#L18)

### Реализация (`src/utils/validators.ts`):
```typescript
export interface IValidator {
  validator: (value: string) => boolean;
  message: string;
}

export interface IValidators {
  name: IValidator;
  email: IValidator;
  password: IValidator;
}

export const getValidators = (allowEmptyPassword: boolean): IValidators => ({
  name: {
    validator: (value: string) => !!value && NAME_REGEX.test(value.trim()),
    message: 'Укажите корректное имя.',
  },
  email: {
    validator: (value: string) => EMAIL_REGEX.test(value.trim()),
    message: 'Укажите корректный email.',
  },
  password: {
    validator: (value: string) =>
      (allowEmptyPassword ? PWD_REGEX_WITH_EMPTY_VALUES : PWD_REGEX).test(value.trim()),
    message: 'Укажите пароль посложнее.',
  },
});
```


---

## 4. Кастомный хук: useFormWithValidation

### Что это такое?
`useFormWithValidation` — это кастомный React-хук, который полностью берет на себя рутинную работу по управлению состоянием полей формы, проверке их валидности на каждый ввод пользователя и вычислению общего состояния кнопки отправки.

### Возвращаемый интерфейс `IUseFormWithValidation`:
* `values`: текущие значения всех полей формы (`{ name?: string, email?: string, password?: string }`).
* `setValues`: функция прямого обновления значений (например, при программном сбросе).
* `handleChange`: универсальный обработчик событий ввода `onChange` для текстовых полей `<input>`.
* `errors`: статус валидности каждого поля.
* `isValid`: итоговый логический флаг валидности всей формы (`true` — форма готова к отправке, `false` — есть невалидные поля).

### Что это даёт проекту (в порядке убывания важности):
1. **Инкапсуляция и сокращение шаблонного кода (Boilerplate):** разработчику не нужно в каждом компоненте заводить по три `useState` на каждое поле (значение, ошибка, статус).
2. **Мгновенная реактивность:** статус кнопки Submit пересчитывается автоматически прямо во время набора текста пользователем.
3. **Единый стандарт для всех форм:** авторизация, регистрация, смена пароля работают по одному строгому контракту.

### Ссылки на код в проекте:
* Интерфейс возвращаемого значения: [`src/hooks/use-form-with-validation.ts:19-25`](../src/hooks/use-form-with-validation.ts#L19)
* Реализация хука: [`src/hooks/use-form-with-validation.ts:27-60`](../src/hooks/use-form-with-validation.ts#L27)
* Инициализация ошибок `initErrors`: [`src/hooks/use-form-with-validation.ts:62-67`](../src/hooks/use-form-with-validation.ts#L62)

### Реализация (`src/hooks/use-form-with-validation.ts`):
```typescript
export function useFormWithValidation(
  initialValues: IValues = {},
  allowEmptyPassword: boolean
): IUseFormWithValidation {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState(initErrors(initialValues));
  const [isValid, setIsValid] = useState(false);
  const myValidators = getValidators(allowEmptyPassword);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const input = event.target;
    const value = input.value;
    const name = input.name as keyof IValidators;

    // 1. Обновляем значение введенного поля
    const newValues = {
      ...values,
      [name]: value,
    };
    setValues(newValues);

    // 2. Запускаем валидатор для конкретного поля
    const newErrors = {
      ...errors,
      [name]: myValidators[name]?.validator(value) ?? true,
    };
    setErrors(newErrors);

    // 3. Вычисляем валидность всей формы
    const formIsNotValid = Object.values(newErrors).some((x) => !x);
    setIsValid(!formIsNotValid);
  }

  return { values, setValues, handleChange, errors, isValid };
}
```


---

## 5. Цикл обработки ввода (Data Flow)

Ниже представлена пошаговая диаграмма последовательности, демонстрирующая, что происходит от момента нажатия клавиши пользователем до разблокировки кнопки отправки:

![Validation Flow](./diagrams/validation-flow.png)

### Пошаговые этапы:
1. **Ввод символа:** Пользователь набирает символ в инпуте `<EmailInput />`.
2. **Триггер события:** Инпут генерирует стандартное событие React `onChange`, вызывая функцию `handleChange`.
3. **Разбор события:** Хук извлекает имя целевого поля (`name="email"`) и актуальное строковое значение (`value`).
4. **Валидация:** Хук обращается к соответствующему валидатору: `myValidators.email.validator(value)`.
5. **Агрегация:** Хук пересчитывает состояние валидности всей формы методом `Object.values(newErrors).some(x => !x)`.
6. **Рендер:** Компонент получает новые значения:
   * Если валидация не пройдена: поле подсвечивается ошибкой с сообщением из `validators.email.message`, а кнопка Submit остается `disabled`.
   * Если все поля формы валидны: ошибка скрывается, а кнопка Submit становится активной.


---

## 6. Практические примеры в кодовой базе

### Сценарий 1: Форма входа (`LoginPage`)
На странице входа используются два обязательных поля (`email` и `password`), поэтому `allowEmptyPassword` равен `false`.

* Ссылка на файл: [`src/pages/auth-pages/login/login.tsx:22-82`](../src/pages/auth-pages/login/login.tsx#L22)

```tsx
export const LoginPage = (): JSX.Element => {
  const [login, { isLoading, error }] = useLoginMutation();
  const validators = getValidators(false);

  // Подключаем хук валидации
  const { values, handleChange, errors, isValid } = useFormWithValidation(
    { email: '', password: '' },
    false
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    await login({
      email: values.email ?? '',
      password: values.password ?? '',
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <EmailInput
        name="email"
        value={values.email || ''}
        errorText={validators.email.message}
        onChange={handleChange}
        aria-invalid={!!errors.email}
      />
      <PasswordInput
        name="password"
        value={values.password || ''}
        errorText={validators.password.message}
        onChange={handleChange}
        aria-invalid={!!errors.password}
      />
      {/* Кнопка отправки заблокирована до тех пор, пока вся форма не станет валидной */}
      <Button htmlType="submit" disabled={isLoading || !isValid}>
        {isLoading ? 'Вход...' : 'Войти'}
      </Button>
    </form>
  );
};
```

---

### Сценарий 2: Редактирование профиля (`ProfilePage`)
В профиле форма предзаполняется данными авторизованного пользователя из Redux Store (`selectUser`). Здесь пользователь может изменить только имя или только email, не меняя пароль. Поэтому используется `getValidators(true)`.

* Ссылка на файл: [`src/pages/profile/profile/profile.tsx:26-39`](../src/pages/profile/profile/profile.tsx#L26)

```tsx
export const Profile = (): JSX.Element => {
  const user = useAppSelector(selectUser);
  const validators = getValidators(true); // Разрешаем пустой пароль

  const [values, setValues] = useState<IValues>({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
  });

  // В профиле валидность рассчитывается с помощью useMemo на основе правил
  const isValid = useMemo(
    () =>
      validators.name.validator(values.name) &&
      validators.email.validator(values.email) &&
      validators.password.validator(values.password),
    [values, validators]
  );
  ...
};
```


---

## 7. Шпаргалка и руководство по расширению

### Памятка разработчика (Cheat Sheet):
| Компонент / Элемент | Назначение в системе валидации | Где объявлен |
| :--- | :--- | :--- |
| `getValidators(allowEmpty)` | Фабрика правил валидации с текстами ошибок | [`src/utils/validators.ts:18`](../src/utils/validators.ts#L18) |
| `useFormWithValidation` | Кастомный хук синхронизации инпутов и проверки формы | [`src/hooks/use-form-with-validation.ts:27`](../src/hooks/use-form-with-validation.ts#L27) |
| `handleChange` | Обработчик `onChange` для полей ввода формы | [`src/hooks/use-form-with-validation.ts:36`](../src/hooks/use-form-with-validation.ts#L36) |
| `errors` | Словарь статусов валидности каждого поля (`{ email: true/false }`) | [`src/hooks/use-form-with-validation.ts:32`](../src/hooks/use-form-with-validation.ts#L32) |
| `isValid` | Флаг готовности всей формы к отправке | [`src/hooks/use-form-with-validation.ts:33`](../src/hooks/use-form-with-validation.ts#L33) |

### Как добавить новое валидируемое поле в проект (за 3 шага):
Если вам требуется добавить новое поле формы (например, `phone` или промокод):
1. **Шаг 1:** В [`src/utils/validators.ts`](../src/utils/validators.ts) опишите регулярное выражение `PHONE_REGEX` и добавьте свойство `phone` в интерфейс `IValidators` и объект `getValidators`:
   ```typescript
   phone: {
     validator: (value: string) => PHONE_REGEX.test(value.trim()),
     message: 'Укажите корректный номер телефона.',
   }
   ```
2. **Шаг 2:** В [`src/hooks/use-form-with-validation.ts`](../src/hooks/use-form-with-validation.ts) добавьте `phone?: string` в интерфейс `IValues` и `phone?: boolean` в интерфейс `IErrors`.
3. **Шаг 3:** В целевом React-компоненте передайте начальное значение `{ phone: '' }` в `useFormWithValidation`, а инпуту укажите атрибуты:
   ```tsx
   <Input
     name="phone"
     value={values.phone || ''}
     errorText={validators.phone.message}
     onChange={handleChange}
   />
   ```

### 3 частые ошибки новичков:
1. **Забытый атрибут `name` у `<input>`:** Хук `useFormWithValidation` определяет, какое именно поле валидировать, через `event.target.name`. Если не указать `name="email"`, валидация не сработает!
2. **Несовпадение имени поля:** Имя в `name="..."` инпута должно строго совпадать с ключами в объекте `getValidators` (`name`, `email`, `password`).
3. **Попытка передать `allowEmptyPassword: true` в форму регистрации:** Всегда проверяйте, какой аргумент вы передаете в `useFormWithValidation` — пустой пароль допустим только при редактировании уже существующего профиля.

