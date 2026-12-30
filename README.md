# shkola-molitvy-astro

Сайт «Школа Молитвы» на Astro + Tailwind.

## Духовный тест (v1.0.1)

### Структура
- `src/data/spiritual-maturity.json` — все данные: вопросы, профили, планы на 30 дней, учение.
- `src/lib/spiritual-maturity.ts` — чистая логика: подсчёт баллов, этапы, профили, подбор планов.
- `src/components/SpiritualMaturityTest.astro` — интерфейс теста.
- `src/styles/smt-print.css` — стили для экспорта в PDF (`window.print()`).

### Как обновлять
1. Тексты и правила меняются только в `spiritual-maturity.json` — код трогать не нужно.
2. При изменении вопросов или профилей поднимайте `meta.version` (например, `1.0.1` → `1.1.0`).
3. Старые результаты в `localStorage` не сравниваются с новыми, если версия отличается.

### Как добавить профиль
1. Добавьте объект в `profiles` с уникальным строковым `id`.
2. Добавьте этот `id` в `profilePriorityOrder` в нужное место.
3. Опишите `rule` — доступны переменные: `total`, `s1`…`s5`, `allSpheres`, `anySphere`.
4. Заполните `title` (`mature` / `newcomer`), `essence`, `scriptures`, `work`.

### PDF
Кнопка «Скачать PDF» вызывает `window.print()`. Печатные стили — в `smt-print.css`.

### Примечание по CSP
`src/lib/spiritual-maturity.ts` разбирает `rule` через `new Function`.
Если на сайте включён строгий Content-Security-Policy, замените `evalRule` на явный `switch` по `id` профиля.
