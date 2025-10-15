// Cargar la imagen Sentinel-2
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(geometry)
  .filterDate('2023-01-01', '2023-12-31') // Ajustar el rango de fechas según sea necesario
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 10))
  .median()
  .clip(geometry);

// Seleccionar las bandas relevantes para agricultura y vegetación
var bands = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12']; // Azul, verde, rojo, NIR, SWIR1, SWIR2
var image = s2.select(bands);

// Cargar el archivo de muestras
var samples = ee.FeatureCollection('projects/eddycc66/assets/muestra1');

// Extraer las bandas de la imagen con las muestras
var training = image.sampleRegions({
  collection: samples,
  properties: ['Id'], // Campo de clasificación
  scale: 10
});

// Entrenar un clasificador supervisado
var classifier = ee.Classifier.smileRandomForest(100).train({
  features: training,
  classProperty: 'Id',
  inputProperties: bands
});

// Aplicar el clasificador a la imagen
var classified = image.classify(classifier);

// Definir la paleta de colores según los valores de Id
var palette = ['magenta', 'red', 'yellow', 'green'];

var visParams = {
  min: 1,
  max: 4,
  palette: palette
};

// Mostrar la clasificación en el mapa
Map.centerObject(geometry, 12);
Map.addLayer(classified, visParams, 'Clasificación Supervisada');

// Exportar el resultado como un asset
Export.image.toAsset({
  image: classified,
  description: 'ClasificacionSupervisada',
  assetId: 'projects/eddycc66/assets/clasificacion_resultado',
  scale: 10,
  region: geometry,
  maxPixels: 1e13
});

// Exportar el resultado como un archivo GeoTIFF
Export.image.toDrive({
  image: classified,
  description: 'ClasSupervisada',
  fileNamePrefix: 'ClasSupervisada',
  scale: 10,
  region: geometry,
  maxPixels: 1e13
});