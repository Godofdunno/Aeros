# Aeros

A lightweight, single-page weather and air-quality dashboard. Search for a city or use your current location to see current conditions, an hourly forecast, a five-day forecast, and US AQI with pollutant readings.

![Aeros dashboard](screenshots/image.png)

## Features

- Search locations by city name or request your location through the browser.
- View temperature, feels-like temperature, humidity, wind, pressure, and precipitation chance.
- Browse the next 12 hours and a five-day forecast.
- Check US AQI, health guidance, and PM2.5, PM10, NO₂, and ozone readings.
- Switch between Celsius and Fahrenheit; recent cities and the selected unit are saved in browser storage.

## Run locally

There is no build step or package manager. Serve the repository root with any static web server; for example, with Python:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser. Internet access is needed for live data, Tailwind CSS, and the Inter font. Browser location access requires permission and is available only in a secure context, such as `localhost` or HTTPS.

## Data sources

Live city searches use the Open-Meteo Geocoding API. Forecasts and air-quality readings come from the Open-Meteo Weather Forecast and Air Quality APIs. No API key is required. If a live request fails, Aeros displays sample preview data; a city that cannot be found instead shows an error.

The app stores recent city names and the temperature unit in your browser's local storage. Your location is requested only when you select **My Location**.
