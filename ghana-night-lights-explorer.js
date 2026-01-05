/*
 * ========================================
 * GHANA NIGHT LIGHTS EXPLORER
 * ========================================
 * 
 * Description: Interactive application for estimating electricity 
 *              access across Ghana using VIIRS nighttime lights 
 *              and GHSL population data.
 * 
 * Author: Daniel Zuta
 * Date: January 2025
 * 
 * Data Sources:
 *   - VIIRS Day/Night Band Monthly Composites (NOAA)
 *   - GHSL Population Grid 2020 (European Commission JRC)
 *   - Ghana Administrative Boundaries (GSS)
 * 
 * ========================================
 */

// =====================
// SECTION 1: CONFIGURATION AND DATA LOADING
// =====================

// Asset paths
var DISTRICTS_ASSET = 'projects/ee-narhzuta/assets/261_ghana_districts';
var GHANA_BOUNDARY = 'users/zutadaniel/gha_admbnda_adm0_gss_20210308';

// Column names
var COL_DISTRICT = 'DISTRICT';
var COL_POPULATION = 'POPULATION';
var COL_REGION = 'REGION';

// Dataset paths
var VIIRS_DATASET = 'NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG';
var RADIANCE_BAND = 'avg_rad';
var POPULATION_DATASET = 'JRC/GHSL/P2023A/GHS_POP';
var POP_BAND = 'population_count';

// Default parameters
var DEFAULT_YEAR = 2023;
var DEFAULT_THRESHOLD = 5;
var DEFAULT_OPACITY = 1;

// Available years for analysis
var AVAILABLE_YEARS = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];

// Night lights visualization
var nightVis = {
  min: 0,
  max: 60,
  palette: ['000000', '0a0a2e', '1a1a4e', '0000FF', '00FFFF', 'FFFF00', 'FF8000', 'FF0000', 'FFFFFF']
};

// Basemap style (Snazzy Maps - Subtle Grayscale)
var subtleGrayscale = [
  {featureType: 'administrative', elementType: 'all', stylers: [{saturation: -100}]},
  {featureType: 'administrative.province', elementType: 'all', stylers: [{visibility: 'off'}]},
  {featureType: 'landscape', elementType: 'all', stylers: [{saturation: -100}, {lightness: 65}, {visibility: 'on'}]},
  {featureType: 'poi', elementType: 'all', stylers: [{saturation: -100}, {lightness: 50}, {visibility: 'simplified'}]},
  {featureType: 'road', elementType: 'all', stylers: [{saturation: -100}]},
  {featureType: 'road.highway', elementType: 'all', stylers: [{visibility: 'simplified'}]},
  {featureType: 'road.arterial', elementType: 'all', stylers: [{lightness: 30}]},
  {featureType: 'road.local', elementType: 'all', stylers: [{lightness: 40}]},
  {featureType: 'transit', elementType: 'all', stylers: [{saturation: -100}, {visibility: 'simplified'}]},
  {featureType: 'water', elementType: 'geometry', stylers: [{hue: '#ffff00'}, {lightness: -25}, {saturation: -97}]},
  {featureType: 'water', elementType: 'labels', stylers: [{lightness: -25}, {saturation: -100}]}
];

// Load base data
var ghana = ee.FeatureCollection(GHANA_BOUNDARY);
var districts = ee.FeatureCollection(DISTRICTS_ASSET);

// Population (GHSL 2020)
var popImage = ee.ImageCollection(POPULATION_DATASET)
  .filterDate('2020-01-01', '2020-12-31')
  .first()
  .select(POP_BAND);

// State variables
var currentYear = DEFAULT_YEAR;
var currentThreshold = DEFAULT_THRESHOLD;
var currentOpacity = DEFAULT_OPACITY;
var currentLevel = null;
var currentRegion = null;
var currentDistrict = null;
var nightLights = null;

/**
 * Loads VIIRS night lights for a given year.
 * @param {number} year - Year to load
 * @returns {ee.Image} Median composite clipped to Ghana
 */
var loadVIIRS = function(year) {
  var startDate = year + '-01-01';
  var endDate = year + '-12-31';
  
  var viirs = ee.ImageCollection(VIIRS_DATASET)
    .filterDate(startDate, endDate)
    .filterBounds(ghana)
    .select(RADIANCE_BAND);
  
  return viirs.median().clip(ghana);
};

// Load initial night lights
nightLights = loadVIIRS(currentYear);

// District outline for base layer
var districtsOutline = ee.Image().byte().paint({
  featureCollection: districts,
  color: 1,
  width: 1
});

// =====================
// SECTION 2: UI PANELS AND CONTROLS
// =====================

ui.root.clear();

var mainMap = ui.Map();
mainMap.setOptions('Grayscale', {'Grayscale': subtleGrayscale});
mainMap.centerObject(ghana, 7);
mainMap.addLayer(districtsOutline, {palette: ['666666']}, 'District Boundaries', true, 0.5);
mainMap.addLayer(nightLights, nightVis, 'Night Lights ' + currentYear, true, currentOpacity);

// Dark basemap style
var darkStyle = [
  {elementType: 'geometry', stylers: [{color: '#212121'}]},
  {elementType: 'labels.icon', stylers: [{visibility: 'off'}]},
  {elementType: 'labels.text.fill', stylers: [{color: '#757575'}]},
  {elementType: 'labels.text.stroke', stylers: [{color: '#212121'}]},
  {featureType: 'administrative', elementType: 'geometry', stylers: [{color: '#757575'}]},
  {featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{color: '#9e9e9e'}]},
  {featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{color: '#bdbdbd'}]},
  {featureType: 'poi', elementType: 'labels.text.fill', stylers: [{color: '#757575'}]},
  {featureType: 'poi.park', elementType: 'geometry', stylers: [{color: '#181818'}]},
  {featureType: 'road', elementType: 'geometry.fill', stylers: [{color: '#2c2c2c'}]},
  {featureType: 'road.highway', elementType: 'geometry', stylers: [{color: '#3c3c3c'}]},
  {featureType: 'transit', elementType: 'labels.text.fill', stylers: [{color: '#757575'}]},
  {featureType: 'water', elementType: 'geometry', stylers: [{color: '#000000'}]},
  {featureType: 'water', elementType: 'labels.text.fill', stylers: [{color: '#3d3d3d'}]}
];

