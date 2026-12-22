# Сглобяване на BG 0.6.0 RC2

Предназначено за тестовия AI2303CP с проект ly2803 и платка H1-V1.1. Кодът е публичен. Бинарните файлове от производителя и образите остават локални или в частните издания. Използвайте само собствени, разрешени за употреба входни файлове. Личен дъмп не е вход за този скрипт.

## Входове

Поставете следните два файла в папка `inputs/` в основата на проекта. Скриптът прекратява работа при друга SHA-256.

| Файл | SHA-256 |
|---|---|
| AI2303CP-26042017.2803.2.img | 4270f5781b2704921b168585af9e3f10f330782c711bf4cbed539cdc4445e5c6 |
| raa.crt | 505b860e874f3ec39d0f32f0e1e227be9fe21e029e29673f1deb96a8ed9ac494 |

## Среда и команди

Тествано с Ubuntu 22.04 под WSL, Python 3.10+, Node.js 20+, unsquashfs от squashfs-tools и gensquashfs от squashfs-tools-ng 1.1.3. При самостоятелна инсталация на gensquashfs задайте SQUASHFS_PREFIX до директорията, съдържаща bin и lib. Стойността по подразбиране е /usr. Използвайте Linux редове LF.

```sh
python3 portal/render.py
node portal/test-ui.cjs
node portal/test-channel.cjs
python3 portal/test-diag.py
python3 portal/build.py
node portal/test-offline.cjs
(cd release-0.6.0 && sha256sum -c SHA256SUMS.txt)
```

Командите за компилация не се свързват към платката. Презаписват само локално генерираните резултати в portal/index.html и release-0.6.0. Включени са трите готови фона. За повторно генериране на фоновете със Segoe UI и JDK 17 използвайте от папка portal `javac -encoding UTF-8 Standby.java` и `java Standby "smartBox-…"`. Различни шрифтове или версии на библиотеките могат да променят хеша. За точно възпроизвеждане използвайте предоставените PNG.

## Контролен резултат

`AI2303CP-26042017.2803.2-BG-0.6.0-RC2.img` е 6 397 997 байта с SHA-256 `52827d1df151d6ce7be9ccecd8835c8f63f0b35e63319793faa4f500eb1d28bf`. Образът съдържа оригиналните kernel и sw-description и променен customer. Проверете build.json, .img.sha256 и SHA256SUMS.txt. При несъответствие не инсталирайте като RC2.

За портала са нужни IMG и неговият файл .img.sha256. Архивът на изходния код, customer.squashfs и пълният дъмп не са OTA файлове. Не публикувайте папките inputs и release-0.6.0.

Вградената библиотека js-sha256 0.11.1 е под MIT лиценз в [portal/package/LICENSE.txt](../portal/package/LICENSE.txt). Използва се локално при избор на файловете през HTTP.

