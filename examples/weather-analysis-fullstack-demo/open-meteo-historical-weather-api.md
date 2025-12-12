# Historical Weather API Documentation

## Overview

The Historical Weather API provides access to comprehensive meteorological data spanning from 1940 to present day. The service combines reanalysis datasets with observations from weather stations, aircraft, buoys, radar, and satellites to create detailed historical weather records.

**Key Feature:** "access to a staggering 90 terabytes of meteorological data" through the addition of the 9-kilometer ECMWF IFS model.


## Example API Request
https://archive-api.open-meteo.com/v1/archive?latitude=52.52&longitude=13.41&start_date=2025-11-26&end_date=2025-12-10&hourly=temperature_2m

## Data Access Parameters

### Required Parameters

| Parameter | Format | Description |
|-----------|--------|-------------|
| `latitude`, `longitude` | Floating point | WGS84 coordinates; supports multiple comma-separated pairs |
| `start_date`, `end_date` | String (yyyy-mm-dd) | ISO8601 date format for time interval |

### Optional Parameters

| Parameter | Format | Default | Description |
|-----------|--------|---------|-------------|
| `elevation` | Floating point | Auto-detected | Manual elevation setting; use `nan` to disable downscaling |
| `hourly` | String array | — | Weather variables for hourly data |
| `daily` | String array | — | Weather variables for daily aggregations |
| `temperature_unit` | String | celsius | Options: fahrenheit |
| `wind_speed_unit` | String | kmh | Options: ms, mph, kn |
| `precipitation_unit` | String | mm | Options: inch |
| `timeformat` | String | iso8601 | Options: unixtime |
| `timezone` | String | GMT | IANA timezone database names; "auto" resolves location |
| `cell_selection` | String | land | Options: sea, nearest |
| `apikey` | String | — | Required for commercial use |

## Available Datasets

| Dataset | Region | Resolution | Temporal | Availability | Update |
|---------|--------|-----------|----------|--------------|--------|
| ECMWF IFS | Global | 9 km | Hourly | 2017–present | Daily (2-day delay) |
| ERA5 | Global | 0.25° (~25 km) | Hourly | 1940–present | Daily (5-day delay) |
| ERA5-Land | Global | 0.1° (~11 km) | Hourly | 1950–present | Daily (5-day delay) |
| ERA5-Ensemble | Global | 0.5° (~55 km) | 3-Hourly | 1940–present | Daily (5-day delay) |
| CERRA | Europe | 5 km | Hourly | 1985–June 2021 | — |
| IFS Assimilation | Global | 9 km | 6-Hourly | 2024–present | Daily (2-day delay) |

## Hourly Weather Variables

### Temperature & Humidity
- Temperature (2m), Relative Humidity (2m), Dewpoint (2m), Apparent Temperature, Wet Bulb Temperature (2m), Vapour Pressure Deficit

### Precipitation & Water
- Precipitation, Rain, Snowfall, Snow depth, Reference Evapotranspiration (ET₀)

### Atmospheric Pressure
- Sea Level Pressure, Surface Pressure

### Cloud Coverage
- Cloud Cover Total, Cloud Cover Low/Mid/High

### Wind
- Wind Speed (10m, 100m), Wind Direction (10m, 100m), Wind Gusts (10m)

### Soil Conditions
- Soil Temperature (0-7cm, 7-28cm, 28-100cm, 100-255cm)
- Soil Moisture (0-7cm, 7-28cm, 28-100cm, 100-255cm)

### Solar Radiation
- Shortwave Solar Radiation (GHI), Direct Solar Radiation, Diffuse Solar Radiation (DHI), Direct Normal Irradiance (DNI), Global Tilted Radiation (GTI), Terrestrial Solar Radiation

### Additional
- Weather code (WMO), Boundary Layer Height, Total Column Water Vapour, Is Day or Night, Sunshine Duration, Albedo (CERRA only)

## Daily Weather Variables

| Variable | Unit | Description |
|----------|------|-------------|
| `weather_code` | WMO code | Most severe daily condition |
| `temperature_2m_max`, `_min` | °C/°F | Maximum/minimum daily temperature |
| `apparent_temperature_max`, `_min` | °C/°F | Maximum/minimum apparent temperature |
| `precipitation_sum` | mm | Daily total precipitation |
| `rain_sum` | mm | Daily liquid precipitation |
| `snowfall_sum` | cm | Daily snowfall total |
| `precipitation_hours` | hours | Hours with rain |
| `sunrise`, `sunset` | ISO8601 | Sun rise/set times |
| `sunshine_duration` | seconds | Daily sunshine duration |
| `daylight_duration` | seconds | Daily daylight duration |
| `wind_speed_10m_max`, `wind_gusts_10m_max` | km/h | Maximum wind metrics |
| `wind_direction_10m_dominant` | ° | Dominant wind direction |
| `shortwave_radiation_sum` | MJ/m² | Daily solar radiation sum |
| `et0_fao_evapotranspiration` | mm | Daily ET₀ reference |

## Solar Radiation Parameters

For Global Tilted Irradiance (GTI) calculations:
- **Panel Tilt:** 0° (horizontal); typically ~45°
- **Panel Azimuth:** 0° (south), -90° (east), 90° (west), ±180° (north)

Special options: Set tilt or azimuth to `nan` for tracking systems (vertical tracker: azimuth=nan; horizontal tracker: tilt=nan; bi-axial: both=nan)

## JSON Response Structure

```json
{
  "latitude": 52.52,
  "longitude": 13.419,
  "elevation": 44.812,
  "generationtime_ms": 2.2119,
  "utc_offset_seconds": 0,
  "timezone": "Europe/Berlin",
  "timezone_abbreviation": "CEST",
  "hourly": {
    "time": ["2022-07-01T00:00", ...],
    "temperature_2m": [13, 12.7, ...]
  },
  "hourly_units": {
    "temperature_2m": "°C"
  }
}
```

## Data Limitations & Delays

- Historical data available back to 1940 with typical 5-day delay
- Most recent days accessible via Forecast API with `past_days` parameter
- ERA5/ERA5-Land recommended for climate change studies to ensure consistency

## Citation

Zippenfenig, P. (2023). Open-Meteo.com Weather API [Computer software]. Zenodo.