var basemapOptions = {
  'Grayscale': subtleGrayscale,
  'Dark': darkStyle,
  'Satellite': 'SATELLITE',
  'Hybrid': 'HYBRID'
};

// Left panel: Controls
var controlPanel = ui.Panel({
  style: {
    width: '300px',
    padding: '15px',
    backgroundColor: 'white'
  }
});

controlPanel.add(ui.Label('Ghana Night Lights Explorer', {
  fontWeight: 'bold',
  fontSize: '18px',
  margin: '0 0 5px 0',
  color: '#333'
}));

controlPanel.add(ui.Label(
  'Explore electricity access using VIIRS satellite imagery.',
  {fontSize: '11px', color: '#666', margin: '0 0 15px 0'}
));

// Basemap selector
controlPanel.add(ui.Label('Basemap', {fontWeight: 'bold', margin: '10px 0 5px 0', color: '#333'}));

var basemapSelect = ui.Select({
  items: ['Grayscale', 'Dark', 'Satellite', 'Hybrid'],
  value: 'Grayscale',
  style: {stretch: 'horizontal'}
});

basemapSelect.onChange(function(selected) {
  if (selected === 'Satellite') {
    mainMap.setOptions('SATELLITE');
  } else if (selected === 'Hybrid') {
    mainMap.setOptions('HYBRID');
  } else if (selected === 'Dark') {
    mainMap.setOptions('Dark', {'Dark': darkStyle});
  } else if (selected === 'Grayscale') {
    mainMap.setOptions('Grayscale', {'Grayscale': subtleGrayscale});
  }
});

controlPanel.add(basemapSelect);

// Year selector
controlPanel.add(ui.Label('Year', {fontWeight: 'bold', margin: '15px 0 5px 0', color: '#333'}));

var yearSelect = ui.Select({
  items: AVAILABLE_YEARS.map(function(y) { return String(y); }),
  value: String(DEFAULT_YEAR),
  style: {stretch: 'horizontal'}
});

yearSelect.onChange(function(selectedYear) {
  currentYear = parseInt(selectedYear, 10);
  nightLights = loadVIIRS(currentYear);
  updateMapLayers();
});

controlPanel.add(yearSelect);

// Threshold slider
controlPanel.add(ui.Label('Light Detection Threshold', {fontWeight: 'bold', margin: '15px 0 5px 0', color: '#333'}));
controlPanel.add(ui.Label('Lower values detect more light sources', {fontSize: '10px', color: '#888', margin: '0 0 5px 0'}));

var thresholdSlider = ui.Slider({
  min: 0.5,
  max: 20,
  value: DEFAULT_THRESHOLD,
  step: 0.5,
  style: {stretch: 'horizontal'}
});

var thresholdLabel = ui.Label('Current: ' + DEFAULT_THRESHOLD + ' nW/cm²/sr', {fontSize: '11px', color: '#666'});

thresholdSlider.onChange(function(value) {
  currentThreshold = value;
  thresholdLabel.setValue('Current: ' + value + ' nW/cm²/sr');
});

controlPanel.add(thresholdSlider);
controlPanel.add(thresholdLabel);

// Opacity slider
controlPanel.add(ui.Label('Layer Opacity', {fontWeight: 'bold', margin: '15px 0 5px 0', color: '#333'}));

var opacitySlider = ui.Slider({
  min: 0,
  max: 1,
  value: DEFAULT_OPACITY,
  step: 0.1,
  style: {stretch: 'horizontal'}
});

var opacityLabel = ui.Label('Current: ' + (DEFAULT_OPACITY * 100) + '%', {fontSize: '11px', color: '#666'});

opacitySlider.onChange(function(value) {
  currentOpacity = value;
  opacityLabel.setValue('Current: ' + Math.round(value * 100) + '%');
  
  mainMap.layers().forEach(function(layer) {
    var name = layer.getName();
    
    if (currentRegion || currentDistrict) {
      if (name.indexOf(' Night Lights') > 0 && name !== 'Night Lights ' + currentYear) {
        layer.setOpacity(currentOpacity);
      }
    } else {
      if (name === 'Night Lights ' + currentYear) {
        layer.setOpacity(currentOpacity);
      }
    }
  });
});

controlPanel.add(opacitySlider);
controlPanel.add(opacityLabel);

// Divider
controlPanel.add(ui.Label('─────────────────────────', {color: '#ddd', margin: '15px 0'}));

// Analysis level
controlPanel.add(ui.Label('Analysis Level', {fontWeight: 'bold', margin: '5px 0 5px 0', color: '#333'}));

var levelSelect = ui.Select({
  items: ['Region', 'District'],
  placeholder: 'Select level',
  style: {stretch: 'horizontal'}
});

controlPanel.add(levelSelect);

// Region dropdown
var regionLabel = ui.Label('Region', {fontWeight: 'bold', margin: '10px 0 5px 0', color: '#333'});
regionLabel.style().set('shown', false);

var regionSelect = ui.Select({
  items: ['Loading...'],
  placeholder: 'Select a region',
  disabled: true,
  style: {stretch: 'horizontal'}
});
regionSelect.style().set('shown', false);

controlPanel.add(regionLabel);
controlPanel.add(regionSelect);

var regionNames = districts.aggregate_array(COL_REGION).distinct().sort();
regionNames.evaluate(function(names) {
  regionSelect.items().reset(names);
  regionSelect.setDisabled(false);
});

