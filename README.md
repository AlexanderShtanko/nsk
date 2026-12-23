# Заельцовский район — зимняя прогулка

Трёхмерная игра-прогулка по зимнему Новосибирску: Заельцовский район и окрестности в радиусе около 5 км от ул. Дуси Ковальчук, 89.
Дома, дороги, остановки и вывески построены по картографическим данным. Рельеф настоящий, по спутниковой модели высот. Можно ходить пешком, кататься на лыжах, водить машину, ездить на автобусах, троллейбусах, трамваях и метро.

**Играть:** https://alexandershtanko.github.io/nsk/

## Запуск на своём компьютере

Сборка не нужна, достаточно любого статического веб-сервера:

```bash
python3 -m http.server 8000
```

Затем откройте http://localhost:8000. Напрямую файлом `index.html` не откроется: браузер не даст загрузить данные.

## Что где лежит

| Файл | Содержимое |
|---|---|
| `index.html` | сама игра: управление, погода, снег, движение, метро, интерфейс |
| `motion.js` | физика машины и лыж |
| `bridges.js` | мосты через Обь: Димитровский, железнодорожный, Центральный |
| `fx.js` | Picture: tone curve, sky with lit clouds, haze, far shadow map, ambient occlusion, contact shadows, sun shafts |
| `terrain.json` | рельеф: высоты по сетке 8 м |
| `houses.js` | детальные фасады домов |
| `lenin.js` | отдельные здания: оперный театр, «Глобус», цирк, вокзал и другие |
| `vendor.js`, `gltf.js` | three.js r160 и загрузчик моделей |
| `data.json`, `transit.json` | карта, маршруты и остановки |
| `cars/`, `ppl/`, `models.json` | модели машин, людей и предметов |
| `tex/` | текстуры |
| `dk89/`, `dk89.json` | модель дома 89 с соседями и исходники для Blender |

## Источники и лицензии

Карта: © участники [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) и [Overture Maps](https://docs.overturemaps.org/attribution/).
Рельеф: [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM), © DLR e.V. 2010–2014 и © Airbus Defence and Space GmbH 2014–2018, предоставлено COPERNICUS, Европейским союзом и ESA.
Лицензии моделей и библиотек перечислены в [`licenses.txt`](licenses.txt).
