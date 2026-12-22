# CV Service Profile

[Скачать редактор](https://cv-service.ru/profile/download/) · [Инструкция](https://cv-service.ru/profile/help/) · [История версий](https://cv-service.ru/profile/releases/) · [English](#english)

## Цифровой профиль

Когда пора обновлять резюме, трудно вспомнить подробности проекта двухлетней давности. Запишите задачу, свою роль, решение и результат сразу после работы. Позже найдите подходящие примеры по навыку или ключевому слову.

Версия 1.1.1 работает на компьютере без регистрации и интернета. [Готовый редактор](https://cv-service.ru/profile/) распространяется через сайт CV-сервиса. Здесь хранятся исходники.

1. Откройте скачанный HTML в настольном Chrome или Edge.
2. Создайте файл данных и добавьте первый проект. Для существующего профиля откройте его JSON.
3. Перед обновлением сохраните резервную копию JSON. Если браузер не разрешает запись в файл, можно хранить данные в браузере или скачивать копии вручную.

Карточки хранятся локально. Счетчиков в редакторе нет. Проверка обновлений выключена по умолчанию. При ручной проверке или после включения автопроверки редактор запрашивает только номер выпуска с cv-service.ru. Сервер видит IP-адрес и сведения о браузере. Данные профиля в запрос не входят. JSON и заполненная копия HTML содержат все записи, включая внутренние заметки, без шифрования. Не прикладывайте их к обращениям, issues и pull requests.

## Резюме в PDF

Заполните "Мой профиль", выберите "Резюме в PDF" и отметьте нужные проекты. В печать идут имя, должность, контакты, описание, образование и выбранные проекты. Поля задачи и источника, внутренние карточки и записи с пометкой "Уточнить" исключены. Проверьте текст перед печатью и выключите колонтитулы в браузере.

Формат JSON остается версии 1. Перед переходом с 1.0 скачайте резервную копию JSON из старого редактора и откройте ее в 1.1.1. История сборок хранится на сайте.

## Сборка для разработчиков

Нужен Python 3.9 или новее. Используется стандартная библиотека. Скрипт соединяет шаблон, стили, встроенные шрифты и JavaScript в один HTML. Данные профиля в сборку не передаются.

```sh
python3 build.py --check
python3 build.py
```

Первая команда проверяет пустой профиль и SHA-256 опубликованной версии. Вторая создает локальный файл в каталоге dist. Для проверки добавьте вымышленный проект, сохраните JSON и откройте его в чистой копии редактора. Проверьте результат и поиск по навыку. Не используйте личные данные в тестах.

## English

CV Service Profile is a local editor for professional experience. Record your role, decisions and project outcomes, then find relevant examples for a resume or interview. The interface is in Russian.

[Download the editor](https://cv-service.ru/profile/download/) from the official website. Open it in desktop Chrome or Edge. Create a JSON data file, add a project and keep a backup. Browser storage and manual downloads are available if direct file access is unavailable.

Version 1.1.1 updates the footer. Version 1.1 adds personal details, selected projects and PDF export via browser printing. Open a backup of your 1.0 JSON file to migrate. Internal and unverified cards are excluded from PDF. There is no telemetry. Optional update checks request a public version manifest without profile data. Automatic checks are off by default. External links open the website. Exported JSON and personal HTML copies contain all entries, including private notes, in plain text. Never attach them to public issues.

Run the commands above with Python 3.9+ to verify the empty release against its published SHA-256 and build locally from the template, CSS, fonts and JavaScript. No dependencies or network access are required. Test with fictional records only.

## Rights

© 2026 Dmitry Golubov. All rights reserved for the application code. The bundled fonts are distributed under the SIL Open Font License 1.1. See [Source Sans 3](src/fonts/source-sans-3-LICENSE.txt) and [Cormorant Garamond](src/fonts/cormorant-garamond-LICENSE.txt).