// District dropdown
var districtLabel = ui.Label('District', {fontWeight: 'bold', margin: '10px 0 5px 0', color: '#333'});
districtLabel.style().set('shown', false);

var districtSelect = ui.Select({
  items: ['Select a region first'],
  placeholder: 'Select a district',
  disabled: true,
  style: {stretch: 'horizontal'}
});
districtSelect.style().set('shown', false);

controlPanel.add(districtLabel);
controlPanel.add(districtSelect);

// Run analysis button
var runButton = ui.Button({
  label: 'Run Analysis',
  style: {stretch: 'horizontal', margin: '15px 0 5px 0', color: 'black', backgroundColor: '#1a73e8'}
});
runButton.style().set('shown', false);

controlPanel.add(runButton);

// Clear button
var clearButton = ui.Button({
  label: 'Clear Analysis',
  style: {stretch: 'horizontal', margin: '5px 0 0 0'}
});

controlPanel.add(clearButton);

// Right panel: Stats
var statsPanel = ui.Panel({
  style: {
    width: '380px',
    padding: '15px',
    backgroundColor: 'white'
  }
});

statsPanel.add(ui.Label('Analysis Results', {
  fontWeight: 'bold',
  fontSize: '16px',
  margin: '0 0 10px 0',
  color: '#333'
}));

statsPanel.add(ui.Label(
  'Select an analysis level and region/district, then click "Run Analysis" to see electricity access statistics.',
  {fontSize: '12px', color: '#666'}
));

// Legend panel
var legendPanel = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px 12px',
    backgroundColor: 'rgba(255,255,255,0.9)'
  }
});

legendPanel.add(ui.Label('Night Light Intensity', {fontWeight: 'bold', fontSize: '12px', margin: '0 0 8px 0'}));

var legendColors = ['000000', '0000FF', '00FFFF', 'FFFF00', 'FF8000', 'FFFFFF'];

var gradientPanel = ui.Panel({layout: ui.Panel.Layout.flow('horizontal')});

for (var i = 0; i < legendColors.length; i++) {
  var colorBox = ui.Label('', {
    backgroundColor: '#' + legendColors[i],
    padding: '8px 7px',
    margin: '0'
  });
  gradientPanel.add(colorBox);
}

legendPanel.add(gradientPanel);

var labelPanel = ui.Panel({layout: ui.Panel.Layout.flow('horizontal')});
labelPanel.add(ui.Label('Low', {fontSize: '9px', margin: '2px 0 0 0', color: '#666'}));
labelPanel.add(ui.Label('', {margin: '0', padding: '0 40px'}));
labelPanel.add(ui.Label('High', {fontSize: '9px', margin: '2px 0 0 0', color: '#666'}));

legendPanel.add(labelPanel);

mainMap.add(legendPanel);

// Layout assembly
var mainPanel = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {stretch: 'both'}
});

mainPanel.add(controlPanel);
mainPanel.add(mainMap);
mainPanel.add(statsPanel);

ui.root.add(mainPanel);

// Helper functions
var updateMapLayers = function() {
  mainMap.layers().forEach(function(layer) {
    var name = layer.getName();
    
    if (currentRegion || currentDistrict) {
      if (name.indexOf(' Night Lights') > 0 && name !== 'Night Lights ' + currentYear) {
        mainMap.remove(layer);
        
        if (currentLevel === 'Region' && currentRegion) {
          var regionDistricts = districts.filter(ee.Filter.eq(COL_REGION, currentRegion));
          var regionGeom = regionDistricts.geometry().dissolve();
          var regionLights = nightLights.clip(regionGeom);
          mainMap.addLayer(regionLights, nightVis, currentRegion + ' Night Lights', true, currentOpacity);
        } else if (currentLevel === 'District' && currentDistrict) {
          var district = districts.filter(ee.Filter.eq(COL_DISTRICT, currentDistrict)).first();
          var districtGeom = district.geometry();
          var districtLights = nightLights.clip(districtGeom);
          mainMap.addLayer(districtLights, nightVis, currentDistrict + ' Night Lights', true, currentOpacity);
        }
      }
    } else {
      if (name === 'Night Lights ' + currentYear) {
        mainMap.remove(layer);
        mainMap.addLayer(nightLights, nightVis, 'Night Lights ' + currentYear, true, currentOpacity);
      }
    }
  });
};

var clearSelectionLayers = function(hideBaseLayers) {
  var layersToRemove = [];
  
  mainMap.layers().forEach(function(layer) {
    var name = layer.getName();
    
    if (name === 'District Boundaries' || name === 'Night Lights ' + currentYear) {
      if (hideBaseLayers) {
        layer.setShown(false);
      } else {
        layer.setShown(true);
      }
    } else {
      layersToRemove.push(layer);
    }
  });
  
  layersToRemove.forEach(function(layer) {
    mainMap.remove(layer);
  });
};

// Dropdown logic
levelSelect.onChange(function(level) {
  currentLevel = level;
  
  regionSelect.setValue(null, false);
  districtSelect.setValue(null, false);
  
  if (level === 'Region') {
    regionLabel.style().set('shown', true);
    regionSelect.style().set('shown', true);
    districtLabel.style().set('shown', false);
    districtSelect.style().set('shown', false);
    runButton.style().set('shown', true);
  } else if (level === 'District') {
    regionLabel.style().set('shown', true);
    regionSelect.style().set('shown', true);
    districtLabel.style().set('shown', true);
    districtSelect.style().set('shown', true);
    runButton.style().set('shown', true);
  }
});

regionSelect.onChange(function(regionName) {
  currentRegion = regionName;
  
  if (currentLevel === 'District' && regionName) {
    var filtered = districts.filter(ee.Filter.eq(COL_REGION, regionName));
    var districtNames = filtered.aggregate_array(COL_DISTRICT).sort();
    
    districtNames.evaluate(function(names) {
      districtSelect.items().reset(names);
      districtSelect.setDisabled(false);
      districtSelect.setValue(null, false);
    });
  }
});

