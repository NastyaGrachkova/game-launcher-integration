## Структура проекта

- host-site/ – демонстрационный сайт-клиент с кнопкой запуска
- integration-module/ – модуль-интегратор (Web Component `<game-launcher>`)
- external-app/ – пример внешнего приложения (игра), загружаемого в iframe

## Запуск

1. Установите Live Server в VS Code.
2. Откройте папку проекта в VS Code.
3. Запустите внешнее приложение:
   - Откройте "external-app/index.html", нажав правой кнопкой на Open with Live Server.
4. Запустите основной сайт:
   - Откройте "host-site/index.html" , нажав правой кнопкой на Open with Live Server.
6. Откройте в браузере основной сайт и нажмите «Запустить игру».


## Протокол взаимодействия

Модуль и внешнее приложение общаются через postMessage. Внешнее приложение отправляет родительскому окну сообщения:

| Тип сообщения | Описание |
|---------------|----------|
| `{ type: 'ready' }` | Сигнал о полной загрузке. Модуль скрывает спиннер и показывает iframe. |
| `{ type: 'close' }` | Сигнал о завершении работы. Модуль закрывается, удаляет себя из DOM, восстанавливает скролл. |


## Пример подключения

```html
<script src="path/to/game-launcher.js"></script>

<game-launcher src="https://partner-game.example.com"></game-launcher>
```
Или динамически через JavaScript:

```
const launcher = document.createElement('game-launcher');
launcher.setAttribute('src', 'https://partner-game.example.com');
document.body.appendChild(launcher);
```
