# CV Service Profile 2.0

Один цифровой профиль хранит весь опыт. Для каждой вакансии можно выбрать свои достижения, должность и рассказ о себе. Места работы и периоды сохраняются в общей хронологии.

[Открыть редактор](https://cv-service.ru/profile/editor/) · [Скачать версию для компьютера](https://cv-service.ru/profile/download/) · [Руководство](https://cv-service.ru/profile/help/)

## Исходники и данные

Здесь хранятся исходники веб-редактора и автономной версии **2.0, сборка 8**. В обеих версиях используются общие модули из `src/`. Скачиваемый HTML распространяется через сайт. Заказы, оплата и серверные операции в этот проект не входят.

- Редактор открывает профили версий 1 и 2. При переходе с 1.x сохраните отдельную резервную копию. Версия 2 записывает файл в формате 2.
- [Спецификация 2.0](https://github.com/dewil/cv-profile-format/blob/main/SPECIFICATION.md), [JSON Schema](https://github.com/dewil/cv-profile-format/blob/main/schema/cv-profile-v2.schema.json), [примеры и валидатор](https://github.com/dewil/cv-profile-format) поддерживаются отдельно. [Документация версии 1](docs/profile-json.md) оставлена для прежних файлов.
- В полном профиле остаются личные заметки и закрытые записи. Не публикуйте свой профиль или резюме в GitHub, включая сообщения об ошибках. Для проверки используйте только вымышленные примеры.

## Сборка

Нужен Python 3.10 или новее. Из корня репозитория выполните:

```sh
python3 build.py
python3 build.py --check
python3 verify_release.py
```

Первая команда создаёт в `dist/` пустой веб-редактор, автономный HTML, сведения о версии и контрольные суммы. Вторая пересобирает их в памяти и сравнивает с файлами на диске. Третья сверяет результат с зафиксированными суммами релиза и проверяет пустой профиль. Установка зависимостей и доступ к сети для этих команд не нужны.

Для веб-версии по умолчанию используется нейтральная подпись CV Service. На сайте оператор передаёт строку с реквизитами через переменную окружения `CV_SITE_FOOTER`. Для точного сравнения с сайтом используйте одну и ту же строку на всех трёх шагах. Автономный файл от этой переменной не зависит.

## Выпуск

1. Обновите `version.json` и протестируйте импорт вымышленного профиля, переключение вариантов и экспорт PDF в обеих сборках.
2. Зафиксируйте проверенные контрольные суммы в `release.sha256`. Сверьте результат из чистого клона. Не добавляйте `dist/` в коммит.
3. Сохраните исходники в Git и отметьте выпуск тегом. После каждой публикации сверьте хеши выдаваемых файлов с тегом. Ссылку на скачивание оставляйте на сайте.

## English

CV Service Profile 2.0 (build 8) builds a web editor and a standalone HTML editor from shared sources. Both read v1 and v2 profiles and write v2. Run the three Python commands above in a clean checkout. The web build uses a generic footer unless the operator supplies `CV_SITE_FOOTER`. No personal data is needed to build or test the editor.

## Rights

© 2026 Dmitry Golubov. All rights reserved for the application code. See [LICENSE.md](LICENSE.md) for third-party notices and the separate open format.