districtSelect.onChange(function(districtName) {
  currentDistrict = districtName;
});

// Clear button
clearButton.onClick(function() {
  clearSelectionLayers(false);
  
  levelSelect.setValue(null, false);
  regionSelect.setValue(null, false);
  districtSelect.setValue(null, false);
  
  regionLabel.style().set('shown', false);
  regionSelect.style().set('shown', false);
  districtLabel.style().set('shown', false);
  districtSelect.style().set('shown', false);
  runButton.style().set('shown', false);
  
  currentLevel = null;
  currentRegion = null;
  currentDistrict = null;
  
  statsPanel.clear();
  statsPanel.add(ui.Label('Analysis Results', {
    fontWeight: 'bold',
    fontSize: '16px',
    margin: '0 0 10px 0',
    color: '#333'
  }));
  statsPanel.add(ui.Label(
    'Select an analysis level and region/district, then click "Run Analysis" to see electricity access statistics.',
    {fontSize: '12px', color: '#666'}
  ));
  
  mainMap.centerObject(ghana, 7);
});

// =====================
// SECTION 3: ANALYSIS LOGIC
// =====================

/**
 * Returns electrification level based on population access rate.
 * @param {number} accessRate - Percentage of population with access
 * @returns {Object} Category label and color
 */
var getElectrificationLevel = function(accessRate) {
  if (accessRate >= 90) {
    return {label: 'Very High', color: '#1a9850'};
  } else if (accessRate >= 70) {
    return {label: 'High', color: '#91cf60'};
  } else if (accessRate >= 50) {
    return {label: 'Moderate', color: '#d4b039'};
  } else if (accessRate >= 30) {
    return {label: 'Low', color: '#fc8d59'};
  } else {
    return {label: 'Very Low', color: '#d73027'};
  }
};

/**
 * Generates interpretation text for district.
 * @param {Object} result - Stats object from getDistrictStats
 * @returns {string} Plain-English interpretation
 */
var getDistrictInterpretation = function(result) {
  var level = getElectrificationLevel(result.popAccessRate);
  var withAccess = Math.round(result.popWithAccess);
  var withoutAccess = Math.round(result.popWithoutAccess);
  
  if (level.label === 'Very High') {
    return 'An estimated ' + withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '% of the population) live in ' +
           'areas with detectable electricity. This is one of Ghana\'s most ' +
           'electrified districts.';
  } else if (level.label === 'High') {
    return 'An estimated ' + withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '% of the population) have ' +
           'electricity access. About ' + withoutAccess.toLocaleString() + 
           ' residents remain in unlit areas.';
  } else if (level.label === 'Moderate') {
    return 'Electricity access is mixed. About ' + withAccess.toLocaleString() +
           ' people (' + result.popAccessRate.toFixed(0) + '%) live in lit areas, ' +
           'while ' + withoutAccess.toLocaleString() + ' lack visible access.';
  } else if (level.label === 'Low') {
    return 'Most residents lack electricity access. An estimated ' +
           withoutAccess.toLocaleString() + ' people (' +
           (100 - result.popAccessRate).toFixed(0) + '%) live in areas ' +
           'without detectable lighting.';
  } else {
    return 'Electricity access is critically low. Only ' +
           withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '%) show signs of electricity ' +
           'access, leaving ' + withoutAccess.toLocaleString() + ' in darkness.';
  }
};

/**
 * Generates interpretation text for region.
 * @param {Object} result - Stats object from getRegionStats
 * @returns {string} Plain-English interpretation
 */
var getRegionInterpretation = function(result) {
  var level = getElectrificationLevel(result.popAccessRate);
  var withAccess = Math.round(result.popWithAccess);
  var withoutAccess = Math.round(result.popWithoutAccess);
  
  if (level.label === 'Very High') {
    return 'An estimated ' + withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '%) across ' + result.districtCount +
           ' districts have electricity access. This region leads Ghana in electrification.';
  } else if (level.label === 'High') {
    return 'About ' + withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '%) have electricity access. ' +
           'Roughly ' + withoutAccess.toLocaleString() + ' residents across ' +
           result.districtCount + ' districts remain without.';
  } else if (level.label === 'Moderate') {
    return 'Electrification is uneven across the ' + result.districtCount +
           ' districts. About ' + withAccess.toLocaleString() + ' people (' +
           result.popAccessRate.toFixed(0) + '%) have access, while ' +
           withoutAccess.toLocaleString() + ' do not.';
  } else if (level.label === 'Low') {
    return 'Most of the region\'s population lacks electricity. An estimated ' +
           withoutAccess.toLocaleString() + ' people (' +
           (100 - result.popAccessRate).toFixed(0) + '%) live without ' +
           'detectable access across ' + result.districtCount + ' districts.';
  } else {
    return 'Electricity access is critically low across all ' +
           result.districtCount + ' districts. Only ' +
           result.popAccessRate.toFixed(0) + '% of the population (' +
           withAccess.toLocaleString() + ' people) show signs of access.';
  }
};

/**
 * Calculates nighttime light statistics for a given district.
 * @param {string} districtName - Name of district
 * @returns {ee.Dictionary} Dictionary containing stats
 */
var getDistrictStats = function(districtName) {
  var district = districts.filter(ee.Filter.eq(COL_DISTRICT, districtName)).first();
  var districtGeom = district.geometry();
  
  var censusPopulation = ee.Number(district.get(COL_POPULATION));
  
  var districtLights = nightLights.clip(districtGeom);
  var districtPop = popImage.clip(districtGeom);
  
  var litMask = districtLights.gte(currentThreshold);
  
  var totalPopResult = districtPop.reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: districtGeom,
    scale: 100,
    maxPixels: 1e13
  });
  var totalPopulation = ee.Number(totalPopResult.get(POP_BAND));
  
  var litPopResult = districtPop.updateMask(litMask).reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: districtGeom,
    scale: 100,
    maxPixels: 1e13
  });
  var litPopulation = ee.Number(litPopResult.get(POP_BAND)).max(0);
  
  var unlitPopulation = totalPopulation.subtract(litPopulation).max(0);
  var popAccessRate = litPopulation.divide(totalPopulation).multiply(100);
  
  var litAreaResult = litMask.multiply(ee.Image.pixelArea())
    .reduceRegion({
      reducer: ee.Reducer.sum(),
      geometry: districtGeom,
      scale: 500,
      maxPixels: 1e13
    });
  var litAreaKm2 = ee.Number(litAreaResult.get(RADIANCE_BAND)).divide(1e6);
  
  var districtAreaKm2 = districtGeom.area().divide(1e6);
  var landCoverage = litAreaKm2.divide(districtAreaKm2).multiply(100);
  
  return ee.Dictionary({
    district: districtName,
    population: censusPopulation,
    popWithAccess: litPopulation,
    popWithoutAccess: unlitPopulation,
    popAccessRate: popAccessRate,
    districtAreaKm2: districtAreaKm2,
    litAreaKm2: litAreaKm2,
    landCoverage: landCoverage
  });
};

/**
 * Calculates nighttime light statistics for a given region.
 * @param {string} regionName - Name of region
 * @returns {ee.Dictionary} Dictionary containing stats
 */
var getRegionStats = function(regionName) {
  var regionDistricts = districts.filter(ee.Filter.eq(COL_REGION, regionName));
  var regionGeom = regionDistricts.geometry().dissolve();
  
  var censusPopulation = ee.Number(regionDistricts.aggregate_sum(COL_POPULATION));
  
  var regionLights = nightLights.clip(regionGeom);
  var regionPop = popImage.clip(regionGeom);
  
  var litMask = regionLights.gte(currentThreshold);
  
  var totalPopResult = regionPop.reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: regionGeom,
    scale: 100,
    maxPixels: 1e13
  });
  var totalPopulation = ee.Number(totalPopResult.get(POP_BAND));
  
  var litPopResult = regionPop.updateMask(litMask).reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: regionGeom,
    scale: 100,
    maxPixels: 1e13
  });
  var litPopulation = ee.Number(litPopResult.get(POP_BAND)).max(0);
  
  var unlitPopulation = totalPopulation.subtract(litPopulation).max(0);
  var popAccessRate = litPopulation.divide(totalPopulation).multiply(100);
  
  var litAreaResult = litMask.multiply(ee.Image.pixelArea())
    .reduceRegion({
      reducer: ee.Reducer.sum(),
      geometry: regionGeom,
      scale: 500,
      maxPixels: 1e13
    });
  var litAreaKm2 = ee.Number(litAreaResult.get(RADIANCE_BAND)).divide(1e6);
  
  var regionAreaKm2 = regionGeom.area().divide(1e6);
  var landCoverage = litAreaKm2.divide(regionAreaKm2).multiply(100);
  var districtCount = regionDistricts.size();
  
  return ee.Dictionary({
    name: regionName,
    districtCount: districtCount,
    population: censusPopulation,
    popWithAccess: litPopulation,
    popWithoutAccess: unlitPopulation,
    popAccessRate: popAccessRate,
    regionAreaKm2: regionAreaKm2,
    litAreaKm2: litAreaKm2,
    landCoverage: landCoverage
  });
};

// =====================
// SECTION 4: CHARTS AND POLISH
// =====================

/**
 * Creates a pie chart showing population with/without electricity access.
 * @param {number} withAccess - Population with access
 * @param {number} withoutAccess - Population without access
 * @param {string} title - Chart title
 * @returns {ui.Chart} Pie chart widget
 */
var createAccessPieChart = function(withAccess, withoutAccess, title) {
  var data = [
    ['Category', 'Population'],
    ['With Access', Math.round(withAccess)],
    ['Without Access', Math.round(withoutAccess)]
  ];
  
  var chart = ui.Chart(data)
    .setChartType('PieChart')
    .setOptions({
      title: title || 'Electricity Access',
      titleTextStyle: {fontSize: 13, bold: true, color: '#333'},
      pieHole: 0.4,
      colors: ['#1a9850', '#d73027'],
      legend: {position: 'bottom', textStyle: {fontSize: 11}},
      pieSliceTextStyle: {fontSize: 10},
      chartArea: {width: '90%', height: '75%'},
      backgroundColor: 'transparent'
    });
  
  return chart;
};

/**
 * Displays region stats in the stats panel.
 * @param {Object} result - Evaluated stats object
 */
var displayRegionStats = function(result) {
  statsPanel.clear();
  
  var level = getElectrificationLevel(result.popAccessRate);
  
  statsPanel.add(ui.Label(result.name, {
    fontWeight: 'bold',
    fontSize: '18px',
    margin: '0 0 3px 0',
    color: '#333'
  }));
  
  statsPanel.add(ui.Label(result.districtCount + ' districts', {
    fontSize: '12px',
    color: '#888',
    margin: '0 0 10px 0'
  }));
  
  statsPanel.add(ui.Label('Electrification Level: ' + level.label, {
    fontWeight: 'bold',
    fontSize: '14px',
    color: level.color,
    margin: '0 0 10px 0'
  }));
  
  statsPanel.add(ui.Label(getRegionInterpretation(result), {
    fontSize: '12px',
    color: '#555',
    margin: '0 0 15px 0'
  }));
  
  var pieChart = createAccessPieChart(
    result.popWithAccess,
    result.popWithoutAccess,
    'Population Access'
  );
  statsPanel.add(pieChart);
  
  statsPanel.add(ui.Label('─────────────────────────────', {color: '#ddd', margin: '10px 0 5px 0'}));
  
  statsPanel.add(ui.Label('Population', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(result.population.toLocaleString(), {color: '#555'}));
  
  statsPanel.add(ui.Label('With Electricity Access', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(
    Math.round(result.popWithAccess).toLocaleString() + ' (' + result.popAccessRate.toFixed(1) + '%)',
    {color: '#555'}
  ));
  
  statsPanel.add(ui.Label('Without Access', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(Math.round(result.popWithoutAccess).toLocaleString(), {color: '#555'}));
  
  statsPanel.add(ui.Label('Electrified Area', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(
    result.litAreaKm2.toFixed(1) + ' km² of ' + result.regionAreaKm2.toFixed(0).toLocaleString() + ' km²',
    {color: '#555'}
  ));
  
  statsPanel.add(ui.Label('─────────────────────────────', {color: '#ddd', margin: '10px 0 5px 0'}));
  statsPanel.add(ui.Label('Data: VIIRS ' + currentYear + ' | Threshold: ' + currentThreshold + ' nW/cm²/sr', {
    fontSize: '10px',
    color: '#999'
  }));
};

/**
 * Displays district stats in the stats panel.
 * @param {Object} result - Evaluated stats object
 */
var displayDistrictStats = function(result) {
  statsPanel.clear();
  
  var level = getElectrificationLevel(result.popAccessRate);
  
  statsPanel.add(ui.Label(result.district, {
    fontWeight: 'bold',
    fontSize: '18px',
    margin: '0 0 10px 0',
    color: '#333'
  }));
  
  statsPanel.add(ui.Label('Electrification Level: ' + level.label, {
    fontWeight: 'bold',
    fontSize: '14px',
    color: level.color,
    margin: '0 0 10px 0'
  }));
  
  statsPanel.add(ui.Label(getDistrictInterpretation(result), {
    fontSize: '12px',
    color: '#555',
    margin: '0 0 15px 0'
  }));
  
  var pieChart = createAccessPieChart(
    result.popWithAccess,
    result.popWithoutAccess,
    'Population Access'
  );
  statsPanel.add(pieChart);
  
  statsPanel.add(ui.Label('─────────────────────────────', {color: '#ddd', margin: '10px 0 5px 0'}));
  
  statsPanel.add(ui.Label('Population', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(result.population.toLocaleString(), {color: '#555'}));
  
  statsPanel.add(ui.Label('With Electricity Access', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(
    Math.round(result.popWithAccess).toLocaleString() + ' (' + result.popAccessRate.toFixed(1) + '%)',
    {color: '#555'}
  ));
  
  statsPanel.add(ui.Label('Without Access', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(Math.round(result.popWithoutAccess).toLocaleString(), {color: '#555'}));
  
  statsPanel.add(ui.Label('Electrified Area', {fontWeight: 'bold', margin: '10px 0 2px 0', color: '#333'}));
  statsPanel.add(ui.Label(
    result.litAreaKm2.toFixed(1) + ' km² of ' + result.districtAreaKm2.toFixed(0).toLocaleString() + ' km²',
    {color: '#555'}
  ));
  
  statsPanel.add(ui.Label('─────────────────────────────', {color: '#ddd', margin: '10px 0 5px 0'}));
  statsPanel.add(ui.Label('Data: VIIRS ' + currentYear + ' | Threshold: ' + currentThreshold + ' nW/cm²/sr', {
    fontSize: '10px',
    color: '#999'
  }));
};

// Info/About panel
var infoButton = ui.Button({
  label: 'About',
  style: {
    position: 'top-right',
    padding: '5px 10px',
    backgroundColor: 'white',
    color: '#333'
  }
});

var infoPanel = ui.Panel({
  style: {
    position: 'top-center',
    width: '450px',
    padding: '20px',
    backgroundColor: 'white',
    border: '1px solid #ccc',
    shown: true
  }
});

var closeInfoButton = ui.Button({
  label: '✕',
  style: {
    backgroundColor: 'white',
    color: '#666',
    border: 'none',
    fontWeight: 'bold',
    fontSize: '16px',
    padding: '0',
    margin: '0'
  }
});

closeInfoButton.onClick(function() {
  infoPanel.style().set('shown', false);
});

var infoHeader = ui.Panel({
  layout: ui.Panel.Layout.flow('horizontal'),
  style: {margin: '0 0 15px 0'}
});

infoHeader.add(ui.Label('About This App', {
  fontWeight: 'bold',
  fontSize: '18px',
  color: '#333',
  stretch: 'horizontal'
}));
infoHeader.add(closeInfoButton);

infoPanel.add(infoHeader);

infoPanel.add(ui.Label('Ghana Night Lights Explorer', {
  fontWeight: 'bold',
  fontSize: '14px',
  color: '#333',
  margin: '0 0 10px 0'
}));

infoPanel.add(ui.Label(
  'This application uses satellite imagery to estimate electricity access across Ghana\'s regions and districts. ' +
  'Night light intensity serves as a proxy for electrification and economic activity.',
  {fontSize: '12px', color: '#555', margin: '0 0 15px 0'}
));

infoPanel.add(ui.Label('How to Use', {
  fontWeight: 'bold',
  fontSize: '13px',
  color: '#333',
  margin: '0 0 5px 0'
}));

infoPanel.add(ui.Label(
  '1. Select a basemap and year from the control panel (left)\n' +
  '2. Adjust the light detection threshold if needed\n' +
  '3. Choose an analysis level: Region or District\n' +
  '4. Select your area of interest from the dropdowns\n' +
  '5. Click "Run Analysis" to calculate electricity access statistics\n' +
  '6. View results in the stats panel (right) with charts\n' +
  '7. Export your results as CSV using the Export button',
  {fontSize: '11px', color: '#555', margin: '0 0 15px 0', whiteSpace: 'pre-wrap'}
));

infoPanel.add(ui.Label('Data Sources', {
  fontWeight: 'bold',
  fontSize: '13px',
  color: '#333',
  margin: '0 0 5px 0'
}));

infoPanel.add(ui.Label(
  '• VIIRS Day/Night Band (2014-2024): Monthly cloud-free nighttime light composites from NOAA\n' +
  '• GHSL Population (2020): Gridded population estimates from the European Commission Joint Research Centre\n' +
  '• Administrative Boundaries: Ghana Statistical Service district boundaries (261 districts, 16 regions)',
  {fontSize: '11px', color: '#555', margin: '0 0 15px 0', whiteSpace: 'pre-wrap'}
));

infoPanel.add(ui.Label('Methodology', {
  fontWeight: 'bold',
  fontSize: '13px',
  color: '#333',
  margin: '0 0 5px 0'
}));

infoPanel.add(ui.Label(
  '1. Night light radiance is thresholded to identify "lit" areas (default: 5 nW/cm²/sr)\n' +
  '2. Population within lit areas is calculated using gridded population data\n' +
  '3. Access rate = (Population in lit areas / Total population) × 100\n\n' +
  'This approach provides a population-weighted estimate rather than simple land area coverage, ' +
  'giving a more accurate picture of actual electricity access.',
  {fontSize: '11px', color: '#555', margin: '0 0 15px 0', whiteSpace: 'pre-wrap'}
));

infoPanel.add(ui.Label('Limitations', {
  fontWeight: 'bold',
  fontSize: '13px',
  color: '#333',
  margin: '0 0 5px 0'
}));

infoPanel.add(ui.Label(
  '• Night lights detect outdoor/street lighting, not household connections\n' +
  '• Small settlements may fall below detection threshold\n' +
  '• Population data is modeled (2020) and may differ from census figures\n' +
  '• Threshold selection affects results — adjust to explore sensitivity',
  {fontSize: '11px', color: '#555', margin: '0 0 15px 0', whiteSpace: 'pre-wrap'}
));

infoPanel.add(ui.Label('─────────────────────────────────────', {color: '#ddd', margin: '5px 0'}));

infoPanel.add(ui.Label(
  'Developed by Daniel Zuta | January 2025\n' +
  'Built with Google Earth Engine',
  {fontSize: '10px', color: '#888', textAlign: 'center'}
));

infoButton.onClick(function() {
  var isShown = infoPanel.style().get('shown');
  infoPanel.style().set('shown', !isShown);
});

mainMap.add(infoButton);
mainMap.add(infoPanel);

// Export button
var exportButton = ui.Button({
  label: 'Export Stats',
  style: {stretch: 'horizontal', margin: '10px 0 0 0', color: '#333'}
});

exportButton.onClick(function() {
  if (!currentLevel) {
    print('No analysis to export. Run an analysis first.');
    return;
  }
  
  if (currentLevel === 'Region' && currentRegion) {
    var regionStats = getRegionStats(currentRegion);
    regionStats.evaluate(function(result) {
      var feature = ee.Feature(null, {
        'Name': result.name,
        'Level': 'Region',
        'Districts': result.districtCount,
        'Population': result.population,
        'With_Access': Math.round(result.popWithAccess),
        'Without_Access': Math.round(result.popWithoutAccess),
        'Access_Rate_Percent': result.popAccessRate.toFixed(1),
        'Electrified_Area_km2': result.litAreaKm2.toFixed(1),
        'Total_Area_km2': result.regionAreaKm2.toFixed(0),
        'Year': currentYear,
        'Threshold': currentThreshold
      });
      
      var fc = ee.FeatureCollection([feature]);
      
      Export.table.toDrive({
        collection: fc,
        description: 'NightLights_' + result.name.replace(/\s+/g, '_') + '_' + currentYear,
        fileFormat: 'CSV'
      });
      
      print('Export started. Check the Tasks tab to download your CSV.');
    });
    
  } else if (currentLevel === 'District' && currentDistrict) {
    var districtStats = getDistrictStats(currentDistrict);
    districtStats.evaluate(function(result) {
      var feature = ee.Feature(null, {
        'Name': result.district,
        'Level': 'District',
        'Population': result.population,
        'With_Access': Math.round(result.popWithAccess),
        'Without_Access': Math.round(result.popWithoutAccess),
        'Access_Rate_Percent': result.popAccessRate.toFixed(1),
        'Electrified_Area_km2': result.litAreaKm2.toFixed(1),
        'Total_Area_km2': result.districtAreaKm2.toFixed(0),
        'Year': currentYear,
        'Threshold': currentThreshold
      });
      
      var fc = ee.FeatureCollection([feature]);
      
      Export.table.toDrive({
        collection: fc,
        description: 'NightLights_' + result.district.replace(/\s+/g, '_') + '_' + currentYear,
        fileFormat: 'CSV'
      });
      
      print('Export started. Check the Tasks tab to download your CSV.');
    });
  }
});

// Time series trend chart
var trendButton = ui.Button({
  label: 'View Electrification Trend (2014-2024)',
  style: {stretch: 'horizontal', margin: '5px 0 0 0', color: '#333'}
});

var trendPanel = ui.Panel({
  style: {margin: '10px 0 0 0', shown: false}
});

/**
 * Calculates access rate for a single year for a given geometry.
 * @param {ee.Geometry} geom - Area geometry
 * @param {number} year - Year to calculate
 * @returns {ee.Feature} Feature with year and access rate
 */
var calcYearlyAccess = function(geom, year) {
  var yearLights = loadVIIRS(year).clip(geom);
  var yearPop = popImage.clip(geom);
  var litMask = yearLights.gte(currentThreshold);
  
  var totalPopResult = yearPop.reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: geom,
    scale: 100,
    maxPixels: 1e13
  });
  var totalPop = ee.Number(totalPopResult.get(POP_BAND));
  
  var litPopResult = yearPop.updateMask(litMask).reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: geom,
    scale: 100,
    maxPixels: 1e13
  });
  var litPop = ee.Number(litPopResult.get(POP_BAND)).max(0);
  
  var accessRate = litPop.divide(totalPop).multiply(100);
  
  return ee.Feature(null, {
    'year': year,
    'accessRate': accessRate
  });
};

/**
 * Creates time series chart for selected area.
 * @param {string} areaName - Name of area for chart title
 * @param {ee.Geometry} geom - Area geometry
 */
var createTrendChart = function(areaName, geom) {
  trendPanel.clear();
  trendPanel.style().set('shown', true);
  trendPanel.add(ui.Label('Calculating trend...', {color: '#666', fontStyle: 'italic'}));
  
  var years = AVAILABLE_YEARS;
  var features = years.map(function(year) {
    return calcYearlyAccess(geom, year);
  });
  
  var trendFC = ee.FeatureCollection(features);
  
  trendFC.evaluate(function(fc) {
    trendPanel.clear();
    
    var chartData = [['Year', 'Access Rate (%)']];
    fc.features.forEach(function(f) {
      chartData.push([f.properties.year, f.properties.accessRate]);
    });
    
    var chart = ui.Chart(chartData)
      .setChartType('LineChart')
      .setOptions({
        title: 'Electrification Trend: ' + areaName,
        titleTextStyle: {fontSize: 13, bold: true, color: '#333'},
        hAxis: {
          title: 'Year',
          titleTextStyle: {fontSize: 11, color: '#666'},
          format: '####',
          gridlines: {color: '#eee'}
        },
        vAxis: {
          title: 'Population with Access (%)',
          titleTextStyle: {fontSize: 11, color: '#666'},
          minValue: 0,
          maxValue: 100,
          gridlines: {color: '#eee'}
        },
        colors: ['#1a73e8'],
        lineWidth: 3,
        pointSize: 5,
        legend: {position: 'none'},
        chartArea: {width: '85%', height: '70%'},
        backgroundColor: 'transparent'
      });
    
    trendPanel.add(chart);
    
    var hideButton = ui.Button({
      label: 'Hide Trend',
      style: {stretch: 'horizontal', margin: '5px 0 0 0', color: '#666', backgroundColor: '#f5f5f5'}
    });
    
    hideButton.onClick(function() {
      trendPanel.style().set('shown', false);
    });
    
    trendPanel.add(hideButton);
  });
};

trendButton.onClick(function() {
  if (!currentLevel) {
    print('Run an analysis first to view trend.');
    return;
  }
  
  var geom = null;
  var areaName = '';
  
  if (currentLevel === 'Region' && currentRegion) {
    var regionDistricts = districts.filter(ee.Filter.eq(COL_REGION, currentRegion));
    geom = regionDistricts.geometry().dissolve();
    areaName = currentRegion;
  } else if (currentLevel === 'District' && currentDistrict) {
    var district = districts.filter(ee.Filter.eq(COL_DISTRICT, currentDistrict)).first();
    geom = district.geometry();
    areaName = currentDistrict;
  }
  
  if (geom && areaName) {
    createTrendChart(areaName, geom);
  }
});

// Extend display functions to include export and trend buttons
var displayRegionStatsBase = displayRegionStats;
displayRegionStats = function(result) {
  displayRegionStatsBase(result);
  trendPanel.clear();
  trendPanel.style().set('shown', false);
  statsPanel.add(exportButton);
  statsPanel.add(trendButton);
  statsPanel.add(trendPanel);
};

var displayDistrictStatsBase = displayDistrictStats;
displayDistrictStats = function(result) {
  displayDistrictStatsBase(result);
  trendPanel.clear();
  trendPanel.style().set('shown', false);
  statsPanel.add(exportButton);
  statsPanel.add(trendButton);
  statsPanel.add(trendPanel);
};

// Run analysis button
runButton.onClick(function() {
  if (!currentLevel) {
    statsPanel.clear();
    statsPanel.add(ui.Label('Please select an analysis level.', {color: 'red'}));
    return;
  }
  
  if (currentLevel === 'Region' && !currentRegion) {
    statsPanel.clear();
    statsPanel.add(ui.Label('Please select a region.', {color: 'red'}));
    return;
  }
  
  if (currentLevel === 'District' && (!currentRegion || !currentDistrict)) {
    statsPanel.clear();
    statsPanel.add(ui.Label('Please select a region and district.', {color: 'red'}));
    return;
  }
  
  statsPanel.clear();
  statsPanel.add(ui.Label('Calculating...', {color: '#666', fontStyle: 'italic'}));
  
  clearSelectionLayers(true);
  
  if (currentLevel === 'Region') {
    var regionDistricts = districts.filter(ee.Filter.eq(COL_REGION, currentRegion));
    var regionGeom = regionDistricts.geometry().dissolve();
    
    mainMap.centerObject(regionGeom);
    
    var regionOutline = ee.Image().byte().paint({
      featureCollection: regionDistricts,
      color: 1,
      width: 2
    });
    mainMap.addLayer(regionOutline, {palette: ['red']}, currentRegion);
    
    var regionLights = nightLights.clip(regionGeom);
    mainMap.addLayer(regionLights, nightVis, currentRegion + ' Night Lights', true, currentOpacity);
    
    var regionStats = getRegionStats(currentRegion);
    regionStats.evaluate(function(result) {
      displayRegionStats(result);
    });
    
  } else if (currentLevel === 'District') {
    var district = districts.filter(ee.Filter.eq(COL_DISTRICT, currentDistrict)).first();
    var districtGeom = district.geometry();
    
    mainMap.centerObject(districtGeom);
    
    var districtOutline = ee.Image().byte().paint({
      featureCollection: ee.FeatureCollection([district]),
      color: 1,
      width: 2
    });
    mainMap.addLayer(districtOutline, {palette: ['red']}, currentDistrict);
    
    var districtLights = nightLights.clip(districtGeom);
    mainMap.addLayer(districtLights, nightVis, currentDistrict + ' Night Lights', true, currentOpacity);
    
    var districtStats = getDistrictStats(currentDistrict);
    districtStats.evaluate(function(result) {
      displayDistrictStats(result);
    });
  }
});
